import React, { useEffect, useState } from 'react';
import { useAdminProfile } from '../../hooks/useVerification';
import { useAuth } from '../../context/AuthContext';

/**
 * Admin Profile Page - Simplified
 * View and update admin profile, change password inline
 */
export default function AdminProfile() {
  const { profile, loading, error, success, updateProfile, changePassword, clearMessages } = useAdminProfile();
  const { updateUser } = useAuth();
  const [editing, setEditing] = useState(false);
  const [changingPassword, setChangingPassword] = useState(false);
  const [form, setForm] = useState({
    name: profile?.name || 'Admin User',
    email: profile?.email || 'admin@example.com',
    phone: profile?.phone || '+91-',
  });
  const [pwForm, setPwForm] = useState({ current: '', next: '', confirm: '' });
  const [showPw, setShowPw] = useState({ current: false, next: false, confirm: false });
  const [pwError, setPwError] = useState('');
  const [profileImage, setProfileImage] = useState(profile?.image || null);

  useEffect(() => {
    if (!profile) return;
    setForm({
      name: profile.name || 'Admin User',
      email: profile.email || 'admin@example.com',
      phone: profile.phone || '+91-',
    });
    setProfileImage(profile.image || null);
  }, [profile]);

  const handleChange = (field) => (e) => setForm(p => ({ ...p, [field]: e.target.value }));
  const handlePwChange = (field) => (e) => setPwForm(p => ({ ...p, [field]: e.target.value }));
  const togglePwShow = (field) => setShowPw(p => ({ ...p, [field]: !p[field] }));

  const handleImageUpload = (e) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => setProfileImage(reader.result);
      reader.readAsDataURL(file);
    }
  };

  const handleSaveProfile = async () => {
    const payload = { ...form, image: profileImage };
    const result = await updateProfile(payload);
    if (result.success) {
      updateUser?.(result.data || payload);
      setEditing(false);
      setTimeout(clearMessages, 2000);
    }
  };

  const handleSavePassword = async () => {
    setPwError('');
    if (!pwForm.current) return setPwError('Please enter your current password.');
    if (pwForm.next.length < 8) return setPwError('New password must be at least 8 characters.');
    if (pwForm.next !== pwForm.confirm) return setPwError('New passwords do not match.');
    
    const result = await changePassword(pwForm.current, pwForm.next);
    if (result.success) {
      setPwForm({ current: '', next: '', confirm: '' });
      setChangingPassword(false);
      setTimeout(clearMessages, 2000);
    }
  };

  const initials = form.name.split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-800">My Profile</h1>
        <p className="text-slate-500 text-base mt-0.5">Manage your admin account and security settings.</p>
      </div>

      {/* Messages */}
      {error && (
        <div className="bg-red-50 border border-red-200 rounded-xl p-4 text-red-700 flex justify-between items-center">
          <span>{error}</span>
          <button onClick={clearMessages} className="text-red-700 hover:text-red-800 font-bold">✕</button>
        </div>
      )}
      {success && (
        <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-4 text-emerald-700 flex justify-between items-center">
          <span>{success}</span>
          <button onClick={clearMessages} className="text-emerald-700 hover:text-emerald-800 font-bold">✕</button>
        </div>
      )}

      {/* Profile Card */}
      <div className="bg-white rounded-2xl border border-slate-100 p-6">
        {/* Header with Avatar */}
        <div className="flex items-center gap-4 mb-6 pb-6 border-b border-slate-100">
          <div className="relative">
            {profileImage ? (
              <img src={profileImage} alt="Profile" className="w-16 h-16 rounded-2xl object-cover" />
            ) : (
              <div className="w-16 h-16 bg-purple-100 rounded-2xl flex items-center justify-center">
                <span className="text-xl font-extrabold text-purple-700">{initials}</span>
              </div>
            )}
            {editing && (
              <label className="absolute bottom-0 right-0 bg-purple-600 hover:bg-purple-700 text-white w-6 h-6 rounded-full flex items-center justify-center cursor-pointer transition-colors">
                <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 20 20">
                  <path d="M4 3a2 2 0 00-2 2v10a2 2 0 002 2h12a2 2 0 002-2V5a2 2 0 00-2-2H4zm12 12H4l4-8 3 6 2-4 3 6z" />
                </svg>
                <input type="file" accept="image/*" onChange={handleImageUpload} className="hidden" />
              </label>
            )}
          </div>
          <div className="flex-1">
            <h2 className="text-base font-bold text-slate-800">{form.name}</h2>
            <p className="text-slate-400 text-base mt-0.5">{form.email}</p>
          </div>
          <button
            onClick={() => setEditing(!editing)}
            className="text-base font-semibold text-slate-600 border border-slate-200 px-4 py-2 rounded-xl hover:bg-slate-50 transition-colors"
          >
            {editing ? 'Cancel' : 'Edit Profile'}
          </button>
        </div>

        {/* Edit Mode */}
        {editing ? (
          <div className="space-y-4">
            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-base font-semibold text-slate-700 mb-1.5">Full Name *</label>
                <input
                  value={form.name}
                  onChange={handleChange('name')}
                  type="text"
                  className="w-full px-4 py-2.5 border border-slate-200 rounded-xl text-base outline-none focus:border-purple-500 transition-colors"
                />
              </div>
              <div>
                <label className="block text-base font-semibold text-slate-700 mb-1.5">Phone Number</label>
                <input
                  value={form.phone}
                  onChange={handleChange('phone')}
                  type="tel"
                  className="w-full px-4 py-2.5 border border-slate-200 rounded-xl text-base outline-none focus:border-purple-500 transition-colors"
                />
              </div>
            </div>
            <div className="flex gap-3 pt-2 border-t border-slate-100">
              <button
                onClick={handleSaveProfile}
                disabled={loading}
                className="bg-purple-600 hover:bg-purple-700 disabled:opacity-50 text-white text-base font-bold px-5 py-2.5 rounded-xl transition-colors"
              >
                {loading ? 'Saving...' : 'Save Changes'}
              </button>
              <button
                onClick={() => setEditing(false)}
                className="text-base text-slate-500 font-medium px-5 py-2.5 rounded-xl border border-slate-200 hover:bg-slate-50"
              >
                Cancel
              </button>
            </div>
          </div>
        ) : (
          <div className="grid sm:grid-cols-2 gap-y-5 gap-x-8">
            {[
              { label: 'Full Name', value: form.name },
              { label: 'Email Address', value: form.email },
              { label: 'Phone Number', value: form.phone || 'Not set' },
              { label: 'Role', value: 'Administrator' },
            ].map((f, i) => (
              <div key={i}>
                <p className="text-base text-slate-400 font-semibold uppercase tracking-wide">{f.label}</p>
                <p className="text-base text-slate-800 font-medium mt-0.5">{f.value}</p>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Change Password Section */}
      <div className="bg-white rounded-2xl border border-slate-100 p-6">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h3 className="font-semibold text-slate-800">Change Password</h3>
            <p className="text-sm text-slate-500 mt-0.5">Update your password to keep your account secure.</p>
          </div>
          <button
            onClick={() => setChangingPassword(!changingPassword)}
            className="text-base font-semibold text-purple-600 border border-purple-200 px-4 py-2 rounded-xl hover:bg-purple-50 transition-colors"
          >
            {changingPassword ? 'Cancel' : 'Change Password'}
          </button>
        </div>

        {changingPassword && (
          <>
            {pwError && (
              <div className="bg-red-50 border border-red-200 rounded-xl p-3 text-red-700 mb-4 flex justify-between items-center">
                <span className="text-sm">{pwError}</span>
                <button onClick={() => setPwError('')} className="text-red-700 hover:text-red-800">✕</button>
              </div>
            )}
            <div className="space-y-4">
              <div>
                <label className="block text-base font-semibold text-slate-700 mb-1.5">Current Password *</label>
                <div className="relative">
                  <input
                    type={showPw.current ? 'text' : 'password'}
                    value={pwForm.current}
                    onChange={handlePwChange('current')}
                    className="w-full px-4 py-2.5 border border-slate-200 rounded-xl text-base outline-none focus:border-purple-500 transition-colors pr-10"
                  />
                  <button
                    type="button"
                    onClick={() => togglePwShow('current')}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                  >
                    {showPw.current ? '👁️' : '👁️‍🗨️'}
                  </button>
                </div>
              </div>
              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-base font-semibold text-slate-700 mb-1.5">New Password *</label>
                  <div className="relative">
                    <input
                      type={showPw.next ? 'text' : 'password'}
                      value={pwForm.next}
                      onChange={handlePwChange('next')}
                      className="w-full px-4 py-2.5 border border-slate-200 rounded-xl text-base outline-none focus:border-purple-500 transition-colors pr-10"
                    />
                    <button
                      type="button"
                      onClick={() => togglePwShow('next')}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                    >
                      {showPw.next ? '👁️' : '👁️‍🗨️'}
                    </button>
                  </div>
                </div>
                <div>
                  <label className="block text-base font-semibold text-slate-700 mb-1.5">Confirm Password *</label>
                  <div className="relative">
                    <input
                      type={showPw.confirm ? 'text' : 'password'}
                      value={pwForm.confirm}
                      onChange={handlePwChange('confirm')}
                      className="w-full px-4 py-2.5 border border-slate-200 rounded-xl text-base outline-none focus:border-purple-500 transition-colors pr-10"
                    />
                    <button
                      type="button"
                      onClick={() => togglePwShow('confirm')}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                    >
                      {showPw.confirm ? '👁️' : '👁️‍🗨️'}
                    </button>
                  </div>
                </div>
              </div>
              <div className="flex gap-3 pt-2 border-t border-slate-100">
                <button
                  onClick={handleSavePassword}
                  disabled={loading}
                  className="bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white text-base font-bold px-5 py-2.5 rounded-xl transition-colors"
                >
                  {loading ? 'Updating...' : 'Update Password'}
                </button>
                <button
                  onClick={() => setChangingPassword(false)}
                  className="text-base text-slate-500 font-medium px-5 py-2.5 rounded-xl border border-slate-200 hover:bg-slate-50"
                >
                  Cancel
                </button>
              </div>
            </div>
          </>
        )}
      </div>

    </div>
  );
}
