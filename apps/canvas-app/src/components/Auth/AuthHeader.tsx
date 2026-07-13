import { useAuth } from '../../auth/AuthProvider';

export const AuthHeader = () => {
  const { isAuthenticated, isLoading, user, login, logout } = useAuth();

  if (isLoading) {
    return <div style={{ fontSize: '0.8rem', opacity: 0.7 }}>Loading identity...</div>;
  }

  return (
    <div className="auth-header" style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
      {isAuthenticated && user ? (
        <>
          {user.avatar && (
            <img 
              src={user.avatar} 
              alt="Avatar" 
              style={{ width: 32, height: 32, borderRadius: '50%', objectFit: 'cover' }} 
            />
          )}
          <span style={{ fontSize: '0.9rem', fontWeight: 500 }}>{user.name || user.email}</span>
          <button 
            onClick={logout}
            style={{ padding: '4px 12px', cursor: 'pointer', borderRadius: '4px', border: '1px solid #ccc' }}
          >
            Log Out
          </button>
        </>
      ) : (
        <button 
          onClick={login}
          style={{ padding: '4px 16px', cursor: 'pointer', borderRadius: '4px', border: 'none', background: '#3b82f6', color: 'white' }}
        >
          Log In
        </button>
      )}
    </div>
  );
};
