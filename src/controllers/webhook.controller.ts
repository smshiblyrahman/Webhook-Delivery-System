import { Request, Response } from 'express';
import webhookDeliveryService from '@/services/webhook-delivery.service';
import deadLetterService from '@/services/dead-letter.service';

export class WebhookController {
  async triggerWebhook(req: Request, res: Response): Promise<void> {
    try {
      const { event, data } = req.body;

      if (!event || !data) {
        res.status(400).json({
          success: false,
          error: 'Event and data are required',
        });
        return;
      }

      await webhookDeliveryService.triggerWebhook(event, data);

      res.status(202).json({
        success: true,
        message: 'Webhook triggered successfully',
      });
    } catch (error: any) {
      res.status(500).json({
        success: false,
        error: error.message,
      });
    }
  }

  async getDeliveryStatus(req: Request, res: Response): Promise<void> {
    try {
      const { id } = req.params;

      const delivery = await webhookDeliveryService.getDeliveryStatus(id);

      if (!delivery) {
        res.status(404).json({
          success: false,
          error: 'Delivery not found',
        });
        return;
      }

      res.json({
        success: true,
        data: delivery,
      });
    } catch (error: any) {
      res.status(500).json({
        success: false,
        error: error.message,
      });
    }
  }

  async getDeliveryStats(req: Request, res: Response): Promise<void> {
    try {
      const { subscriptionId } = req.query;

      const stats = await webhookDeliveryService.getDeliveryStats(
        subscriptionId as string
      );

      res.json({
        success: true,
        data: stats,
      });
    } catch (error: any) {
      res.status(500).json({
        success: false,
        error: error.message,
      });
    }
  }

  async getDeadLetterQueue(req: Request, res: Response): Promise<void> {
    try {
      const limit = parseInt(req.query.limit as string) || 50;
      const offset = parseInt(req.query.offset as string) || 0;

      const items = await deadLetterService.getDeadLetterItems(limit, offset);

      res.json({
        success: true,
        data: items,
      });
    } catch (error: any) {
      res.status(500).json({
        success: false,
        error: error.message,
      });
    }
  }

  async retryDeadLetterItem(req: Request, res: Response): Promise<void> {
    try {
      const { id } = req.params;

      await deadLetterService.retryDeadLetterItem(id);

      res.json({
        success: true,
        message: 'Item queued for retry',
      });
    } catch (error: any) {
      res.status(500).json({
        success: false,
        error: error.message,
      });
    }
  }
}

export default new WebhookController();
