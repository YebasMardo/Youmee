import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { Role } from '@core/auth/auth.models';
import { ListStore } from '@shared/data-access/list.store';
import { Page, PageQuery } from '@shared/models/page.model';
import { User } from '@shared/models/user.model';
import { UserFilters, UsersApi } from './users.api';

@Injectable()
export class UserListStore extends ListStore<UserFilters, User> {
  private readonly api = inject(UsersApi);

  constructor() {
    super({});
  }

  protected load(query: UserFilters & PageQuery): Observable<Page<User>> {
    return this.api.list(query);
  }

  setRole(value: string): void {
    this.setFilters({ role: (value || undefined) as Role | undefined });
  }

  setActive(value: string): void {
    this.setFilters({ isActive: (value || undefined) as UserFilters['isActive'] });
  }
}
