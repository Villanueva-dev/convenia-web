export type AgreementStatus =
  | 'DRAFT' | 'ADMIN_REVIEW' | 'COORDINATION_REVIEW'
  | 'PENDING_SIGNATURE' | 'ACTIVE' | 'EVALUATION' | 'FINISHED' | 'REJECTED';

export const AGREEMENT_STATUS_LABELS: Record<AgreementStatus, string> = {
  DRAFT: 'Borrador',
  ADMIN_REVIEW: 'Revisión secretaría',
  COORDINATION_REVIEW: 'Revisión coordinación',
  PENDING_SIGNATURE: 'Pendiente firma',
  ACTIVE: 'Activo',
  EVALUATION: 'En evaluación',
  FINISHED: 'Finalizado',
  REJECTED: 'Rechazado',
};

export interface AgreementSummary {
  id: number;
  studentName: string;
  companyName: string;
  status: AgreementStatus;
  startDate: string;
  endDate: string;
  createdAt: string;
}

export interface Agreement {
  id: number;
  universityId: number;
  studentId: number;
  studentName: string;
  companyId: number;
  companyName: string;
  academicAdvisorId: number | null;
  academicAdvisorEmail: string | null;
  companyRepId: number | null;
  companyRepEmail: string | null;
  practiceModality: string;
  practiceComponent: string;
  contractType: string;
  startDate: string;
  endDate: string;
  weeklyHours: number;
  monthlyStipend: number;
  status: AgreementStatus;
  rejectionReason: string | null;
  documensoDocumentId: string | null;
  pdfCloudUrl: string | null;
  advisorGrade: number | null;
  companyGrade: number | null;
  finalGrade: number | null;
  certificateApprovedAt: string | null;
  certificateApprovedBy: number | null;
  createdAt: string;
  updatedAt: string;
}

export interface CreateAgreementRequest {
  studentId: number;
  companyId: number;
  academicAdvisorId: number;
  companyRepId: number;
  practiceModality: string;
  practiceComponent: string;
  contractType: string;
  startDate: string;
  endDate: string;
  weeklyHours: number;
  monthlyStipend: number;
}

export interface StudentSummary {
  id: number;
  fullName: string;
  documentNumber: string;
  email: string;
  academicProgram: string;
  currentSemester: number;
}

// `UserSummary` moved to `user.models.ts` (domain-owned). Import from there.

export type DocumentType =
  | 'CV' | 'CONTRACT' | 'NATIONAL_ID' | 'EPS' | 'ARL' | 'WORK_PLAN'
  | 'NIT' | 'RUT' | 'CAMARA_COMERCIO';

export interface DocumentTypeConfig {
  label: string;
  actor: 'STUDENT' | 'COMPANY_TUTOR';
  window: AgreementStatus;
}

export const DOCUMENT_CONFIG: Record<DocumentType, DocumentTypeConfig> = {
  CV:              { label: 'Hoja de vida',        actor: 'STUDENT',       window: 'DRAFT' },
  CONTRACT:        { label: 'Contrato',             actor: 'STUDENT',       window: 'PENDING_SIGNATURE' },
  NATIONAL_ID:     { label: 'Cédula de ciudadanía', actor: 'STUDENT',       window: 'PENDING_SIGNATURE' },
  EPS:             { label: 'EPS',                  actor: 'STUDENT',       window: 'PENDING_SIGNATURE' },
  ARL:             { label: 'ARL',                  actor: 'STUDENT',       window: 'PENDING_SIGNATURE' },
  WORK_PLAN:       { label: 'Plan de trabajo',      actor: 'STUDENT',       window: 'PENDING_SIGNATURE' },
  NIT:             { label: 'NIT empresa',          actor: 'COMPANY_TUTOR', window: 'DRAFT' },
  RUT:             { label: 'RUT empresa',          actor: 'COMPANY_TUTOR', window: 'DRAFT' },
  CAMARA_COMERCIO: { label: 'Cámara de Comercio',   actor: 'COMPANY_TUTOR', window: 'DRAFT' },
};

/**
 * Metadata of a file uploaded against an agreement. Returned by the
 * `GET /agreements/:id/documents` endpoint. Note there is NO `fileKey` —
 * the backend intentionally hides the R2 object key; the bytes are served
 * by the typed endpoint `GET /agreements/:id/documents/{type}`.
 */
export interface AgreementDocument {
  id: number;
  documentType: DocumentType;
  contentType: string | null;
  originalName: string | null;
  fileSizeBytes: number | null;
  uploadedById: number | null;
  uploadedAt: string;
}

export type VisitType = 'IN_PERSON' | 'VIRTUAL';

export const VISIT_TYPE_LABELS: Record<VisitType, string> = {
  IN_PERSON: 'Presencial',
  VIRTUAL: 'Virtual',
};

export interface AgreementVisit {
  id: number;
  advisorEmail: string;
  visitDate: string;
  visitType: VisitType;
  observations: string;
  createdAt?: string;
}

export interface CreateVisitRequest {
  visitDate: string;
  visitType: VisitType;
  observations: string;
}
