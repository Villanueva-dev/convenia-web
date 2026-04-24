import { inject, Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';

import { AgreementDocument, DocumentType } from '../models/agreement.models';
import { environment } from '../../../environments/environment';

const API = `${environment.apiBaseUrl}/api/v1`;

/**
 * Handles uploaded documents of an agreement (CV, NIT, ARL, …).
 *
 * <p>Separated from {@code AgreementService} because documents are their own
 * resource in the backend (table + entity + REST sub-resource). Keeping it
 * apart makes {@code AgreementService} focused on the agreement lifecycle
 * and prevents either one from growing unbounded.</p>
 */
@Injectable({ providedIn: 'root' })
export class AgreementDocumentService {
  private readonly http = inject(HttpClient);

  /** Lists metadata of every document uploaded for the agreement. */
  list(agreementId: number) {
    return this.http.get<AgreementDocument[]>(`${API}/agreements/${agreementId}/documents`);
  }

  /**
   * Uploads a file under a given document type. Re-uploading replaces the
   * previous file (backend performs UPSERT + deletes the prior R2 object).
   */
  upload(agreementId: number, type: DocumentType, file: File) {
    const form = new FormData();
    form.append('file', file);
    return this.http.post<AgreementDocument>(
      `${API}/agreements/${agreementId}/documents/${type}`, form,
    );
  }

  /** Downloads the raw bytes of a specific document type. */
  download(agreementId: number, type: DocumentType) {
    return this.http.get(`${API}/agreements/${agreementId}/documents/${type}`, {
      responseType: 'blob',
    });
  }
}
