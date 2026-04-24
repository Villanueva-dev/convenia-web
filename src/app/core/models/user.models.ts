/**
 * Role the user management endpoint accepts when creating managed accounts.
 * Matches the backend enum `AllowedRole`. Business rule: only ADMIN may
 * create `COORDINATOR` accounts (enforced server-side with 403).
 */
export type AllowedRole =
  | 'ACADEMIC_ADVISOR'
  | 'COMPANY_TUTOR'
  | 'SECRETARY'
  | 'COORDINATOR';

export const ROLE_LABELS: Record<AllowedRole, string> = {
  ACADEMIC_ADVISOR: 'Asesor académico',
  COMPANY_TUTOR:    'Tutor de empresa',
  SECRETARY:        'Secretaría',
  COORDINATOR:      'Coordinación',
};

/** Shape returned by the backend's `UserSummaryResponse`. */
export interface UserSummary {
  id: number;
  fullName: string;
  email: string;
  role: string;
}

/** Payload for `POST /api/v1/users`. */
export interface CreateUserRequest {
  fullName: string;
  email: string;
  password: string;
  universityId: number;
  role: AllowedRole;
}
