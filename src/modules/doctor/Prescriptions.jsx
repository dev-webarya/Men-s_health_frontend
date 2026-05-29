import React, { useEffect, useState } from 'react';
import { X, Download } from 'lucide-react';
import Pagination, { usePagination } from '../../components/doctor/Pagination';
import { CONCERN_CATEGORIES } from '../../utils/constants/consultation';
import { doctorApi } from '../../apis/backendEndpoints';

function Modal({ onClose, onIssue }) {
  const [form, setForm] = useState({ patient: '', concern: CONCERN_CATEGORIES[0], medicine: '', dosage: '', followUp: '' });
  const [medicines, setMedicines] = useState([]);

  const addMedicine = () => {
    if (!form.medicine.trim()) return;
    setMedicines(p => [...p, form.medicine.trim() + (form.dosage ? ` (${form.dosage.trim()})` : '')]);
    setForm(p => ({ ...p, medicine: '', dosage: '' }));
  };

  const handleIssue = () => {
    if (!form.patient.trim() || medicines.length === 0) return;
    onIssue({ patient: form.patient, concern: form.concern, medicines, followUp: form.followUp || null });
    onClose();
  };

  return (
    <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-lg shadow-xl w-full max-w-md">
        <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
          <h3 className="text-base font-semibold text-slate-800">Issue New Prescription</h3>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600 text-lg leading-none">×</button>
        </div>
        <div className="px-5 py-4 space-y-4">
          <div>
            <label className="block text-sm font-semibold text-slate-600 mb-1">Patient Alias</label>
            <input value={form.patient} onChange={e => setForm(p => ({ ...p, patient: e.target.value }))}
              placeholder="Patient alias"
              className="w-full text-base border border-slate-200 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-emerald-400" />
          </div>
          <div>
            <label className="block text-sm font-semibold text-slate-600 mb-1">Concern Category</label>
            <select value={form.concern} onChange={e => setForm(p => ({ ...p, concern: e.target.value }))}
              className="w-full text-base border border-slate-200 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-emerald-400">
              {CONCERN_CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-sm font-semibold text-slate-600 mb-1">Add Medicine</label>
            <div className="flex gap-2">
              <input value={form.medicine} onChange={e => setForm(p => ({ ...p, medicine: e.target.value }))}
                placeholder="Medicine name" className="flex-1 text-base border border-slate-200 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-emerald-400" />
              <input value={form.dosage} onChange={e => setForm(p => ({ ...p, dosage: e.target.value }))}
                placeholder="Dosage" className="w-32 text-base border border-slate-200 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-emerald-400" />
              <button onClick={addMedicine} className="px-3 py-2 bg-emerald-500 hover:bg-emerald-600 text-white text-sm font-semibold rounded-lg">Add</button>
            </div>
          </div>
          {medicines.length > 0 && (
            <div className="space-y-1">
              {medicines.map((m, i) => (
                <div key={i} className="flex items-center justify-between bg-slate-50 rounded-md px-3 py-1.5 text-sm">
                  <span className="text-slate-700">{i + 1}. {m}</span>
                  <button onClick={() => setMedicines(p => p.filter((_, j) => j !== i))} className="text-red-400 hover:text-red-600 ml-2">×</button>
                </div>
              ))}
            </div>
          )}
          <div>
            <label className="block text-sm font-semibold text-slate-600 mb-1">Follow-up Date (optional)</label>
            <input type="date" value={form.followUp} onChange={e => setForm(p => ({ ...p, followUp: e.target.value }))}
              className="w-full text-base border border-slate-200 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-emerald-400" />
          </div>
        </div>
        <div className="px-5 py-3.5 border-t border-slate-100 flex gap-2 justify-end">
          <button onClick={onClose} className="px-4 py-2 text-sm text-slate-600 border border-slate-200 rounded-lg hover:bg-slate-50 font-medium">Cancel</button>
          <button onClick={handleIssue} disabled={!form.patient.trim() || medicines.length === 0}
            className="px-4 py-2 text-sm bg-emerald-600 hover:bg-emerald-700 disabled:opacity-40 text-white rounded-lg font-semibold transition-colors">
            Issue Prescription
          </button>
        </div>
      </div>
    </div>
  );
}

function ViewModal({ prescription, onClose }) {
  const handleDownload = () => {
    const htmlContent = `
<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <title>Prescription</title>
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body { font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; background: white; }
    .container { width: 210mm; height: 297mm; padding: 40px; background: white; color: #333; }
    .header { text-align: center; border-bottom: 3px solid #10b981; padding-bottom: 20px; margin-bottom: 30px; }
    .header h1 { color: #10b981; font-size: 28px; margin-bottom: 5px; }
    .header p { color: #666; font-size: 12px; }
    .section { margin-bottom: 25px; }
    .section-title { background: #f0fdf4; border-left: 4px solid #10b981; padding: 10px 15px; font-weight: 600; font-size: 13px; color: #065f46; margin-bottom: 12px; }
    .row { display: grid; grid-template-columns: 1fr 1fr; gap: 20px; margin-bottom: 15px; }
    .field { }
    .label { font-size: 11px; color: #666; font-weight: 600; text-transform: uppercase; letter-spacing: 0.5px; margin-bottom: 5px; }
    .value { font-size: 14px; color: #1f2937; font-weight: 500; }
    .status { display: inline-block; padding: 4px 12px; border-radius: 20px; font-size: 11px; font-weight: 600; }
    .status.issued { background: #d1fae5; color: #065f46; }
    .status.draft { background: #fef3c7; color: #92400e; }
    .medicines-table { width: 100%; border-collapse: collapse; margin-top: 10px; }
    .medicines-table th { background: #f3f4f6; text-align: left; padding: 10px; font-size: 11px; font-weight: 600; color: #374151; border-bottom: 2px solid #d1d5db; }
    .medicines-table td { padding: 10px; border-bottom: 1px solid #e5e7eb; font-size: 12px; color: #374151; }
    .medicines-table tr:nth-child(even) { background: #f9fafb; }
    .footer { margin-top: 40px; padding-top: 20px; border-top: 2px solid #e5e7eb; font-size: 10px; color: #666; text-align: center; }
    @media print { body { margin: 0; padding: 0; } .container { padding: 0; width: 100%; height: 100%; } }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h1>💊 PRESCRIPTION</h1>
      <p>Digital Medical Prescription Document</p>
    </div>

    <div class="section">
      <div class="section-title">PRESCRIPTION DETAILS</div>
      <div class="row">
        <div class="field">
          <div class="label">Patient ID</div>
          <div class="value">${prescription.patient}</div>
        </div>
        <div class="field">
          <div class="label">Date Issued</div>
          <div class="value">${prescription.date}</div>
        </div>
      </div>
      <div class="row">
        <div class="field">
          <div class="label">Concern / Diagnosis</div>
          <div class="value">${prescription.concern}</div>
        </div>
        <div class="field">
          <div class="label">Status</div>
          <div class="value">
            <span class="status ${prescription.issued ? 'issued' : 'draft'}">
              ${prescription.issued ? '✓ ISSUED' : '◐ DRAFT'}
            </span>
          </div>
        </div>
      </div>
    </div>

    <div class="section">
      <div class="section-title">PRESCRIBED MEDICINES</div>
      <table class="medicines-table">
        <thead>
          <tr>
            <th style="width: 5%">#</th>
            <th style="width: 95%">Medicine & Dosage</th>
          </tr>
        </thead>
        <tbody>
          ${prescription.medicines.map((m, i) => `
            <tr>
              <td>${i + 1}</td>
              <td>${m}</td>
            </tr>
          `).join('')}
        </tbody>
      </table>
    </div>

    ${prescription.followUp ? `
    <div class="section">
      <div class="section-title">FOLLOW-UP APPOINTMENT</div>
      <div class="field">
        <div class="label">Scheduled Date</div>
        <div class="value">${prescription.followUp}</div>
      </div>
    </div>
    ` : ''}

    <div class="footer">
      <p>This is an official digital prescription. Keep this document for your records.</p>
      <p style="margin-top: 10px; color: #999;">Generated on ${new Date().toLocaleString('en-IN')}</p>
    </div>
  </div>
</body>
</html>
    `;

    const blob = new Blob([htmlContent], { type: 'application/pdf' });
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `Prescription_${prescription.patient}_${prescription.date.replace(/\s/g, '_')}.pdf`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.URL.revokeObjectURL(url);
  };

  return (
    <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-lg shadow-xl w-full max-w-2xl max-h-96 overflow-y-auto">
        <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between sticky top-0 bg-white">
          <h2 className="text-lg font-bold text-slate-800">Prescription Details</h2>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="px-5 py-4 space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <p className="text-sm text-slate-500 font-medium">Patient</p>
              <p className="text-base font-semibold text-slate-800">{prescription.patient}</p>
            </div>
            <div>
              <p className="text-sm text-slate-500 font-medium">Concern</p>
              <p className="text-base font-semibold text-slate-800">{prescription.concern}</p>
            </div>
            <div>
              <p className="text-sm text-slate-500 font-medium">Date Issued</p>
              <p className="text-base font-semibold text-slate-800">{prescription.date}</p>
            </div>
            <div>
              <p className="text-sm text-slate-500 font-medium">Status</p>
              <p className={`text-sm font-semibold px-2 py-0.5 rounded-full inline-block ${prescription.issued ? 'bg-emerald-100 text-emerald-700' : 'bg-yellow-100 text-yellow-700'}`}>
                {prescription.issued ? 'Issued' : 'Draft'}
              </p>
            </div>
          </div>

          <div className="border-t border-slate-200 pt-4">
            <p className="text-sm text-slate-500 font-medium mb-3">Medicines</p>
            <div className="space-y-2">
              {prescription.medicines.map((m, i) => (
                <div key={i} className="flex items-start gap-3 bg-slate-50 rounded-lg p-3">
                  <span className="text-sm font-semibold text-slate-500 mt-0.5">{i + 1}.</span>
                  <span className="text-sm text-slate-700">{m}</span>
                </div>
              ))}
            </div>
          </div>

          {prescription.followUp && (
            <div className="border-t border-slate-200 pt-4">
              <p className="text-sm text-slate-500 font-medium">Follow-up Scheduled</p>
              <p className="text-base font-semibold text-slate-800">{prescription.followUp}</p>
            </div>
          )}
        </div>

        <div className="px-5 py-3.5 border-t border-slate-100 flex gap-2 justify-end sticky bottom-0 bg-white">
          <button onClick={onClose} className="px-4 py-2 text-sm text-slate-600 border border-slate-200 rounded-lg hover:bg-slate-50 font-medium transition">
            Close
          </button>
          <button onClick={handleDownload} className="px-4 py-2 text-sm bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-medium transition flex items-center gap-2">
            <Download className="w-4 h-4" />
            Download
          </button>
        </div>
      </div>
    </div>
  );
}

export default function DoctorPrescriptions() {
  const [tab,       setTab]       = useState('All');
  const [showNew,   setShowNew]   = useState(false);
  const [issued,    setIssued]    = useState([]);
  const [viewModal, setViewModal] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadPrescriptions = () => {
    setLoading(true);
    setError('');
    doctorApi.getPrescriptions({ tab })
      .then((items) => setIssued((Array.isArray(items) ? items : []).map(normalizePrescription)))
      .catch((err) => {
        setIssued([]);
        setError(err.message || 'Unable to load prescriptions.');
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadPrescriptions();
  }, [tab]);

  const filtered = issued.filter(p => {
    if (tab === 'All')    return true;
    if (tab === 'Issued') return p.issued;
    if (tab === 'Draft')  return !p.issued;
    return true;
  });
  const prescriptionPagination = usePagination(filtered, 10);

  const handleNewIssue = async (data) => {
    await doctorApi.createPrescription({ ...data, issued: true });
    loadPrescriptions();
  };

  return (
    <div className="space-y-5">
      {showNew && <Modal onClose={() => setShowNew(false)} onIssue={handleNewIssue} />}
      {viewModal && <ViewModal prescription={viewModal} onClose={() => setViewModal(null)} />}

      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-lg sm:text-xl font-bold text-slate-800">Prescriptions</h1>
          <p className="text-slate-500 text-sm sm:text-base">{issued.filter(p => p.issued).length} issued · {issued.filter(p => !p.issued).length} draft</p>
        </div>
        <button onClick={() => setShowNew(true)}
          className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold rounded-lg transition-colors shadow-sm">
          + Issue New Prescription
        </button>
      </div>
      {error && <div className="rounded-lg border border-red-100 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>}

      {/* Tab filters */}
      <div className="flex flex-wrap gap-2">
        {['All', 'Issued', 'Draft'].map(t => (
          <button key={t} onClick={() => setTab(t)}
            className={`px-2.5 sm:px-3 py-1 sm:py-1.5 rounded-full text-xs sm:text-sm font-medium transition-colors ${tab === t ? 'bg-emerald-600 text-white' : 'bg-white border border-slate-200 text-slate-600 hover:border-slate-300'}`}>
            {t}
          </button>
        ))}
      </div>

      <div className="bg-white rounded-lg border border-slate-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-base">
            <thead className="bg-slate-50 border-b border-slate-200">
              <tr>
                {['Type', 'Patient', 'Concern', 'Detail', 'Received', 'Fee', 'Payment', 'Action'].map(h => (
                  <th key={h} className="text-left px-2.5 sm:px-4 py-2 sm:py-3 text-xs sm:text-sm font-semibold text-slate-500 uppercase tracking-wider whitespace-nowrap">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading && (
                <tr>
                  <td colSpan={8} className="px-4 py-8 text-center text-sm text-slate-500">Loading prescriptions...</td>
                </tr>
              )}
              {!loading && prescriptionPagination.paginatedItems.map(p => {
                const paymentStatusCls = {
                  paid: 'bg-emerald-100 text-emerald-700',
                  pending: 'bg-yellow-100 text-yellow-700',
                  failed: 'bg-red-100 text-red-600'
                };
                return (
                  <tr key={p.id} className="hover:bg-slate-50/60 transition-colors">
                    <td className="px-2.5 sm:px-4 py-2 sm:py-3.5">
                      <span className="text-sm px-2 py-1 rounded-full font-medium bg-blue-100 text-blue-700">{p.type}</span>
                    </td>
                    <td className="px-2.5 sm:px-4 py-2 sm:py-3.5">
                      <div className="flex items-center gap-2">
                        <div className="w-7 h-7 bg-slate-100 rounded-full flex items-center justify-center shrink-0">
                          <span className="text-sm font-bold text-slate-600">{p.patient.slice(-2)}</span>
                        </div>
                        <span className="text-base font-medium text-slate-800">{p.patient}</span>
                      </div>
                    </td>
                    <td className="px-2.5 sm:px-4 py-2 sm:py-3.5 text-xs sm:text-sm text-slate-600">{p.concern}</td>
                    <td className="px-2.5 sm:px-4 py-2 sm:py-3.5 text-xs sm:text-sm text-slate-500">{p.detail}</td>
                    <td className="px-2.5 sm:px-4 py-2 sm:py-3.5 text-xs sm:text-sm text-slate-500 whitespace-nowrap">{p.received}</td>
                    <td className="px-2.5 sm:px-4 py-2 sm:py-3.5 text-xs sm:text-sm font-semibold text-emerald-600">₹{p.fee}</td>
                    <td className="px-2.5 sm:px-4 py-2 sm:py-3.5">
                      <span className={`text-xs sm:text-sm px-1.5 sm:px-2 py-0.5 rounded-full font-medium ${paymentStatusCls[p.paymentStatus]}`}>
                        {p.paymentStatus === 'paid' && '✓ Paid'}
                        {p.paymentStatus === 'pending' && '⏳ Pending'}
                        {p.paymentStatus === 'failed' && '✕ Failed'}
                      </span>
                    </td>
                    <td className="px-2.5 sm:px-4 py-2 sm:py-3.5">
                      <button onClick={() => setViewModal(p)} className="text-xs sm:text-sm text-blue-600 hover:underline font-medium">View</button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          {!loading && filtered.length === 0 && <p className="px-4 py-6 text-sm text-slate-500">No prescriptions found.</p>}
        </div>
        <Pagination {...prescriptionPagination} onPageChange={prescriptionPagination.setPage} />
      </div>
    </div>
  );
}

function normalizePrescription(item) {
  return {
    id: item.id || item._id,
    type: item.type || item.mode || 'Message',
    patient: item.patient || item.patientAlias || item.patient_id || 'Patient',
    concern: item.concern || item.diagnosis || 'Consultation',
    detail: item.detail || item.summary || 'Prescription',
    received: item.received || formatDate(item.created_at),
    date: item.date || formatDate(item.created_at),
    fee: item.fee || item.amount || 0,
    paymentStatus: normalizePaymentStatus(item.paymentStatus || item.payment_status || 'paid'),
    medicines: item.medicines || item.medications || [],
    followUp: item.followUp || item.follow_up_date || item.follow_up,
    issued: Boolean(item.issued ?? item.status !== 'draft'),
  };
}

function formatDate(value) {
  if (!value) return '-';
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? String(value) : parsed.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
}

function normalizePaymentStatus(value) {
  const status = String(value || 'paid').toLowerCase();
  if (['settled', 'success', 'captured'].includes(status)) return 'paid';
  if (['pending', 'failed', 'paid'].includes(status)) return status;
  return 'paid';
}
