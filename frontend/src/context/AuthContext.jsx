import { createContext, useContext, useState } from 'react';
import {
  AUTH_KEYS,
  getStoredSession,
  getStoredUsers,
  saveStoredUser,
  setStoredSession,
} from '../utils/auth';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(getStoredSession);

  const login = (identifier, password) => {
    const users = getStoredUsers();
    const normalized = identifier.trim().toLowerCase();
    const found = users.find(
      (u) =>
        (u.email.toLowerCase() === normalized || u.mobile === normalized) &&
        u.password === password
    );

    if (!found) {
      return { ok: false, error: 'Invalid email/mobile or password.' };
    }

    const sessionUser = {
      id: found.id,
      name: found.name,
      email: found.email,
      mobile: found.mobile,
      role: found.role,
      city: found.city,
      status: found.status || 'Approved',
    };
    setStoredSession(sessionUser);
    setUser(sessionUser);
    return { ok: true, user: sessionUser };
  };

  const registerUser = (payload) => {
    const users = getStoredUsers();
    const exists = users.some(
      (u) => u.email.toLowerCase() === payload.email.trim().toLowerCase()
    );
    if (exists) {
      return { ok: false, error: 'An account with this email already exists.' };
    }

    const newUser = {
      id: `u-${Date.now()}`,
      name: payload.name.trim(),
      email: payload.email.trim(),
      mobile: payload.mobile.trim(),
      password: payload.password,
      role: 'user',
      city: payload.city.trim(),
    };
    saveStoredUser(newUser);

    const sessionUser = {
      id: newUser.id,
      name: newUser.name,
      email: newUser.email,
      mobile: newUser.mobile,
      role: 'user',
      city: newUser.city,
    };
    setStoredSession(sessionUser);
    setUser(sessionUser);
    return { ok: true, user: sessionUser };
  };

  const registerSinger = (onboardingData) => {
    const users = getStoredUsers();
    const exists = users.some(
      (u) => u.email.toLowerCase() === onboardingData.email.trim().toLowerCase()
    );
    if (exists) {
      return { ok: false, error: 'An account with this email already exists.' };
    }

    const newSinger = {
      id: `s-${Date.now()}`,
      name: onboardingData.fullName.trim(),
      stageName: onboardingData.stageName.trim(),
      email: onboardingData.email.trim(),
      mobile: onboardingData.mobile.trim(),
      password: onboardingData.password,
      role: 'singer',
      city: onboardingData.city.trim(),
      status: 'Pending Review',
    };
    saveStoredUser(newSinger);

    try {
      localStorage.setItem(
        AUTH_KEYS.SINGER_PROFILE,
        JSON.stringify({ ...onboardingData, status: 'Pending Review' })
      );
    } catch {
      // ignore storage errors
    }

    const sessionUser = {
      id: newSinger.id,
      name: newSinger.stageName || newSinger.name,
      email: newSinger.email,
      mobile: newSinger.mobile,
      role: 'singer',
      city: newSinger.city,
      status: 'Pending Review',
    };
    setStoredSession(sessionUser);
    setUser(sessionUser);
    return { ok: true, user: sessionUser };
  };

  const logout = () => {
    setStoredSession(null);
    setUser(null);
  };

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
        isAuthenticated: Boolean(user),
        login,
        registerUser,
        registerSinger,
        logout,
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
