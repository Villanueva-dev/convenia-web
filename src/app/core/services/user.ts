import { inject, Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';

import { AllowedRole, CreateUserRequest, UserSummary } from '../models/user.models';
import { environment } from '../../../environments/environment';

const API = `${environment.apiBaseUrl}/api/v1`;

/**
 * User management operations (list by role, create managed accounts).
 *
 * <p>Separated from {@code AgreementService} because users are their own
 * resource in the backend. Keeps {@code AgreementService} focused on the
 * agreement lifecycle and prevents either one from growing unbounded.</p>
 */
@Injectable({ providedIn: 'root' })
export class UserService {
  private readonly http = inject(HttpClient);

  /** Lists users of the caller's tenant filtered by role. */
  listByRole(role: AllowedRole | string) {
    return this.http.get<UserSummary[]>(`${API}/users?role=${role}`);
  }

  /**
   * Creates a managed user (ACADEMIC_ADVISOR, COMPANY_TUTOR, SECRETARY, COORDINATOR).
   * Backend enforces: only ADMIN can create COORDINATOR; COORDINATOR can create
   * the other three within their own tenant.
   */
  create(req: CreateUserRequest) {
    return this.http.post<UserSummary>(`${API}/users`, req);
  }
}
