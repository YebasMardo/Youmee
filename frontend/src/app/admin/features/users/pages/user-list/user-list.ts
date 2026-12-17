import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AuthService } from '@core/auth/auth.service';
import { ROLES, ROLE_LABELS, User } from '@shared/models/user.model';
import { LabelPipe } from '@shared/pipes/label.pipe';
import { EmptyRow } from '@shared/ui/empty-row/empty-row';
import { PageHeader } from '@shared/ui/page-header/page-header';
import { Pagination } from '@shared/ui/pagination/pagination';
import { UserActions } from '../../data-access/user-actions';
import { UserListStore } from '../../data-access/user-list.store';

@Component({
  selector: 'app-user-list',
  imports: [RouterLink, DatePipe, PageHeader, Pagination, EmptyRow, LabelPipe],
  templateUrl: './user-list.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class UserList {
  protected readonly store = inject(UserListStore);
  protected readonly me = inject(AuthService).user;
  protected readonly roles = ROLES;
  protected readonly roleLabels = ROLE_LABELS;
  private readonly actions = inject(UserActions);

  protected async setBanned(user: User, banned: boolean): Promise<void> {
    if (await this.actions.setBanned(user, banned)) this.store.reload();
  }
}
