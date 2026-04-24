import React, { useState, useEffect } from 'react';
import { TYPE_COLORS } from '../../utils/constants/consultation';

const ALL_TRANSACTIONS = [
  { id: 1,  patient: 'User4729', type: 'Chat',    concern: 'Erectile Dysfunction',      date: 'Apr 6, 2026',  gross: 399, fee: 80,  net: 319, status: 'settled',  period: 'week'  },
  { id: 2,  patient: 'User3312', type: 'Video',   concern: 'Testosterone & Wellness',   date: 'Apr 6, 2026',  gross: 699, fee: 140, net: 559, status: 'settled',  period: 'week'  },
  { id: 3,  patient: 'User8822', type: 'Audio',   concern: 'Testosterone & Energy',     date: 'Apr 5, 2026',  gross: 499, fee: 100, net: 399, status: 'settled',  period: 'week'  },
  { id: 4,  patient: 'User1123', type: 'Message', concern: 'Hair Loss',                  date: 'Apr 4, 2026',  gross: 299, fee: 60,  net: 239, status: 'settled',  period: 'week'  },
  { id: 5,  patient: 'User9900', type: 'Clinic',  concern: 'Prostate Check (BPH)',      date: 'Apr 3, 2026',  gross: 599, fee: 120, net: 479, status: 'settled',  period: 'week'  },
  { id: 6,  patient: 'User5566', type: 'Audio',   concern: 'Performance Anxiety',       date: 'Mar 31, 2026', gross: 499, fee: 100, net: 399, status: 'settled',  period: 'month' },
  { id: 7,  patient: 'User7891', type: 'Chat',    concern: 'Low Testosterone',           date: 'Mar 28, 2026', gross: 399, fee: 80,  net: 319, status: 'settled',  period: 'month' },
  { id: 8,  patient: 'User4501', type: 'Video',   concern: 'Premature Ejaculation',     date: 'Mar 25, 2026',  gross: 699, fee: 140, net: 559, status: 'settled',  period: 'month' },
  { id: 9,  patient: 'User2212', type: 'Clinic',  concern: 'Genital Skin Issues',       date: 'Mar 20, 2026',  gross: 599, fee: 120, net: 479, status: 'settled',  period: 'month' },
  { id: 10, patient: 'User8802', type: 'Message', concern: 'General Sexual Wellness',   date: 'Mar 15, 2026',  gross: 299, fee: 60,  net: 239, status: 'settled',  period: 'last'  },
  { id: 11, patient: 'User3109', type: 'Audio',   concern: 'STI Concerns',              date: 'Mar 5, 2026',  gross: 499, fee: 100, net: 399, status: 'settled',  period: 'last'  },
  { id: 12, patient: 'User1901', type: 'Video',   concern: 'Erectile Dysfunction',      date: 'Mar 2, 2026',  gross: 699, fee: 140, net: 559, status: 'settled',  period: 'last'  },
];

const PERIOD_FILTERS = [
  { key: 'week',  label: 'This Week',   keys: ['week']  },
  { key: 'month', label: 'This Month',  keys: ['week', 'month'] },
  { key: 'last',  label: 'Last Month',  keys: ['last']  },
];

export default function DoctorEarnings() {
  const [period, setPeriod] = useState('week');
  const [notification, setNotification] = useState(null);
  const [downloading, setDownloading] = useState(false);

  useEffect(() => {
    if (notification) {
      const timer = setTimeout(() => setNotification(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [notification]);

  const activePeriodKeys = PERIOD_FILTERS.find(p => p.key === period)?.keys || ['week'];
  const transactions = ALL_TRANSACTIONS.filter(t => activePeriodKeys.includes(t.period));

  const totalNet   = transactions.reduce((s, t) => s + t.net,   0);
  const totalGross = transactions.reduce((s, t) => s + t.gross, 0);
  const totalFee   = transactions.reduce((s, t) => s + t.fee,   0);

  const handleDownloadStatement = async () => {
    setDownloading(true);
    await new Promise(resolve => setTimeout(resolve, 1500));
    const csvContent = [].map(row => row.join(',')).join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', `Earnings-Statement-${ period}-${new Date().toISOString().split('T')[0]}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setDownloading(false);
    setNotification({ type: 'success', msg: '? Statement downloaded' });
  };

  return (
    <div className="space-y-5">
      {notification && <div className={`px-4 py-3 rounded-lg text-sm font-medium fixed top-4 right-4 z-40 ${notification.type === 'success' ? 'bg-emerald-100 text-emerald-700' : 'bg-blue-100 text-blue-700'}`}>{notification.msg}</div>}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-800">Earnings</h1>
          <p className="text-slate-500 text-base">Platform fee 20%. Settlements in 3 days.</p>
        </div>
        <button onClick={handleDownloadStatement} disabled={downloading} className="px-4 py-2 text-sm font-semibold border border-slate-200 text-slate-600 hover:bg-slate-50 rounded-lg">{downloading ? 'Downloading...' : 'Download Statement'}</button>
      </div>
      <div className="flex flex-wrap gap-2">{PERIOD_FILTERS.map(p => <button key={p.key} onClick={() => setPeriod(p.key)} className={`px-3 py-1.5 rounded-full text-sm font-medium ${period === p.key ? 'bg-emerald-600 text-white' : 'bg-white border border-slate-200 text-slate-600'}`}>{p.label}</button>)}</div>
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">{[{ label: 'Net Earnings', value: `?${totalNet.toLocaleString('en-IN')}`, color: 'text-emerald-600' }, { label: 'Gross Revenue', value: `?${totalGross.toLocaleString('en-IN')}`, color: 'text-blue-600' }, { label: 'Platform Fee', value: `?${totalFee.toLocaleString('en-IN')}`, color: 'text-red-500' }, { label: 'Consultations', value: transactions.length.toString(), color: 'text-purple-600' }].map(s => <div key={s.label} className="bg-white rounded-lg border border-slate-200 p-4"><p className={`text-xl font-extrabold ${s.color}`}>{s.value}</p><p className="text-sm text-slate-500">{s.label}</p></div>)}</div>
      <div className="bg-white rounded-lg border border-slate-200"><div className="overflow-x-auto"><table className="w-full"><thead className="bg-slate-50"><tr>{['Patient', 'Type', 'Concern', 'Date', 'Gross', 'Fee', 'Net', 'Status'].map(h => <th key={h} className="text-left px-4 py-3 text-sm font-semibold">{h}</th>)}</tr></thead><tbody>{transactions.map(t => <tr key={t.id}><td className="px-4 py-3">{t.patient}</td><td className="px-4 py-3">{t.type}</td><td className="px-4 py-3">{t.concern}</td><td className="px-4 py-3">{t.date}</td><td className="px-4 py-3">?{t.gross}</td><td className="px-4 py-3">?{t.fee}</td><td className="px-4 py-3">?{t.net}</td><td className="px-4 py-3">{t.status}</td></tr>)}</tbody></table></div></div>
    </div>
  );
}
