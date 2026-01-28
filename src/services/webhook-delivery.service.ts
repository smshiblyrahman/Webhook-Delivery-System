import prisma from '@/config/database';
import { webhookQueue } from '@/config/queue';
import signatureService from './signature.service';
import httpClient from '@/utils/http-client';
import retryService from './retry.service';
import deadLetterService from './dead-letter.service';
import logger from '@/utils/logger';
import {
  WebhookPayload,
  WebhookDeliveryJob,
  DeliveryResult,
} from '@/models/webhook.types';
import { DeliveryStatus } from '@prisma/client';
import crypto from 'crypto';

export class WebhookDeliveryService {
  async triggerWebhook(eventType: string, data: Record<string, any>): Promise<void> {
    logger.info('Triggering webhook', { eventType });

    // Find all active subscriptions for this event
    const subscriptions = await prisma.webhookSubscription.findMany({
      where: {
        isActive: true,
        events: {
          has: eventType,
        },
      },
    });

    if (subscriptions.length === 0) {
      logger.info('No subscriptions found for event', { eventType });
      return;
    }

    // Create webhook payload
    const payload: WebhookPayload = {
      id: crypto.randomUUID(),
      event: eventType,
      timestamp: new Date().toISOString(),
      data,
    };

    // Create delivery records and queue jobs
    for (const subscription of subscriptions) {
      const delivery = await prisma.webhookDelivery.create({
        data: {
          subscriptionId: subscription.id,
          eventType,
          payload: payload as any,
          status: DeliveryStatus.PENDING,
        },
      });

      // Queue the delivery job
      await this.queueDelivery({
        deliveryId: delivery.id,
        subscriptionId: subscription.id,
        url: subscription.url,
        secret: subscription.secret,
        eventType,
        payload,
        attemptNumber: 0,
      });

      logger.info('Webhook delivery queued', {
        deliveryId: delivery.id,
        subscriptionId: subscription.id,
      });
    }
  }

  private async queueDelivery(job: WebhookDeliveryJob): Promise<void> {
    const delay = job.attemptNumber > 0 
      ? retryService.calculateDelay(job.attemptNumber) 
      : 0;

    await webhookQueue.add('deliver-webhook', job, {
      delay,
      jobId: `${job.deliveryId}-${job.attemptNumber}`,
      attempts: 1, // We handle retries manually
    });
  }

  async deliverWebhook(job: WebhookDeliveryJob): Promise<void> {
    const { deliveryId, url, secret, payload, attemptNumber } = job;

    logger.info('Delivering webhook', { deliveryId, attemptNumber, url });

    // Update status to IN_PROGRESS
    await prisma.webhookDelivery.update({
      where: { id: deliveryId },
      data: {
        status: DeliveryStatus.IN_PROGRESS,
        attempts: attemptNumber + 1,
        lastAttemptAt: new Date(),
      },
    });

    // Generate signature and headers
    const headers = signatureService.createHeaders(payload, secret);

    // Attempt delivery
    const result: DeliveryResult = await httpClient.post(url, payload, headers);

    // Log the attempt
    await this.logDeliveryAttempt(deliveryId, attemptNumber + 1, headers, payload, result);

    // Handle result
    await this.handleDeliveryResult(job, result);
  }

  private async logDeliveryAttempt(
    deliveryId: string,
    attemptNumber: number,
    requestHeaders: Record<string, string>,
    requestBody: any,
    result: DeliveryResult
  ): Promise<void> {
    await prisma.deliveryAttempt.create({
      data: {
        deliveryId,
        attemptNumber,
        requestHeaders: requestHeaders as any,
        requestBody: requestBody as any,
        responseStatus: result.statusCode,
        responseBody: result.responseBody,
        responseTime: result.responseTime,
        errorMessage: result.error,
      },
    });
  }

  private async handleDeliveryResult(
    job: WebhookDeliveryJob,
    result: DeliveryResult
  ): Promise<void> {
    const { deliveryId, attemptNumber } = job;

    if (result.success) {
      // Success! Mark as completed
      await prisma.webhookDelivery.update({
        where: { id: deliveryId },
        data: {
          status: DeliveryStatus.SUCCESS,
          responseStatus: result.statusCode,
          responseBody: result.responseBody,
          completedAt: new Date(),
        },
      });

      logger.info('Webhook delivered successfully', { deliveryId });
    } else {
      // Failed - determine if we should retry
      const shouldRetry = retryService.shouldRetry(
        attemptNumber + 1,
        result.statusCode
      );

      if (shouldRetry) {
        const nextRetryAt = retryService.calculateNextRetry(attemptNumber + 1);

        await prisma.webhookDelivery.update({
          where: { id: deliveryId },
          data: {
            status: DeliveryStatus.PENDING,
            nextRetryAt,
            responseStatus: result.statusCode,
            errorMessage: result.error,
          },
        });

        // Queue next retry
        await this.queueDelivery({
          ...job,
          attemptNumber: attemptNumber + 1,
        });

        logger.warn('Webhook delivery failed, retrying', {
          deliveryId,
          attemptNumber: attemptNumber + 1,
          nextRetryAt,
        });
      } else {
        // No more retries - move to dead letter queue
        await prisma.webhookDelivery.update({
          where: { id: deliveryId },
          data: {
            status: DeliveryStatus.DEAD_LETTER,
            responseStatus: result.statusCode,
            errorMessage: result.error,
            completedAt: new Date(),
          },
        });

        await deadLetterService.addToDeadLetterQueue(deliveryId, result.error || 'Max retries exceeded');

        logger.error('Webhook delivery failed permanently', {
          deliveryId,
          error: result.error,
        });
      }
    }
  }

  async getDeliveryStatus(deliveryId: string) {
    return await prisma.webhookDelivery.findUnique({
      where: { id: deliveryId },
      include: {
        attempts_log: {
          orderBy: { createdAt: 'desc' },
        },
        subscription: true,
      },
    });
  }

  async getDeliveryStats(subscriptionId?: string) {
    const where = subscriptionId ? { subscriptionId } : {};

    const stats = await prisma.webhookDelivery.groupBy({
      by: ['status'],
      where,
      _count: true,
    });

    return stats.reduce((acc, stat) => {
      acc[stat.status.toLowerCase()] = stat._count;
      return acc;
    }, {} as Record<string, number>);
  }
}

export default new WebhookDeliveryService();
