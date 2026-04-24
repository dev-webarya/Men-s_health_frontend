import React, { useState } from 'react';

const mockAppointments = [
  { id: 'APT001', patient: 'Arjun Mehta', doctor: 'Dr. Sneha Kapoor', location: 'Apollo Center', date: 'Apr 8, 2026', time: '10:00 AM', status: 'booked' },
  { id: 'APT002', patient: 'Rahul Sharma', doctor: 'Dr. Arun Iyer', location: 'Max Healthcare', date: 'Apr 7, 2026', time: '2:30 PM', status: 'completed' },
  { id: 'APT003', patient: 'Dev Nair', doctor: null, location: 'Apollo Center', date: 'Apr 9, 2026', time: '11:00 AM', status: 'booked' },
];

export default function AdminAppointments() {
  const [appointments, setAppointments] = useState(mockAppointments);
  const [filter, setFilter] = useState('all');
  const [search, setSearch] = useState('');

  const filtered = appointments.filter(a => {
    const matchFilter = filter === 'all' || a.status === filter;
    const matchSearch = a.patient.toLowerCase().includes(search.toLowerCase()) ||
      a.doctor?.toLowerCase().includes(search.toLowerCase());
    return matchFilter && matchSearch;
  });

  const statusStyles = {
    booked: 'bg-blue-100 text-blue-700',
    completed: 'bg-emerald-100 text-emerald-700',
    cancelled: 'bg-red-100 text-red-600',
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold text-slate-800">Appointment Management</h1>
        <p className="text-slate-500 text-base">{appointments.length} total appointments · {appointments.filter(a => a.status === 'booked').length} upcoming</p>
      </div>

      {/* Controls */}
      <div className="flex flex-col gap-3">
        <input
          className="border border-slate-200 rounded-xl px-4 py-2 text-base focus:outline-none focus:ring-2 focus:ring-purple-200"
          placeholder="Search by patient or doctor…"
          value={search}
          onChange={e => setSearch(e.target.value)}
        />
        <div className="flex gap-2 flex-wrap">
          <span className="text-base text-slate-400 self-center">Status:</span>
          {['all', 'booked', 'completed', 'cancelled'].map(f => (
            <button key={f} onClick={() => setFilter(f)} className={`px-3 py-1.5 rounded-xl text-base font-medium capitalize ${filter === f ? 'bg-purple-600 text-white' : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'}`}>{f}</button>
          ))}
        </div>
      </div>

      {/* Table */}
      <div className="bg-white rounded-2xl border border-slate-100 overflow-x-auto">
        <table className="w-full text-base">
          <thead className="bg-slate-50 border-b border-slate-100">
            <tr>
              {['ID', 'Patient', 'Doctor', 'Location', 'Date & Time', 'Status', 'Action'].map(h => (
                <th key={h} className="px-4 py-3 text-left text-base font-semibold text-slate-500 uppercase tracking-wide">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-50">
            {filtered.map(a => (
              <tr key={a.id} className="hover:bg-slate-50">
                <td className="px-4 py-3 font-mono text-base text-slate-500">{a.id}</td>
                <td className="px-4 py-3 text-slate-700 font-medium">{a.patient}</td>
                <td className="px-4 py-3 text-slate-600">{a.doctor || <span className="text-red-500">Unassigned</span>}</td>
                <td className="px-4 py-3 text-slate-600">{a.location}</td>
                <td className="px-4 py-3 text-slate-600">
                  <div>{a.date}</div>
                  <div className="text-slate-400 text-sm">{a.time}</div>
                </td>
                <td className="px-4 py-3">
                  <span className={`text-base px-2.5 py-1 rounded-full font-medium ${statusStyles[a.status]}`}>{a.status}</span>
                </td>
                <td className="px-4 py-3">
                  <button className="text-base text-blue-600 hover:text-blue-700 font-medium hover:underline">View</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
