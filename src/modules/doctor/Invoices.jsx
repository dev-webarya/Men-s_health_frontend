import React, { useState } from 'react';
import { Download, Eye } from 'lucide-react';

const INVOICES = [
  {
    id: 1,
    invoiceNo: 'INV-DOC-20260410-001',
    patient: 'User4729',
    consultType: 'Video',
    concern: 'Premature Ejaculation',
    date: 'Apr 10, 2026',
    amount: 699,
    platformFee: 140,
    netAmount: 559,
    status: 'paid',
    paymentMethod: 'UPI',
  },
  {
    id: 2,
    invoiceNo: 'INV-DOC-20260409-002',
    patient: 'User8822',
    consultType: 'Audio',
    concern: 'Testosterone & Energy',
    date: 'Apr 9, 2026',
    amount: 499,
    platformFee: 100,
    netAmount: 399,
    status: 'paid',
    paymentMethod: 'Credit Card',
  },
  {
    id: 3,
    invoiceNo: 'INV-DOC-20260408-003',
    patient: 'User5501',
    consultType: 'Chat',
    concern: 'Performance Anxiety',
    date: 'Apr 8, 2026',
    amount: 399,
    platformFee: 80,
    netAmount: 319,
    status: 'paid',
    paymentMethod: 'Net Banking',
  },
];

const STATUS_INFO = {
  paid: { label: 'Paid', cls: 'bg-emerald-100 text-emerald-700', dot: 'bg-emerald-500' },
  pending: { label: 'Pending', cls: 'bg-yellow-100 text-yellow-700', dot: 'bg-yellow-500' },
  failed: { label: 'Failed', cls: 'bg-red-100 text-red-700', dot: 'bg-red-500' },
};

export default function DoctorInvoices() {
  const [invoices] = useState(INVOICES);
  const [selectedInvoice, setSelectedInvoice] = useState(null);

  const totalAmount = invoices.reduce((sum, inv) => sum + inv.netAmount, 0);
  const totalPaid = invoices.filter(inv => inv.status === 'paid').length;

  const handleDownload = (invoiceNo) => {
    const csv = `Invoice No,Date,Patient ID,Type,Amount,Platform Fee,Net Amount,Status\n${invoiceNo},${new Date().toLocaleDateString()},User,Consultation,₹699,₹140,₹559,Paid`;
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${invoiceNo}.csv`;
    a.click();
  };

  return (
    <div className="space-y-5">
      <h1 className="text-lg sm:text-xl font-bold text-slate-800">Invoices</h1>

      {/* Summary */}
      <div className="grid sm:grid-cols-3 gap-3">
        {[
          { label: 'Total Invoices', value: invoices.length.toString(), icon: '📋', color: 'bg-blue-50' },
          { label: 'Total Earned', value: `₹${totalAmount.toLocaleString()}`, icon: '💰', color: 'bg-emerald-50' },
          { label: 'Paid Invoices', value: totalPaid.toString(), icon: '✓', color: 'bg-teal-50' },
        ].map((stat, i) => (
          <div key={i} className={`${stat.color} rounded-lg border border-slate-200 p-4`}>
            <div className="flex items-center gap-3">
              <span className="text-xl sm:text-2xl">{stat.icon}</span>
              <div>
                <p className="text-xs sm:text-sm text-slate-600">{stat.label}</p>
                <p className="text-base sm:text-lg font-bold text-slate-800">{stat.value}</p>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Invoices Table */}
      <div className="bg-white rounded-lg border border-slate-200 overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-slate-50 border-b border-slate-200">
            <tr>
              {['Invoice', 'Date', 'Patient', 'Type', 'Amount', 'Fee', 'Net', 'Status', 'Action'].map(h => (
                <th key={h} className="text-left px-2.5 sm:px-4 py-2 sm:py-3 text-xs sm:text-sm font-semibold text-slate-700">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {invoices.map(inv => {
              const status = STATUS_INFO[inv.status];
              return (
                <tr key={inv.id} className="hover:bg-slate-50 transition">
                  <td className="px-4 py-3 font-medium text-slate-800">{inv.invoiceNo}</td>
                  <td className="px-4 py-3 text-slate-600">{inv.date}</td>
                  <td className="px-4 py-3 text-slate-600">{inv.patient}</td>
                  <td className="px-4 py-3">
                    <span className="px-2 py-1 rounded-full text-xs font-medium bg-slate-100 text-slate-700">{inv.consultType}</span>
                  </td>
                  <td className="px-4 py-3 text-slate-800 font-medium">₹{inv.amount}</td>
                  <td className="px-4 py-3 text-red-600 text-sm">-₹{inv.platformFee}</td>
                  <td className="px-4 py-3 text-emerald-600 font-bold">₹{inv.netAmount}</td>
                  <td className="px-4 py-3">
                    <span className={`px-2 py-1 rounded-full text-xs font-medium ${status.cls}`}>{status.label}</span>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex gap-2">
                      <button onClick={() => setSelectedInvoice(inv)} className="text-blue-600 hover:text-blue-700">
                        <Eye className="w-4 h-4" />
                      </button>
                      <button onClick={() => handleDownload(inv.invoiceNo)} className="text-emerald-600 hover:text-emerald-700">
                        <Download className="w-4 h-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Invoice Detail Modal */}
      {selectedInvoice && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-lg max-w-md w-full p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-slate-800">Invoice Details</h3>
              <button onClick={() => setSelectedInvoice(null)} className="text-slate-400 hover:text-slate-600 text-2xl">✕</button>
            </div>
            <div className="space-y-2 text-sm border-t border-b border-slate-100 py-3">
              <div className="flex justify-between"><span className="text-slate-600">Invoice No:</span><span className="font-medium">{selectedInvoice.invoiceNo}</span></div>
              <div className="flex justify-between"><span className="text-slate-600">Patient:</span><span className="font-medium">{selectedInvoice.patient}</span></div>
              <div className="flex justify-between"><span className="text-slate-600">Date:</span><span className="font-medium">{selectedInvoice.date}</span></div>
              <div className="flex justify-between"><span className="text-slate-600">Type:</span><span className="font-medium">{selectedInvoice.consultType}</span></div>
              <div className="flex justify-between"><span className="text-slate-600">Concern:</span><span className="font-medium">{selectedInvoice.concern}</span></div>
              <div className="flex justify-between"><span className="text-slate-600">Amount:</span><span className="font-medium">₹{selectedInvoice.amount}</span></div>
              <div className="flex justify-between text-red-600"><span>Platform Fee:</span><span>-₹{selectedInvoice.platformFee}</span></div>
              <div className="flex justify-between text-emerald-600 font-bold"><span>Net Amount:</span><span>₹{selectedInvoice.netAmount}</span></div>
            </div>
            <button onClick={() => handleDownload(selectedInvoice.invoiceNo)} className="w-full bg-emerald-600 hover:bg-emerald-700 text-white py-2 rounded-lg font-medium">
              Download Invoice
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
