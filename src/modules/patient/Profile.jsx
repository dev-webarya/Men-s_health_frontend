import React, { useEffect, useMemo, useState } from 'react';
import { UserRound } from 'lucide-react';
import { patientApi } from '../../apis/backendEndpoints';
import { useAuth } from '../../context/AuthContext';
import { PROFILE_DEFAULTS } from './patientPanelData';

const LANGUAGES = ['English', 'Hindi', 'Marathi', 'Tamil', 'Telugu', 'Bengali'];
const MODES = ['Video', 'Audio', 'Chat', 'Message'];

export default function PatientProfile() {
  const { updateUser } = useAuth();
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState(PROFILE_DEFAULTS);
  const [photoPreview, setPhotoPreview] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [passwordForm, setPasswordForm] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });
  const [passwordMessage, setPasswordMessage] = useState('');

  const age = useMemo(() => {
    if (!form.dob) return '--';
    return Math.floor((new Date() - new Date(form.dob)) / (365.25 * 24 * 60 * 60 * 1000));
  }, [form.dob]);

  useEffect(() => {
    let active = true;

    async function loadProfile() {
      setLoading(true);
      setError('');
      try {
        const profile = await patientApi.getProfile();
        if (!active) return;
        setForm((prev) => ({ ...prev, ...profile }));
        setPhotoPreview(profile.photoUrl || null);
      } catch (err) {
        if (active) setError(err.message || 'Unable to load profile.');
      } finally {
        if (active) setLoading(false);
      }
    }

    loadProfile();
    return () => {
      active = false;
    };
  }, []);

  const handleChange = (field, value) => {
    setForm((prev) => ({ ...prev, [field]: value }));
    setMessage('');
    setError('');
  };

  const handlePasswordChange = (field, value) => {
    setPasswordForm((prev) => ({ ...prev, [field]: value }));
    setPasswordMessage('');
  };

  const handleSaveProfile = async () => {
    setSaving(true);
    setMessage('');
    setError('');
    try {
      const nextPhotoUrl = form.photoUrl || photoPreview;
      const updatedProfile = await patientApi.updateProfile({
        name: form.name,
        email: form.email,
        phone: form.phone,
        dob: form.dob,
        city: form.city,
        alias: form.alias,
        language: form.language,
        preferredMode: form.preferredMode,
        consultationFocus: form.consultationFocus,
        recentGoal: form.recentGoal,
        useAlias: form.useAlias,
        neutralNotifications: form.neutralNotifications,
        faceHidden: form.faceHidden,
        photoUrl: nextPhotoUrl,
      });
      setForm((prev) => ({ ...prev, ...updatedProfile }));
      setPhotoPreview(updatedProfile.photoUrl || nextPhotoUrl || null);
      updateUser?.({
        name: updatedProfile.name,
        email: updatedProfile.email,
        phone: updatedProfile.phone,
        image: updatedProfile.photoUrl || nextPhotoUrl || null,
        photoUrl: updatedProfile.photoUrl || nextPhotoUrl || null,
      });
      setEditing(false);
      setMessage('Profile updated successfully.');
    } catch (err) {
      setError(err.message || 'Profile update failed.');
    } finally {
      setSaving(false);
    }
  };

  const handleUpdatePassword = async () => {
    if (!passwordForm.currentPassword || !passwordForm.newPassword || !passwordForm.confirmPassword) {
      setPasswordMessage('Please fill all password fields.');
      return;
    }
    if (passwordForm.newPassword.length < 6) {
      setPasswordMessage('New password must be at least 6 characters.');
      return;
    }
    if (passwordForm.newPassword !== passwordForm.confirmPassword) {
      setPasswordMessage('New password and confirm password do not match.');
      return;
    }
    try {
      const result = await patientApi.changePassword({
        current_password: passwordForm.currentPassword,
        new_password: passwordForm.newPassword,
        confirm_password: passwordForm.confirmPassword,
      });
      setPasswordMessage(result.message || 'Password updated successfully.');
      setPasswordForm({
        currentPassword: '',
        newPassword: '',
        confirmPassword: '',
      });
    } catch (err) {
      setPasswordMessage(err.message || 'Password update failed.');
    }
  };

  const handlePhotoUpload = (event) => {
    const file = event.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (e) => {
        setPhotoPreview(e.target?.result);
      };
      reader.readAsDataURL(file);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900">My Profile</h1>
          <p className="mt-1 text-xs sm:text-sm text-slate-500">
            Your identity settings, consultation preferences, and personal care defaults.
          </p>
        </div>
        <button
          onClick={() => setEditing((prev) => !prev)}
          className="rounded-2xl border border-slate-200 px-4 py-3 text-sm font-medium text-slate-600 transition-colors hover:bg-slate-50"
        >
          {editing ? 'Close editor' : 'Edit profile'}
        </button>
      </div>

      {loading && (
        <div className="rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm font-medium text-slate-600 shadow-sm">
          Loading profile...
        </div>
      )}

      {error && (
        <div className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700">
          {error}
        </div>
      )}

      {message && (
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-700">
          {message}
        </div>
      )}

      <section className="overflow-hidden rounded-[28px] border border-slate-200 bg-white shadow-sm">
        <div className="border-b border-slate-100 bg-white p-6">
          <div className="flex flex-row items-center gap-6">
            <div className="relative shrink-0">
              <div className="h-20 w-20 rounded-full border-4 border-teal-200 bg-slate-100 flex items-center justify-center overflow-hidden">
                {photoPreview ? (
                  <img src={photoPreview} alt="Profile" className="h-full w-full object-cover" />
                ) : (
                  <UserRound className="h-10 w-10 text-slate-400" />
                )}
              </div>
              {editing && (
                <label className="absolute bottom-0 right-0 rounded-full bg-teal-600 p-1 cursor-pointer hover:bg-teal-700 transition-colors">
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handlePhotoUpload}
                    className="hidden"
                  />
                  <span className="text-white text-xs">📷</span>
                </label>
              )}
            </div>

            <div className="flex-1">
              <h2 className="text-lg sm:text-xl lg:text-2xl font-bold text-slate-900">{form.name}</h2>
              <p className="mt-1 text-xs sm:text-sm text-slate-500">{form.email} | +91 {form.phone}</p>
              <div className="mt-2 flex flex-wrap gap-2">
                <span className="rounded-full border border-teal-200 bg-teal-50 px-2.5 py-1 text-xs font-semibold text-teal-700">
                  Alias: {form.alias}
                </span>
                <span className="rounded-full border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700">
                  {form.preferredMode} preferred
                </span>
                {form.useAlias && (
                  <span className="rounded-full border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700">
                    Alias mode enabled
                  </span>
                )}
              </div>
            </div>
          </div>
        </div>

        <div className="p-6">
          {editing ? (
            <div className="space-y-5">
              {/* Photo Upload Section */}
              <div className="rounded-2xl border border-slate-200 bg-slate-50 p-6">
                <h3 className="text-base font-semibold text-slate-900 mb-4">Profile Photo</h3>
                <div className="flex flex-col items-center gap-4">
                  <div className="h-24 w-24 rounded-full border-4 border-teal-200 bg-white flex items-center justify-center overflow-hidden">
                    {photoPreview ? (
                      <img src={photoPreview} alt="Profile Preview" className="h-full w-full object-cover" />
                    ) : (
                      <UserRound className="h-12 w-12 text-slate-300" />
                    )}
                  </div>
                  <label className="rounded-2xl border-2 border-dashed border-teal-300 bg-teal-50 px-6 py-3 cursor-pointer hover:bg-teal-100 transition-colors text-center">
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handlePhotoUpload}
                      className="hidden"
                    />
                    <p className="text-sm font-semibold text-teal-700">Click to upload photo</p>
                    <p className="text-xs text-teal-600 mt-1">JPG, PNG or GIF (max 5MB)</p>
                  </label>
                  {photoPreview && (
                    <button
                      type="button"
                      onClick={() => setPhotoPreview(null)}
                      className="text-xs text-red-600 hover:text-red-700 font-medium"
                    >
                      Remove photo
                    </button>
                  )}
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <Input label="Full name" value={form.name} onChange={(value) => handleChange('name', value)} />
                <Input label="Alias name" value={form.alias} onChange={(value) => handleChange('alias', value)} />
                <Input label="Email" value={form.email} onChange={(value) => handleChange('email', value)} />
                <Input label="Phone" value={form.phone} onChange={(value) => handleChange('phone', value)} />
                <Input label="Date of birth" type="date" value={form.dob} onChange={(value) => handleChange('dob', value)} />
                <Input label="City" value={form.city} onChange={(value) => handleChange('city', value)} />

                <label className="space-y-2">
                  <span className="text-sm font-semibold text-slate-700">Preferred language</span>
                  <select
                    value={form.language}
                    onChange={(event) => handleChange('language', event.target.value)}
                    className="w-full rounded-2xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-teal-500"
                  >
                    {LANGUAGES.map((language) => <option key={language}>{language}</option>)}
                  </select>
                </label>

                <label className="space-y-2">
                  <span className="text-sm font-semibold text-slate-700">Preferred consultation mode</span>
                  <select
                    value={form.preferredMode}
                    onChange={(event) => handleChange('preferredMode', event.target.value)}
                    className="w-full rounded-2xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-teal-500"
                  >
                    {MODES.map((mode) => <option key={mode}>{mode}</option>)}
                  </select>
                </label>

                <label className="space-y-2 sm:col-span-2">
                  <span className="text-sm font-semibold text-slate-700">Care focus</span>
                  <input
                    value={form.consultationFocus}
                    onChange={(event) => handleChange('consultationFocus', event.target.value)}
                    className="w-full rounded-2xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-teal-500"
                  />
                </label>

                <label className="space-y-2 sm:col-span-2">
                  <span className="text-sm font-semibold text-slate-700">Current health goal</span>
                  <textarea
                    value={form.recentGoal}
                    onChange={(event) => handleChange('recentGoal', event.target.value)}
                    rows={4}
                    className="w-full rounded-2xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-teal-500"
                  />
                </label>

                <ToggleRow
                  label="Use alias by default"
                  checked={form.useAlias}
                  onChange={(value) => handleChange('useAlias', value)}
                />
                <ToggleRow
                  label="Neutral notifications"
                  checked={form.neutralNotifications}
                  onChange={(value) => handleChange('neutralNotifications', value)}
                />
                <ToggleRow
                  label="Face hidden for video"
                  checked={form.faceHidden}
                  onChange={(value) => handleChange('faceHidden', value)}
                />
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={handleSaveProfile}
                  disabled={saving}
                  className="rounded-2xl bg-teal-600 px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-teal-700 disabled:opacity-60"
                >
                  {saving ? 'Saving...' : 'Save profile'}
                </button>
                <button
                  type="button"
                  onClick={() => setEditing(false)}
                  disabled={saving}
                  className="rounded-2xl border border-slate-200 px-5 py-3 text-sm font-semibold text-slate-600 transition-colors hover:bg-slate-50 disabled:opacity-60"
                >
                  Cancel
                </button>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
                <h3 className="text-base font-semibold text-slate-900">Update Password</h3>
                <div className="mt-3 grid gap-3 sm:grid-cols-3">
                  <Input
                    label="Current password"
                    type="password"
                    value={passwordForm.currentPassword}
                    onChange={(value) => handlePasswordChange('currentPassword', value)}
                  />
                  <Input
                    label="New password"
                    type="password"
                    value={passwordForm.newPassword}
                    onChange={(value) => handlePasswordChange('newPassword', value)}
                  />
                  <Input
                    label="Confirm new password"
                    type="password"
                    value={passwordForm.confirmPassword}
                    onChange={(value) => handlePasswordChange('confirmPassword', value)}
                  />
                </div>
                <div className="mt-3 flex items-center gap-3">
                  <button
                    type="button"
                    onClick={handleUpdatePassword}
                    className="rounded-2xl bg-teal-600 px-4 py-2 text-sm font-semibold text-white hover:bg-teal-700"
                  >
                    Update Password
                  </button>
                  {passwordMessage && <p className="text-sm text-slate-600">{passwordMessage}</p>}
                </div>
              </div>
            </div>
          ) : (
            <div className="grid gap-3 sm:gap-4 grid-cols-1 md:grid-cols-2 xl:grid-cols-3">
              <Field label="Full name" value={form.name} />
              <Field label="Alias name" value={form.alias} />
              <Field label="Email" value={form.email} />
              <Field label="Phone" value={form.phone} />
              <Field label="Age" value={`${age} years`} />
              <Field label="City" value={form.city} />
              <Field label="Preferred language" value={form.language} />
              <Field label="Preferred mode" value={form.preferredMode} />
              <Field label="Care focus" value={form.consultationFocus} />
              <Field label="Neutral notifications" value={form.neutralNotifications ? 'Enabled' : 'Disabled'} />
              <Field label="Alias mode" value={form.useAlias ? 'Enabled' : 'Disabled'} />
              <Field label="Video privacy" value={form.faceHidden ? 'Face hidden by default' : 'Face visible by default'} />
            </div>
          )}
        </div>
      </section>
    </div>
  );
}

function Input({ label, value, onChange, type = 'text' }) {
  return (
    <label className="space-y-2">
      <span className="text-sm font-semibold text-slate-700">{label}</span>
      <input
        type={type}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="w-full rounded-2xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-teal-500"
      />
    </label>
  );
}

function ToggleRow({ label, checked, onChange }) {
  return (
    <label className="flex items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white px-4 py-3 shadow-sm">
      <span className="text-sm font-semibold text-slate-700">{label}</span>
      <input type="checkbox" checked={checked} onChange={(event) => onChange(event.target.checked)} />
    </label>
  );
}

function Field({ label, value }) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
      <p className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-500">{label}</p>
      <p className="mt-2 text-sm font-semibold text-slate-900">{value}</p>
    </div>
  );
}
