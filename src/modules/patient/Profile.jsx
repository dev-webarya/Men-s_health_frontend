import React, { useMemo, useState } from 'react';
import { ShieldCheck, UserRound } from 'lucide-react';
import { PROFILE_DEFAULTS } from './patientPanelData';

const LANGUAGES = ['English', 'Hindi', 'Marathi', 'Tamil', 'Telugu', 'Bengali'];
const MODES = ['Video', 'Audio', 'Chat', 'Message'];

export default function PatientProfile() {
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState(PROFILE_DEFAULTS);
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

  const handleChange = (field, value) => {
    setForm((prev) => ({ ...prev, [field]: value }));
  };

  const handlePasswordChange = (field, value) => {
    setPasswordForm((prev) => ({ ...prev, [field]: value }));
    setPasswordMessage('');
  };

  const handleUpdatePassword = () => {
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
    setPasswordMessage('Password updated successfully.');
    setPasswordForm({
      currentPassword: '',
      newPassword: '',
      confirmPassword: '',
    });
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

      <section className="overflow-hidden rounded-[28px] border border-slate-200 bg-white shadow-sm">
        <div className="grid gap-6 border-b border-slate-100 bg-white p-6 lg:grid-cols-[1.1fr_0.9fr]">
          <div>
           
            <h2 className="text-xl sm:text-2xl lg:text-3xl font-bold text-slate-900">{form.name}</h2>
            <p className="mt-2 text-xs sm:text-sm text-slate-500">{form.email} | +91 {form.phone}</p>
            <div className="mt-3 sm:mt-4 flex flex-wrap gap-2">
              <span className="rounded-full border border-teal-200 bg-teal-50 px-3 py-1 text-xs font-semibold text-teal-700">
                Alias: {form.alias}
              </span>
              <span className="rounded-full border border-slate-200 bg-white px-3 py-1 text-xs font-semibold text-slate-700">
                {form.preferredMode} preferred
              </span>
              {form.useAlias && (
                <span className="rounded-full border border-slate-200 bg-white px-3 py-1 text-xs font-semibold text-slate-700">
                  Alias mode enabled
                </span>
              )}
            </div>
          </div>

         
        </div>

        <div className="p-6">
          {editing ? (
            <div className="space-y-5">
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
