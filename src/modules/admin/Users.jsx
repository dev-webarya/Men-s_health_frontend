import React, { useState } from 'react';

const mockUsers = [
  { id: 'USR001', name: 'Arjun Mehta', email: 'arjun@example.com', joined: 'Jan 12, 2026', consultations: 8, status: 'active', verified: true },
  { id: 'USR002', name: 'Anonymous User', email: 'user9811@anon.local', joined: 'Feb 3, 2026', consultations: 3, status: 'active', verified: true },
  { id: 'USR003', name: 'Rahul Sharma', email: 'rahul.s@example.com', joined: 'Mar 20, 2026', consultations: 1, status: 'active', verified: false },
  { id: 'USR004', name: 'Karan Patel', email: 'karan@example.com', joined: 'Mar 25, 2026', consultations: 5, status: 'banned', verified: true },
  { id: 'USR005', name: 'Anonymous User', email: 'user4423@anon.local', joined: 'Apr 1, 2026', consultations: 0, status: 'active', verified: false },
  { id: 'USR006', name: 'Dev Nair', email: 'dev.n@example.com', joined: 'Apr 4, 2026', consultations: 2, status: 'active', verified: true },
];

export default function AdminUsers() {
  const [users, setUsers] = useState(mockUsers);
  const [filter, setFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [verifyFilter, setVerifyFilter] = useState('all');

  const filtered = users.filter(u => {
    const matchFilter = filter === 'all' || u.status === filter;
    const matchVerify = verifyFilter === 'all' || (verifyFilter === 'verified' ? u.verified : !u.verified);
    const matchSearch = u.name.toLowerCase().includes(search.toLowerCase()) ||
      u.id.toLowerCase().includes(search.toLowerCase()) ||
      u.email.toLowerCase().includes(search.toLowerCase());
    return matchFilter && matchVerify && matchSearch;
  });

  const toggleBan = id => setUsers(prev => prev.map(u => u.id === id ? { ...u, status: u.status === 'banned' ? 'active' : 'banned' } : u));
  const toggleVerify = id => setUsers(prev => prev.map(u => u.id === id ? { ...u, verified: !u.verified } : u));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold text-slate-800">User Management</h1>
        <p className="text-slate-500 text-base">{users.length} total registered users • {users.filter(u => !u.verified).length} pending verification</p>
      </div>

      {/* Controls */}
      <div className="flex flex-col gap-3">
        <input
          className="border border-slate-200 rounded-xl px-4 py-2 text-base focus:outline-none focus:ring-2 focus:ring-purple-200"
          placeholder="Search by name, ID or email…"
          value={search}
          onChange={e => setSearch(e.target.value)}
        />
        <div className="flex gap-2 flex-wrap">
          <span className="text-base text-slate-400 self-center">Status:</span>
          {['all', 'active', 'banned'].map(f => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={`px-4 py-2 rounded-xl text-base font-medium capitalize ${filter === f ? 'bg-purple-600 text-white' : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'}`}
            >{f}</button>
          ))}
          <span className="text-base text-slate-400 self-center ml-2">Verification:</span>
          {['all', 'verified', 'pending'].map(f => (
            <button
              key={f}
              onClick={() => setVerifyFilter(f)}
              className={`px-4 py-2 rounded-xl text-base font-medium capitalize ${verifyFilter === f ? 'bg-purple-600 text-white' : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'}`}
            >{f}</button>
          ))}
        </div>
      </div>

      {/* Table */}
      <div className="bg-white rounded-2xl border border-slate-100 overflow-hidden">
        <table className="w-full text-base">
          <thead className="bg-slate-50 border-b border-slate-100">
            <tr>
              {['User ID', 'Name', 'Email', 'Joined', 'Consultations', 'Status', 'Verification', 'Actions'].map(h => (
                <th key={h} className="px-4 py-3 text-left text-base font-semibold text-slate-500 uppercase tracking-wide">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-50">
            {filtered.map(u => (
              <tr key={u.id} className="hover:bg-slate-50">
                <td className="px-4 py-3 font-mono text-base text-slate-500">{u.id}</td>
                <td className="px-4 py-3 font-medium text-slate-800">{u.name}</td>
                <td className="px-4 py-3 text-slate-500">{u.email}</td>
                <td className="px-4 py-3 text-slate-400">{u.joined}</td>
                <td className="px-4 py-3 text-slate-600">{u.consultations}</td>
                <td className="px-4 py-3">
                  <span className={`text-base px-2.5 py-1 rounded-full font-medium ${u.status === 'active' ? 'bg-emerald-100 text-emerald-700' : 'bg-red-100 text-red-600'}`}>
                    {u.status}
                  </span>
                </td>
                <td className="px-4 py-3">
                  <span className={`text-base px-2.5 py-1 rounded-full font-medium ${u.verified ? 'bg-emerald-100 text-emerald-700' : 'bg-orange-100 text-orange-700'}`}>
                    {u.verified ? '✓ Verified' : '⏳ Pending'}
                  </span>
                </td>
                <td className="px-4 py-3">
                  <div className="flex gap-2">
                    {!u.verified && (
                      <button
                        onClick={() => toggleVerify(u.id)}
                        className="text-base bg-emerald-50 text-emerald-700 px-3 py-1.5 rounded-lg hover:bg-emerald-100 font-medium"
                      >Verify</button>
                    )}
                    {u.verified && (
                      <button
                        onClick={() => toggleVerify(u.id)}
                        className="text-base bg-orange-50 text-orange-600 px-3 py-1.5 rounded-lg hover:bg-orange-100 font-medium"
                      >Unverify</button>
                    )}
                    <button
                      onClick={() => toggleBan(u.id)}
                      className={`text-base px-3 py-1.5 rounded-lg font-medium ${u.status === 'active' ? 'bg-red-50 text-red-500 hover:bg-red-100' : 'bg-blue-50 text-blue-600 hover:bg-blue-100'}`}
                    >{u.status === 'active' ? 'Ban' : 'Unban'}</button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {filtered.length === 0 && (
          <div className="py-12 text-center text-slate-400">No users match your filter.</div>
        )}
      </div>
    </div>
  );
}


