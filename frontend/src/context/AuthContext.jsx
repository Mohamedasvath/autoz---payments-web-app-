import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import api, {
  clearAuthToken,
  getStoredToken,
  setUnauthorizedHandler,
  storeAuthToken,
} from '../services/api';

const AuthContext = createContext(null);

const DEFAULT_SETTINGS = {
  companyName: 'AUTOZ',
  currencySymbol: '₹',
  dateFormat: 'DD MMM YYYY',
  defaultDailyTarget: 1000,
  supportPhone: '+91 98765 43210',
  supportEmail: 'support@autoz.app',
};

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [settings, setSettings] = useState(DEFAULT_SETTINGS);
  const [loading, setLoading] = useState(true);

  const logout = useCallback(() => {
    clearAuthToken();
    setUser(null);
    api.post('/auth/logout').catch(() => {});
  }, []);

  const bootstrap = useCallback(async () => {
    setLoading(true);
    const token = getStoredToken();
    if (token) {
      try {
        const meRes = await api.get('/auth/me');
        if (meRes.data?.user?.role === 'owner') {
          setUser(meRes.data.user);
          if (meRes.data.settings) {
            setSettings((prev) => ({ ...prev, ...meRes.data.settings }));
          }
        } else {
          clearAuthToken();
          setUser(null);
        }
      } catch {
        clearAuthToken();
        setUser(null);
      }
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    setUnauthorizedHandler(logout);
    bootstrap();
  }, [bootstrap, logout]);

  const login = async ({ identifier, password, rememberMe = false }) => {
    const res = await api.post('/auth/login', { identifier, password, rememberMe });
    storeAuthToken(res.data.token, rememberMe);
    setUser(res.data.user);
    try {
      const meRes = await api.get('/auth/me');
      if (meRes.data?.user) setUser(meRes.data.user);
      if (meRes.data?.settings) setSettings((prev) => ({ ...prev, ...meRes.data.settings }));
    } catch {
      // optional settings fetch
    }
    return res.data.user;
  };

  const registerOwner = async (payload) => {
    const res = await api.post('/auth/register', payload);
    storeAuthToken(res.data.token, true);
    setUser(res.data.user);
    try {
      const meRes = await api.get('/auth/me');
      if (meRes.data?.user) setUser(meRes.data.user);
      if (meRes.data?.settings) setSettings((prev) => ({ ...prev, ...meRes.data.settings }));
    } catch {
      // optional settings fetch
    }
    return res.data.user;
  };

  const refreshProfile = async () => {
    const res = await api.get('/auth/me');
    setUser(res.data.user);
    if (res.data.settings) {
      setSettings((prev) => ({ ...prev, ...res.data.settings }));
    }
    return res.data.user;
  };

  const updateStoredToken = (token) => {
    const persistedInLocal = Boolean(localStorage.getItem('autoz_token'));
    storeAuthToken(token, persistedInLocal);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        settings,
        setSettings,
        loading,
        login,
        registerOwner,
        logout,
        refreshProfile,
        updateStoredToken,
        setUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
