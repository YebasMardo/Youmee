import {
  Body,
  Controller,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  Query,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import {
  CurrentUser,
  RequirePermissions,
} from '../auth/decorators/auth.decorators';
import type { JwtPayload } from '../auth/decorators/auth.decorators';
import { ListUsersDto, UpdateUserDto } from './dto/user.dto';
import { UsersService } from './users.service';

/** Back-office: every route needs `users:manage`. */
@ApiTags('admin / users')
@ApiBearerAuth()
@RequirePermissions('users:manage')
@Controller('admin/users')
export class AdminUsersController {
  constructor(private readonly users: UsersService) {}

  @Get()
  list(@Query() filters: ListUsersDto) {
    return this.users.list(filters);
  }

  @Get(':id')
  get(@Param('id', ParseIntPipe) id: number) {
    return this.users.getOne(id);
  }

  @Patch(':id')
  update(
    @CurrentUser() admin: JwtPayload,
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateUserDto,
  ) {
    return this.users.update(admin.sub, id, dto);
  }
}
