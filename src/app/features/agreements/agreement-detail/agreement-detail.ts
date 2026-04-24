import { Component, inject, signal, computed, ChangeDetectionStrategy, OnInit } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { MatCardModule } from '@angular/material/card';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatChipsModule } from '@angular/material/chips';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatTooltipModule } from '@angular/material/tooltip';
import { FormsModule } from '@angular/forms';
import { DatePipe, DecimalPipe } from '@angular/common';
import { AgreementService } from '../../../core/services/agreement';
import { AgreementDocumentService } from '../../../core/services/agreement-document';
import { AuthService } from '../../../core/services/auth';
import {
  Agreement, AgreementStatus, AGREEMENT_STATUS_LABELS,
  DocumentType, DOCUMENT_CONFIG, AgreementDocument, AgreementVisit,
} from '../../../core/models/agreement.models';
import { extractErrorMessage } from '../../../core/utils/error';

/** Visual tone applied to the status chip, derived from the lifecycle stage. */
type StatusTone = 'neutral' | 'info' | 'active' | 'success' | 'danger';

interface StatusMeta {
  label: string;
  tone:  StatusTone;
}

const STATUS_META: Record<AgreementStatus, StatusMeta> = {
  DRAFT:               { label: AGREEMENT_STATUS_LABELS.DRAFT,               tone: 'neutral' },
  ADMIN_REVIEW:        { label: AGREEMENT_STATUS_LABELS.ADMIN_REVIEW,        tone: 'info'    },
  COORDINATION_REVIEW: { label: AGREEMENT_STATUS_LABELS.COORDINATION_REVIEW, tone: 'info'    },
  PENDING_SIGNATURE:   { label: AGREEMENT_STATUS_LABELS.PENDING_SIGNATURE,   tone: 'info'    },
  ACTIVE:              { label: AGREEMENT_STATUS_LABELS.ACTIVE,              tone: 'active'  },
  EVALUATION:          { label: AGREEMENT_STATUS_LABELS.EVALUATION,          tone: 'active'  },
  FINISHED:            { label: AGREEMENT_STATUS_LABELS.FINISHED,            tone: 'success' },
  REJECTED:            { label: AGREEMENT_STATUS_LABELS.REJECTED,            tone: 'danger'  },
};

/** Ordered pipeline steps shown in the workflow stepper (excludes REJECTED). */
interface WorkflowStep {
  key:   AgreementStatus;
  label: string;
  icon:  string;
}
const WORKFLOW_STEPS: ReadonlyArray<WorkflowStep> = [
  { key: 'DRAFT',               label: 'Borrador',         icon: 'edit_document'  },
  { key: 'ADMIN_REVIEW',        label: 'Revisión admin.',  icon: 'rate_review'    },
  { key: 'COORDINATION_REVIEW', label: 'Revisión coord.',  icon: 'gavel'          },
  { key: 'PENDING_SIGNATURE',   label: 'Pendiente firma',  icon: 'draw'           },
  { key: 'ACTIVE',              label: 'Activo',           icon: 'play_circle'    },
  { key: 'EVALUATION',          label: 'Evaluación',       icon: 'grading'        },
  { key: 'FINISHED',            label: 'Finalizado',       icon: 'verified'       },
];

/** Formal labels for enum fields displayed in the "Condiciones pactadas" card. */
const MODALITY_LABELS: Record<string, string> = {
  PROFESSIONAL:   'Profesional',
  SOCIAL:         'Social',
  RESEARCH:       'Investigación',
  INTERNATIONAL:  'Internacional',
};
const COMPONENT_LABELS: Record<string, string> = {
  ACADEMIC:   'Académico',
  SOCIAL:     'Social',
  MANAGEMENT: 'Gestión',
};
const CONTRACT_LABELS: Record<string, string> = {
  EMPLOYMENT:           'Contrato laboral',
  APPRENTICESHIP:       'Contrato de aprendizaje',
  INTERNSHIP_AGREEMENT: 'Convenio de práctica',
  FRAMEWORK_AGREEMENT:  'Convenio marco',
};

@Component({
  selector: 'app-agreement-detail',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    RouterLink, FormsModule,
    MatCardModule, MatButtonModule, MatIconModule,
    MatChipsModule, MatProgressSpinnerModule, MatProgressBarModule,
    MatFormFieldModule, MatInputModule, MatTooltipModule,
    DecimalPipe, DatePipe,
  ],
  templateUrl: './agreement-detail.html',
  styleUrl: './agreement-detail.scss',
})
export class AgreementDetail implements OnInit {
  private route = inject(ActivatedRoute);
  private svc = inject(AgreementService);
  private documents = inject(AgreementDocumentService);
  readonly auth = inject(AuthService);

  agreement = signal<Agreement | null>(null);
  loading = signal(true);
  actionLoading = signal(false);
  error = signal('');
  rejectionReason = signal('');

