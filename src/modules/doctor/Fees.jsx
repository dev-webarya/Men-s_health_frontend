import React, { useState } from 'react';

const defaultFees = {
  message: 299,
  chat: 399,
  audio: 499,
  video: 699,
};

const feeMeta = {
  message: { icon: '✉️', label: 'Message Consultation', color: 'blue', desc: 'Async text query & response' },
  chat: { icon: '💬', label: 'Live Chat', color: 'emerald', desc: 'Real-time text chat with patient' },
  audio: { icon: '📞', label: 'Audio Call', color: 'orange', desc: 'Voice call with patient' },
  video: { icon: '🎥', label: 'Video Call', color: 'purple', desc: 'HD video consultation' },
};

const colorClasses = {
  blue: 'bg-blue-100 text-blue-600',
  emerald: 'bg-emerald-100 text-emerald-600',
  orange: 'bg-orange-100 text-orange-600',
  purple: 'bg-purple-100 text-purple-600',
};

export default function DoctorFees() {
  const [fees, setFees] = useState(defaultFees);
  const [editing, setEditing] = useState(null);
  const [saved, setSaved] = useState(false);

  const handleSave = () => {
    setEditing(null);
    setSaved(true);
    setTimeout(() => setSaved(false), 2500);
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-lg sm:text-xl font-bold text-slate-800">My Consultation Fees</h1>
          <p className="text-slate-500 text-sm sm:text-base">Set your own consultation fees. You receive 100% of the amount.</p>
        </div>
        {saved && <span className="text-sm sm:text-base text-emerald-600 bg-emerald-50 px-3 sm:px-4 py-2 rounded-xl">✓ Fees saved successfully</span>}
      </div>

      {/* Info Card */}
      <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-4">
        <p className="text-xs sm:text-sm text-emerald-800 font-medium">💡 Important Note</p>
        <p className="text-xs sm:text-sm text-emerald-700 mt-1">
          You can set your own fees for each consultation type. No platform charges will be deducted - 
          you will receive the full amount shown below.
        </p>
      </div>

      {/* Fee Cards */}
      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {Object.entries(feeMeta).map(([key, meta]) => (
          <div key={key} className="bg-white rounded-2xl border border-slate-100 p-5 hover:shadow-md transition-shadow">
            <div className="flex items-center gap-2 sm:gap-3 mb-3 sm:mb-4">
              <div className={`w-8 h-8 sm:w-10 sm:h-10 rounded-lg sm:rounded-xl flex items-center justify-center text-sm sm:text-base ${colorClasses[meta.color]}`}>{meta.icon}</div>
              <div>
                <p className="font-semibold text-slate-800 text-sm sm:text-base">{meta.label}</p>
                <p className="text-sm sm:text-base text-slate-400">{meta.desc}</p>
              </div>
            </div>
            <div className="flex items-center gap-2 mb-4">
              <span className="text-slate-400 text-lg">₹</span>
              {editing === key ? (
                <input
                  type="number"
                  className="border border-purple-300 rounded-lg px-3 py-1.5 text-base font-bold text-slate-800 w-20 focus:outline-none focus:ring-2 focus:ring-purple-200"
                  value={fees[key]}
                  min={1}
                  onChange={e => setFees(f => ({ ...f, [key]: parseInt(e.target.value) || 0 }))}
                />
              ) : (
                <span className="text-xl sm:text-2xl font-bold text-slate-800">{fees[key]}</span>
              )}
            </div>
            <p className="text-xs sm:text-sm text-emerald-600 font-medium mb-3">
              You get: ₹{fees[key]} (100% - No platform fee)
            </p>
            <div className="flex gap-2">
              {editing === key ? (
                <>
                  <button onClick={handleSave} className="flex-1 bg-purple-600 text-white text-sm sm:text-base py-2 rounded-xl hover:bg-purple-700 font-medium">Save</button>
                  <button onClick={() => setEditing(null)} className="px-2 sm:px-3 bg-slate-100 text-slate-600 text-sm sm:text-base py-2 rounded-xl hover:bg-slate-200">Cancel</button>
                </>
              ) : (
                <button onClick={() => setEditing(key)} className="flex-1 border border-slate-200 text-slate-600 text-sm sm:text-base py-2 rounded-xl hover:bg-slate-50 font-medium">Edit Fee</button>
              )}
            </div>
          </div>
        ))}
      </div>

      {/* Summary */}
      <div className="bg-white rounded-2xl border border-slate-100 p-6">
        <h3 className="font-semibold text-slate-800 mb-4 text-sm sm:text-base">Fee Summary</h3>
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {Object.entries(feeMeta).map(([key, meta]) => (
            <div key={key} className="p-4 bg-slate-50 rounded-xl">
              <div className="flex items-center gap-2 mb-2">
                <span className="text-lg">{meta.icon}</span>
                <span className="text-sm font-medium text-slate-700">{meta.label}</span>
              </div>
              <p className="text-xl font-bold text-slate-800">₹{fees[key]}</p>
              <p className="text-xs text-emerald-600 mt-1">Full amount to you</p>
            </div>
          ))}
        </div>
      </div>

      {/* Discount Policies */}
      <div className="bg-white rounded-2xl border border-slate-100 p-6">
        <h3 className="font-semibold text-slate-800 mb-4 text-base">Discount & Promotion Policies</h3>
        <div className="grid sm:grid-cols-2 gap-4">
          <div className="p-4 bg-slate-50 rounded-xl">
            <p className="text-sm sm:text-base font-semibold text-slate-800 mb-2">First-Time Patient Discount</p>
            <div className="flex items-center gap-2">
              <input type="checkbox" defaultChecked className="w-4 h-4 accent-purple-600 rounded" />
              <label className="text-sm sm:text-base text-slate-600">Offer 10% discount for first consultation</label>
            </div>
          </div>
          <div className="p-4 bg-slate-50 rounded-xl">
            <p className="text-sm sm:text-base font-semibold text-slate-800 mb-2">Bulk Package Discounts</p>
            <div className="flex items-center gap-2">
              <input type="checkbox" className="w-4 h-4 accent-purple-600 rounded" />
              <label className="text-sm sm:text-base text-slate-600">Enable package deals (4 sessions = 15% off)</label>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
