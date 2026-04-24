export interface Company {
  id: number;
  legalName: string;
  nit: string;
  representativeName: string;
  representativeEmail: string;
}

export interface CreateCompanyRequest {
  legalName: string;
  nit: string;
  representativeName: string;
  representativeEmail: string;
}

/**
 * Update payload for `PUT /api/v1/companies/:id`. NIT is **intentionally
 * excluded** — it's the company's immutable legal identifier. If a company
 * changed its NIT it would be a different legal entity, not an edit.
 */
export interface UpdateCompanyRequest {
  legalName: string;
  representativeName: string;
  representativeEmail: string;
}
