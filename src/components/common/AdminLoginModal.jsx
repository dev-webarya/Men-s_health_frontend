import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';

export default function AdminLoginModal({ isOpen, onClose }) {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  if (!isOpen) return null;

  const handleClose = () => {
    onClose();
    setEmail('');
    setPassword('');
    setError('');
    setShowPass(false);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!email || !password) {
      setError('Please fill in all fields.');
      return;
    }
    setLoading(true);
    setError('');
    const ok = await login(email, password, 'admin');
    setLoading(false);
    if (ok) {
      handleClose();
      navigate('/admin');
    } else {
      setError('Invalid admin credentials. Please check your email and password.');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      {/* Backdrop */}
      <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={handleClose} />

      {/* Modal */}
      <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-sm">
        {/* Header */}
        <div className="flex items-center justify-between px-6 pt-5 pb-4 border-b border-slate-100">
          <div>
            <h2 className="text-base font-bold text-slate-800">Admin Sign In</h2>
            <p className="text-base text-slate-400 mt-0.5">Authorized personnel only</p>
          </div>
          <button
            onClick={handleClose}
            className="w-8 h-8 flex items-center justify-center rounded-full hover:bg-slate-100 text-slate-400 hover:text-slate-600 transition-colors text-base"
          >✕</button>
        </div>

        <div className="px-6 py-5 space-y-4">
         

          {/* Error */}
          {error && (
            <p className="text-base text-red-600 bg-red-50 border border-red-100 px-3 py-2 rounded-lg">{error}</p>
          )}

          {/* Form */}
          <form onSubmit={handleSubmit} className="space-y-3">
            <div>
              <label className="block text-base font-medium text-slate-600 mb-1">Admin Email</label>
              <input
                type="email"
                required
                value={email}
                onChange={e => setEmail(e.target.value)}
                placeholder="admin@email.com"
                className="w-full border border-slate-200 rounded-xl px-3.5 py-2.5 text-base focus:outline-none focus:ring-2 focus:ring-purple-200 focus:border-purple-400"
              />
            </div>
            <div>
              <label className="block text-base font-medium text-slate-600 mb-1">Password</label>
              <div className="relative">
                <input
                  type={showPass ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full border border-slate-200 rounded-xl px-3.5 py-2.5 pr-12 text-base focus:outline-none focus:ring-2 focus:ring-purple-200 focus:border-purple-400"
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
              className="w-full bg-[#00b8a7] hover:bg-[#009c8a] text-white py-2.5 rounded-xl font-semibold text-base transition-colors disabled:opacity-60"
            >
              {loading ? 'Signing in…' : 'Sign '}
            </button>
          </form>
        </div>

        {/* Footer */}
        <div className="px-6 pb-5 text-center">
          <button
            onClick={handleClose}
            className="text-base text-slate-500 hover:text-slate-700 hover:underline"
          >
            Back to user login
          </button>
        </div>
      </div>
    </div>
  );
}
