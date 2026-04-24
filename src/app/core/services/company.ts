import { inject, Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Company, CreateCompanyRequest, UpdateCompanyRequest } from '../models/company.models';
import { environment } from '../../../environments/environment';

const API = `${environment.apiBaseUrl}/api/v1`;

@Injectable({ providedIn: 'root' })
export class CompanyService {
  private http = inject(HttpClient);

  list() {
    return this.http.get<Company[]>(`${API}/companies`);
  }

  create(req: CreateCompanyRequest) {
    return this.http.post<Company>(`${API}/companies`, req);
  }

  /**
   * Updates legal name and representative contact. NIT is **not** part of
   * `UpdateCompanyRequest` — it's immutable by design on the backend.
   */
  update(id: number, req: UpdateCompanyRequest) {
    return this.http.put<Company>(`${API}/companies/${id}`, req);
  }
}