  uploadingDoc = signal<DocumentType | null>(null);
  selectedFiles = signal<Partial<Record<DocumentType, File>>>({});
  visits = signal<AgreementVisit[]>([]);
  uploadedDocs = signal<AgreementDocument[]>([]);
  readonly uploadedTypes = computed(() => new Set(this.uploadedDocs().map(d => d.documentType)));
  readonly uploadedDocByType = computed(() => {
    const map = new Map<DocumentType, AgreementDocument>();
    for (const d of this.uploadedDocs()) map.set(d.documentType, d);
    return map;
  });

  gradeValue = signal<number | null>(null);
  submittingGrade = signal(false);

  readonly statusLabels = AGREEMENT_STATUS_LABELS;
  readonly COMPANY_DOCS: DocumentType[] = ['NIT', 'RUT', 'CAMARA_COMERCIO'];
  readonly STUDENT_DOCS: DocumentType[] = ['CV', 'CONTRACT', 'NATIONAL_ID', 'EPS', 'ARL', 'WORK_PLAN'];
  readonly docConfig = DOCUMENT_CONFIG;

  readonly isStudent      = computed(() => this.auth.role() === 'STUDENT');
  readonly isSecretary    = computed(() => this.auth.role() === 'SECRETARY');
  readonly isCoordinator  = computed(() => this.auth.role() === 'COORDINATOR');
  readonly isAdvisor      = computed(() => this.auth.role() === 'ACADEMIC_ADVISOR');
  readonly isCompanyTutor = computed(() => this.auth.role() === 'COMPANY_TUTOR');

  readonly canStartEvaluation = computed(() =>
    ['COORDINATOR', 'ADMIN'].includes(this.auth.role() ?? '') && this.visits().length >= 3
  );

  /** True when the STUDENT owner still needs to upload their CV in DRAFT. */
  readonly needsCvUpload = computed(() => {
    const a = this.agreement();
    return !!a
        && a.status === 'DRAFT'
        && this.isStudent()
        && !this.uploadedTypes().has('CV');
  });

  readonly isCertificateApproved = computed(() => !!this.agreement()?.certificateApprovedAt);

  readonly canApproveCertificate = computed(() => {
    const a = this.agreement();
    if (!a || a.status !== 'FINISHED' || this.isCertificateApproved()) return false;
    return ['COORDINATOR', 'ADMIN'].includes(this.auth.role() ?? '');
  });

  readonly canDownloadCertificate = computed(() => {
    const a = this.agreement();
    return !!a && a.status === 'FINISHED' && this.isCertificateApproved() && !this.isSecretary();
  });

  /**
   * The signed convenio PDF exists on Documenso only once all parties have
   * signed (status moves to ACTIVE via the webhook). Before that the document
   * may already have a `documensoDocumentId` (set on endorsement) but the
   * signatures are still pending, so the download endpoint returns a
   * non-final PDF. Hide the button until it's actually signed.
   */
  readonly canDownloadSignedPdf = computed(() => {
    const a = this.agreement();
    if (!a?.documensoDocumentId) return false;
    return a.status === 'ACTIVE'
        || a.status === 'EVALUATION'
        || a.status === 'FINISHED';
  });

  // ── Presentation helpers (derived signals only — no side effects) ──────────

  readonly statusMeta = computed<StatusMeta | null>(() => {
    const a = this.agreement();
    return a ? STATUS_META[a.status] : null;
  });

  /**
   * Workflow stepper data. Each step is marked done/current/pending relative
   * to the agreement's current status. Rejection is not part of the linear
   * pipeline and is surfaced with a separate banner.
   */
  readonly workflowSteps = computed(() => {
    const current = this.agreement()?.status;
    if (!current || current === 'REJECTED') {
      return WORKFLOW_STEPS.map(s => ({ ...s, state: 'pending' as const }));
    }
    const currentIndex = WORKFLOW_STEPS.findIndex(s => s.key === current);
    return WORKFLOW_STEPS.map((s, i) => ({
      ...s,
      state: i < currentIndex ? 'done' as const
           : i === currentIndex ? 'current' as const
           : 'pending' as const,
    }));
  });

  readonly companyDocsProgress = computed(() => this.progressFor(this.COMPANY_DOCS));
  readonly studentDocsProgress = computed(() => this.progressFor(this.STUDENT_DOCS));

  readonly durationMonths = computed(() => {
    const a = this.agreement();
    if (!a?.startDate || !a?.endDate) return null;
    const start = new Date(a.startDate);
    const end   = new Date(a.endDate);
    const months = (end.getFullYear() - start.getFullYear()) * 12
                 + (end.getMonth() - start.getMonth());
    return months;
  });

  readonly totalHours = computed(() => {
    const a = this.agreement();
    const months = this.durationMonths();
    if (!a?.weeklyHours || months === null) return null;
    // Approx: 1 month = 4.33 weeks.
    return Math.round(months * 4.33 * a.weeklyHours);
  });

  readonly modalityLabel  = computed(() => MODALITY_LABELS[this.agreement()?.practiceModality ?? ''] ?? this.agreement()?.practiceModality ?? '');
  readonly componentLabel = computed(() => COMPONENT_LABELS[this.agreement()?.practiceComponent ?? ''] ?? this.agreement()?.practiceComponent ?? '');
  readonly contractLabel  = computed(() => CONTRACT_LABELS[this.agreement()?.contractType ?? ''] ?? this.agreement()?.contractType ?? '');

