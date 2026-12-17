import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { Public, RequirePermissions } from '../auth/decorators/auth.decorators';
import { ContactService } from './contact.service';
import {
  CreateContactDto,
  ListMessagesDto,
  UpdateMessageDto,
} from './dto/contact.dto';

/** Public contact form. */
@ApiTags('contact')
@Controller('contact')
export class ContactController {
  constructor(private readonly contact: ContactService) {}

  @Public()
  @Throttle({ default: { limit: 5, ttl: 60_000 } }) // anti-spam: 5 messages / minute / IP
  @Post()
  create(@Body() dto: CreateContactDto) {
    return this.contact.create(dto);
  }
}

/** Back-office inbox: every route needs `messages:manage`. */
@ApiTags('admin / messages')
@ApiBearerAuth()
@RequirePermissions('messages:manage')
@Controller('admin/messages')
export class AdminMessagesController {
  constructor(private readonly contact: ContactService) {}

  @Get()
  list(@Query() filters: ListMessagesDto) {
    return this.contact.list(filters);
  }

  @Patch(':id')
  update(@Param('id', ParseIntPipe) id: number, @Body() dto: UpdateMessageDto) {
    return this.contact.update(id, dto);
  }

  @Delete(':id')
  @HttpCode(204)
  remove(@Param('id', ParseIntPipe) id: number) {
    return this.contact.remove(id);
  }
}
