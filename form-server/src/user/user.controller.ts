import { Body, Controller, Get, Post, Query } from '@nestjs/common';
import { UserService } from './user.service';
import { UserDto } from './dto/user.dto';

@Controller('user')
export class UserController {
  constructor(private readonly userService: UserService) {}

  @Get('all')
  async findAll() {
    return await this.userService.findAll();
  }

  @Get('search')
  async search(@Query() query: Record<string, unknown>) {
    return await this.userService.search(query);
  }

  @Post('register')
  async register(@Body() dto: UserDto) {
    return await this.userService.register(dto);
  }
}
