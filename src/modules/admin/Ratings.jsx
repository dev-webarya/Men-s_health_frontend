import React, { useEffect, useState } from 'react';
import { adminApi } from '../../apis/backendEndpoints';
import { Pagination } from '../../components/common/Pagination';

export default function AdminRatings() {
  const [ratings, setRatings] = useState([]);
  const [filter, setFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [selectedRating, setSelectedRating] = useState(null);
  const [metrics, setMetrics] = useState(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const itemsPerPage = 10;

  useEffect(() => {
    let mounted = true;
    const loadRatings = async () => {
      setLoading(true);
      setLoadError('');
      try {
        const data = await adminApi.getRatings({ status_filter: filter, search });
        if (!mounted) return;
        setRatings(data.ratings || []);
        setMetrics(data.metrics || null);
      } catch (error) {
        if (!mounted) return;
        setRatings([]);
        setMetrics(null);
        setLoadError(error.message || 'Unable to load ratings');
      } finally {
        if (mounted) setLoading(false);
      }
    };
    loadRatings();
    return () => {
      mounted = false;
    };
  }, [filter, search]);

  useEffect(() => {
    const url = adminApi.websocketUrl();
    if (!url) return undefined;
    const socket = new WebSocket(url);
    socket.onmessage = (event) => {
      const data = JSON.parse(event.data);
      if (data.event !== 'rating_updated') return;
      setRatings(prev => prev.map(r => r.id === data.payload.id ? { ...r, ...data.payload } : r));
      setSelectedRating(prev => prev?.id === data.payload.id ? { ...prev, ...data.payload } : prev);
    };
    return () => socket.close();
  }, []);

  const filtered = ratings.filter(r => {
    const query = search.toLowerCase();
    const matchFilter = filter === 'all' || r.status === filter;
    const matchSearch = (r.doctor || '').toLowerCase().includes(query) ||
      (r.patient || '').toLowerCase().includes(query) ||
      (r.id || '').toLowerCase().includes(query);
    return matchFilter && matchSearch;
  });
  const paginated = filtered.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage);
  const totalPages = Math.ceil(filtered.length / itemsPerPage);

  useEffect(() => {
    setCurrentPage(1);
  }, [filter, search]);

  const avgRating = metrics?.averageRating ?? (ratings.length ? (ratings.reduce((sum, r) => sum + Number(r.rating || 0), 0) / ratings.length).toFixed(1) : '0.0');

  const statusStyles = {
    approved: 'bg-emerald-100 text-emerald-700',
    flagged: 'bg-red-100 text-red-600',
    hidden: 'bg-slate-100 text-slate-500',
  };

  const changeStatus = async (id, status) => {
    const previous = ratings;
    setRatings(prev => prev.map(r => r.id === id ? { ...r, status } : r));
    try {
      const data = await adminApi.updateRatingStatus(id, { status });
      setRatings(prev => prev.map(r => r.id === id ? { ...r, ...data } : r));
      setSelectedRating(prev => prev?.id === id ? { ...prev, ...data } : prev);
    } catch (error) {
      setRatings(previous);
      setLoadError(error.message || 'Unable to update rating');
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold text-slate-800">Rating Management</h1>
        <p className="text-slate-500 text-base">Average Rating: <span className="font-bold text-amber-500">Star {avgRating}</span> - {metrics?.total ?? ratings.length} total reviews</p>
      </div>

      <div className="flex flex-col gap-3">
        <input
          className="border border-slate-200 rounded-xl px-4 py-2 text-base focus:outline-none focus:ring-2 focus:ring-purple-200"
          placeholder="Search by doctor, patient or ID..."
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

      {loadError && (
        <div className="rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-sm text-red-700">{loadError}</div>
      )}

      <div className="bg-white rounded-2xl border border-slate-100 overflow-x-auto">
        <table className="w-full text-base">
          <thead className="bg-slate-50 border-b border-slate-100">
            <tr>
              {['ID', 'Doctor', 'Patient', 'Rating', 'Status', 'Action'].map(h => (
                <th key={h} className="px-4 py-3 text-left text-base font-semibold text-slate-500 uppercase tracking-wide">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-50">
            {loading && (
              <tr><td colSpan={6} className="px-4 py-10 text-center text-slate-500">Loading ratings...</td></tr>
            )}
            {!loading && paginated.length === 0 && (
              <tr><td colSpan={6} className="px-4 py-10 text-center text-slate-500">No ratings found.</td></tr>
            )}
            {!loading && paginated.map(r => (
              <tr key={r.id} className="hover:bg-slate-50">
                <td className="px-4 py-3 font-mono text-base text-slate-500">{r.id}</td>
                <td className="px-4 py-3 text-slate-700 font-medium">{r.doctor}</td>
                <td className="px-4 py-3 text-slate-600">{r.patient}</td>
                <td className="px-4 py-3 text-amber-500">{Number(r.rating || 0).toFixed(1)}</td>
                <td className="px-4 py-3">
                  <span className={`text-base px-2.5 py-1 rounded-full font-medium ${statusStyles[r.status] || 'bg-slate-100 text-slate-600'}`}>{r.status}</span>
                </td>
                <td className="px-4 py-3">
                  <button onClick={() => setSelectedRating(r)} className="text-base text-blue-600 hover:text-blue-700 font-medium hover:underline">View</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        <div className="px-4 pb-4">
          <Pagination currentPage={currentPage} totalPages={totalPages} onPageChange={setCurrentPage} itemsPerPage={itemsPerPage} totalItems={filtered.length} />
        </div>
      </div>

      {selectedRating && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={() => setSelectedRating(null)} />
          <div className="relative bg-white rounded-2xl shadow-2xl max-w-lg w-full max-h-[90vh] overflow-y-auto">
            <div className="sticky top-0 bg-white border-b border-slate-100 p-6 flex items-center justify-between">
              <h2 className="text-xl font-bold text-slate-800">Rating Details</h2>
              <button onClick={() => setSelectedRating(null)} className="w-8 h-8 flex items-center justify-center rounded-full hover:bg-slate-100 text-slate-400">x</button>
            </div>
            <div className="p-6 space-y-5">
              <div className="bg-white rounded-xl p-5 border border-slate-200">
                <h3 className="font-bold text-slate-800 mb-4">Review Information</h3>
                <div className="grid sm:grid-cols-2 gap-4 mb-5 pb-4 border-b border-slate-100">
                  <div><p className="text-xs text-slate-500">Rating ID</p><p className="font-medium text-slate-800 font-mono">{selectedRating.id}</p></div>
                  <div><p className="text-xs text-slate-500">Status</p><span className={`text-base px-2.5 py-1 rounded-full font-medium ${statusStyles[selectedRating.status] || 'bg-slate-100 text-slate-600'}`}>{selectedRating.status}</span></div>
                  <div><p className="text-xs text-slate-500">Doctor</p><p className="font-medium text-slate-800">{selectedRating.doctor}</p></div>
                  <div><p className="text-xs text-slate-500">Patient</p><p className="font-medium text-slate-800">{selectedRating.patient}</p></div>
                </div>
                <div className="mb-5 pb-4 border-b border-slate-100">
                  <p className="text-xs text-slate-500 mb-1">Rating</p>
                  <p className="text-2xl text-amber-500">{Number(selectedRating.rating || 0).toFixed(1)}</p>
                </div>
                <div className="mb-5 pb-4 border-b border-slate-100">
                  <p className="text-xs text-slate-500 mb-1">Comment</p>
                  <p className="font-medium text-slate-800">{selectedRating.comment || '-'}</p>
                </div>
                <div><p className="text-xs text-slate-500">Date</p><p className="font-medium text-slate-800">{selectedRating.date}</p></div>
              </div>

              <div className="flex gap-2 flex-wrap">
                {selectedRating.status !== 'approved' && <button onClick={async () => { await changeStatus(selectedRating.id, 'approved'); setSelectedRating(null); }} className="flex-1 bg-emerald-600 text-white px-4 py-2 rounded-xl font-medium hover:bg-emerald-700">Approve</button>}
                {selectedRating.status !== 'hidden' && <button onClick={async () => { await changeStatus(selectedRating.id, 'hidden'); setSelectedRating(null); }} className="flex-1 bg-slate-600 text-white px-4 py-2 rounded-xl font-medium hover:bg-slate-700">Hide</button>}
                {selectedRating.status !== 'flagged' && Number(selectedRating.rating || 0) <= 2 && <button onClick={async () => { await changeStatus(selectedRating.id, 'flagged'); setSelectedRating(null); }} className="flex-1 bg-red-600 text-white px-4 py-2 rounded-xl font-medium hover:bg-red-700">Flag</button>}
                <button onClick={() => setSelectedRating(null)} className="flex-1 border border-slate-200 text-slate-600 px-4 py-2 rounded-xl font-medium hover:bg-slate-50">Close</button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