  ngOnInit() {
    const id = Number(this.route.snapshot.paramMap.get('id'));
    this.load(id);
  }

  private load(id: number) {
    this.svc.get(id).subscribe({
      next: (a) => {
        this.agreement.set(a);
        this.loading.set(false);
        this.loadDocuments(id);
        if (a.status === 'ACTIVE') {
          this.svc.getVisits(id).subscribe(v => this.visits.set(v));
        }
      },
      error: () => this.loading.set(false),
    });
  }

  private loadDocuments(id: number) {
    this.documents.list(id).subscribe({
      next: docs => this.uploadedDocs.set(docs),
      error: () => this.uploadedDocs.set([]),
    });
  }

  private action(fn: () => any) {
    this.actionLoading.set(true);
    this.error.set('');
    fn().subscribe({
      next: (a: Agreement) => { this.agreement.set(a); this.actionLoading.set(false); },
      error: (e: any) => {
        this.error.set(extractErrorMessage(e, 'No se pudo completar la acción'));
        this.actionLoading.set(false);
      },
    });
  }

  submit()            { this.action(() => this.svc.submit(this.agreement()!.id)); }
  approve()           { this.action(() => this.svc.approve(this.agreement()!.id)); }
  endorse()           { this.action(() => this.svc.endorse(this.agreement()!.id)); }
  startEvaluation()   { this.action(() => this.svc.startEvaluation(this.agreement()!.id)); }
  reject()            { this.action(() => this.svc.reject(this.agreement()!.id, this.rejectionReason())); }
  approveCertificate() {
    this.action(() => this.svc.approveCertificate(this.agreement()!.id));
  }

  isDocUploaded(type: DocumentType): boolean {
    return this.uploadedTypes().has(type);
  }

  uploadedDocument(type: DocumentType): AgreementDocument | undefined {
    return this.uploadedDocByType().get(type);
  }

  canUploadDoc(type: DocumentType): boolean {
    const cfg = DOCUMENT_CONFIG[type];
    const status = this.agreement()?.status;
    const role = this.auth.role();
    return status === cfg.window && role === cfg.actor;
  }

  onFileSelected(type: DocumentType, event: Event) {
    const file = (event.target as HTMLInputElement).files?.[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) { this.error.set('Máximo 5 MB por archivo'); return; }
    this.selectedFiles.update(f => ({ ...f, [type]: file }));
  }

  uploadDoc(type: DocumentType) {
    const file = this.selectedFiles()[type];
    const agreementId = this.agreement()?.id;
    if (!file || agreementId === undefined) return;

    this.uploadingDoc.set(type);
    this.documents.upload(agreementId, type, file).subscribe({
      next: () => {
        this.selectedFiles.update(f => { const n = { ...f }; delete n[type]; return n; });
        this.uploadingDoc.set(null);
        this.loadDocuments(agreementId);
      },
      error: (e) => {
        this.error.set(extractErrorMessage(e, 'Error al subir el documento'));
        this.uploadingDoc.set(null);
      },
    });
  }

  submitGrade() {
    const grade = this.gradeValue();
    if (grade === null) return;
    this.submittingGrade.set(true);
    this.svc.submitGrade(this.agreement()!.id, grade).subscribe({
      next: (a) => { this.agreement.set(a); this.submittingGrade.set(false); },
      error: (e) => {
        this.error.set(extractErrorMessage(e, 'No se pudo registrar la calificación'));
        this.submittingGrade.set(false);
      },
    });
  }

  /** Descarga el PDF firmado del convenio (proxy de Documenso). */
  downloadSignedPdf() {
    const a = this.agreement();
    if (!a) return;
    this.svc.downloadSignedPdf(a.id).subscribe(blob =>
      this.saveBlob(blob, `convenio-${a.id}.pdf`));
  }

  /** Descarga la constancia de culminación (solo disponible en FINISHED). */
  downloadCertificate() {
    const a = this.agreement();
    if (!a) return;
    this.svc.downloadCertificate(a.id).subscribe({
      next: blob => this.saveBlob(blob, `constancia-${a.id}.pdf`),
      error: (e) => this.error.set(extractErrorMessage(e, 'No se pudo descargar la constancia')),
    });
  }

  /** Descarga un documento subido por el estudiante o el tutor (CV, NIT, …). */
  downloadUploadedDoc(type: DocumentType) {
    const a = this.agreement();
    if (!a) return;
    this.documents.download(a.id, type).subscribe(blob =>
      this.saveBlob(blob, `${type.toLowerCase()}-${a.id}.pdf`));
  }

  private saveBlob(blob: Blob, filename: string) {
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    link.click();
    URL.revokeObjectURL(url);
  }

  private progressFor(types: ReadonlyArray<DocumentType>) {
    const uploaded = this.uploadedTypes();
    const done = types.filter(t => uploaded.has(t)).length;
    return {
      uploaded: done,
      total:    types.length,
      percent:  types.length === 0 ? 0 : Math.round((done / types.length) * 100),
      complete: done === types.length,
    };
  }
}
