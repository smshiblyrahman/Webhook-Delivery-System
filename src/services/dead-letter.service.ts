import prisma from '@/config/database';
import logger from '@/utils/logger';
import { DeliveryStatus } from '@prisma/client';

export class DeadLetterService {
  async addToDeadLetterQueue(deliveryId: string, failureReason: string): Promise<void> {
    const delivery = await prisma.webhookDelivery.findUnique({
      where: { id: deliveryId },
    });

    if (!delivery) {
      logger.error('Delivery not found for DLQ', { deliveryId });
      return;
    }

    await prisma.deadLetterQueue.create({
      data: {
        deliveryId,
        subscriptionId: delivery.subscriptionId,
        eventType: delivery.eventType,
        payload: delivery.payload,
        failureReason,
        attempts: delivery.attempts,
        lastError: delivery.errorMessage,
      },
    });

    logger.info('Added to dead letter queue', { deliveryId });
  }

  async getDeadLetterItems(limit: number = 50, offset: number = 0) {
    return await prisma.deadLetterQueue.findMany({
      take: limit,
      skip: offset,
      orderBy: { createdAt: 'desc' },
      where: {
        processedAt: null,
      },
    });
  }

  async retryDeadLetterItem(dlqId: string): Promise<void> {
    const dlqItem = await prisma.deadLetterQueue.findUnique({
      where: { id: dlqId },
    });

    if (!dlqItem) {
      throw new Error('DLQ item not found');
    }

    // Reset the delivery and retry
    await prisma.webhookDelivery.update({
      where: { id: dlqItem.deliveryId },
      data: {
        status: DeliveryStatus.PENDING,
        attempts: 0,
        nextRetryAt: new Date(),
      },
    });

    // Mark DLQ item as processed
    await prisma.deadLetterQueue.update({
      where: { id: dlqId },
      data: {
        processedAt: new Date(),
      },
    });

    logger.info('Retrying DLQ item', { dlqId, deliveryId: dlqItem.deliveryId });
  }

  async cleanupOldItems(retentionDays: number = 30): Promise<number> {
    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - retentionDays);

    const result = await prisma.deadLetterQueue.deleteMany({
      where: {
        createdAt: {
          lt: cutoffDate,
        },
        processedAt: {
          not: null,
        },
      },
    });

    logger.info('Cleaned up old DLQ items', { count: result.count });
    return result.count;
  }
}

export default new DeadLetterService();
