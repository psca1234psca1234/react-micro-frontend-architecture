/// <reference types="vite/client" />
import { useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import { createClient } from '@supabase/supabase-js';
import type { User } from '@supabase/supabase-js';
import type { AuthContextType, AuthUser } from '../types';
import { AuthContext } from '../AuthProvider';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL || 'https://placeholder.supabase.co';
const supabaseKey = import.meta.env.VITE_SUPABASE_ANON_KEY || 'placeholder_key';

export const supabase = createClient(supabaseUrl, supabaseKey);

interface Props {
  children: ReactNode;
}

export const SupabaseStrategy = ({ children }: Props) => {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setUser(session?.user ?? null);
      setIsLoading(false);
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);
      setIsLoading(false);
    });

    return () => subscription.unsubscribe();
  }, []);

  const authUser: AuthUser | null = user ? {
    id: user.id,
    name: user.user_metadata?.full_name || user.email?.split('@')[0],
    email: user.email,
    avatar: user.user_metadata?.avatar_url,
  } : null;

  const authContextValue: AuthContextType = {
    isAuthenticated: !!user,
    isLoading,
    user: authUser,
    login: () => {
      supabase.auth.signInWithOAuth({ provider: 'github' });
    },
    logout: () => supabase.auth.signOut(),
  };

  return (
    <AuthContext.Provider value={authContextValue}>
      {children}
    </AuthContext.Provider>
  );
};
