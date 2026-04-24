import React, { useState } from 'react';

const mockPayments = [
  { id: 'PAY001', patient: 'Arjun Mehta', doctor: 'Dr. Sneha Kapoor', type: 'Video', amount: '₹699', status: 'success', date: 'Apr 6, 2026' },
  { id: 'PAY002', patient: 'Rahul Sharma', doctor: 'Dr. Arun Iyer', type: 'Chat', amount: '₹399', status: 'failed', date: 'Apr 5, 2026' },
  { id: 'PAY003', patient: 'Dev Nair', doctor: 'Dr. Priya Nair', type: 'Audio', amount: '₹499', status: 'success', date: 'Apr 4, 2026' },
  { id: 'PAY004', patient: 'User4423', doctor: 'Dr. Sneha Kapoor', type: 'Message', amount: '₹299', status: 'pending', date: 'Apr 3, 2026' },
];

export default function AdminPayments() {
  const [payments, setPayments] = useState(mockPayments);
  const [filter, setFilter] = useState('all');
  const [search, setSearch] = useState('');

  const filtered = payments.filter(p => {
    const matchFilter = filter === 'all' || p.status === filter;
    const matchSearch = p.patient.toLowerCase().includes(search.toLowerCase()) ||
      p.id.toLowerCase().includes(search.toLowerCase());
    return matchFilter && matchSearch;
  });

  const totalRevenue = payments
    .filter(p => p.status === 'success')
    .reduce((sum, p) => sum + parseInt(p.amount.replace('₹', '')), 0);

  const statusStyles = {
    success: 'bg-emerald-100 text-emerald-700',
    failed: 'bg-red-100 text-red-600',
    pending: 'bg-orange-100 text-orange-700',
    refunded: 'bg-slate-100 text-slate-500',
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold text-slate-800">Payment Management</h1>
        <p className="text-slate-500 text-base">Total Revenue: <span className="font-bold text-emerald-600">₹{totalRevenue.toLocaleString()}</span></p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {[
          { label: 'Total', value: payments.length, color: 'blue' },
          { label: 'Success', value: payments.filter(p => p.status === 'success').length, color: 'emerald' },
          { label: 'Failed', value: payments.filter(p => p.status === 'failed').length, color: 'red' },
          { label: 'Pending', value: payments.filter(p => p.status === 'pending').length, color: 'orange' },
        ].map(s => (
          <div key={s.label} className={`bg-${s.color}-50 border border-${s.color}-100 rounded-xl p-4`}>
            <p className={`text-base font-semibold text-${s.color}-700`}>{s.value}</p>
            <p className={`text-base text-${s.color}-600`}>{s.label}</p>
          </div>
        ))}
      </div>

      {/* Controls */}
      <div className="flex flex-col gap-3">
        <input
          className="border border-slate-200 rounded-xl px-4 py-2 text-base focus:outline-none focus:ring-2 focus:ring-purple-200"
          placeholder="Search by ID or patient…"
          value={search}
          onChange={e => setSearch(e.target.value)}
        />
        <div className="flex gap-2 flex-wrap">
          <span className="text-base text-slate-400 self-center">Status:</span>
          {['all', 'success', 'failed', 'pending', 'refunded'].map(f => (
            <button key={f} onClick={() => setFilter(f)} className={`px-3 py-1.5 rounded-xl text-base font-medium capitalize ${filter === f ? 'bg-purple-600 text-white' : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'}`}>{f}</button>
          ))}
        </div>
      </div>

      {/* Table */}
      <div className="bg-white rounded-2xl border border-slate-100 overflow-x-auto">
        <table className="w-full text-base">
          <thead className="bg-slate-50 border-b border-slate-100">
            <tr>
              {['ID', 'Patient', 'Doctor', 'Type', 'Amount', 'Status', 'Date', 'Action'].map(h => (
                <th key={h} className="px-4 py-3 text-left text-base font-semibold text-slate-500 uppercase tracking-wide">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-50">
            {filtered.map(p => (
              <tr key={p.id} className="hover:bg-slate-50">
                <td className="px-4 py-3 font-mono text-base text-slate-500">{p.id}</td>
                <td className="px-4 py-3 text-slate-700 font-medium">{p.patient}</td>
                <td className="px-4 py-3 text-slate-600">{p.doctor}</td>
                <td className="px-4 py-3 text-slate-600">{p.type}</td>
                <td className="px-4 py-3 font-semibold text-slate-700">{p.amount}</td>
                <td className="px-4 py-3">
                  <span className={`text-base px-2.5 py-1 rounded-full font-medium ${statusStyles[p.status]}`}>{p.status}</span>
                </td>
                <td className="px-4 py-3 text-slate-400">{p.date}</td>
                <td className="px-4 py-3">
                  <button className="text-base text-blue-600 hover:text-blue-700 font-medium hover:underline">Invoice</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
