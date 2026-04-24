import { Component, inject, signal, ChangeDetectionStrategy, OnInit, computed } from '@angular/core';
import { ReactiveFormsModule, FormBuilder, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { MatSelectModule } from '@angular/material/select';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MatNativeDateModule } from '@angular/material/core';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatIconModule } from '@angular/material/icon';
import { AgreementService } from '../../../core/services/agreement';
import { CompanyService } from '../../../core/services/company';
import { UserService } from '../../../core/services/user';
import { StudentSummary } from '../../../core/models/agreement.models';
import { UserSummary } from '../../../core/models/user.models';
import { Company } from '../../../core/models/company.models';

@Component({
  selector: 'app-agreement-create',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    ReactiveFormsModule, RouterLink,
    MatCardModule, MatFormFieldModule, MatInputModule,
    MatButtonModule, MatSelectModule, MatDatepickerModule,
    MatNativeDateModule, MatProgressSpinnerModule, MatIconModule,
  ],
  templateUrl: './agreement-create.html',
  styleUrl: './agreement-create.scss',
})
export class AgreementCreate implements OnInit {
  private svc = inject(AgreementService);
  private companySvc = inject(CompanyService);
  private userSvc = inject(UserService);
  private router = inject(Router);
  private fb = inject(FormBuilder);

  students = signal<StudentSummary[]>([]);
  companies = signal<Company[]>([]);
  advisors = signal<UserSummary[]>([]);
  reps = signal<UserSummary[]>([]);
  loading = signal(false);
  error = signal('');
  loadError = signal('');

  form = this.fb.group({
    studentId:         [null as number | null, Validators.required],
    companyId:         [null as number | null, Validators.required],
    academicAdvisorId: [null as number | null, Validators.required],
    companyRepId:      [null as number | null, Validators.required],
    practiceModality:  ['PROFESSIONAL', Validators.required],
    practiceComponent: ['ACADEMIC', Validators.required],
    contractType:      ['EMPLOYMENT', Validators.required],
    startDate:         [null as Date | null, Validators.required],
    endDate:           [null as Date | null, Validators.required],
    weeklyHours:       [40, [Validators.required, Validators.min(20), Validators.max(48)]],
    monthlyStipend:    [1500000, Validators.required],
  });

  private pending = signal(4);
  readonly loadingData = computed(() => this.pending() > 0);

  ngOnInit() {
    const done = () => this.pending.update(n => n - 1);
    const fail = (label: string) => (e: any) => {
      this.loadError.set(`Error cargando ${label}: ${e.status} ${e.error?.detail ?? e.message ?? ''}`);
      done();
    };

    this.svc.getStudents().subscribe({ next: s => { this.students.set(s); done(); }, error: fail('estudiantes') });
    this.companySvc.list().subscribe({ next: c => { this.companies.set(c); done(); }, error: fail('empresas') });
    this.userSvc.listByRole('ACADEMIC_ADVISOR').subscribe({ next: u => { this.advisors.set(u); done(); }, error: fail('asesores') });
    this.userSvc.listByRole('COMPANY_TUTOR').subscribe({ next: u => { this.reps.set(u); done(); }, error: fail('tutores') });
  }

  submit() {
    if (this.form.invalid) return;
    this.loading.set(true);
    this.error.set('');
    const v = this.form.value;
    const req = {
      ...v,
      startDate: (v.startDate as Date).toISOString().split('T')[0],
      endDate:   (v.endDate as Date).toISOString().split('T')[0],
    };
    this.svc.create(req as any).subscribe({
      next: (a) => this.router.navigate(['/agreements', a.id]),
      error: (e) => { this.error.set(e.error?.detail ?? 'Error al crear'); this.loading.set(false); },
    });
  }
}
