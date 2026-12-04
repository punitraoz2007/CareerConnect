import { createContext, useContext, useState, useEffect, useCallback, type ReactNode } from 'react';
import { api, setAuthToken } from '../services/api';
import type { User, Company, UserRole } from '../types';

interface RegisterPayload {
  name: string;
  email: string;
  password: string;
  role: 'employer' | 'jobseeker';
  phone?: string;
  location?: string;
  companyName?: string;
  industry?: string;
  companyDescription?: string;
  website?: string;
}

interface AuthContextValue {
  user: User | null;
  company: Company | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<User>;
  register: (payload: RegisterPayload) => Promise<User>;
  setupAdmin: (name: string, email: string, password: string) => Promise<User>;
  logout: () => Promise<void>;
  refreshSession: () => Promise<void>;
  setUser: (user: User | null) => void;
  setCompany: (company: Company | null) => void;
  getDashboardPath: (role?: UserRole) => string;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [company, setCompany] = useState<Company | null>(null);
  const [loading, setLoading] = useState(true);

  const refreshSession = useCallback(async () => {
    try {
      const res = await api.get('/auth/me');
      if (res.data?.token) {
        setAuthToken(res.data.token);
      }
      setUser(res.data.user || null);
      setCompany(res.data.company || null);
    } catch {
      setAuthToken(null);
      setUser(null);
      setCompany(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshSession();
  }, [refreshSession]);

  const login = async (email: string, password: string): Promise<User> => {
    const res = await api.post('/auth/login', { email, password });
    setAuthToken(res.data.token);
    setUser(res.data.user);
    setCompany(res.data.company || null);
    return res.data.user;
  };

  const register = async (payload: RegisterPayload): Promise<User> => {
    const res = await api.post('/auth/register', payload);
    setAuthToken(res.data.token);
    setUser(res.data.user);
    setCompany(res.data.company || null);
    return res.data.user;
  };

  const setupAdmin = async (name: string, email: string, password: string): Promise<User> => {
    const res = await api.post('/auth/setup-admin', { name, email, password });
    setAuthToken(res.data.token);
    setUser(res.data.user);
    setCompany(null);
    return res.data.user;
  };

  const logout = async (): Promise<void> => {
    try {
      await api.post('/auth/logout');
    } finally {
      setAuthToken(null);
      setUser(null);
      setCompany(null);
    }
  };

  const getDashboardPath = (role?: UserRole): string => {
    const r = role || user?.role;
    if (r === 'admin') return '/dashboard/admin';
    if (r === 'employer') return '/dashboard/employer';
    return '/dashboard/seeker';
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        company,
        loading,
        login,
        register,
        setupAdmin,
        logout,
        refreshSession,
        setUser,
        setCompany,
        getDashboardPath,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
