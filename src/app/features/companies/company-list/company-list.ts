import { ChangeDetectionStrategy, Component, computed, inject, OnInit, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { HttpErrorResponse } from '@angular/common/http';

import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatTableModule } from '@angular/material/table';
import { MatTooltipModule } from '@angular/material/tooltip';

import { CompanyService } from '../../../core/services/company';
import {
  Company, CreateCompanyRequest, UpdateCompanyRequest,
} from '../../../core/models/company.models';
import { extractErrorMessage } from '../../../core/utils/error';

@Component({
  selector: 'app-company-list',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    ReactiveFormsModule,
    MatButtonModule, MatCardModule, MatFormFieldModule, MatIconModule,
    MatInputModule, MatProgressSpinnerModule, MatTableModule, MatTooltipModule,
  ],
  templateUrl: './company-list.html',
  styleUrl: './company-list.scss',
})
export class CompanyList implements OnInit {
  private readonly svc = inject(CompanyService);
  private readonly fb = inject(FormBuilder);

  readonly companies = signal<Company[]>([]);
  readonly loading   = signal(true);
  readonly showForm  = signal(false);
  readonly saving    = signal(false);
  readonly error     = signal('');
  /** When non-null, the form is editing this company; when null, it's creating. */
  readonly editingId = signal<number | null>(null);

  readonly isEditing = computed(() => this.editingId() !== null);
  readonly formTitle = computed(() =>
    this.isEditing() ? 'Editar empresa' : 'Registrar empresa',
  );

  readonly columns = ['legalName', 'nit', 'representativeName', 'representativeEmail', 'actions'];

  readonly form = this.fb.nonNullable.group({
    legalName:           ['', [Validators.required, Validators.minLength(2)]],
    nit:                 ['', Validators.required],
    representativeName:  ['', Validators.required],
    representativeEmail: ['', [Validators.required, Validators.email]],
  });

  ngOnInit(): void { this.load(); }

  startCreate(): void {
    this.editingId.set(null);
    this.form.reset();
    this.form.controls.nit.enable();
    this.showForm.set(true);
    this.error.set('');
  }

  startEdit(c: Company): void {
    this.editingId.set(c.id);
    this.form.setValue({
      legalName:           c.legalName,
      nit:                 c.nit,
      representativeName:  c.representativeName,
      representativeEmail: c.representativeEmail,
    });
    // NIT is immutable on the backend — disable the control so Angular
    // omits it from `getRawValue()` and the user can see the value is locked.
    this.form.controls.nit.disable();
    this.showForm.set(true);
    this.error.set('');
  }

  cancel(): void {
    this.showForm.set(false);
    this.editingId.set(null);
    this.form.reset();
    this.form.controls.nit.enable();
    this.error.set('');
  }

  save(): void {
    if (this.form.invalid || this.saving()) return;
    this.saving.set(true);
    this.error.set('');

    const editingId = this.editingId();
    const obs = editingId === null
      ? this.svc.create(this.form.getRawValue() as CreateCompanyRequest)
      : this.svc.update(editingId, this.buildUpdatePayload());

    obs.subscribe({
      next: c => {
        this.companies.update(list => editingId === null
          ? [...list, c]
          : list.map(x => x.id === c.id ? c : x),
        );
        this.cancel();
        this.saving.set(false);
      },
      error: (e: HttpErrorResponse) => {
        this.error.set(extractErrorMessage(e, 'No se pudo guardar la empresa'));
        this.saving.set(false);
      },
    });
  }

  private buildUpdatePayload(): UpdateCompanyRequest {
    const raw = this.form.getRawValue();
    return {
      legalName:           raw.legalName.trim(),
      representativeName:  raw.representativeName.trim(),
      representativeEmail: raw.representativeEmail.trim().toLowerCase(),
    };
  }

  private load(): void {
    this.svc.list().subscribe({
      next: c => { this.companies.set(c); this.loading.set(false); },
      error: () => this.loading.set(false),
    });
  }
}
