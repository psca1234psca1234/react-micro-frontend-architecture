/// <reference types="vite/client" />
import { createContext, useContext } from 'react';
import type { ReactNode } from 'react';
import type { AuthContextType } from './types';
import { Auth0Strategy } from './providers/Auth0Strategy.tsx';
import { SupabaseStrategy } from './providers/SupabaseStrategy.tsx';

export const AuthContext = createContext<AuthContextType | null>(null);

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const providerType = import.meta.env.VITE_AUTH_PROVIDER || 'auth0';

  if (providerType === 'supabase') {
    return <SupabaseStrategy>{children}</SupabaseStrategy>;
  }

  // Default to Auth0
  return <Auth0Strategy>{children}</Auth0Strategy>;
};
