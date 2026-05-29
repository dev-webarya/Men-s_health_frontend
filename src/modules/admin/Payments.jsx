import React, { useEffect, useState } from 'react';
import { adminApi } from '../../apis/backendEndpoints';
import { Pagination } from '../../components/common/Pagination';

export default function AdminPayments() {
  const [payments, setPayments] = useState([]);
  const [filter, setFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [selectedPayment, setSelectedPayment] = useState(null);
  const [metrics, setMetrics] = useState(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [invoiceError, setInvoiceError] = useState('');
  const [invoiceLoading, setInvoiceLoading] = useState(false);
  const itemsPerPage = 10;

  useEffect(() => {
    let mounted = true;
    const loadPayments = async () => {
      setLoading(true);
      setLoadError('');
      try {
        const data = await adminApi.getPayments({ status_filter: filter, search });
        if (!mounted) return;
        setPayments(data.payments || []);
        setMetrics(data.metrics || null);
      } catch (error) {
        if (!mounted) return;
        setPayments([]);
        setMetrics(null);
        setLoadError(error.message || 'Unable to load payments');
      } finally {
        if (mounted) setLoading(false);
      }
    };
    loadPayments();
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
      if (data.event !== 'payment_updated') return;
      setPayments(prev => prev.map(p => p.id === data.payload.id ? { ...p, ...data.payload } : p));
      setSelectedPayment(prev => prev?.id === data.payload.id ? { ...prev, ...data.payload } : prev);
    };
    return () => socket.close();
  }, []);

  const filtered = payments.filter(p => {
    const matchFilter = filter === 'all' || p.status === filter;
    const matchSearch = p.patient.toLowerCase().includes(search.toLowerCase()) ||
      p.id.toLowerCase().includes(search.toLowerCase());
    return matchFilter && matchSearch;
  });
  const paginated = filtered.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage);
  const totalPages = Math.ceil(filtered.length / itemsPerPage);

  useEffect(() => {
    setCurrentPage(1);
  }, [filter, search]);

  const totalRevenue = metrics?.totalRevenue ?? payments
    .filter(p => p.status === 'success')
    .reduce((sum, p) => sum + parseInt(String(p.amount).replace(/\D/g, ''), 10), 0);

  const statusStyles = {
    success: 'bg-emerald-100 text-emerald-700',
    failed: 'bg-red-100 text-red-600',
    pending: 'bg-orange-100 text-orange-700',
    refunded: 'bg-slate-100 text-slate-500',
  };

  const openInvoice = async () => {
    if (!selectedPayment || invoiceLoading) return;
    setInvoiceError('');
    setInvoiceLoading(true);
    try {
      const { blob, filename } = await adminApi.downloadPaymentInvoice(selectedPayment.id);
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
    } catch (error) {
      setInvoiceError(error.message || 'Unable to download invoice');
    } finally {
      setInvoiceLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold text-slate-800">Payment Management</h1>
        <p className="text-slate-500 text-base">
          Total Doctor Fees: <span className="font-bold text-emerald-600">Rs. {totalRevenue.toLocaleString()}</span> (Platform charges not included)
        </p>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {[
          { label: 'Total', value: metrics?.total ?? payments.length, color: 'blue' },
          { label: 'Success', value: metrics?.success ?? payments.filter(p => p.status === 'success').length, color: 'emerald' },
          { label: 'Failed', value: metrics?.failed ?? payments.filter(p => p.status === 'failed').length, color: 'red' },
          { label: 'Pending', value: metrics?.pending ?? payments.filter(p => p.status === 'pending').length, color: 'orange' },
        ].map(s => (
          <div key={s.label} className={`bg-${s.color}-50 border border-${s.color}-100 rounded-xl p-4`}>
            <p className={`text-base font-semibold text-${s.color}-700`}>{s.value}</p>
            <p className={`text-base text-${s.color}-600`}>{s.label}</p>
          </div>
        ))}
      </div>

      <div className="flex flex-col gap-3">
        <input
          className="border border-slate-200 rounded-xl px-4 py-2 text-base focus:outline-none focus:ring-2 focus:ring-purple-200"
          placeholder="Search by ID or patient..."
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

      {loadError && (
        <div className="rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-sm text-red-700">
          {loadError}
        </div>
      )}

      <div className="bg-white rounded-2xl border border-slate-100 overflow-x-auto">
        <table className="w-full text-base">
          <thead className="bg-slate-50 border-b border-slate-100">
            <tr>
              {['ID', 'Patient', 'Doctor', 'Amount', 'Status', 'Action'].map(h => (
                <th key={h} className="px-4 py-3 text-left text-base font-semibold text-slate-500 uppercase tracking-wide">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-50">
            {loading && (
              <tr>
                <td colSpan={6} className="px-4 py-10 text-center text-slate-500">Loading payments...</td>
              </tr>
            )}
            {!loading && paginated.length === 0 && (
              <tr>
                <td colSpan={6} className="px-4 py-10 text-center text-slate-500">No payments found.</td>
              </tr>
            )}
            {!loading && paginated.map(p => (
              <tr key={p.id} className="hover:bg-slate-50">
                <td className="px-4 py-3 font-mono text-base text-slate-500">{p.id}</td>
                <td className="px-4 py-3 text-slate-700 font-medium">{p.patient}</td>
                <td className="px-4 py-3 text-slate-600">{p.doctor}</td>
                <td className="px-4 py-3 font-semibold text-slate-700">{p.amount}</td>
                <td className="px-4 py-3">
                  <span className={`text-base px-2.5 py-1 rounded-full font-medium ${statusStyles[p.status]}`}>{p.status}</span>
                </td>
                <td className="px-4 py-3">
                  <button onClick={() => setSelectedPayment(p)} className="text-base text-blue-600 hover:text-blue-700 font-medium hover:underline">View</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        <div className="px-4 pb-4">
          <Pagination
            currentPage={currentPage}
            totalPages={totalPages}
            onPageChange={setCurrentPage}
            itemsPerPage={itemsPerPage}
            totalItems={filtered.length}
          />
        </div>
      </div>

      {selectedPayment && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={() => setSelectedPayment(null)} />
          <div className="relative bg-white rounded-2xl shadow-2xl max-w-lg w-full max-h-[90vh] overflow-y-auto">
            <div className="sticky top-0 bg-white border-b border-slate-100 p-6 flex items-center justify-between">
              <h2 className="text-xl font-bold text-slate-800">Payment Details</h2>
              <button onClick={() => setSelectedPayment(null)} className="w-8 h-8 flex items-center justify-center rounded-full hover:bg-slate-100 text-slate-400">x</button>
            </div>
            <div className="p-6 space-y-5">
              <div className="bg-white rounded-xl p-5 border border-slate-200">
                <h3 className="font-bold text-slate-800 mb-4">Payment Information</h3>
                <div className="grid sm:grid-cols-2 gap-4 mb-5 pb-4 border-b border-slate-100">
                  <div><p className="text-xs text-slate-500">Payment ID</p><p className="font-medium text-slate-800 font-mono">{selectedPayment.id}</p></div>
                  <div><p className="text-xs text-slate-500">Status</p><span className={`text-base px-2.5 py-1 rounded-full font-medium ${statusStyles[selectedPayment.status]}`}>{selectedPayment.status}</span></div>
                  <div><p className="text-xs text-slate-500">Patient</p><p className="font-medium text-slate-800">{selectedPayment.patient}</p></div>
                  <div><p className="text-xs text-slate-500">Doctor</p><p className="font-medium text-slate-800">{selectedPayment.doctor}</p></div>
                </div>
                <div className="grid sm:grid-cols-2 gap-4 mb-5 pb-4 border-b border-slate-100">
                  <div><p className="text-xs text-slate-500">Consultation Type</p><p className="font-medium text-slate-800">{selectedPayment.type}</p></div>
                  <div><p className="text-xs text-slate-500">Date</p><p className="font-medium text-slate-800">{selectedPayment.date}</p></div>
                </div>
                <div>
                  <p className="text-xs text-slate-500">Doctor Fee</p>
                  <p className="font-bold text-xl text-emerald-600">{selectedPayment.amount}</p>
                  <p className="text-xs text-slate-400 mt-1">Platform charges: None (only doctor fee)</p>
                </div>
              </div>
              {invoiceError && (
                <div className="rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-sm text-red-700">
                  {invoiceError}
                </div>
              )}
              <div className="flex gap-3">
                <button
                  onClick={openInvoice}
                  disabled={invoiceLoading}
                  className="flex-1 bg-blue-600 text-white px-4 py-2.5 rounded-xl font-medium hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {invoiceLoading ? 'Downloading...' : 'Download Invoice'}
                </button>
                <button onClick={() => setSelectedPayment(null)} className="flex-1 border border-slate-200 text-slate-600 px-4 py-2.5 rounded-xl font-medium hover:bg-slate-50">Close</button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
