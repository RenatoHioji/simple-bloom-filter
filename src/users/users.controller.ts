import { Body, Controller, Get, Param, Post } from '@nestjs/common';
import { UserLookupResult, UsersService } from './users.service';

@Controller('users')
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Post()
  create(@Body('username') username: string) {
    return this.usersService.create(username);
  }

  @Get(':username/exists')
  existsByUsername(
    @Param('username') username: string,
  ): Promise<UserLookupResult> {
    return this.usersService.existsByUsername(username);
  }
}
