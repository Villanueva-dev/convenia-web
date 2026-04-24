export interface LoginRequest {
  email: string;
  password: string;
}

export interface RegisterRequest {
  email: string;
  password: string;
  universityId: number;
  fullName?: string;
  documentNumber?: string;
  phoneNumber?: string;
  academicProgramId?: number;
  currentSemester?: number;
}

export interface AuthResponse {
  token: string;
  type: string;
  email: string;
  role: string;
  universityId: number;
}

export interface AcademicProgram {
  id: number;
  name: string;
}
