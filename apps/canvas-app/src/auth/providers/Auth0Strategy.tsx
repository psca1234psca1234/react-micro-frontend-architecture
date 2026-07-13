/// <reference types="vite/client" />
import { Auth0Provider, useAuth0 } from '@auth0/auth0-react';
import type { ReactNode } from 'react';
import type { AuthContextType, AuthUser } from '../types';
import { AuthContext } from '../AuthProvider';

interface Props {
  children: ReactNode;
}

const Auth0Adapter = ({ children }: Props) => {
  const { isAuthenticated, isLoading, user, loginWithRedirect, logout } = useAuth0();

  const authUser: AuthUser | null = user ? {
    id: user.sub || '',
    name: user.name,
    email: user.email,
    avatar: user.picture,
  } : null;

  const authContextValue: AuthContextType = {
    isAuthenticated,
    isLoading,
    user: authUser,
    login: () => loginWithRedirect(),
    logout: () => logout({ logoutParams: { returnTo: window.location.origin } }),
  };

  return (
    <AuthContext.Provider value={authContextValue}>
      {children}
    </AuthContext.Provider>
  );
};

export const Auth0Strategy = ({ children }: Props) => {
  const domain = import.meta.env.VITE_AUTH0_DOMAIN || '';
  const clientId = import.meta.env.VITE_AUTH0_CLIENT_ID || '';

  if (!domain || !clientId) {
    console.warn("Auth0 domain or client ID is missing in environment variables. Auth will not work until configured.");
  }

  return (
    <Auth0Provider
      domain={domain || 'placeholder.auth0.com'}
      clientId={clientId || 'placeholder_client_id'}
      authorizationParams={{
        redirect_uri: window.location.origin
      }}
    >
      <Auth0Adapter>{children}</Auth0Adapter>
    </Auth0Provider>
  );
};
