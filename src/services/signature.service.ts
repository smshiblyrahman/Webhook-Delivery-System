import { CryptoUtils } from '@/utils/crypto';
import { WebhookSignature } from '@/models/webhook.types';

export class SignatureService {
  generateSignature(payload: any, secret: string): WebhookSignature {
    const timestamp = Date.now().toString();
    const payloadString = JSON.stringify(payload);
    const signature = CryptoUtils.createSignature(payloadString, secret, timestamp);

    return { timestamp, signature };
  }

  createHeaders(payload: any, secret: string): Record<string, string> {
    const { timestamp, signature } = this.generateSignature(payload, secret);

    return {
      'X-Webhook-Signature': signature,
      'X-Webhook-Timestamp': timestamp,
    };
  }

  verifyWebhookSignature(
    payload: string,
    secret: string,
    signature: string,
    timestamp: string
  ): { valid: boolean; reason?: string } {
    // Check timestamp validity (5 minutes tolerance)
    if (!CryptoUtils.isTimestampValid(timestamp, 300000)) {
      return { valid: false, reason: 'Timestamp expired' };
    }

    // Verify signature
    const isValid = CryptoUtils.verifySignature(payload, secret, timestamp, signature);

    if (!isValid) {
      return { valid: false, reason: 'Invalid signature' };
    }

    return { valid: true };
  }
}

export default new SignatureService();
