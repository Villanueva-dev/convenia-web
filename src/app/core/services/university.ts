import { inject, Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';

import { University } from '../models/university.models';
import { environment } from '../../../environments/environment';

const API = `${environment.apiBaseUrl}/api/v1`;

/** Read-only directory of universities — used for ADMIN tenant pickers. */
@Injectable({ providedIn: 'root' })
export class UniversityService {
  private readonly http = inject(HttpClient);

  list() {
    return this.http.get<University[]>(`${API}/universities`);
  }
}
