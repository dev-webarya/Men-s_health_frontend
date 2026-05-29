import React, { useEffect, useState } from 'react';
import { LockKeyhole, ShieldCheck } from 'lucide-react';
import { patientApi } from '../../apis/backendEndpoints';
import { PRIVACY_DEFAULTS } from './patientPanelData';

export default function PatientSettings() {
  const [settings, setSettings] = useState(PRIVACY_DEFAULTS);
  const [saved, setSaved] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;

    async function loadSettings() {
      setLoading(true);
      setError('');
      try {
        const data = await patientApi.getSettings();
        if (active) setSettings((prev) => ({ ...prev, ...data }));
      } catch (err) {
        if (active) setError(err.message || 'Unable to load settings.');
      } finally {
        if (active) setLoading(false);
      }
    }

    loadSettings();
    return () => {
      active = false;
    };
  }, []);

  const toggle = (field) => {
    setSettings((prev) => ({ ...prev, [field]: !prev[field] }));
    setSaved(false);
    setError('');
  };

  const handleSave = async () => {
    setSaving(true);
    setSaved(false);
    setError('');
    try {
      const updatedSettings = await patientApi.updateSettings({
        aliasMode: settings.aliasMode,
        neutralNotifications: settings.neutralNotifications,
        faceHidden: settings.faceHidden,
        reportSharingApproval: settings.reportSharingApproval,
        followUpDigest: settings.followUpDigest,
        emailReminders: settings.emailReminders,
        smsReminders: settings.smsReminders,
      });
      setSettings((prev) => ({ ...prev, ...updatedSettings }));
      setSaved(true);
      window.setTimeout(() => setSaved(false), 2200);
    } catch (err) {
      setError(err.message || 'Unable to save settings.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900">Privacy & Settings</h1>
          <p className="mt-1 text-xs sm:text-sm text-slate-500">
            Control how your identity, notifications, and records behave across every consultation mode.
          </p>
        </div>
        <button
          onClick={handleSave}
          disabled={saving}
          className="rounded-2xl bg-teal-600 px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-teal-700 disabled:opacity-60"
        >
          {saving ? 'Saving...' : 'Save preferences'}
        </button>
      </div>

      {loading && (
        <div className="rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm font-medium text-slate-600 shadow-sm">
          Loading settings...
        </div>
      )}

      {error && (
        <div className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700">
          {error}
        </div>
      )}

      {saved && (
        <div className="rounded-2xl border border-emerald-200 bg-white px-4 py-3 text-sm font-medium text-emerald-700 shadow-sm">
          Preferences saved successfully.
        </div>
      )}

      <section className="overflow-hidden rounded-[28px] border border-slate-200 bg-white shadow-sm">
        
        <div className="space-y-6 p-6">
          <div>
            <div className="mb-4 flex items-center gap-2">
              <LockKeyhole className="h-4 w-4 text-slate-700" />
              <h3 className="text-base sm:text-lg font-bold text-slate-900">Identity & Consultation Privacy</h3>
            </div>
            <div className="space-y-4">
              <SettingRow
                label="Alias mode"
                description="Doctors see your alias instead of your real name whenever supported."
                checked={settings.aliasMode}
                onToggle={() => toggle('aliasMode')}
              />
              <SettingRow
                label="Neutral notifications"
                description="Push notifications avoid explicit medical wording and use generic reminder labels."
                checked={settings.neutralNotifications}
                onToggle={() => toggle('neutralNotifications')}
              />
              <SettingRow
                label="Face hidden by default"
                description="Video consultations start with your face hidden until you choose otherwise."
                checked={settings.faceHidden}
                onToggle={() => toggle('faceHidden')}
              />
            </div>
          </div>

          <div>
            <div className="mb-4 flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-slate-700" />
              <h3 className="text-base sm:text-lg font-bold text-slate-900">Records & Reminder Controls</h3>
            </div>
            <div className="space-y-4">
              <SettingRow
                label="Approve report sharing"
                description="Sensitive reports remain restricted until you attach them to a consultation or explicitly share them."
                checked={settings.reportSharingApproval}
                onToggle={() => toggle('reportSharingApproval')}
              />
              <SettingRow
                label="Follow-up digest"
                description="Receive grouped reminder summaries instead of multiple separate follow-up alerts."
                checked={settings.followUpDigest}
                onToggle={() => toggle('followUpDigest')}
              />
              <SettingRow
                label="Email reminders"
                description="Receive consultation and follow-up reminders on your registered email."
                checked={settings.emailReminders}
                onToggle={() => toggle('emailReminders')}
              />
              <SettingRow
                label="SMS reminders"
                description="Receive concise reminders on your registered phone number."
                checked={settings.smsReminders}
                onToggle={() => toggle('smsReminders')}
              />
            </div>
          </div>

        
        </div>
      </section>
    </div>
  );
}

function SettingRow({ label, description, checked, onToggle }) {
  return (
    <label className="flex items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white px-3 sm:px-4 py-2.5 sm:py-3 shadow-sm">
      <span className="text-xs sm:text-sm font-semibold text-slate-700">{label}</span>
      <p className="mt-1 text-sm text-slate-500">{description}</p>
      <button
        type="button"
        onClick={onToggle}
        className={`relative h-6 w-11 rounded-full transition-colors ${checked ? 'bg-teal-600' : 'bg-slate-200'}`}
      >
        <span className={`absolute top-0.5 left-0.5 h-5 w-5 rounded-full bg-white transition-transform ${checked ? 'translate-x-5' : ''}`} />
      </button>
    </label>
  );
}
