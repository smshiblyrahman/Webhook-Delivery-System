import { Router } from 'express';
import subscriptionController from '@/controllers/subscription.controller';

const router = Router();

router.post('/', subscriptionController.createSubscription);
router.get('/', subscriptionController.getSubscriptions);
router.get('/:id', subscriptionController.getSubscription);
router.put('/:id', subscriptionController.updateSubscription);
router.delete('/:id', subscriptionController.deleteSubscription);
router.patch('/:id/toggle', subscriptionController.toggleSubscription);

export default router;
