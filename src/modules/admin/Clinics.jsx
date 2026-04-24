import React, { useState } from 'react';

const mockCenters = [
  { id: 'CLI001', name: 'Apollo Men\'s Health Center', address: '123 Main St, Mumbai', doctors: 5, status: 'verified', joined: 'Dec 1, 2025' },
  { id: 'CLI002', name: 'Max Healthcare', address: '456 Park Ave, Delhi', doctors: 3, status: 'pending', joined: 'Apr 5, 2026' },
  { id: 'CLI003', name: 'Fortis Urology Center', address: '789 Medical Complex, Bangalore', doctors: 2, status: 'verified', joined: 'Jan 15, 2026' },
];

export default function AdminCenters() {
  const [centers, setCenters] = useState(mockCenters);
  const [filter, setFilter] = useState('all');
  const [search, setSearch] = useState('');

  const filtered = centers.filter(c => {
    const matchFilter = filter === 'all' || c.status === filter;
    const matchSearch = c.name.toLowerCase().includes(search.toLowerCase()) ||
      c.address.toLowerCase().includes(search.toLowerCase());
    return matchFilter && matchSearch;
  });

  const changeStatus = (id, status) => setCenters(prev => prev.map(c => c.id === id ? { ...c, status } : c));

  const statusStyles = {
    verified: 'bg-emerald-100 text-emerald-700',
    pending: 'bg-orange-100 text-orange-700',
    rejected: 'bg-slate-100 text-slate-500',
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold text-slate-800">Care Center Management</h1>
        <p className="text-slate-500 text-base">{centers.length} registered centers · {centers.filter(c => c.status === 'pending').length} pending approval</p>
      </div>

      {/* Controls */}
      <div className="flex flex-col sm:flex-row gap-3">
        <input
          className="border border-slate-200 rounded-xl px-4 py-2 text-base flex-1 focus:outline-none focus:ring-2 focus:ring-purple-200"
          placeholder="Search by name or address…"
          value={search}
          onChange={e => setSearch(e.target.value)}
        />
        <div className="flex gap-2 flex-wrap">
          {['all', 'verified', 'pending'].map(f => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={`px-4 py-2 rounded-xl text-base font-medium capitalize ${filter === f ? 'bg-purple-600 text-white' : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'}`}
            >{f}</button>
          ))}
        </div>
      </div>

      {/* Table */}
      <div className="bg-white rounded-2xl border border-slate-100 overflow-x-auto">
        <table className="w-full text-base">
          <thead className="bg-slate-50 border-b border-slate-100">
            <tr>
              {['Center', 'Address', 'Doctors', 'Joined', 'Status', 'Actions'].map(h => (
                <th key={h} className="px-4 py-3 text-left text-base font-semibold text-slate-500 uppercase tracking-wide">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-50">
            {filtered.map(c => (
              <tr key={c.id} className="hover:bg-slate-50">
                <td className="px-4 py-3">
                  <p className="font-semibold text-slate-800">{c.name}</p>
                  <p className="text-base text-slate-400">{c.id}</p>
                </td>
                <td className="px-4 py-3 text-slate-600">{c.address}</td>
                <td className="px-4 py-3 text-slate-600">{c.doctors}</td>
                <td className="px-4 py-3 text-slate-400">{c.joined}</td>
                <td className="px-4 py-3">
                  <span className={`text-base px-2.5 py-1 rounded-full font-medium ${statusStyles[c.status]}`}>{c.status}</span>
                </td>
                <td className="px-4 py-3">
                  <div className="flex gap-2">
                    {c.status === 'pending' && (
                      <>
                        <button onClick={() => changeStatus(c.id, 'verified')} className="text-base bg-emerald-50 text-emerald-700 px-3 py-1.5 rounded-lg hover:bg-emerald-100">Approve</button>
                        <button onClick={() => changeStatus(c.id, 'rejected')} className="text-base bg-red-50 text-red-500 px-3 py-1.5 rounded-lg hover:bg-red-100">Reject</button>
                      </>
                    )}
                    {c.status === 'verified' && (
                      <button className="text-base bg-blue-50 text-blue-600 px-3 py-1.5 rounded-lg hover:bg-blue-100">View Doctors</button>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {filtered.length === 0 && (
          <div className="py-12 text-center text-slate-400">No centers match your filter.</div>
        )}
      </div>
    </div>
  );
}
