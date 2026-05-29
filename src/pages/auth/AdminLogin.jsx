import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';

export default function AdminLogin() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async e => {
    e.preventDefault();
    setLoading(true);
    setError('');
    const result = await login(email, password, 'admin');
    setLoading(false);
    if (result?.success) {
      navigate('/admin');
    } else {
      setError(result?.message || 'Invalid admin credentials. Please check your email and password.');
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-50 to-slate-100 flex items-center justify-center px-4">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <Link to="/" className="text-xl font-extrabold text-purple-600">MensHealth<span className="text-slate-800">Care</span></Link>
          <p className="text-slate-500 text-base mt-1">Admin Control Panel</p>
        </div>
        <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-8">
          <div className="mb-6">
            
            <h1 className="text-base font-bold text-slate-800">Admin Sign In</h1>
            <p className="text-base text-slate-500 mt-1">Authorized personnel only</p>
          </div>
          {error && <div className="mb-4 text-base text-red-600 bg-red-50 px-4 py-3 rounded-xl">{error}</div>}
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-base font-medium text-slate-700 mb-1">Admin Email</label>
              <input
                type="email"
                required
                value={email}
                onChange={e => setEmail(e.target.value)}
                className="w-full border border-slate-200 rounded-xl px-4 py-2.5 text-base focus:outline-none focus:ring-2 focus:ring-purple-200"
                placeholder="admin@email.com"
              />
            </div>
            <div>
              <label className="block text-base font-medium text-slate-700 mb-1">Password</label>
              <input
                type="password"
                required
                value={password}
                onChange={e => setPassword(e.target.value)}
                className="w-full border border-slate-200 rounded-xl px-4 py-2.5 text-base focus:outline-none focus:ring-2 focus:ring-purple-200"
                placeholder="••••••••"
              />
            </div>
            <button
              type="submit"
              disabled={loading}
                      className="w-full bg-[#00b8a7] text-white py-3 rounded-xl font-semibold text-base hover:bg- disabled:opacity-60 transition-colors"
                    >
              {loading ? 'Signing in…' : 'Sign '}
            </button>
          </form>
        </div>
        <p className="text-center text-base text-slate-400 mt-4">
          <Link to="/" className="hover:underline">← Back to Home</Link>
        </p>
      </div>
    </div>
  );
}


