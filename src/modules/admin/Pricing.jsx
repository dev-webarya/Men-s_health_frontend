import React, { useState } from 'react';

const defaultPrices = {
  message: 299,
  chat: 399,
  audio: 499,
  video: 699,
};

const pricingMeta = {
  message: { icon: '✉️', label: 'Message Consultation', color: 'blue', desc: 'Async text query & response' },
  chat: { icon: '💬', label: 'Live Chat', color: 'emerald', desc: 'Real-time text chat with doctor' },
  audio: { icon: '📞', label: 'Audio Call', color: 'orange', desc: 'Voice call with doctor' },
  video: { icon: '🎥', label: 'Video Call', color: 'purple', desc: 'HD video consultation' },
};

const colorClasses = {
  blue: 'bg-blue-100 text-blue-600',
  emerald: 'bg-emerald-100 text-emerald-600',
  orange: 'bg-orange-100 text-orange-600',
  purple: 'bg-purple-100 text-purple-600',
  red: 'bg-red-100 text-red-600',
};

export default function AdminPricing() {
  const [prices, setPrices] = useState(defaultPrices);
  const [commission, setCommission] = useState(20);
  const [editing, setEditing] = useState(null);
  const [saved, setSaved] = useState(false);

  const handleSave = () => {
    setEditing(null);
    setSaved(true);
    setTimeout(() => setSaved(false), 2500);
  };

  const handleCommissionChange = (val) => {
    if (val >= 0 && val <= 100) setCommission(val);
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-slate-800">Pricing Management</h1>
          <p className="text-slate-500 text-base">Set consultation fees and platform commission rates</p>
        </div>
        {saved && <span className="text-base text-emerald-600 bg-emerald-50 px-4 py-2 rounded-xl">✓ Prices saved successfully</span>}
      </div>

      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {Object.entries(pricingMeta).map(([key, meta]) => (
          <div key={key} className="bg-white rounded-2xl border border-slate-100 p-5 hover:shadow-md transition-shadow">
            <div className="flex items-center gap-3 mb-4">
              <div className={`w-10 h-10 rounded-xl flex items-center justify-center text-base ${colorClasses[meta.color]}`}>{meta.icon}</div>
              <div>
                <p className="font-semibold text-slate-800 text-base">{meta.label}</p>
                <p className="text-base text-slate-400">{meta.desc}</p>
              </div>
            </div>
            <div className="flex items-center gap-2 mb-4">
              <span className="text-slate-400 text-lg">₹</span>
              {editing === key ? (
                <input
                  type="number"
                  className="border border-purple-300 rounded-lg px-3 py-1.5 text-base font-bold text-slate-800 w-20 focus:outline-none focus:ring-2 focus:ring-purple-200"
                  value={prices[key]}
                  min={1}
                  onChange={e => setPrices(p => ({ ...p, [key]: parseInt(e.target.value) || 0 }))}
                />
              ) : (
                <span className="text-2xl font-bold text-slate-800">{prices[key]}</span>
              )}
            </div>
            <p className="text-sm text-slate-500 mb-3">Doctor gets: ₹{Math.round(prices[key] * (100 - commission) / 100)}</p>
            <div className="flex gap-2">
              {editing === key ? (
                <>
                  <button onClick={handleSave} className="flex-1 bg-purple-600 text-white text-base py-2 rounded-xl hover:bg-purple-700 font-medium">Save</button>
                  <button onClick={() => setEditing(null)} className="px-3 bg-slate-100 text-slate-600 text-base py-2 rounded-xl hover:bg-slate-200">Cancel</button>
                </>
              ) : (
                <button onClick={() => setEditing(key)} className="flex-1 border border-slate-200 text-slate-600 text-base py-2 rounded-xl hover:bg-slate-50 font-medium">Edit</button>
              )}
            </div>
          </div>
        ))}
      </div>

      {/* Platform commission */}
      <div className="bg-white rounded-2xl border border-slate-100 p-6">
        <div className="grid lg:grid-cols-2 gap-8">
          <div>
            <h3 className="font-semibold text-slate-800 mb-4 text-base">Platform Commission Rate</h3>
            <div className="space-y-4">
              <div>
                <div className="flex items-center justify-between mb-2">
                  <label className="text-base text-slate-600 font-medium">Commission Percentage</label>
                  <span className="text-2xl font-bold text-purple-600">{commission}%</span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="50"
                  value={commission}
                  onChange={e => handleCommissionChange(parseInt(e.target.value))}
                  className="w-full h-2 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-purple-600"
                />
                <div className="flex justify-between text-sm text-slate-400 mt-1">
                  <span>0%</span>
                  <span>50%</span>
                </div>
              </div>
              <p className="text-base text-slate-500">This percentage is deducted from each consultation fee before doctor payment.</p>
              <div className="bg-purple-50 border border-purple-200 rounded-xl p-4">
                <p className="text-base text-slate-600 font-medium mb-2">💡 Monthly Estimate</p>
                <p className="text-sm text-slate-500">At current prices with {commission}% commission, platform retains approximately <span className="font-semibold text-purple-700">₹2,500-3,500</span> per 10 consultations</p>
              </div>
            </div>
          </div>
          <div>
            <h3 className="font-semibold text-slate-800 mb-4 text-base">Doctor Payout Summary</h3>
            <div className="space-y-3">
              {Object.entries(pricingMeta).map(([key, meta]) => {
                const doctorPayout = Math.round(prices[key] * (100 - commission) / 100);
                const platformFee = prices[key] - doctorPayout;
                return (
                  <div key={key} className="p-3 bg-slate-50 rounded-lg">
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-base font-medium text-slate-700">{meta.label}</span>
                      <span className="text-base font-bold text-slate-800">₹{prices[key]}</span>
                    </div>
                    <div className="flex items-center justify-between text-sm text-slate-600">
                      <span>Doctor: ₹{doctorPayout}</span>
                      <span className="text-slate-400">Platform: ₹{platformFee}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* Discount policies */}
      <div className="bg-white rounded-2xl border border-slate-100 p-6">
        <h3 className="font-semibold text-slate-800 mb-4 text-base">Discount & Promotion Policies</h3>
        <div className="grid sm:grid-cols-2 gap-4">
          <div className="p-4 bg-slate-50 rounded-xl">
            <p className="text-base font-semibold text-slate-800 mb-2">First-Time User Discount</p>
            <div className="flex items-center gap-2">
              <input type="checkbox" defaultChecked className="w-4 h-4 accent-purple-600 rounded" />
              <label className="text-base text-slate-600">Enable 10% discount for first consultation</label>
            </div>
          </div>
          <div className="p-4 bg-slate-50 rounded-xl">
            <p className="text-base font-semibold text-slate-800 mb-2">Bulk Package Discounts</p>
            <div className="flex items-center gap-2">
              <input type="checkbox" defaultChecked className="w-4 h-4 accent-purple-600 rounded" />
              <label className="text-base text-slate-600">Enable package deals (4 = 15% off)</label>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}


