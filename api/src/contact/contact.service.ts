import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { paginated } from '../common/helpers';
import { DomainEvent } from '../events/domain.events';
import {
  CreateContactDto,
  ListMessagesDto,
  UpdateMessageDto,
} from './dto/contact.dto';
import { ContactMessage } from './entities/contact-message.entity';

@Injectable()
export class ContactService {
  private readonly logger = new Logger(ContactService.name);

  constructor(
    @InjectRepository(ContactMessage)
    private readonly repo: Repository<ContactMessage>,
    private readonly events: EventEmitter2,
  ) {}

  async create(dto: CreateContactDto) {
    const saved = await this.repo.save(
      this.repo.create({
        ...dto,
        phone: dto.phone ?? null,
        carSlug: dto.carSlug ?? null,
      }),
    );
    this.logger.log(`Contact message #${saved.id} from ${saved.email}`);
    this.events.emit(DomainEvent.CONTACT_MESSAGE_RECEIVED, { messageId: saved.id });
    return { message: 'Votre message a bien été envoyé.' };
  }

  async list(f: ListMessagesDto) {
    const qb = this.repo.createQueryBuilder('m').orderBy('m.createdAt', 'DESC');
    if (f.isRead !== undefined)
      qb.andWhere('m.isRead = :read', { read: f.isRead });
    const [data, total] = await qb
      .skip((f.page - 1) * f.limit)
      .take(f.limit)
      .getManyAndCount();
    return paginated(data, total, f.page, f.limit);
  }

  async update(id: number, dto: UpdateMessageDto) {
    await this.get(id);
    await this.repo.update(id, dto);
    return this.get(id);
  }

  async remove(id: number) {
    const res = await this.repo.delete(id);
    if (!res.affected) throw new NotFoundException(`Message ${id} not found.`);
  }

  private async get(id: number) {
    const m = await this.repo.findOneBy({ id });
    if (!m) throw new NotFoundException(`Message ${id} not found.`);
    return m;
  }
}
