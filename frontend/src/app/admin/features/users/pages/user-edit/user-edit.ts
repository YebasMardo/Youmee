import { ChangeDetectionStrategy, Component, effect, inject, input, signal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { NonNullableFormBuilder, ReactiveFormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { Role } from '@core/auth/auth.models';
import { ROLES, ROLE_LABELS } from '@shared/models/user.model';
import { LabelPipe } from '@shared/pipes/label.pipe';
import { PageHeader } from '@shared/ui/page-header/page-header';
import { UserActions } from '../../data-access/user-actions';
import { UserListStore } from '../../data-access/user-list.store';
import { UsersApi } from '../../data-access/users.api';

@Component({
  selector: 'app-user-edit',
  imports: [ReactiveFormsModule, RouterLink, PageHeader, LabelPipe],
  templateUrl: './user-edit.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class UserEdit {
  private readonly api = inject(UsersApi);
  private readonly actions = inject(UserActions);
  private readonly list = inject(UserListStore);
  private readonly router = inject(Router);

  readonly id = input.required<string>();

  protected readonly roles = ROLES;
  protected readonly roleLabels = ROLE_LABELS;
  protected readonly saving = signal(false);
  protected readonly form = inject(NonNullableFormBuilder).group({
    role: ['USER' as Role],
    isActive: [true],
  });

  protected readonly user = rxResource({
    params: () => ({ id: Number(this.id()) }),
    stream: ({ params }) => this.api.get(params.id),
  });

  constructor() {
    effect(() => {
      const u = this.user.value();
      if (u) this.form.reset({ role: u.role, isActive: u.isActive });
    });
  }

  protected async submit(): Promise<void> {
    this.saving.set(true);
    const ok = await this.actions.save(Number(this.id()), this.form.getRawValue());
    this.saving.set(false);
    if (!ok) return;
    this.list.reload();
    void this.router.navigateByUrl('/admin/users');
  }
}
