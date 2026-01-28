import { Queue, QueueOptions } from 'bullmq';
import { redisConnection } from './redis';

const queueOptions: QueueOptions = {
  connection: redisConnection,
  defaultJobOptions: {
    attempts: parseInt(process.env.MAX_RETRY_ATTEMPTS || '5'),
    backoff: {
      type: 'exponential',
      delay: parseInt(process.env.INITIAL_RETRY_DELAY || '1000'),
    },
    removeOnComplete: {
      count: 100,
      age: 24 * 3600, // Keep completed jobs for 24 hours
    },
    removeOnFail: {
      count: 1000,
      age: 7 * 24 * 3600, // Keep failed jobs for 7 days
    },
  },
};

export const webhookQueue = new Queue('webhook-delivery', queueOptions);

export const dlqQueue = new Queue('dead-letter-queue', queueOptions);

export default webhookQueue;
