
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';

import type { AuthenticatedUser } from '../types/models';

import {
  friendlyError,
  getAccessToken,
  setAccessToken,
} from '../api/client';

import {
  getCurrentUser,
  getAuthContract,
  login as apiLogin,
  register as apiRegister,
  userFromStoredToken,
} from '../api/auth';

const USER_KEY = 'schpas.user';

type Credentials = Record<string, string | boolean>;

interface AuthContextValue {
  user: AuthenticatedUser | null;
  isAuthenticated: boolean;
  loading: boolean;
  login: (values: Credentials) => Promise<void>;
  register: (values: Credentials) => Promise<void>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

function storedUser(): AuthenticatedUser | null {
  try {
    const raw = sessionStorage.getItem(USER_KEY);

    if (!raw) {
      return userFromStoredToken();
    }

    const value: unknown = JSON.parse(raw);

    return typeof value === 'object' && value !== null
      ? (value as AuthenticatedUser)
      : userFromStoredToken();
  } catch {
    return userFromStoredToken();
  }
}

function saveUser(user: AuthenticatedUser | null): void {
  try {
    if (user) {
      sessionStorage.setItem(USER_KEY, JSON.stringify(user));
    } else {
      sessionStorage.removeItem(USER_KEY);
    }
  } catch {
    // The current session remains usable in memory if storage is disabled.
  }
}

function userFromValues(values: Credentials): AuthenticatedUser | null {
  const emailEntry = Object.entries(values).find(([key]) =>
    /email/i.test(key),
  );

  const nameEntry = Object.entries(values).find(([key]) =>
    /^(name|full_name|first_name|username)$/i.test(key),
  );

  const email =
    typeof emailEntry?.[1] === 'string'
      ? emailEntry[1]
      : undefined;

  const name =
    typeof nameEntry?.[1] === 'string'
      ? nameEntry[1]
      : email;

  return email || name ? { email, name } : null;
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthenticatedUser | null>(null);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [loading, setLoading] = useState(true);

  const logout = useCallback(() => {
    setAccessToken(null);
    saveUser(null);
    setUser(null);
    setIsAuthenticated(false);
  }, []);

  useEffect(() => {
    let active = true;
    let restoreTimer: number | undefined;

    const onUnauthorized = () => logout();

    window.addEventListener('schpas:unauthorized', onUnauthorized);

    const token = getAccessToken();

    if (token) {
      setUser(storedUser());
      setIsAuthenticated(true);
      setLoading(false);

      void getCurrentUser()
        .then((remoteUser) => {
          if (remoteUser && active) {
            setUser(remoteUser);
            saveUser(remoteUser);
          }
        })
        .catch(() => undefined);
    } else {
      setUser(null);
      setIsAuthenticated(false);
      setLoading(true);

      // Bound the loading screen if the backend is unavailable.
      restoreTimer = window.setTimeout(() => {
        if (active) {
          setLoading(false);
        }
      }, 4_000);

      void (async () => {
        try {
          const contract = await getAuthContract();

          if (!contract.currentUser) {
            return;
          }

          const remoteUser = await getCurrentUser();

          if (remoteUser && active) {
            setUser(remoteUser);
            setIsAuthenticated(true);
            saveUser(remoteUser);
          }
        } catch {
          // A missing backend or OpenAPI route leaves the user signed out.
        } finally {
          if (restoreTimer !== undefined) {
            window.clearTimeout(restoreTimer);
          }

          if (active) {
            setLoading(false);
          }
        }
      })();
    }

    return () => {
      active = false;

      if (restoreTimer !== undefined) {
        window.clearTimeout(restoreTimer);
      }

      window.removeEventListener(
        'schpas:unauthorized',
        onUnauthorized,
      );
    };
  }, [logout]);

  const login = useCallback(async (values: Credentials) => {
    const result = await apiLogin(values);

    let resolvedUser =
      result.user ?? userFromStoredToken() ?? userFromValues(values);

    try {
      const remoteUser = await getCurrentUser();

      if (remoteUser) {
        resolvedUser = remoteUser;
      }
    } catch {
      // Login succeeded; loading the profile is optional.
    }

    setUser(resolvedUser);
    saveUser(resolvedUser);
    setIsAuthenticated(true);
  }, []);

  const register = useCallback(async (values: Credentials) => {
    // Create the account only. Registration does not sign the user in.
    // Email verification must happen before the user logs in.
    await apiRegister(values);
  }, []);

  const value = useMemo(
    () => ({
      user,
      isAuthenticated,
      loading,
      login,
      register,
      logout,
    }),
    [user, isAuthenticated, loading, login, register, logout],
  );

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error('useAuth must be used within AuthProvider.');
  }

  return context;
}

export function authErrorMessage(error: unknown): string {
  if (error instanceof Error && !('response' in error)) {
    return error.message;
  }

  // Extract the actual error message returned by FastAPI.
  if (
    typeof error === 'object' &&
    error !== null &&
    'response' in error
  ) {
    const response = (
      error as {
        response?: {
          data?: unknown;
        };
      }
    ).response;

    const data = response?.data;

    if (
      typeof data === 'object' &&
      data !== null &&
      'detail' in data
    ) {
      const detail = (data as { detail?: unknown }).detail;

      if (typeof detail === 'string' && detail.trim()) {
        return detail;
      }
    }
  }

  return friendlyError(
    error,
    'We could not sign you in. Please check your details and try again.',
  );
}
