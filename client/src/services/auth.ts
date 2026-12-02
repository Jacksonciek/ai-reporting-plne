// Demo auth: local accounts only, no passwords and no server.
// The original app called POST /api/auth/login and /api/auth/register.
import { rawStorage } from '@/lib/demoStore';

const TOKEN_KEY = 'ai-reporting-token';
const USER_KEY = 'ai-reporting-user';

export const DEMO_USERNAME = 'Jacksonciek';

export interface AuthUser {
  id: number;
  username: string;
}

export interface LoginResult {
  token: string;
  user: AuthUser;
  message?: string;
}

/** Stable numeric id per username so each demo account keeps its own chat rooms. */
export const demoUserId = (username: string) => {
  let hash = 0;
  for (const char of username.toLowerCase()) {
    hash = (hash * 31 + char.charCodeAt(0)) >>> 0;
  }
  return (hash % 900000) + 1000;
};

const saveSession = (token: string, user: AuthUser) => {
  rawStorage.set(TOKEN_KEY, token);
  rawStorage.set(USER_KEY, JSON.stringify(user));
};

const getStoredUser = (): AuthUser | null => {
  const raw = rawStorage.get(USER_KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as AuthUser;
  } catch {
    return null;
  }
};

const startDemoSession = (username: string, message: string): LoginResult => {
  const name = username.trim() || DEMO_USERNAME;
  const user: AuthUser = { id: demoUserId(name), username: name };
  const token = `demo-session-${user.id}`;
  saveSession(token, user);
  return { token, user, message };
};

export const authService = {
  // Password is intentionally ignored: the demo has no real accounts.
  async login(username: string, _password?: string): Promise<LoginResult> {
    return startDemoSession(username, 'Signed in to the demo account. Redirecting to dashboard.');
  },

  logout() {
    rawStorage.remove(TOKEN_KEY);
    rawStorage.remove(USER_KEY);
  },

  async register(username: string, _password?: string): Promise<LoginResult> {
    return startDemoSession(username, 'Demo account ready. Redirecting to dashboard...');
  },

  getToken(): string | null {
    return rawStorage.get(TOKEN_KEY);
  },

  getUser(): AuthUser | null {
    return getStoredUser();
  },

  isAuthenticated(): boolean {
    return Boolean(rawStorage.get(TOKEN_KEY));
  },
};
