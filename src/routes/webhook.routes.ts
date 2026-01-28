import { Router } from 'express';
import webhookController from '@/controllers/webhook.controller';

const router = Router();

router.post('/trigger', webhookController.triggerWebhook);
router.get('/deliveries/:id', webhookController.getDeliveryStatus);
router.get('/stats', webhookController.getDeliveryStats);
router.get('/dlq', webhookController.getDeadLetterQueue);
router.post('/dlq/:id/retry', webhookController.retryDeadLetterItem);

export default router;
