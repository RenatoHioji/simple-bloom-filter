import { Module } from '@nestjs/common';
import { RedisBloomService } from '../bloom-filter/redis-bloom.service';
import { UsersController } from './users.controller';
import { UsersService } from './users.service';

@Module({
  controllers: [UsersController],
  providers: [RedisBloomService, UsersService],
})
export class UsersModule {}
