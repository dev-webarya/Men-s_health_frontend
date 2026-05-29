import React, { useEffect, useState } from 'react';
import Pagination, { usePagination } from '../../components/doctor/Pagination';
import { TYPE_COLORS } from '../../utils/constants/consultation';
import { doctorApi } from '../../apis/backendEndpoints';

const PERIOD_FILTERS = [
  { key: 'week', label: 'This Week' },
  { key: 'month', label: 'This Month' },
  { key: 'last', label: 'Last Month' },
  { key: 'all', label: 'All Time' },
];

export default function DoctorEarnings() {
  const [period, setPeriod] = useState('week');
  const [notification, setNotification] = useState(null);
  const [downloading, setDownloading] = useState(false);
  const [transactions, setTransactions] = useState([]);
  const [summary, setSummary] = useState({ totalNet: 0, totalGross: 0, totalFee: 0, consultations: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!notification) return undefined;
    const timer = setTimeout(() => setNotification(null), 3000);
    return () => clearTimeout(timer);
  }, [notification]);

  useEffect(() => {
    let mounted = true;
    const timer = setTimeout(() => {
      setLoading(true);
      setError('');
      doctorApi.getEarnings({ period })
        .then((data) => {
          if (!mounted) return;
          setTransactions((data.transactions || []).map(normalizeTransaction));
          setSummary({
            totalNet: data.summary?.totalNet || 0,
            totalGross: data.summary?.totalGross || 0,
            totalFee: data.summary?.totalFee || 0,
            consultations: data.summary?.consultations || data.total || 0,
          });
        })
        .catch((err) => {
          if (!mounted) return;
          setTransactions([]);
          setSummary({ totalNet: 0, totalGross: 0, totalFee: 0, consultations: 0 });
          setError(err.message || 'Unable to load earnings.');
        })
        .finally(() => {
          if (mounted) setLoading(false);
        });
    }, 0);
    return () => {
      mounted = false;
      clearTimeout(timer);
    };
  }, [period]);

  const earningsPagination = usePagination(transactions, 10);
  const totalNet = summary.totalNet;
  const totalGross = summary.totalGross;
  const totalFee = summary.totalFee;

  const handleDownloadStatement = () => {
    setDownloading(true);
    const rows = [
      ['Patient', 'Type', 'Concern', 'Date', 'Payment Amount', 'Payment ID', 'Order ID', 'Source', 'Your Fee', 'You Receive', 'Status'],
      ...transactions.map((item) => [
        item.patient,
        item.type,
        item.concern,
        item.date,
        `Rs. ${item.gross}`,
        item.paymentId,
        item.orderId,
        item.source,
        item.gross,
        item.net,
        item.status,
      ]),
    ];
    const csvContent = rows
      .map((row) => row.map((cell) => `"${String(cell ?? '').replace(/"/g, '""')}"`).join(','))
      .join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', `Earnings-Statement-${period}-${new Date().toISOString().split('T')[0]}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    setDownloading(false);
    setNotification({ type: 'success', msg: 'Statement downloaded' });
  };

  return (
    <div className="space-y-5">
      {notification && (
        <div className={`px-4 py-3 rounded-lg text-sm font-medium fixed top-4 right-4 z-40 ${notification.type === 'success' ? 'bg-emerald-100 text-emerald-700' : 'bg-blue-100 text-blue-700'}`}>
          {notification.msg}
        </div>
      )}

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-lg sm:text-xl font-bold text-slate-800">Earnings</h1>
          <p className="text-slate-500 text-sm sm:text-base">You receive 100% of consultation fees. No platform charges.</p>
        </div>
        <button
          onClick={handleDownloadStatement}
          disabled={downloading}
          className="px-3 sm:px-4 py-2 text-xs sm:text-sm font-semibold border border-slate-200 text-slate-600 hover:bg-slate-50 rounded-lg disabled:cursor-not-allowed disabled:opacity-60"
        >
          {downloading ? 'Downloading...' : 'Download Statement'}
        </button>
      </div>

      <div className="bg-emerald-50 border border-emerald-200 rounded-lg p-4">
        <p className="text-xs sm:text-sm text-emerald-800">
          <span className="font-semibold">Good News:</span> You receive the full consultation fee. No platform commission is deducted. Settlements are processed within 3 days.
        </p>
      </div>
      {error && <div className="rounded-lg border border-red-100 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>}

      <div className="flex flex-wrap gap-2">
        {PERIOD_FILTERS.map((item) => (
          <button
            key={item.key}
            onClick={() => setPeriod(item.key)}
            className={`px-2.5 sm:px-3 py-1 sm:py-1.5 rounded-full text-xs sm:text-sm font-medium ${period === item.key ? 'bg-emerald-600 text-white' : 'bg-white border border-slate-200 text-slate-600'}`}
          >
            {item.label}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[
          { label: 'Your Earnings', value: `Rs. ${totalNet.toLocaleString('en-IN')}`, color: 'text-emerald-600' },
          { label: 'Gross Revenue', value: `Rs. ${totalGross.toLocaleString('en-IN')}`, color: 'text-blue-600' },
          { label: 'Platform Fee', value: `Rs. ${totalFee.toLocaleString('en-IN')}`, color: 'text-emerald-500' },
          { label: 'Consultations', value: String(summary.consultations || transactions.length), color: 'text-purple-600' },
        ].map((item) => (
          <div key={item.label} className="bg-white rounded-lg border border-slate-200 p-4">
            <p className={`text-lg sm:text-xl font-extrabold ${item.color}`}>{item.value}</p>
            <p className="text-xs sm:text-sm text-slate-500">{item.label}</p>
          </div>
        ))}
      </div>

      <div className="bg-white rounded-lg border border-slate-200">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-slate-50">
              <tr>
                {['Patient', 'Type', 'Concern', 'Date', 'Payment', 'Your Fee', 'You Receive', 'Status'].map((heading) => (
                  <th key={heading} className="text-left px-2.5 sm:px-4 py-2 sm:py-3 text-xs sm:text-sm font-semibold">{heading}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {loading && (
                <tr>
                  <td colSpan={8} className="px-4 py-6 text-center text-sm text-slate-500">Loading earnings...</td>
                </tr>
              )}
              {!loading && earningsPagination.paginatedItems.map((item) => (
                <tr key={item.id}>
                  <td className="px-2.5 sm:px-4 py-2 sm:py-3 text-xs sm:text-sm">{item.patient}</td>
                  <td className="px-2.5 sm:px-4 py-2 sm:py-3 text-xs sm:text-sm">
                    <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${TYPE_COLORS[item.type] || 'bg-slate-100 text-slate-600'}`}>
                      {item.type}
                    </span>
                  </td>
                  <td className="px-2.5 sm:px-4 py-2 sm:py-3 text-xs sm:text-sm">{item.concern}</td>
                  <td className="px-2.5 sm:px-4 py-2 sm:py-3 text-xs sm:text-sm">{item.date}</td>
                  <td className="px-2.5 sm:px-4 py-2 sm:py-3 text-xs sm:text-sm">
                    <p className="font-semibold text-emerald-700">Paid Rs. {item.gross}</p>
                    <p className="font-medium text-slate-700">{item.paymentId || item.orderId || '-'}</p>
                    <p className="text-[10px] uppercase tracking-wide text-slate-400">{item.source}</p>
                  </td>
                  <td className="px-2.5 sm:px-4 py-2 sm:py-3 text-xs sm:text-sm">Rs. {item.gross}</td>
                  <td className="px-2.5 sm:px-4 py-2 sm:py-3 text-xs sm:text-sm font-semibold text-emerald-600">Rs. {item.net} (100%)</td>
                  <td className="px-2.5 sm:px-4 py-2 sm:py-3 text-xs sm:text-sm">
                    <span className="text-[10px] sm:text-xs bg-emerald-100 text-emerald-700 px-1.5 sm:px-2 py-0.5 sm:py-1 rounded-full">{item.status}</span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {!loading && transactions.length === 0 && (
            <p className="px-4 py-6 text-sm text-slate-500">No paid consultations found for this period.</p>
          )}
        </div>
        <Pagination {...earningsPagination} onPageChange={earningsPagination.setPage} />
      </div>
    </div>
  );
}

function normalizeTransaction(item) {
  return {
    id: item.id || item.transactionId || item.consultationId || `${item.patient}-${item.date}`,
    patient: item.patient || item.patientAlias || 'Patient',
    type: item.type || item.mode || 'Consultation',
    concern: item.concern || item.title || 'Consultation',
    date: item.date || formatDate(item.paidAt || item.created_at),
    source: item.source || 'payment',
    paymentId: item.paymentId || '',
    orderId: item.orderId || '',
    gross: Number(item.gross ?? item.amount ?? 0),
    net: Number(item.net ?? item.amount ?? 0),
    status: item.status || 'Paid',
  };
}

function formatDate(value) {
  if (!value) return '-';
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? String(value) : parsed.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
}
