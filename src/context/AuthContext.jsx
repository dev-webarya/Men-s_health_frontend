import React, { createContext, useContext, useState, useEffect, useRef, useCallback } from 'react';

const AuthContext = createContext(null);

const SESSION_KEY = 'mh_session';
const SESSION_DURATION = 30 * 60 * 1000; // 30 minutes
const WARN_BEFORE    = 2  * 60 * 1000;  // show warning 2 min before expiry
const THROTTLE_MS    = 10 * 1000;        // activity check every 10 sec

const MOCK_USERS = {
  patient: { id: 'p1', name: 'Rahul Sharma',  email: 'rahul@example.com',  role: 'patient', phone: '9876543210', verified: true },
  doctor:  { id: 'd1', name: 'Dr. Anil Kumar', email: 'doctor@example.com', role: 'doctor',  specialty: "Men's Health", phone: '9876500000', verified: true },
  admin:   { id: 'a1', name: 'Admin User',      email: 'admin@example.com',  role: 'admin',   phone: '9000000000', verified: true },
};

// ── helpers ──────────────────────────────────────────────────────────────────

function saveSession(user) {
  localStorage.setItem(SESSION_KEY, JSON.stringify({ user, lastActive: Date.now() }));
}

function loadSession() {
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    const { user, lastActive } = JSON.parse(raw);
    if (Date.now() - lastActive > SESSION_DURATION) {
      localStorage.removeItem(SESSION_KEY);
      return null;
    }
    return user;
  } catch {
    localStorage.removeItem(SESSION_KEY);
    return null;
  }
}

function touchSession() {
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    if (!raw) return;
    const data = JSON.parse(raw);
    localStorage.setItem(SESSION_KEY, JSON.stringify({ ...data, lastActive: Date.now() }));
  } catch { /* ignore */ }
}

function clearSession() {
  localStorage.removeItem(SESSION_KEY);
}

// ── provider ─────────────────────────────────────────────────────────────────

export function AuthProvider({ children }) {
  const [user,           setUser]           = useState(() => loadSession());
  const [isLoading,      setIsLoading]      = useState(false);
  const [sessionWarning, setSessionWarning] = useState(false); // shown 2 min before expiry

  const logoutTimer   = useRef(null);
  const warnTimer     = useRef(null);
  const throttleTimer = useRef(null);

  // ── clear all timers ──
  const clearTimers = useCallback(() => {
    if (logoutTimer.current)   { clearTimeout(logoutTimer.current);   logoutTimer.current   = null; }
    if (warnTimer.current)     { clearTimeout(warnTimer.current);     warnTimer.current     = null; }
    if (throttleTimer.current) { clearTimeout(throttleTimer.current); throttleTimer.current = null; }
  }, []);

  // ── logout ──
  const logout = useCallback(() => {
    clearTimers();
    setUser(null);
    setSessionWarning(false);
    clearSession();
  }, [clearTimers]);

  // ── start/reset the 30-min countdown ──
  const scheduleTimers = useCallback(() => {
    clearTimers();
    setSessionWarning(false);

    // warning at 28 min
    warnTimer.current = setTimeout(() => {
      setSessionWarning(true);
    }, SESSION_DURATION - WARN_BEFORE);

    // logout at 30 min
    logoutTimer.current = setTimeout(() => {
      logout();
    }, SESSION_DURATION);
  }, [clearTimers, logout]);

  // ── extend/keep alive (called on user activity, throttled) ──
  const extendSession = useCallback(() => {
    if (!user) return;
    touchSession();
    scheduleTimers();
  }, [user, scheduleTimers]);

  // ── listen to user activity and throttle resets ──
  useEffect(() => {
    if (!user) return;

    const onActivity = () => {
      if (throttleTimer.current) return; // already scheduled
      throttleTimer.current = setTimeout(() => {
        throttleTimer.current = null;
        extendSession();
      }, THROTTLE_MS);
    };

    const events = ['mousemove', 'keydown', 'click', 'scroll', 'touchstart', 'visibilitychange'];
    events.forEach(e => window.addEventListener(e, onActivity, { passive: true }));
    scheduleTimers(); // kick off timers on mount/login

    return () => {
      events.forEach(e => window.removeEventListener(e, onActivity));
      clearTimers();
    };
  }, [user, extendSession, scheduleTimers, clearTimers]);

  // ── cross-tab logout sync ──
  useEffect(() => {
    const onStorage = (e) => {
      if (e.key === SESSION_KEY && !e.newValue) {
        setUser(null);
        setSessionWarning(false);
        clearTimers();
      }
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, [clearTimers]);

  // ── login ──
  const login = async (email, password, role = 'patient') => {
    setIsLoading(true);
    await new Promise(r => setTimeout(r, 500));
    
    // Admin role requires specific credentials
    if (role === 'admin') {
      if (email === 'menshealth@gmail.com' && password === 'Mens@123') {
        const loggedInUser = MOCK_USERS.admin;
        setUser(loggedInUser);
        saveSession(loggedInUser);
        setIsLoading(false);
        return { success: true };
      } else {
        setIsLoading(false);
        return { success: false, message: 'Invalid credentials' };
      }
    }
    
    // For patient and doctor, check if verified
    const loggedInUser = MOCK_USERS[role] || MOCK_USERS.patient;
    
    if (!loggedInUser.verified) {
      setIsLoading(false);
      return { success: false, message: 'Your account is pending admin verification. Please try again later.' };
    }
    
    setUser(loggedInUser);
    saveSession(loggedInUser);
    setIsLoading(false);
    return { success: true };
  };

  const isAuthenticated = !!user;
  const isPatient = user?.role === 'patient';
  const isDoctor  = user?.role === 'doctor';
  const isAdmin   = user?.role === 'admin';

  return (
    <AuthContext.Provider value={{
      user, isLoading, login, logout,
      isAuthenticated, isPatient, isDoctor, isAdmin,
      sessionWarning, extendSession,
    }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}

export default AuthContext;


