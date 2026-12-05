import { Injectable, OnModuleDestroy } from '@nestjs/common';
import Redis from 'ioredis';

@Injectable()
export class RedisBloomService implements OnModuleDestroy {
  private readonly client: Redis;

  constructor() {
    this.client = new Redis(process.env.REDIS_URL ?? 'redis://localhost:6379');
  }

  async add(key: string, value: string): Promise<boolean> {
    const result = await this.client.call('BF.ADD', key, value);
    return result === 1;
  }

  async mightContain(key: string, value: string): Promise<boolean> {
    const result = await this.client.call('BF.EXISTS', key, value);
    return result === 1;
  }

  async onModuleDestroy(): Promise<void> {
    await this.client.quit();
  }
}
