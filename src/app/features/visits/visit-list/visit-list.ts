import { ChangeDetectionStrategy, Component, computed, inject, OnInit, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { HttpErrorResponse } from '@angular/common/http';
import { DatePipe } from '@angular/common';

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
import { MatDatepickerModule } from '@angular/material/datepicker';
import { provideNativeDateAdapter } from '@angular/material/core';

import { AuthService } from '../../../core/services/auth';
import { AgreementService } from '../../../core/services/agreement';
import {
  Agreement, AgreementVisit,
  VisitType, VISIT_TYPE_LABELS,
} from '../../../core/models/agreement.models';

const MIN_REQUIRED_VISITS = 3;

@Component({
  selector: 'app-visit-list',
  imports: [
    ReactiveFormsModule, DatePipe,
    MatButtonModule, MatCardModule, MatFormFieldModule, MatIconModule,
    MatInputModule, MatProgressSpinnerModule, MatSelectModule,
    MatTableModule, MatToolbarModule, MatDatepickerModule,
  ],
  providers: [provideNativeDateAdapter()],
  templateUrl: './visit-list.html',
  styleUrl: './visit-list.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class VisitList implements OnInit {
  private readonly route     = inject(ActivatedRoute);
  private readonly router    = inject(Router);
  private readonly fb        = inject(FormBuilder);
  private readonly snack     = inject(MatSnackBar);
  private readonly agreementService = inject(AgreementService);
  readonly auth = inject(AuthService);

  readonly agreementId = Number(this.route.snapshot.paramMap.get('id'));

  readonly agreement = signal<Agreement | null>(null);
  readonly visits    = signal<AgreementVisit[]>([]);
  readonly loading   = signal(true);
  readonly saving    = signal(false);

  readonly visitCount  = computed(() => this.visits().length);
  readonly canAdvance  = computed(() => this.visitCount() >= MIN_REQUIRED_VISITS);
  readonly missingCount = computed(() => Math.max(0, MIN_REQUIRED_VISITS - this.visitCount()));

  readonly canRegister = computed(() => {
    const a = this.agreement();
    if (!a) return false;
    if (a.status !== 'ACTIVE') return false;
    const myEmail = this.auth.user()?.email;
    return this.auth.role() === 'ACADEMIC_ADVISOR'
        && !!myEmail
        && a.academicAdvisorEmail === myEmail;
  });

  readonly visitTypeOptions: { value: VisitType; label: string }[] = [
    { value: 'IN_PERSON', label: VISIT_TYPE_LABELS.IN_PERSON },
    { value: 'VIRTUAL',   label: VISIT_TYPE_LABELS.VIRTUAL },
  ];

  readonly displayedColumns = ['visitDate', 'visitType', 'observations', 'advisorEmail'];

  readonly form = this.fb.nonNullable.group({
    visitDate:    [<Date | null>null, Validators.required],
    visitType:    <VisitType>'IN_PERSON',
    observations: ['', [Validators.required, Validators.minLength(10), Validators.maxLength(2000)]],
  });

  ngOnInit(): void {
    this.loadAll();
  }

  visitTypeLabel(type: VisitType): string {
    return VISIT_TYPE_LABELS[type];
  }

  goBack(): void {
    this.router.navigate(['/agreements', this.agreementId]);
  }

  submit(): void {
    if (this.form.invalid || this.saving()) return;

    const raw = this.form.getRawValue();
    const visitDate = raw.visitDate;
    if (!visitDate) return;

    this.saving.set(true);
    this.agreementService.registerVisit(this.agreementId, {
      visitDate:    this.toIsoDate(visitDate),
      visitType:    raw.visitType,
      observations: raw.observations.trim(),
    }).subscribe({
      next: () => {
        this.snack.open('Visita registrada', 'OK', { duration: 3000 });
        this.form.reset({ visitDate: null, visitType: 'IN_PERSON', observations: '' });
        this.saving.set(false);
        this.loadVisits();
      },
      error: (err: HttpErrorResponse) => {
        this.saving.set(false);
        const detail = err.error?.detail ?? 'No se pudo registrar la visita';
        this.snack.open(detail, 'OK', { duration: 5000 });
      },
    });
  }

  private loadAll(): void {
    this.loading.set(true);
    this.agreementService.get(this.agreementId).subscribe({
      next: a => {
        this.agreement.set(a);
        this.loadVisits();
      },
      error: (err: HttpErrorResponse) => {
        this.loading.set(false);
        if (err.status === 403) {
          this.snack.open('No tienes acceso a este convenio', 'OK', { duration: 4000 });
          this.router.navigate(['/agreements']);
          return;
        }
        if (err.status === 404) {
          this.snack.open('Convenio no encontrado', 'OK', { duration: 4000 });
          this.router.navigate(['/agreements']);
          return;
        }
        this.snack.open('No se pudo cargar el convenio', 'OK', { duration: 3000 });
      },
    });
  }

  private loadVisits(): void {
    this.agreementService.getVisits(this.agreementId).subscribe({
      next: v => {
        this.visits.set(v);
        this.loading.set(false);
      },
      error: () => {
        this.loading.set(false);
      },
    });
  }

  private toIsoDate(d: Date): string {
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }
}
