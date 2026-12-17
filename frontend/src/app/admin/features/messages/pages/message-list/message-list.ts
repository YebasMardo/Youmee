import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { EmptyRow } from '@shared/ui/empty-row/empty-row';
import { PageHeader } from '@shared/ui/page-header/page-header';
import { Pagination } from '@shared/ui/pagination/pagination';
import { MessageListStore } from '../../data-access/message-list.store';

@Component({
  selector: 'app-message-list',
  imports: [DatePipe, PageHeader, Pagination, EmptyRow],
  templateUrl: './message-list.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MessageList {
  protected readonly store = inject(MessageListStore);

  /** Message whose full text is displayed. */
  protected readonly openId = signal<number | null>(null);

  protected toggleOpen(id: number): void {
    this.openId.update((current) => (current === id ? null : id));
  }
}
