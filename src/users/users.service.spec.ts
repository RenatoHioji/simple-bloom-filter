import { BadRequestException } from '@nestjs/common';
import { RedisBloomService } from '../bloom-filter/redis-bloom.service';
import { UsersService } from './users.service';

describe('UsersService', () => {
  let service: UsersService;
  let redisBloom: jest.Mocked<Pick<RedisBloomService, 'add' | 'mightContain'>>;

  beforeEach(() => {
    const store = new Set<string>();
    redisBloom = {
      add: jest.fn(async (_key: string, value: string) => {
        const isNew = !store.has(value);
        store.add(value);
        return isNew;
      }),
      mightContain: jest.fn(async (_key: string, value: string) =>
        store.has(value),
      ),
    };

    service = new UsersService(redisBloom as unknown as RedisBloomService);
  });

  it('returns mightExist: false for a user that was never added', async () => {
    await expect(service.existsByUsername('ghost')).resolves.toEqual({
      username: 'ghost',
      mightExist: false,
    });
    expect(redisBloom.mightContain).toHaveBeenCalledWith('users:bloom', 'ghost');
  });

  it('adds a user to RedisBloom and finds it afterward', async () => {
    await expect(service.create('Alice')).resolves.toEqual({
      username: 'alice',
      added: true,
    });
    expect(redisBloom.add).toHaveBeenCalledWith('users:bloom', 'alice');

    await expect(service.existsByUsername('  ALICE ')).resolves.toEqual({
      username: 'alice',
      mightExist: true,
    });
  });

  it('rejects empty usernames', async () => {
    await expect(service.create('   ')).rejects.toThrow(BadRequestException);
    await expect(service.existsByUsername('')).rejects.toThrow(
      BadRequestException,
    );
  });
});
