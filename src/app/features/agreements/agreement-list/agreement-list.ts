import { Component, inject, signal, computed, ChangeDetectionStrategy, OnInit } from '@angular/core';
import { RouterLink } from '@angular/router';
import { DatePipe } from '@angular/common';
import { MatTableModule } from '@angular/material/table';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatChipsModule } from '@angular/material/chips';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatCardModule } from '@angular/material/card';
import { AgreementService } from '../../../core/services/agreement';
import { AuthService } from '../../../core/services/auth';
import { AgreementStatus, AgreementSummary, AGREEMENT_STATUS_LABELS } from '../../../core/models/agreement.models';

@Component({
  selector: 'app-agreement-list',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    RouterLink, DatePipe, MatTableModule, MatButtonModule,
    MatIconModule, MatChipsModule, MatProgressSpinnerModule, MatCardModule,
  ],
  templateUrl: './agreement-list.html',
  styleUrl: './agreement-list.scss',
})
export class AgreementList implements OnInit {
  private svc = inject(AgreementService);
  private auth = inject(AuthService);

  agreements = signal<AgreementSummary[]>([]);
  loading = signal(true);
  columns = ['studentName', 'companyName', 'status', 'startDate', 'endDate', 'actions'];

  readonly isStudent = computed(() => this.auth.role() === 'STUDENT');

  statusLabel(status: AgreementStatus): string {
    return AGREEMENT_STATUS_LABELS[status];
  }

  ngOnInit() {
    this.svc.list().subscribe({
      next: (data) => { this.agreements.set(data); this.loading.set(false); },
      error: () => this.loading.set(false),
    });
  }
}
