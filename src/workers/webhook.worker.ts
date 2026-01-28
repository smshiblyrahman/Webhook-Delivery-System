import { Worker, Job } from 'bullmq';
import { redisConnection } from '@/config/redis';
import webhookDeliveryService from '@/services/webhook-delivery.service';
import logger from '@/utils/logger';
import { WebhookDeliveryJob } from '@/models/webhook.types';

const worker = new Worker(
  'webhook-delivery',
  async (job: Job<WebhookDeliveryJob>) => {
    logger.info('Processing webhook delivery job', {
      jobId: job.id,
      deliveryId: job.data.deliveryId,
    });

    try {
      await webhookDeliveryService.deliverWebhook(job.data);
      return { success: true };
    } catch (error: any) {
      logger.error('Worker error', {
        jobId: job.id,
        error: error.message,
      });
      throw error;
    }
  },
  {
    connection: redisConnection,
    concurrency: 10, // Process 10 jobs concurrently
    limiter: {
      max: 100,
      duration: 1000, // Max 100 jobs per second
    },
  }
);

worker.on('completed', (job) => {
  logger.info('Job completed', { jobId: job.id });
});

worker.on('failed', (job, err) => {
  logger.error('Job failed', {
    jobId: job?.id,
    error: err.message,
  });
});

worker.on('error', (err) => {
  logger.error('Worker error', { error: err.message });
});

logger.info('Webhook worker started');

// Graceful shutdown
process.on('SIGTERM', async () => {
  logger.info('SIGTERM received, closing worker...');
  await worker.close();
  process.exit(0);
});

process.on('SIGINT', async () => {
  logger.info('SIGINT received, closing worker...');
  await worker.close();
  process.exit(0);
});
