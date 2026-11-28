import { apiRequest, setAuthToken } from './api';

export interface AuthStatusResponse {
  authenticated: boolean;
  email: string | null;
  envManaged: boolean;
  needsSetup: boolean;
  configuredEmailHint?: string;
}

export interface StaffSession {
  token: string;
  email: string;
}

export async function fetchAuthStatus(): Promise<AuthStatusResponse> {
  return apiRequest<AuthStatusResponse>('/api/auth/status');
}

export async function setupFirstStaffAccount(
  email: string,
  password: string
): Promise<StaffSession> {
  const session = await apiRequest<StaffSession>('/api/auth/setup', {
    method: 'POST',
    body: JSON.stringify({ email, password }),
  });
  setAuthToken(session.token);
  return session;
}

export async function loginStaff(
  email: string,
  password: string
): Promise<StaffSession> {
  const session = await apiRequest<StaffSession>('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email, password }),
  });
  setAuthToken(session.token);
  return session;
}

export function logoutStaff(): void {
  setAuthToken(null);
}
