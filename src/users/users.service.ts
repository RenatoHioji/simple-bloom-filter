import { BadRequestException, Injectable } from '@nestjs/common';
import { RedisBloomService } from '../bloom-filter/redis-bloom.service';

export interface UserLookupResult {
  username: string;
  mightExist: boolean;
}

const USERS_BLOOM_KEY = 'users:bloom';

@Injectable()
export class UsersService {
  constructor(private readonly redisBloom: RedisBloomService) {}

  async create(username: string): Promise<{ username: string; added: boolean }> {
    const normalized = this.normalize(username);
    const added = await this.redisBloom.add(USERS_BLOOM_KEY, normalized);

    return { username: normalized, added };
  }

  async existsByUsername(username: string): Promise<UserLookupResult> {
    const normalized = this.normalize(username);
    const mightExist = await this.redisBloom.mightContain(
      USERS_BLOOM_KEY,
      normalized,
    );

    return {
      username: normalized,
      mightExist,
    };
  }

  private normalize(username: string): string {
    const normalized = username?.trim().toLowerCase();
    if (!normalized) {
      throw new BadRequestException('username is required');
    }
    return normalized;
  }
}
