import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import PrivacyBadge from '../../components/privacy/PrivacyBadge';

export default function PatientLogin() {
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
    const result = await login(email, password, 'patient');
    setLoading(false);
    if (result.success) navigate('/patient');
    else setError(result.message || 'Invalid credentials. Use demo login below.');
  };

  const demoLogin = async () => {
    setLoading(true);
    const result = await login('patient@demo.com', 'demo123', 'patient');
    setLoading(false);
    if (result.success) navigate('/patient');
    else setError(result.message || 'Login failed');
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-slate-100 flex items-center justify-center px-4">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <Link to="/" className="text-xl font-extrabold text-blue-600">MensHealth<span className="text-slate-800">Care</span></Link>
          <p className="text-slate-500 text-base mt-1">Patient Portal</p>
        </div>
        <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-8">
          <div className="flex items-center justify-between mb-6">
            <h1 className="text-base font-bold text-slate-800">Sign In</h1>
            <PrivacyBadge size="sm" />
          </div>
          {error && <div className="mb-4 text-base text-red-600 bg-red-50 px-4 py-3 rounded-xl">{error}</div>}
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-base font-medium text-slate-700 mb-1">Email</label>
              <input type="email" required value={email} onChange={e => setEmail(e.target.value)} className="w-full border border-slate-200 rounded-xl px-4 py-2.5 text-base focus:outline-none focus:ring-2 focus:ring-blue-200" placeholder="your@email.com" />
            </div>
            <div>
              <label className="block text-base font-medium text-slate-700 mb-1">Password</label>
              <input type="password" required value={password} onChange={e => setPassword(e.target.value)} className="w-full border border-slate-200 rounded-xl px-4 py-2.5 text-base focus:outline-none focus:ring-2 focus:ring-blue-200" placeholder="••••••••" />
            </div>
            <button type="submit" disabled={loading} className="w-full bg-blue-600 text-white py-3 rounded-xl font-semibold text-base hover:bg-blue-700 disabled:opacity-60">
              {loading ? 'Signing in…' : 'Sign In'}
            </button>
          </form>
          <div className="my-4 flex items-center gap-3">
            <div className="flex-1 h-px bg-slate-100" />
            <span className="text-base text-slate-400">or</span>
            <div className="flex-1 h-px bg-slate-100" />
          </div>
          <button onClick={demoLogin} disabled={loading} className="w-full border-2 border-blue-100 text-blue-600 py-2.5 rounded-xl text-base font-semibold hover:bg-blue-50">
            Demo Patient Login
          </button>
          <p className="text-center text-base text-slate-400 mt-6">
            Are you a doctor? <Link to="/doctor/login" className="text-blue-600 hover:underline">Doctor Login</Link>
          </p>
        </div>
        <p className="text-center text-base text-slate-400 mt-4">
          <Link to="/" className="hover:underline">← Back to Home</Link>
        </p>
      </div>
    </div>
  );
}


