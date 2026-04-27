import React, { useState } from 'react';
import { TrendingUp, BarChart3, Calendar } from 'lucide-react';

const ANALYTICS_DATA = {
  thisMonth: {
    consultations: 24,
    earnings: 12890,
    avgRating: 4.8,
    patients: 18,
  },
  lastMonth: {
    consultations: 19,
    earnings: 9450,
    avgRating: 4.7,
    patients: 14,
  },
};

const CONSULTATION_STATS = [
  { type: 'Video', count: 12, percentage: 50, color: 'bg-blue-500' },
  { type: 'Audio', count: 8, percentage: 33, color: 'bg-emerald-500' },
  { type: 'Chat', count: 4, percentage: 17, color: 'bg-purple-500' },
];

const HOURLY_TRAFFIC = [
  { hour: '09 AM', consultations: 2, earnings: 1398 },
  { hour: '10 AM', consultations: 3, earnings: 1897 },
  { hour: '11 AM', consultations: 2, earnings: 1198 },
  { hour: '02 PM', consultations: 4, earnings: 2396 },
  { hour: '03 PM', consultations: 3, earnings: 1497 },
  { hour: '04 PM', consultations: 5, earnings: 2995 },
  { hour: '05 PM', consultations: 5, earnings: 2995 },
];

export default function DoctorAnalytics() {
  const [period, setPeriod] = useState('month');
  const data = ANALYTICS_DATA.thisMonth;
  const prevData = ANALYTICS_DATA.lastMonth;
  const growth = {
    consultations: ((data.consultations - prevData.consultations) / prevData.consultations * 100).toFixed(0),
    earnings: ((data.earnings - prevData.earnings) / prevData.earnings * 100).toFixed(0),
  };

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <h1 className="text-lg sm:text-xl font-bold text-slate-800">Analytics & Insights</h1>
        <select value={period} onChange={e => setPeriod(e.target.value)} className="px-2.5 sm:px-3 py-1.5 sm:py-2 border border-slate-200 rounded-lg text-xs sm:text-sm font-medium text-slate-700">
          <option value="week">This Week</option>
          <option value="month">This Month</option>
          <option value="quarter">This Quarter</option>
        </select>
      </div>

      {/* Key Metrics */}
      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
        {[
          { label: 'Consultations', value: data.consultations, prev: prevData.consultations, icon: '📞', color: 'bg-blue-50' },
          { label: 'Total Earnings', value: `₹${data.earnings.toLocaleString()}`, prev: `₹${prevData.earnings.toLocaleString()}`, icon: '💰', color: 'bg-emerald-50' },
          { label: 'Avg Rating', value: data.avgRating, prev: prevData.avgRating, icon: '⭐', color: 'bg-yellow-50' },
          { label: 'Active Patients', value: data.patients, prev: prevData.patients, icon: '👥', color: 'bg-purple-50' },
        ].map((metric, i) => (
          <div key={i} className={`${metric.color} rounded-lg border border-slate-200 p-4`}>
            <div className="flex items-start justify-between">
              <div>
                <p className="text-xs sm:text-sm text-slate-600 mb-1">{metric.label}</p>
                <p className="text-xl sm:text-2xl font-bold text-slate-800">{metric.value}</p>
              </div>
              <span className="text-lg sm:text-2xl">{metric.icon}</span>
            </div>
            <p className={`text-[10px] sm:text-xs mt-2 ${growth.consultations > 0 ? 'text-emerald-600' : 'text-red-600'}`}>
              ↑ {growth.consultations}% from last period
            </p>
          </div>
        ))}
      </div>

      {/* Consultation Types */}
      <div className="bg-white rounded-lg border border-slate-200 p-5">
        <h3 className="text-sm sm:text-base font-bold text-slate-800 mb-4">Consultation Breakdown</h3>
        <div className="space-y-4">
          {CONSULTATION_STATS.map(stat => (
            <div key={stat.type}>
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs sm:text-sm font-medium text-slate-700">{stat.type}</span>
                <span className="text-xs sm:text-sm text-slate-600">{stat.count} ({stat.percentage}%)</span>
              </div>
              <div className="w-full bg-slate-100 rounded-full h-2 overflow-hidden">
                <div className={`${stat.color} h-full rounded-full`} style={{ width: `${stat.percentage}%` }} />
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Hourly Traffic */}
      <div className="bg-white rounded-lg border border-slate-200 p-5">
        <h3 className="text-sm sm:text-base font-bold text-slate-800 mb-4">Peak Hours Today</h3>
        <div className="grid sm:grid-cols-2 lg:grid-cols-7 gap-2">
          {HOURLY_TRAFFIC.map(slot => (
            <div key={slot.hour} className="border border-slate-100 rounded-lg p-3 text-center">
              <p className="text-xs font-semibold text-slate-600">{slot.hour}</p>
              <p className="text-lg font-bold text-slate-800 mt-1">{slot.consultations}</p>
              <p className="text-xs text-emerald-600">₹{slot.earnings}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Insights */}
      <div className="bg-emerald-50 border border-emerald-200 rounded-lg p-5">
        <div className="flex gap-3">
          <TrendingUp className="w-5 h-5 text-emerald-600 flex-shrink-0 mt-1" />
          <div>
            <p className="font-semibold text-emerald-900">Your Best Performing Hours</p>
            <p className="text-sm text-emerald-700 mt-1">Most consultations are scheduled between 4 PM - 5 PM. Consider adding more availability during these hours.</p>
          </div>
        </div>
      </div>
    </div>
  );
}
