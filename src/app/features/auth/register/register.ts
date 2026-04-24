import { Component, inject, signal, ChangeDetectionStrategy } from '@angular/core';
import { ReactiveFormsModule, FormBuilder, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { Router } from '@angular/router';
import { toSignal } from '@angular/core/rxjs-interop';
import { map } from 'rxjs';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { MatSelectModule } from '@angular/material/select';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { AuthService } from '../../../core/services/auth';
import { AcademicProgram } from '../../../core/models/auth.models';
import { extractErrorMessage } from '../../../core/utils/error';

const UNIVERSITY_ID = 1;

@Component({
  selector: 'app-register',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    ReactiveFormsModule, RouterLink,
    MatCardModule, MatFormFieldModule, MatInputModule,
    MatButtonModule, MatSelectModule, MatProgressSpinnerModule,
  ],
  templateUrl: './register.html',
  styleUrl: './register.scss',
})
export class Register {
  private auth = inject(AuthService);
  private router = inject(Router);
  private fb = inject(FormBuilder);

  loading = signal(false);
  error = signal('');
  programs = signal<AcademicProgram[]>([]);

  form = this.fb.group({
    role: ['student', Validators.required],
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required, Validators.minLength(8)]],
    universityId: [UNIVERSITY_ID, Validators.required],
    fullName: ['', [Validators.required, Validators.minLength(2)]],
    documentNumber: [''],
    phoneNumber: [''],
    academicProgramId: [null as number | null],
    currentSemester: [null as number | null],
  });

  readonly isStudent = toSignal(
    this.form.get('role')!.valueChanges.pipe(map(v => v === 'student')),
    { initialValue: true },
  );

  constructor() {
    this.auth.getPrograms(UNIVERSITY_ID).subscribe(p => this.programs.set(p));
  }

  submit() {
    if (this.form.invalid) return;
    this.loading.set(true);
    this.error.set('');
    const { role, ...req } = this.form.value as any;
    this.auth.register(req, role).subscribe({
      next: () => this.router.navigate(['/agreements']),
      error: (e) => {
        this.error.set(extractErrorMessage(e, 'Error al registrar'));
        this.loading.set(false);
      },
    });
  }
}
