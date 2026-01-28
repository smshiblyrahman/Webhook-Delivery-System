import axios, { AxiosRequestConfig, AxiosResponse } from 'axios';
import { DeliveryResult } from '@/models/webhook.types';

export class HttpClient {
  private timeout: number;

  constructor() {
    this.timeout = parseInt(process.env.WEBHOOK_TIMEOUT || '30000');
  }

  async post(
    url: string,
    data: any,
    headers: Record<string, string> = {}
  ): Promise<DeliveryResult> {
    const startTime = Date.now();

    try {
      const config: AxiosRequestConfig = {
        timeout: this.timeout,
        headers: {
          'Content-Type': 'application/json',
          'User-Agent': 'WebhookDeliverySystem/1.0',
          ...headers,
        },
        validateStatus: () => true, // Don't throw on any status
      };

      const response: AxiosResponse = await axios.post(url, data, config);
      const responseTime = Date.now() - startTime;

      const isSuccess = response.status >= 200 && response.status < 300;

      return {
        success: isSuccess,
        statusCode: response.status,
        responseBody: JSON.stringify(response.data),
        responseTime,
        error: isSuccess ? undefined : `HTTP ${response.status}`,
      };
    } catch (error: any) {
      const responseTime = Date.now() - startTime;

      return {
        success: false,
        responseTime,
        error: error.message || 'Unknown error',
      };
    }
  }
}

export default new HttpClient();
