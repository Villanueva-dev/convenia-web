import { ChangeDetectionStrategy, Component, computed, inject, OnInit, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { HttpErrorResponse } from '@angular/common/http';

import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSelectModule } from '@angular/material/select';
import { MatSnackBar } from '@angular/material/snack-bar';
import { MatTableModule } from '@angular/material/table';
import { MatToolbarModule } from '@angular/material/toolbar';

import { AuthService } from '../../../core/services/auth';
import { UserService } from '../../../core/services/user';
import { UniversityService } from '../../../core/services/university';
import {
  AllowedRole, CreateUserRequest, ROLE_LABELS, UserSummary,
} from '../../../core/models/user.models';
import { University } from '../../../core/models/university.models';
import { extractErrorMessage } from '../../../core/utils/error';

@Component({
  selector: 'app-user-list',
  imports: [
    ReactiveFormsModule,
    MatButtonModule, MatCardModule, MatFormFieldModule, MatIconModule,
    MatInputModule, MatProgressSpinnerModule, MatSelectModule,
    MatTableModule, MatToolbarModule,
  ],
  templateUrl: './user-list.html',
  styleUrl: './user-list.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class UserList implements OnInit {
  private readonly fb            = inject(FormBuilder);
  private readonly snack         = inject(MatSnackBar);
  private readonly userSvc       = inject(UserService);
  private readonly universitySvc = inject(UniversityService);
  readonly auth = inject(AuthService);

  readonly users        = signal<UserSummary[]>([]);
  readonly universities = signal<University[]>([]);
  readonly loading      = signal(false);
  readonly saving       = signal(false);
  readonly showForm     = signal(false);
  readonly filter       = signal<AllowedRole>('ACADEMIC_ADVISOR');

  readonly roles: AllowedRole[] = ['ACADEMIC_ADVISOR', 'COMPANY_TUTOR', 'SECRETARY', 'COORDINATOR'];
  readonly displayedColumns = ['fullName', 'email', 'role'];
  readonly ROLE_LABELS = ROLE_LABELS;

  readonly isAdmin = computed(() => this.auth.role() === 'ADMIN');

  /** Roles that the current user can CREATE (COORDINATOR only by ADMIN). */
  readonly creatableRoles = computed<AllowedRole[]>(() =>
    this.isAdmin()
      ? this.roles
      : (this.roles.filter(r => r !== 'COORDINATOR') as AllowedRole[]),
  );

  readonly form = this.fb.nonNullable.group({
    fullName:     ['', [Validators.required, Validators.minLength(2)]],
    email:        ['', [Validators.required, Validators.email]],
    password:     ['', [Validators.required, Validators.minLength(8)]],
    role:         <AllowedRole>'ACADEMIC_ADVISOR',
    universityId: [<number | null>null],  // required only for ADMIN (see submit())
  });

  ngOnInit(): void {
    this.reload();
    if (this.isAdmin()) {
      this.universitySvc.list().subscribe({
        next: list => {
          this.universities.set(list);
          // Preselect the single option when there's only one (better UX than
          // forcing the admin to pick in a one-item dropdown).
          if (list.length === 1) {
            this.form.controls.universityId.setValue(list[0].id);
          }
        },
        error: () => this.universities.set([]),
      });
    }
  }

  roleLabel(role: string): string {
    return ROLE_LABELS[role as AllowedRole] ?? role;
  }

  onFilterChange(value: AllowedRole): void {
    this.filter.set(value);
    this.reload();
  }

  toggleForm(): void {
    this.showForm.update(v => !v);
  }

  submit(): void {
    if (this.form.invalid || this.saving()) return;

    const raw = this.form.getRawValue();

    // ADMIN must pick a university from the dropdown; other roles use their own tenant.
    const universityId = this.isAdmin()
      ? raw.universityId
      : this.auth.universityId();

    if (universityId === null || universityId === undefined) {
      this.snack.open(
        this.isAdmin()
          ? 'Selecciona una universidad para el nuevo usuario'
          : 'Tu sesión no tiene universidad asociada',
        'OK',
        { duration: 4000 },
      );
      return;
    }

    const body: CreateUserRequest = {
      fullName:     raw.fullName.trim(),
      email:        raw.email.trim().toLowerCase(),
      password:     raw.password,
      universityId: universityId,
      role:         raw.role,
    };

    this.saving.set(true);
    this.userSvc.create(body).subscribe({
      next: () => {
        this.snack.open(`Usuario "${body.email}" creado`, 'OK', { duration: 3000 });
        this.form.reset({
          fullName: '', email: '', password: '',
          role: 'ACADEMIC_ADVISOR',
          universityId: this.universities().length === 1 ? this.universities()[0].id : null,
        });
        this.showForm.set(false);
        this.saving.set(false);
        if (body.role === this.filter()) this.reload();
      },
      error: (e: HttpErrorResponse) => {
        this.saving.set(false);
        const detail = extractErrorMessage(e, 'No se pudo crear el usuario');
        this.snack.open(detail, 'OK', { duration: 5000 });
      },
    });
  }

  private reload(): void {
    this.loading.set(true);
    this.userSvc.listByRole(this.filter()).subscribe({
      next: u => { this.users.set(u); this.loading.set(false); },
      error: () => {
        this.users.set([]);
        this.loading.set(false);
      },
    });
  }
}
