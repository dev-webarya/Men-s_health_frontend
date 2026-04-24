import React, { useState } from 'react';

const mockRatings = [
  { id: 'RAT001', doctor: 'Dr. Sneha Kapoor', patient: 'Arjun Mehta', rating: 5, comment: 'Excellent consultation, very helpful!', date: 'Apr 6, 2026', status: 'approved' },
  { id: 'RAT002', doctor: 'Dr. Arun Iyer', patient: 'Rahul Sharma', rating: 2, comment: 'Doctor was late and seemed rushed.', date: 'Apr 5, 2026', status: 'flagged' },
  { id: 'RAT003', doctor: 'Dr. Priya Nair', patient: 'Dev Nair', rating: 5, comment: 'Great advice, feeling much better!', date: 'Apr 4, 2026', status: 'approved' },
  { id: 'RAT004', doctor: 'Dr. Sneha Kapoor', patient: 'User4423', rating: 1, comment: 'Spam review test', date: 'Apr 3, 2026', status: 'hidden' },
];

export default function AdminRatings() {
  const [ratings, setRatings] = useState(mockRatings);
  const [filter, setFilter] = useState('all');
  const [search, setSearch] = useState('');

  const filtered = ratings.filter(r => {
    const matchFilter = filter === 'all' || r.status === filter;
    const matchSearch = r.doctor.toLowerCase().includes(search.toLowerCase()) ||
      r.patient.toLowerCase().includes(search.toLowerCase());
    return matchFilter && matchSearch;
  });

  const avgRating = (ratings.reduce((sum, r) => sum + r.rating, 0) / ratings.length).toFixed(1);

  const statusStyles = {
    approved: 'bg-emerald-100 text-emerald-700',
    flagged: 'bg-red-100 text-red-600',
    hidden: 'bg-slate-100 text-slate-500',
  };

  const changeStatus = (id, status) => setRatings(prev => prev.map(r => r.id === id ? { ...r, status } : r));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold text-slate-800">Rating Management</h1>
        <p className="text-slate-500 text-base">Average Rating: <span className="font-bold text-amber-500">⭐ {avgRating}</span> · {ratings.length} total reviews</p>
      </div>

      {/* Controls */}
      <div className="flex flex-col gap-3">
        <input
          className="border border-slate-200 rounded-xl px-4 py-2 text-base focus:outline-none focus:ring-2 focus:ring-purple-200"
          placeholder="Search by doctor or patient…"
          value={search}
          onChange={e => setSearch(e.target.value)}
        />
        <div className="flex gap-2 flex-wrap">
          <span className="text-base text-slate-400 self-center">Status:</span>
          {['all', 'approved', 'flagged', 'hidden'].map(f => (
            <button key={f} onClick={() => setFilter(f)} className={`px-3 py-1.5 rounded-xl text-base font-medium capitalize ${filter === f ? 'bg-purple-600 text-white' : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'}`}>{f}</button>
          ))}
        </div>
      </div>

      {/* Table */}
      <div className="bg-white rounded-2xl border border-slate-100 overflow-x-auto">
        <table className="w-full text-base">
          <thead className="bg-slate-50 border-b border-slate-100">
            <tr>
              {['ID', 'Doctor', 'Patient', 'Rating', 'Comment', 'Date', 'Status', 'Actions'].map(h => (
                <th key={h} className="px-4 py-3 text-left text-base font-semibold text-slate-500 uppercase tracking-wide">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-50">
            {filtered.map(r => (
              <tr key={r.id} className="hover:bg-slate-50">
                <td className="px-4 py-3 font-mono text-base text-slate-500">{r.id}</td>
                <td className="px-4 py-3 text-slate-700 font-medium">{r.doctor}</td>
                <td className="px-4 py-3 text-slate-600">{r.patient}</td>
                <td className="px-4 py-3">
                  <span className="text-amber-500">{'⭐'.repeat(r.rating)}</span>
                </td>
                <td className="px-4 py-3 text-slate-500 max-w-xs truncate">{r.comment}</td>
                <td className="px-4 py-3 text-slate-400">{r.date}</td>
                <td className="px-4 py-3">
                  <span className={`text-base px-2.5 py-1 rounded-full font-medium ${statusStyles[r.status]}`}>{r.status}</span>
                </td>
                <td className="px-4 py-3">
                  <div className="flex gap-2">
                    {r.status !== 'approved' && (
                      <button onClick={() => changeStatus(r.id, 'approved')} className="text-base bg-emerald-50 text-emerald-700 px-2 py-1 rounded-lg hover:bg-emerald-100">Approve</button>
                    )}
                    {r.status !== 'hidden' && (
                      <button onClick={() => changeStatus(r.id, 'hidden')} className="text-base bg-slate-50 text-slate-600 px-2 py-1 rounded-lg hover:bg-slate-100">Hide</button>
                    )}
                    {r.status !== 'flagged' && r.rating <= 2 && (
                      <button onClick={() => changeStatus(r.id, 'flagged')} className="text-base bg-red-50 text-red-600 px-2 py-1 rounded-lg hover:bg-red-100">Flag</button>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
