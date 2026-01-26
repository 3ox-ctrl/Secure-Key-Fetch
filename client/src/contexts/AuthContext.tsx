import { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import type { AuthUser, UserRole, Coach } from '@shared/types';

interface AuthContextType {
  user: AuthUser | null;
  isLoading: boolean;
  login: (phone: string, password: string, role: UserRole) => Promise<boolean>;
  logout: () => void;
  coachTheme: Coach | null;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [coachTheme, setCoachTheme] = useState<Coach | null>(null);

  useEffect(() => {
    const stored = localStorage.getItem('iraqfit_user');
    if (stored) {
      try {
        const parsed = JSON.parse(stored);
        setUser(parsed);
        if (parsed.coach) {
          setCoachTheme(parsed.coach);
        }
      } catch {
        localStorage.removeItem('iraqfit_user');
      }
    }
    setIsLoading(false);
  }, []);

  const login = async (phone: string, password: string, role: UserRole): Promise<boolean> => {
    try {
      const response = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone, password, role })
      });

      if (!response.ok) {
        return false;
      }

      const data = await response.json();
      setUser(data.user);
      if (data.user.coach) {
        setCoachTheme(data.user.coach);
      }
      localStorage.setItem('iraqfit_user', JSON.stringify(data.user));
      return true;
    } catch {
      return false;
    }
  };

  const logout = () => {
    setUser(null);
    setCoachTheme(null);
    localStorage.removeItem('iraqfit_user');
  };

  return (
    <AuthContext.Provider value={{ user, isLoading, login, logout, coachTheme }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
