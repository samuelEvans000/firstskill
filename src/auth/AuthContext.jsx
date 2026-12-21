import { createContext, use, useEffect, useMemo, useState } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { api } from '../api/index.js';
import { Loading } from '../components/Async.jsx';

const AuthContext = createContext(null);
export const useAuth = () => use(AuthContext);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [ready, setReady] = useState(false);

  // The session cookie can't be read from JavaScript, so ask the backend who is logged in.
  useEffect(() => {
    api.me().then(setUser, () => {}).finally(() => setReady(true));
  }, []);

  const value = useMemo(
    () => ({
      user,
      ready,
      setUser,
      login: async (body) => setUser(await api.login(body)),
      signup: async (body) => setUser(await api.signup(body)),
      logout: async () => {
        await api.logout();
        // A full page load also clears family details held in memory.
        window.location.replace('/login?mode=login');
      },
    }),
    [user, ready],
  );
  return <AuthContext value={value}>{children}</AuthContext>;
}

export function RequireAuth({ children }) {
  const { user, ready } = useAuth();
  const { pathname, search } = useLocation();
  if (!ready) return <Loading />;
  if (!user) return <Navigate to={`/login?mode=login&next=${encodeURIComponent(pathname + search)}`} replace />;
  return children;
}
