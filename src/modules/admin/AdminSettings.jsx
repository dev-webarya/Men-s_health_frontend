import React, { useEffect, useState } from 'react';
import { adminApi } from '../../apis/backendEndpoints';

const initialSettings = {
  followUpDays: 7,
  autoAssign: true,
  requireVerification: true,
  maxConsultationDuration: 30,
  allowAnonymous: true,
  maintenanceMode: false,
};

export default function AdminSettings() {
  const [settings, setSettings] = useState(initialSettings);
  const [saved, setSaved] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const set = (key, val) => setSettings(s => ({ ...s, [key]: val }));

  useEffect(() => {
    let mounted = true;
    const loadSettings = async () => {
      setLoading(true);
      setError('');
      try {
        const data = await adminApi.getSettings();
        if (mounted && data) {
          setSettings(prev => ({ ...prev, ...data }));
        }
      } catch (err) {
        if (mounted) setError(err.message || 'Unable to load settings');
      } finally {
        if (mounted) setLoading(false);
      }
    };
    loadSettings();
    return () => {
      mounted = false;
    };
  }, []);

  const handleSave = async () => {
    setLoading(true);
    setError('');
    try {
      const data = await adminApi.updateSettings(settings);
      setSettings(prev => ({ ...prev, ...(data || {}) }));
      setSaved(true);
      setTimeout(() => setSaved(false), 2500);
    } catch (err) {
      setError(err.message || 'Unable to save settings');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-slate-800">Platform Settings</h1>
          <p className="text-slate-500 text-base">Configure platform-wide rules and policies</p>
        </div>
        <div className="flex items-center gap-3">
          {saved && <span className="text-base text-emerald-600 bg-emerald-50 px-4 py-2 rounded-xl">✓ Settings saved</span>}
          <button onClick={handleSave} disabled={loading} className="bg-purple-600 text-white px-5 py-2.5 rounded-xl text-base font-medium hover:bg-purple-700 disabled:opacity-50">
            {loading ? 'Saving...' : 'Save Changes'}
          </button>
        </div>
      </div>
      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-semibold text-red-700">
          {error}
        </div>
      )}

      {/* Follow-up Rules */}
      <div className="bg-white rounded-2xl border border-slate-100 p-6">
        <h3 className="font-semibold text-slate-800 mb-4">Follow-up Rules</h3>
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-2">Default Follow-up Interval</label>
            <select
              value={settings.followUpDays}
              onChange={e => set('followUpDays', parseInt(e.target.value))}
              className="border border-slate-200 rounded-xl px-4 py-2 text-base focus:outline-none focus:ring-2 focus:ring-purple-200"
            >
              <option value={3}>3 days</option>
              <option value={7}>7 days</option>
              <option value={14}>14 days</option>
              <option value={30}>30 days</option>
            </select>
            <p className="text-sm text-slate-400 mt-1">Time before follow-up reminder is sent to patients</p>
          </div>
        </div>
      </div>

      {/* Consultation Settings */}
      <div className="bg-white rounded-2xl border border-slate-100 p-6">
        <h3 className="font-semibold text-slate-800 mb-4">Consultation Settings</h3>
        <div className="space-y-4">
          <div className="flex items-center justify-between py-3 border-b border-slate-50">
            <div>
              <p className="font-medium text-slate-800">Auto-assign Doctors</p>
              <p className="text-sm text-slate-400">Automatically assign available doctor to unassigned requests</p>
            </div>
            <button
              onClick={() => set('autoAssign', !settings.autoAssign)}
              className={`w-12 h-6 rounded-full transition-colors relative ${settings.autoAssign ? 'bg-purple-600' : 'bg-slate-200'}`}
            >
              <span className={`absolute top-1 w-4 h-4 bg-white rounded-full shadow transition-transform ${settings.autoAssign ? 'translate-x-7' : 'translate-x-1'}`} />
            </button>
          </div>
          <div className="flex items-center justify-between py-3 border-b border-slate-50">
            <div>
              <p className="font-medium text-slate-800">Require Verification</p>
              <p className="text-sm text-slate-400">Require admin approval for new doctor/patient registrations</p>
            </div>
            <button
              onClick={() => set('requireVerification', !settings.requireVerification)}
              className={`w-12 h-6 rounded-full transition-colors relative ${settings.requireVerification ? 'bg-purple-600' : 'bg-slate-200'}`}
            >
              <span className={`absolute top-1 w-4 h-4 bg-white rounded-full shadow transition-transform ${settings.requireVerification ? 'translate-x-7' : 'translate-x-1'}`} />
            </button>
          </div>
          <div className="flex items-center justify-between py-3 border-b border-slate-50">
            <div>
              <p className="font-medium text-slate-800">Allow Anonymous Consultations</p>
              <p className="text-sm text-slate-400">Patients can hide their identity from doctors</p>
            </div>
            <button
              onClick={() => set('allowAnonymous', !settings.allowAnonymous)}
              className={`w-12 h-6 rounded-full transition-colors relative ${settings.allowAnonymous ? 'bg-purple-600' : 'bg-slate-200'}`}
            >
              <span className={`absolute top-1 w-4 h-4 bg-white rounded-full shadow transition-transform ${settings.allowAnonymous ? 'translate-x-7' : 'translate-x-1'}`} />
            </button>
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-2">Max Consultation Duration (minutes)</label>
            <input
              type="number"
              value={settings.maxConsultationDuration}
              onChange={e => set('maxConsultationDuration', parseInt(e.target.value))}
              min={10}
              max={120}
              className="border border-slate-200 rounded-xl px-4 py-2 text-base w-32 focus:outline-none focus:ring-2 focus:ring-purple-200"
            />
          </div>
        </div>
      </div>
    </div>
  );
}
