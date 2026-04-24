import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import ForgotPasswordModal from './ForgotPasswordModal';
import AdminLoginModal from './AdminLoginModal';

const ROLES = [
  { key: 'patient', label: 'Patient', accent: 'blue', dashboard: '/patient' },
  { key: 'doctor', label: 'Doctor', accent: 'emerald', dashboard: '/doctor' },
];

export default function LoginModal({ isOpen, onClose, onOpenRegister, onSuccess }) {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [role, setRole] = useState('patient');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [forgotOpen, setForgotOpen] = useState(false);
  const [adminModalOpen, setAdminModalOpen] = useState(false);

  // Lock body scroll when modal is open
  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [isOpen]);

  if (!isOpen) return null;

  const isDoctor = role === 'doctor';
  const accentBtn = isDoctor ? 'bg-emerald-600 hover:bg-emerald-700' : 'bg-blue-600 hover:bg-blue-700';
  const accentRing = isDoctor ? 'ring-2 ring-emerald-400 border-emerald-400' : 'ring-2 ring-blue-400 border-blue-400';
  const accentDemo = isDoctor ? 'border-emerald-200 text-emerald-600 hover:bg-emerald-50' : 'border-blue-200 text-blue-600 hover:bg-blue-50';
  const dashboard = ROLES.find(r => r.key === role).dashboard;

  const handleClose = () => {
    onClose();
    setEmail(''); setPassword(''); setError(''); setShowPass(false);
  };
  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!email || !password) { setError('Please fill in all fields.'); return; }
    setLoading(true); setError('');
    const ok = await login(email, password, role);
    setLoading(false);
    if (ok) {
      handleClose();
      if (onSuccess) {
        onSuccess();
      } else {
        navigate(dashboard);
      }
    }
    else setError('Invalid credentials. Try demo login.');
  };

  const handleDemo = async () => {
    setLoading(true); setError('');
    const ok = await login(`${role}@demo.com`, 'demo123', role);
    setLoading(false);
    if (ok) {
      handleClose();
      if (onSuccess) {
        onSuccess();
      } else {
        navigate(dashboard);
      }
    }
  };

  return (
    <>
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      {/* Backdrop */}
      <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={handleClose} />

      {/* Modal */}
      <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-sm">
        {/* Header */}
        <div className="flex items-center justify-between px-6 pt-5 pb-4 border-b border-slate-100">
          <div>
            <h2 className="text-base font-bold text-slate-800">Sign In</h2>
            <p className="text-base text-slate-400 mt-0.5">Access your account</p>
          </div>
          <button
            onClick={handleClose}
            className="w-8 h-8 flex items-center justify-center rounded-full hover:bg-slate-100 text-slate-400 hover:text-slate-600 transition-colors text-base"
          >✕</button>
        </div>

        <div className="px-6 py-5 space-y-4">
          {/* Role toggle */}
          <div className="grid grid-cols-2 gap-2">
            {ROLES.map(r => {
              const sel = role === r.key;
              const ring = r.accent === 'emerald'
                ? 'ring-2 ring-emerald-400 border-emerald-400 text-slate-800'
                : 'ring-2 ring-blue-400 border-blue-400 text-slate-800';
              return (
                <button
                  key={r.key}
                  onClick={() => { setRole(r.key); setError(''); }}
                  className={`py-2.5 rounded-xl border-2 text-base font-semibold transition-all ${
                    sel ? ring : 'border-slate-200 text-slate-500 hover:border-slate-300'
                  }`}
                >
                  {r.label}
                </button>
              );
            })}
          </div>

          {/* Error */}
          {error && (
            <p className="text-base text-red-600 bg-red-50 border border-red-100 px-3 py-2 rounded-lg">{error}</p>
          )}

          {/* Form */}
          <form onSubmit={handleSubmit} className="space-y-3">
            <div>
              <label className="block text-base font-medium text-slate-600 mb-1">Email</label>
              <input
                type="email"
                required
                value={email}
                onChange={e => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full border border-slate-200 rounded-xl px-3.5 py-2.5 text-base focus:outline-none focus:ring-2 focus:ring-blue-200 focus:border-blue-400"
              />
            </div>
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-base font-medium text-slate-600">Password</label>
                <button type="button" onClick={() => setForgotOpen(true)} className="text-base text-blue-500 hover:underline">Forgot?</button>
              </div>
              <div className="relative">
                <input
                  type={showPass ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full border border-slate-200 rounded-xl px-3.5 py-2.5 pr-12 text-base focus:outline-none focus:ring-2 focus:ring-blue-200 focus:border-blue-400"
                />
                <button
                  type="button"
                  onClick={() => setShowPass(s => !s)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-base text-slate-400 hover:text-slate-600"
                >
                  {showPass ? 'Hide' : 'Show'}
                </button>
              </div>
            </div>
            <button
              type="submit"
              disabled={loading}
              className={`w-full text-white py-2.5 rounded-xl font-semibold text-base transition-colors disabled:opacity-60 ${accentBtn}`}
            >
              {loading ? 'Signing in…' : `Sign in as ${role === 'doctor' ? 'Doctor' : 'Patient'}`}
            </button>
          </form>
          <div className="flex items-center gap-2">
            <div className="flex-1 h-px bg-slate-100" />
            <span className="text-base text-slate-400">or</span>
            <div className="flex-1 h-px bg-slate-100" />
          </div>
          <button
            onClick={handleDemo}
            disabled={loading}
            className={`w-full border-2 py-2.5 rounded-xl text-base font-semibold transition-colors disabled:opacity-60 ${accentDemo}`}
          >
            Demo {role === 'doctor' ? 'Doctor' : 'Patient'} Login
          </button>
        </div>
        {/* Footer */}
        <div className="px-6 pb-5 text-center space-y-1.5">
          <p className="text-base text-slate-500">
            New here?{' '}
            <button
              onClick={() => { handleClose(); onOpenRegister?.(); }}
              className="text-blue-600 font-medium hover:underline"
            >
              Create account
            </button>
          </p>
          <p className="text-base text-slate-400">
            Admin?{' '}
            <button
              onClick={() => setAdminModalOpen(true)}
              className="hover:underline text-slate-500"
            >
              Admin login
            </button>
          </p>
        </div>
      </div>
    </div>
    <ForgotPasswordModal isOpen={forgotOpen} onClose={() => setForgotOpen(false)} />
    <AdminLoginModal isOpen={adminModalOpen} onClose={() => setAdminModalOpen(false)} />
  </>
  );
}

