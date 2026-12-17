import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { ToastService } from '@core/notifications/toast.service';
import { ListStore } from '@shared/data-access/list.store';
import { succeeded } from '@shared/data-access/succeeded';
import { ContactMessage } from '@shared/models/message.model';
import { Page, PageQuery } from '@shared/models/page.model';
import { ConfirmService } from '@shared/ui/confirm/confirm.service';
import { MessageFilters, MessagesApi } from './messages.api';

@Injectable()
export class MessageListStore extends ListStore<MessageFilters, ContactMessage> {
  private readonly api = inject(MessagesApi);
  private readonly confirm = inject(ConfirmService);
  private readonly toast = inject(ToastService);

  constructor() {
    super({});
  }

  protected load(query: MessageFilters & PageQuery): Observable<Page<ContactMessage>> {
    return this.api.list(query);
  }

  setReadFilter(value: string): void {
    this.setFilters({ isRead: (value || undefined) as MessageFilters['isRead'] });
  }

  async toggleRead(m: ContactMessage): Promise<void> {
    if (await succeeded(this.api.setRead(m.id, !m.isRead))) this.reload();
  }

  async remove(m: ContactMessage): Promise<void> {
    const ok = await this.confirm.ask({
      title: 'Supprimer le message',
      message: `Le message de ${m.name} sera définitivement supprimé.`,
      confirmLabel: 'Supprimer',
    });
    if (!ok || !(await succeeded(this.api.remove(m.id)))) return;
    this.toast.success('Message supprimé.');
    this.reload();
  }
}
