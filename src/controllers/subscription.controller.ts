import { Request, Response } from 'express';
import prisma from '@/config/database';
import { CryptoUtils } from '@/utils/crypto';
import { z } from 'zod';

const subscriptionSchema = z.object({
  url: z.string().url(),
  events: z.array(z.string()).min(1),
  secret: z.string().optional(),
});

export class SubscriptionController {
  async createSubscription(req: Request, res: Response): Promise<void> {
    try {
      const validated = subscriptionSchema.parse(req.body);
      const userId = req.user?.id || 'default-user'; // Replace with actual auth

      const secret = validated.secret || CryptoUtils.generateSecret();

      const subscription = await prisma.webhookSubscription.create({
        data: {
          userId,
          url: validated.url,
          events: validated.events,
          secret,
          isActive: true,
        },
      });

      res.status(201).json({
        success: true,
        data: subscription,
      });
    } catch (error: any) {
      res.status(400).json({
        success: false,
        error: error.message,
      });
    }
  }

  async getSubscriptions(req: Request, res: Response): Promise<void> {
    try {
      const userId = req.user?.id || 'default-user';

      const subscriptions = await prisma.webhookSubscription.findMany({
        where: { userId },
        orderBy: { createdAt: 'desc' },
      });

      res.json({
        success: true,
        data: subscriptions,
      });
    } catch (error: any) {
      res.status(500).json({
        success: false,
        error: error.message,
      });
    }
  }

  async getSubscription(req: Request, res: Response): Promise<void> {
    try {
      const { id } = req.params;

      const subscription = await prisma.webhookSubscription.findUnique({
        where: { id },
        include: {
          deliveries: {
            take: 10,
            orderBy: { createdAt: 'desc' },
          },
        },
      });

      if (!subscription) {
        res.status(404).json({
          success: false,
          error: 'Subscription not found',
        });
        return;
      }

      res.json({
        success: true,
        data: subscription,
      });
    } catch (error: any) {
      res.status(500).json({
        success: false,
        error: error.message,
      });
    }
  }

  async updateSubscription(req: Request, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      const updates = subscriptionSchema.partial().parse(req.body);

      const subscription = await prisma.webhookSubscription.update({
        where: { id },
        data: updates,
      });

      res.json({
        success: true,
        data: subscription,
      });
    } catch (error: any) {
      res.status(400).json({
        success: false,
        error: error.message,
      });
    }
  }

  async deleteSubscription(req: Request, res: Response): Promise<void> {
    try {
      const { id } = req.params;

      await prisma.webhookSubscription.delete({
        where: { id },
      });

      res.json({
        success: true,
        message: 'Subscription deleted',
      });
    } catch (error: any) {
      res.status(500).json({
        success: false,
        error: error.message,
      });
    }
  }

  async toggleSubscription(req: Request, res: Response): Promise<void> {
    try {
      const { id } = req.params;

      const subscription = await prisma.webhookSubscription.findUnique({
        where: { id },
      });

      if (!subscription) {
        res.status(404).json({
          success: false,
          error: 'Subscription not found',
        });
        return;
      }

      const updated = await prisma.webhookSubscription.update({
        where: { id },
        data: { isActive: !subscription.isActive },
      });

      res.json({
        success: true,
        data: updated,
      });
    } catch (error: any) {
      res.status(500).json({
        success: false,
        error: error.message,
      });
    }
  }
}

export default new SubscriptionController();
