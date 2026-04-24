import React, { useState } from 'react';

const initialSettings = {
  anonymousEnabled: true,
  requireConsent: true,
  maskPatientNames: true,
  maskPatientPhone: true,
  maskPatientEmail: false,
  allowDoctorSeeAnonymousDetails: false,
  dataRetentionDays: 365,
  autoDeleteInactive: true,
  auditLogging: true,
  hipaaMode: true,
};

function Toggle({ checked, onChange, label, desc }) {
  return (
    <div className="flex items-center justify-between py-3 border-b border-slate-50 last:border-0">
      <div>
        <p className="text-base font-medium text-slate-800">{label}</p>
        {desc && <p className="text-base text-slate-400">{desc}</p>}
      </div>
      <button
        onClick={() => onChange(!checked)}
        className={`w-12 h-6 rounded-full transition-colors relative ${checked ? 'bg-purple-600' : 'bg-slate-200'}`}
      >
        <span className={`absolute top-1 w-4 h-4 bg-white rounded-full shadow transition-transform ${checked ? 'translate-x-7' : 'translate-x-1'}`} />
      </button>
    </div>
  );
}

export default function AdminPrivacyControl() {
  const [settings, setSettings] = useState(initialSettings);
  const [saved, setSaved] = useState(false);

  const set = (key, val) => setSettings(s => ({ ...s, [key]: val }));

  const handleSave = () => {
    setSaved(true);
    setTimeout(() => setSaved(false), 2500);
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-slate-800">Privacy Controls</h1>
          <p className="text-slate-500 text-base">Platform-wide privacy and data protection settings</p>
        </div>
        <div className="flex items-center gap-3">
          {saved && <span className="text-base text-emerald-600 bg-emerald-50 px-4 py-2 rounded-xl">✓ Settings saved</span>}
          <button onClick={handleSave} className="bg-purple-600 text-white px-5 py-2.5 rounded-xl text-base font-medium hover:bg-purple-700">Save Changes</button>
        </div>
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        {/* Anonymous mode */}
        <div className="bg-white rounded-2xl border border-slate-100 p-5">
          <h3 className="font-semibold text-slate-800 mb-1">Anonymous Mode</h3>
          <p className="text-base text-slate-400 mb-4">Control patient anonymity features platform-wide</p>
          <div>
            <Toggle checked={settings.anonymousEnabled} onChange={v => set('anonymousEnabled', v)} label="Allow Anonymous Consultations" desc="Patients can hide their identity from doctors" />
            <Toggle checked={settings.requireConsent} onChange={v => set('requireConsent', v)} label="Require Consent Before First Consultation" desc="Show consent modal on platform entry" />
            <Toggle checked={settings.maskPatientNames} onChange={v => set('maskPatientNames', v)} label="Mask Patient Names for Doctors" desc="Show User1234 instead of real name" />
            <Toggle checked={settings.maskPatientPhone} onChange={v => set('maskPatientPhone', v)} label="Mask Phone Numbers" desc="Hide phone from doctor view" />
            <Toggle checked={settings.maskPatientEmail} onChange={v => set('maskPatientEmail', v)} label="Mask Email Addresses" desc="Hide email from doctor view" />
            <Toggle checked={settings.allowDoctorSeeAnonymousDetails} onChange={v => set('allowDoctorSeeAnonymousDetails', v)} label="Allow Doctors to Request Identity Reveal" desc="Doctors can flag a consultation for identity confirmation" />
          </div>
        </div>

        {/* Data management */}
        <div className="bg-white rounded-2xl border border-slate-100 p-5">
          <h3 className="font-semibold text-slate-800 mb-1">Data Management</h3>
          <p className="text-base text-slate-400 mb-4">Compliance and data retention settings</p>
          <div>
            <Toggle checked={settings.hipaaMode} onChange={v => set('hipaaMode', v)} label="HIPAA Compliance Mode" desc="Enforce additional encryption and access controls" />
            <Toggle checked={settings.auditLogging} onChange={v => set('auditLogging', v)} label="Audit Logging" desc="Log all admin actions for compliance review" />
            <Toggle checked={settings.autoDeleteInactive} onChange={v => set('autoDeleteInactive', v)} label="Auto-Delete Inactive Accounts" desc="Delete accounts with no activity after retention period" />
            <div className="flex items-center justify-between py-3 border-b border-slate-50">
              <div>
                <p className="text-base font-medium text-slate-800">Data Retention Period</p>
                <p className="text-base text-slate-400">Days to retain consultation records</p>
              </div>
              <select
                value={settings.dataRetentionDays}
                onChange={e => set('dataRetentionDays', parseInt(e.target.value))}
                className="border border-slate-200 rounded-lg px-3 py-1.5 text-base text-slate-700 focus:outline-none focus:ring-2 focus:ring-purple-200"
              >
                <option value={90}>90 days</option>
                <option value={180}>180 days</option>
                <option value={365}>1 year</option>
                <option value={730}>2 years</option>
                <option value={1825}>5 years</option>
              </select>
            </div>
          </div>
        </div>
      </div>

      {/* Compliance overview */}
      <div className="bg-white rounded-2xl border border-slate-100 p-5">
        <h3 className="font-semibold text-slate-800 mb-4">Compliance Status</h3>
        <div className="grid sm:grid-cols-3 gap-4">
          {[
            { label: 'HIPAA', active: settings.hipaaMode, desc: 'Health data protection' },
            { label: 'GDPR', active: settings.requireConsent, desc: 'EU data privacy regulation' },
            { label: 'ISO 27001', active: settings.auditLogging, desc: 'Information security management' },
          ].map(c => (
            <div key={c.label} className={`p-4 rounded-xl border-2 ${c.active ? 'border-emerald-200 bg-emerald-50' : 'border-slate-200 bg-slate-50'}`}>
              <div className="flex items-center gap-2 mb-1">
                <span className={`text-base font-bold ${c.active ? 'text-emerald-700' : 'text-slate-500'}`}>{c.label}</span>
                <span className={`text-base px-2 py-0.5 rounded-full font-medium ${c.active ? 'bg-emerald-200 text-emerald-700' : 'bg-slate-200 text-slate-500'}`}>{c.active ? 'Active' : 'Inactive'}</span>
              </div>
              <p className="text-base text-slate-500">{c.desc}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}


