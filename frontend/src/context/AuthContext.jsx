import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { apiRequest } from '../services/apiClient';
import {
  clearAuthStorage,
  getStoredSession,
  getStoredToken,
  setStoredSession,
  setStoredToken,
} from '../utils/auth';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(getStoredSession);
  const [authLoading, setAuthLoading] = useState(() => Boolean(getStoredToken()));

  const restoreSession = useCallback(async () => {
    const token = getStoredToken();
    if (!token) {
      clearAuthStorage();
      setUser(null);
      setAuthLoading(false);
      return null;
    }

    setAuthLoading(true);
    const res = await apiRequest('/auth/me', { method: 'GET' });
    if (res.ok && res.data?.user) {
      setStoredSession(res.data.user);
      setUser(res.data.user);
      setAuthLoading(false);
      return res.data.user;
    }

    if (res.status === 401 || res.status === 403) {
      clearAuthStorage();
      setUser(null);
    }
    setAuthLoading(false);
    return null;
  }, []);

  useEffect(() => {
    if (getStoredToken()) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      restoreSession();
    }
  }, [restoreSession]);

  const login = async (identifier, password) => {
    const res = await apiRequest('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ identifier: identifier.trim(), password }),
    });

    if (!res.ok || !res.data?.token || !res.data?.user) {
      return { ok: false, error: res.error || 'Login failed.' };
    }

    setStoredToken(res.data.token);
    setStoredSession(res.data.user);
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

    if (!res.ok || !res.data?.token || !res.data?.user) {
      return { ok: false, error: res.error || 'Registration failed.' };
    }

    setStoredToken(res.data.token);
    setStoredSession(res.data.user);
    setUser(res.data.user);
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

    if (!res.ok || !res.data?.token || !res.data?.user) {
      return { ok: false, error: res.error || 'Singer registration failed.' };
    }

    setStoredToken(res.data.token);
    setStoredSession(res.data.user);
    setUser(res.data.user);
    return { ok: true, user: res.data.user };
  };

  const logout = async () => {
    if (getStoredToken()) {
      await apiRequest('/auth/logout', { method: 'POST' });
    }
    clearAuthStorage();
    setUser(null);
  };

  const getCurrentUser = () => user;

  const updateSessionUser = (updates) => {
    if (!user) return;
    const next = { ...user, ...updates };
    setStoredSession(next);
    setUser(next);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        authLoading,
        isAuthenticated: Boolean(user && getStoredToken()),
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
