export interface AuthUser {
  id: string;
  name?: string | undefined;
  email?: string | undefined;
  avatar?: string | undefined;
}

export interface AuthContextType {
  isAuthenticated: boolean;
  isLoading: boolean;
  user: AuthUser | null;
  login: () => void;
  logout: () => void;
}
