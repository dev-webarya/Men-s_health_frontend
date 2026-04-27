import React, { useState } from 'react';
import { Bell, Lock, Clock, LogOut } from 'lucide-react';

export default function DoctorSettings() {
  const [settings, setSettings] = useState({
    emailNotifications: true,
    smsNotifications: false,
    appointmentReminders: true,
    consultationUpdates: true,
    neutralNotifications: true, // Privacy: Use neutral notification text
    hidePatientDetails: false,  // Privacy: Hide patient details in notifications
    twoFactorAuth: false,
    autoAccept: false,
    defaultResponseTime: '30',
    timezone: 'IST',
    sessionTimeout: '30', // Auto logout after inactivity
  });

  const [saveStatus, setSaveStatus] = useState(false);

  const handleToggle = (key) => {
    setSettings(p => ({ ...p, [key]: !p[key] }));
  };

  const handleSave = async () => {
    setSaveStatus(true);
    await new Promise(r => setTimeout(r, 1500));
    setSaveStatus(false);
  };

  const toggleSwitch = (checked) => (
    <button className={`relative w-10 h-5 rounded-full transition-colors shrink-0 ${checked ? 'bg-emerald-500' : 'bg-slate-200'}`}>
      <span className={`absolute top-0.5 left-0.5 w-4 h-4 bg-white rounded-full shadow transition-transform ${checked ? 'translate-x-5' : ''}`} />
    </button>
  );

  return (
    <div className="space-y-5 max-w-2xl">
      <h1 className="text-xl sm:text-2xl font-bold text-slate-800">Settings</h1>

      {/* Notifications */}
      <div className="bg-white rounded-lg border border-slate-200 p-5">
        <div className="flex items-center gap-3 mb-4">
          <Bell className="w-5 h-5 text-blue-600" />
          <h3 className="text-sm sm:text-base font-bold text-slate-800">Notifications</h3>
        </div>

        <div className="space-y-4">
          {[
            { key: 'emailNotifications', label: 'Email Notifications', desc: 'Receive email updates for new consultations' },
            { key: 'smsNotifications', label: 'SMS Alerts', desc: 'Get instant SMS for urgent consultation requests' },
            { key: 'appointmentReminders', label: 'Appointment Reminders', desc: 'Reminder 30 minutes before scheduled consultations' },
            { key: 'consultationUpdates', label: 'Consultation Updates', desc: 'Notifications for patient messages and follow-ups' },
            { key: 'neutralNotifications', label: 'Neutral Notification Text', desc: 'Use privacy-safe text in notifications (hides sensitive details)' },
            { key: 'hidePatientDetails', label: 'Hide Patient Details in Previews', desc: 'Patient aliases only in notification previews' },
          ].map(({ key, label, desc }) => (
            <div key={key} className="flex items-center justify-between py-3 border-b border-slate-100 last:border-0">
              <div>
                <p className="text-sm sm:text-base font-medium text-slate-800">{label}</p>
                <p className="text-xs sm:text-sm text-slate-500">{desc}</p>
              </div>
              <button onClick={() => handleToggle(key)} className="ml-4 flex-shrink-0">
                {toggleSwitch(settings[key])}
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* Consultation Preferences */}
      <div className="bg-white rounded-lg border border-slate-200 p-5">
        <div className="flex items-center gap-3 mb-4">
          <Clock className="w-5 h-5 text-emerald-600" />
          <h3 className="text-sm sm:text-base font-bold text-slate-800">Consultation Preferences</h3>
        </div>

        <div className="space-y-4">
          <div>
            <label className="block text-xs sm:text-sm font-semibold text-slate-700 mb-2">Default Response Time</label>
            <select value={settings.defaultResponseTime} onChange={e => setSettings(p => ({ ...p, defaultResponseTime: e.target.value }))}
              className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-400">
              <option value="15">15 minutes</option>
              <option value="30">30 minutes</option>
              <option value="60">1 hour</option>
              <option value="120">2 hours</option>
            </select>
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs sm:text-sm font-semibold text-slate-700 mb-2">Timezone</label>
              <select value={settings.timezone} onChange={e => setSettings(p => ({ ...p, timezone: e.target.value }))}
                className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-400">
                <option value="IST">India Standard Time (IST)</option>
                <option value="UTC">UTC</option>
                <option value="PST">Pacific Time (PST)</option>
              </select>
            </div>
            <div>
              <label className="block text-xs sm:text-sm font-semibold text-slate-700 mb-2">Session Timeout</label>
              <select value={settings.sessionTimeout} onChange={e => setSettings(p => ({ ...p, sessionTimeout: e.target.value }))}
                className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-400">
                <option value="15">15 minutes</option>
                <option value="30">30 minutes</option>
                <option value="60">1 hour</option>
                <option value="120">2 hours</option>
              </select>
              <p className="text-xs text-slate-500 mt-1">Auto logout after inactivity for security</p>
            </div>
          </div>

          <div className="flex items-center justify-between py-3 border-t border-slate-100">
            <div>
              <p className="font-medium text-slate-800">Auto-Accept Consultations</p>
              <p className="text-sm text-slate-500">Automatically accept incoming consultation requests</p>
            </div>
            <button onClick={() => handleToggle('autoAccept')} className="ml-4 flex-shrink-0">
              {toggleSwitch(settings.autoAccept)}
            </button>
          </div>
        </div>
      </div>

      {/* Security */}
      <div className="bg-white rounded-lg border border-slate-200 p-5">
        <div className="flex items-center gap-3 mb-4">
          <Lock className="w-5 h-5 text-orange-600" />
          <h3 className="text-base font-bold text-slate-800">Security</h3>
        </div>

        <div className="space-y-4">
          <div className="flex items-center justify-between py-3">
            <div>
              <p className="font-medium text-slate-800">Two-Factor Authentication</p>
              <p className="text-sm text-slate-500">Add extra security to your account</p>
            </div>
            <button onClick={() => handleToggle('twoFactorAuth')} className="ml-4 flex-shrink-0">
              {toggleSwitch(settings.twoFactorAuth)}
            </button>
          </div>

          <button className="w-full border border-slate-200 text-slate-700 py-2 rounded-lg font-medium hover:bg-slate-50 transition">
            Change Password
          </button>
        </div>
      </div>

      {/* Danger Zone */}
      <div className="bg-red-50 border border-red-100 rounded-lg p-5">
        <h3 className="text-base font-bold text-red-800 mb-3">Account Actions</h3>
        <div className="space-y-2">
          <button className="w-full flex items-center gap-2 border border-red-200 text-red-700 py-2 px-3 rounded-lg font-medium hover:bg-red-100 transition">
            <LogOut className="w-4 h-4" />
            Logout from All Devices
          </button>
          <button className="w-full border border-red-300 bg-red-100 text-red-700 py-2 rounded-lg font-medium hover:bg-red-200 transition">
            Delete Account & Data (Permanent)
          </button>
        </div>
      </div>

      {/* Save Button */}
      <div className="flex gap-3">
        <button onClick={handleSave}
          className="flex-1 bg-emerald-600 hover:bg-emerald-700 text-white py-2 rounded-lg font-semibold transition">
          {saveStatus ? '✓ Saved!' : 'Save Changes'}
        </button>
        <button className="flex-1 border border-slate-200 text-slate-600 hover:bg-slate-50 py-2 rounded-lg font-medium transition">
          Cancel
        </button>
      </div>
    </div>
  );
}
