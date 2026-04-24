import React, { useState } from 'react';
import { StatCard } from '../../components/common/Card';

const monthlyData = [
  { month: 'Nov', revenue: 185000, consultations: 312 },
  { month: 'Dec', revenue: 210000, consultations: 358 },
  { month: 'Jan', revenue: 248000, consultations: 421 },
  { month: 'Feb', revenue: 232000, consultations: 396 },
  { month: 'Mar', revenue: 295000, consultations: 502 },
  { month: 'Apr', revenue: 62300, consultations: 148 },
];

const maxRevenue = Math.max(...monthlyData.map(d => d.revenue));

const topDoctors = [
  { name: 'Dr. Sneha Kapoor', consultations: 342, revenue: '?95,000', rating: '4.9' },
  { name: 'Dr. Arun Iyer', consultations: 287, revenue: '?81,200', rating: '4.8' },
  { name: 'Dr. Priya Nair', consultations: 212, revenue: '?59,400', rating: '4.7' },
];

export default function AdminReports() {
  const [period, setPeriod] = useState('monthly');

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-slate-800">Reports & Analytics</h1>
          <p className="text-slate-500 text-base">Platform performance overview</p>
        </div>
        <div className="flex gap-2">
          {['weekly', 'monthly', 'yearly'].map(p => (
            <button key={p} onClick={() => setPeriod(p)} className={`px-4 py-2 rounded-xl text-base font-medium capitalize ${period === p ? 'bg-purple-600 text-white' : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'}`}>{p}</button>
          ))}
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <StatCard label="Total Revenue" value="?12.32L" icon="??" color="purple" change={18} />
        <StatCard label="Total Consultations" value="2,137" icon="??" color="blue" change={11} />
        <StatCard label="Active Patients" value="8,420" icon="??" color="emerald" change={9} />
        <StatCard label="Avg. Satisfaction" value="4.8 / 5" icon="?" color="orange" change={2} />
      </div>

      {/* Revenue chart */}
      <div className="bg-white rounded-2xl border border-slate-100 p-5">
        <h3 className="font-semibold text-slate-800 mb-5">Monthly Revenue (?)</h3>
        <div className="flex items-end gap-3 h-48">
          {monthlyData.map(d => (
            <div key={d.month} className="flex-1 flex flex-col items-center gap-1">
              <span className="text-base text-slate-400 font-medium">?{(d.revenue / 1000).toFixed(0)}K</span>
              <div className="w-full bg-purple-100 rounded-t-lg hover:bg-purple-200 transition-colors cursor-pointer" style={{ height: `${(d.revenue / maxRevenue) * 160}px` }} />
              <span className="text-base text-slate-500">{d.month}</span>
            </div>
          ))}
        </div>
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        {/* Breakfast by type */}
        <div className="bg-white rounded-2xl border border-slate-100 p-5">
          <h3 className="font-semibold text-slate-800 mb-4">Revenue by Consultation Type</h3>
          <div className="space-y-3">
            {[
              { type: 'Message', revenue: 368700, pct: 30, color: 'blue' },
              { type: 'Chat', revenue: 393200, pct: 32, color: 'emerald' },
              { type: 'Audio', revenue: 245000, pct: 20, color: 'orange' },
              { type: 'Video', revenue: 148100, pct: 12, color: 'purple' },
              { type: 'Direct', revenue: 74000, pct: 6, color: 'red' },
            ].map(t => (
              <div key={t.type} className="flex items-center gap-3">
                <span className="text-base text-slate-600 w-16">{t.type}</span>
                <div className="flex-1 h-2 bg-slate-100 rounded-full overflow-hidden">
                  <div className={`h-full rounded-full bg-${t.color}-400`} style={{ width: `${t.pct}%` }} />
                </div>
                <span className="text-base text-slate-500 w-16 text-right">?{(t.revenue / 1000).toFixed(0)}K ({t.pct}%)</span>
              </div>
            ))}
          </div>
        </div>

        {/* Top doctors */}
        <div className="bg-white rounded-2xl border border-slate-100 p-5">
          <h3 className="font-semibold text-slate-800 mb-4">Top Performing Doctors</h3>
          <div className="space-y-3">
            {topDoctors.map((d, i) => (
              <div key={d.name} className="flex items-center gap-4 p-3 bg-slate-50 rounded-xl">
                <span className="text-base font-bold text-slate-300">#{i + 1}</span>
                <div className="flex-1">
                  <p className="text-base font-semibold text-slate-800">{d.name}</p>
                  <p className="text-base text-slate-400">{d.consultations} consultations</p>
                </div>
                <div className="text-right">
                  <p className="text-base font-bold text-slate-700">{d.revenue}</p>
                  <p className="text-base text-amber-500">? {d.rating}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Download */}
      <div className="bg-white rounded-2xl border border-slate-100 p-5 flex items-center justify-between">
        <div>
          <p className="font-semibold text-slate-800">Download Full Report</p>
          <p className="text-base text-slate-500">Export all analytics data as CSV or PDF</p>
        </div>
        <div className="flex gap-3">
          <button className="bg-slate-100 text-slate-700 px-5 py-2.5 rounded-xl text-base font-medium hover:bg-slate-200">Download CSV</button>
          <button className="bg-purple-600 text-white px-5 py-2.5 rounded-xl text-base font-medium hover:bg-purple-700">Download PDF</button>
        </div>
      </div>
    </div>
  );
}


