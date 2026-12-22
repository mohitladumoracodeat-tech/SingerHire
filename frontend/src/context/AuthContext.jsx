import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  apiRequest,
  clearStoredAuth,
  setStoredToken,
} from '../services/apiClient';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);

  const restoreSession = useCallback(async () => {
    setAuthLoading(true);
    const res = await apiRequest('/auth/session', { method: 'GET' });
    if (res.ok && res.data?.authenticated && res.data?.user) {
      setUser(res.data.user);
      setAuthLoading(false);
      return res.data.user;
    }

    if (res.status === 401 || res.status === 403) {
      clearStoredAuth();
      setUser(null);
      setAuthLoading(false);
      return null;
    }

    if (res.ok && !res.data?.authenticated) {
      setUser(null);
      setAuthLoading(false);
      return null;
    }

    // Transient network / 5xx error: keep singerhire_token and do not force-clear session
    setAuthLoading(false);
    return null;
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    restoreSession();
  }, [restoreSession]);

  const login = async (identifier, password, rememberMe = true) => {
    const res = await apiRequest('/auth/login', {
      method: 'POST',
      body: JSON.stringify({
        identifier: identifier.trim(),
        password,
        rememberMe,
      }),
    });

    if (!res.ok || !res.data?.user) {
      return {
        ok: false,
        error: res.error || 'Login failed.',
        code: res.data?.code || '',
        approvalStatus: res.data?.approvalStatus || '',
        lockedUntil: res.data?.lockedUntil || '',
        remainingSeconds: Number(res.data?.remainingSeconds || 0),
      };
    }

    if (res.data.token) {
      setStoredToken(res.data.token);
    }
    setUser(res.data.user);
    return { ok: true, user: res.data.user };
  };

  const registerUser = async (payload) => {
    const res = await apiRequest('/auth/register/user', {
      method: 'POST',
      body: JSON.stringify({
        name: payload.name.trim(),
        email: payload.email.trim(),
        mobile: payload.mobile.trim(),
        password: payload.password,
        city: payload.city.trim(),
      }),
    });

    if (!res.ok || !res.data?.user) {
      return { ok: false, error: res.error || 'Registration failed.' };
    }

    return { ok: true, user: res.data.user };
  };

  const registerSinger = async (onboardingData) => {
    const res = await apiRequest('/auth/register/singer', {
      method: 'POST',
      body: JSON.stringify({
        fullName: onboardingData.fullName.trim(),
        stageName: onboardingData.stageName.trim(),
        email: onboardingData.email.trim(),
        mobile: onboardingData.mobile.trim(),
        password: onboardingData.password,
        city: onboardingData.city.trim(),
        primaryGenre: onboardingData.primaryGenre,
        additionalGenres: onboardingData.additionalGenres || [],
        languages: onboardingData.languages || [],
        performanceType: onboardingData.performanceType || 'Solo',
        experienceYears: Number(onboardingData.experienceYears || 0) || 0,
        bio: onboardingData.bio || '',
        location: onboardingData.location || '',
        socialLink: onboardingData.socialLink || '',
        eventTypes: onboardingData.eventTypes || [],
        startingPrice: Number(onboardingData.startingPrice || 0) || 0,
        pricingUnit: onboardingData.pricingUnit || 'Per Event',
        serviceDescription: onboardingData.serviceDescription || '',
      }),
    });

    if (!res.ok || !res.data?.user) {
      return { ok: false, error: res.error || 'Singer registration failed.' };
    }

    return { ok: true, user: res.data.user };
  };

  const logout = async () => {
    try {
      await apiRequest('/auth/logout', { method: 'POST' });
    } finally {
      clearStoredAuth({ clearStaleDemoKeys: true });
      setUser(null);
    }
  };

  const getCurrentUser = () => user;

  const updateSessionUser = (updates) => {
    if (!user) return;
    setUser({ ...user, ...updates });
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        authLoading,
        isAuthenticated: Boolean(user),
        login,
        registerUser,
        registerSinger,
        logout,
        restoreSession,
        getCurrentUser,
        updateSessionUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return ctx;
}
