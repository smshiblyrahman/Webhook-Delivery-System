import crypto from 'crypto';

export class CryptoUtils {
  static generateSecret(length: number = 32): string {
    return crypto.randomBytes(length).toString('hex');
  }

  static createSignature(
    payload: string,
    secret: string,
    timestamp: string
  ): string {
    const signaturePayload = `${timestamp}.${payload}`;
    return crypto
      .createHmac('sha256', secret)
      .update(signaturePayload)
      .digest('hex');
  }

  static verifySignature(
    payload: string,
    secret: string,
    timestamp: string,
    receivedSignature: string
  ): boolean {
    const expectedSignature = this.createSignature(payload, secret, timestamp);
    return crypto.timingSafeEqual(
      Buffer.from(expectedSignature),
      Buffer.from(receivedSignature)
    );
  }

  static isTimestampValid(timestamp: string, toleranceMs: number = 300000): boolean {
    const now = Date.now();
    const timestampMs = parseInt(timestamp);
    const diff = Math.abs(now - timestampMs);
    return diff <= toleranceMs;
  }
}
