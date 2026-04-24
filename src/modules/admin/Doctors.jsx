import React, { useState } from 'react';

const mockDoctors = [
  { id: 'DOC001', name: 'Dr. Sneha Kapoor', specialty: "Men's Health", exp: '8 yrs', email: 'sneha@care.com', joined: 'Dec 1, 2025', consultations: 342, status: 'verified' },
  { id: 'DOC002', name: 'Dr. Arun Iyer', specialty: 'Urology', exp: '12 yrs', email: 'arun.i@care.com', joined: 'Jan 15, 2026', consultations: 187, status: 'verified' },
  { id: 'DOC003', name: 'Dr. Raj Patel', specialty: 'Urology', exp: '7 yrs', email: 'raj.p@care.com', joined: 'Apr 5, 2026', consultations: 0, status: 'pending' },
  { id: 'DOC004', name: 'Dr. Meera Sharma', specialty: "Men's Health", exp: '5 yrs', email: 'meera.s@care.com', joined: 'Apr 4, 2026', consultations: 0, status: 'pending' },
  { id: 'DOC005', name: 'Dr. Vikram Singh', specialty: 'Andrology', exp: '10 yrs', email: 'vikram.s@care.com', joined: 'Apr 3, 2026', consultations: 0, status: 'pending' },
  { id: 'DOC006', name: 'Dr. Priya Nair', specialty: 'Psychiatry', exp: '6 yrs', email: 'priya.n@care.com', joined: 'Feb 20, 2026', consultations: 212, status: 'suspended' },
];

export default function AdminDoctors() {
  const [doctors, setDoctors] = useState(mockDoctors);
  const [filter, setFilter] = useState('all');
  const [search, setSearch] = useState('');

  const filtered = doctors.filter(d => {
    const matchFilter = filter === 'all' || d.status === filter;
    const matchSearch = d.name.toLowerCase().includes(search.toLowerCase()) ||
      d.specialty.toLowerCase().includes(search.toLowerCase());
    return matchFilter && matchSearch;
  });

  const changeStatus = (id, status) => setDoctors(prev => prev.map(d => d.id === id ? { ...d, status } : d));

  const statusStyles = {
    verified: 'bg-emerald-100 text-emerald-700',
    pending: 'bg-orange-100 text-orange-700',
    suspended: 'bg-red-100 text-red-600',
    rejected: 'bg-slate-100 text-slate-500',
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold text-slate-800">Doctor Management</h1>
        <p className="text-slate-500 text-base">{doctors.length} registered doctors · {doctors.filter(d => d.status === 'pending').length} pending approval</p>
      </div>

      {/* Controls */}
      <div className="flex flex-col sm:flex-row gap-3">
        <input
          className="border border-slate-200 rounded-xl px-4 py-2 text-base flex-1 focus:outline-none focus:ring-2 focus:ring-purple-200"
          placeholder="Search by name or specialty…"
          value={search}
          onChange={e => setSearch(e.target.value)}
        />
        <div className="flex gap-2 flex-wrap">
          {['all', 'verified', 'pending', 'suspended'].map(f => (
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
              {['Doctor', 'Specialty', 'Experience', 'Joined', 'Consultations', 'Status', 'Actions'].map(h => (
                <th key={h} className="px-4 py-3 text-left text-base font-semibold text-slate-500 uppercase tracking-wide">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-50">
            {filtered.map(d => (
              <tr key={d.id} className="hover:bg-slate-50">
                <td className="px-4 py-3">
                  <p className="font-semibold text-slate-800">{d.name}</p>
                  <p className="text-base text-slate-400">{d.email}</p>
                </td>
                <td className="px-4 py-3 text-slate-600">{d.specialty}</td>
                <td className="px-4 py-3 text-slate-600">{d.exp}</td>
                <td className="px-4 py-3 text-slate-400">{d.joined}</td>
                <td className="px-4 py-3 text-slate-600">{d.consultations}</td>
                <td className="px-4 py-3">
                  <span className={`text-base px-2.5 py-1 rounded-full font-medium ${statusStyles[d.status]}`}>{d.status}</span>
                </td>
                <td className="px-4 py-3">
                  <div className="flex gap-2">
                    {d.status === 'pending' && (
                      <>
                        <button onClick={() => changeStatus(d.id, 'verified')} className="text-base bg-emerald-50 text-emerald-700 px-3 py-1.5 rounded-lg hover:bg-emerald-100">Approve</button>
                        <button onClick={() => changeStatus(d.id, 'rejected')} className="text-base bg-red-50 text-red-500 px-3 py-1.5 rounded-lg hover:bg-red-100">Reject</button>
                      </>
                    )}
                    {d.status === 'verified' && (
                      <button onClick={() => changeStatus(d.id, 'suspended')} className="text-base bg-orange-50 text-orange-600 px-3 py-1.5 rounded-lg hover:bg-orange-100">Suspend</button>
                    )}
                    {(d.status === 'suspended' || d.status === 'rejected') && (
                      <button onClick={() => changeStatus(d.id, 'verified')} className="text-base bg-blue-50 text-blue-600 px-3 py-1.5 rounded-lg hover:bg-blue-100">Reinstate</button>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {filtered.length === 0 && (
          <div className="py-12 text-center text-slate-400">No doctors match your filter.</div>
        )}
      </div>
    </div>
  );
}


