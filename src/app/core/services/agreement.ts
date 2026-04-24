import { inject, Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import {
  Agreement, AgreementSummary, AgreementVisit,
  CreateAgreementRequest, CreateVisitRequest,
  StudentSummary,
} from '../models/agreement.models';
import { environment } from '../../../environments/environment';

const API = `${environment.apiBaseUrl}/api/v1`;

@Injectable({ providedIn: 'root' })
export class AgreementService {
  private http = inject(HttpClient);

  list() {
    return this.http.get<AgreementSummary[]>(`${API}/agreements`);
  }

  get(id: number) {
    return this.http.get<Agreement>(`${API}/agreements/${id}`);
  }

  create(req: CreateAgreementRequest) {
    return this.http.post<Agreement>(`${API}/agreements`, req);
  }

  submit(id: number) {
    return this.http.post<Agreement>(`${API}/agreements/${id}/submit`, {});
  }

  approve(id: number) {
    return this.http.post<Agreement>(`${API}/agreements/${id}/approve`, {});
  }

  reject(id: number, reason: string) {
    return this.http.post<Agreement>(`${API}/agreements/${id}/reject`, { reason });
  }

  endorse(id: number) {
    return this.http.post<Agreement>(`${API}/agreements/${id}/endorse`, {});
  }

  startEvaluation(id: number) {
    return this.http.post<Agreement>(`${API}/agreements/${id}/start-evaluation`, {});
  }

  getVisits(id: number) {
    return this.http.get<AgreementVisit[]>(`${API}/agreements/${id}/visits`);
  }

  registerVisit(id: number, body: CreateVisitRequest) {
    return this.http.post<AgreementVisit>(`${API}/agreements/${id}/visits`, body);
  }

  submitGrade(id: number, grade: number) {
    return this.http.put<Agreement>(`${API}/agreements/${id}/grade`, { grade });
  }

  /**
   * Downloads the signed convenio PDF from Documenso (proxied by the backend).
   * Distinct from `AgreementDocumentService.download`, which serves uploaded
   * user documents (CV, NIT, etc.).
   */
  downloadSignedPdf(id: number) {
    return this.http.get(`${API}/agreements/${id}/document`, { responseType: 'blob' });
  }

  /**
   * Downloads the "constancia de culminación" — the system-generated PDF that
   * certifies the student completed the practice. Available only once the
   * agreement is in FINISHED status AND the coordination has approved it.
   */
  downloadCertificate(id: number) {
    return this.http.get(`${API}/agreements/${id}/certificate`, { responseType: 'blob' });
  }

  /**
   * Marks the certificate as approved by coordination. Only COORDINATOR/ADMIN
   * can invoke. Until approved, the download endpoint returns 409.
   */
  approveCertificate(id: number) {
    return this.http.post<Agreement>(`${API}/agreements/${id}/approve-certificate`, {});
  }

  getStudents() {
    return this.http.get<StudentSummary[]>(`${API}/students`);
  }
}
