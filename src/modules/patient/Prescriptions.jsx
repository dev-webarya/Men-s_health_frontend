import React, { useEffect, useMemo, useState } from 'react';
import { Download, Pill } from 'lucide-react';
import { patientApi } from '../../apis/backendEndpoints';
import { getConsultationMeta } from './patientPanelData';

export default function PatientPrescriptions() {
  const [prescriptions, setPrescriptions] = useState([]);
  const [selectedId, setSelectedId] = useState(null);
  const [notice, setNotice] = useState('');
  const [loading, setLoading] = useState(true);
  const selected = useMemo(
    () => prescriptions.find((item) => String(item.id) === String(selectedId)) || null,
    [prescriptions, selectedId]
  );

  const showNotice = (text) => {
    setNotice(text);
    window.setTimeout(() => setNotice(''), 2500);
  };

  useEffect(() => {
    let mounted = true;
    patientApi.getPrescriptions()
      .then((items) => {
        if (!mounted) return;
        setPrescriptions(Array.isArray(items) ? items : []);
        const nextItems = Array.isArray(items) ? items : [];
        setSelectedId((current) => (
          nextItems.some((item) => String(item.id) === String(current)) ? current : nextItems[0]?.id || null
        ));
      })
      .catch((error) => showNotice(error.message || 'Unable to load prescriptions.'))
      .finally(() => {
        if (mounted) setLoading(false);
      });
    return () => {
      mounted = false;
    };
  }, []);

  const handleDownload = async (prescription) => {
    if (prescription?.pdf_url) {
      window.open(prescription.pdf_url, '_blank', 'noopener,noreferrer');
      return;
    }
    try {
      const data = await patientApi.downloadPrescription(prescription.id);
      if (data?.pdf_url) {
        window.open(data.pdf_url, '_blank', 'noopener,noreferrer');
      } else {
        showNotice(`Prepared ${prescription?.pdfName || 'prescription.pdf'} for download.`);
      }
    } catch (err) {
      showNotice(err.message || 'Unable to download prescription.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900">Prescriptions & Treatment Plans</h1>
          <p className="mt-1 text-xs sm:text-sm text-slate-500">
            Active medicines, care notes, and downloadable prescriptions issued after your consultations.
          </p>
        </div>
        <button
          onClick={() => selected && handleDownload(selected)}
          className="inline-flex items-center gap-2 rounded-2xl bg-teal-600 px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-teal-700"
        >
          <Download className="h-4 w-4" />
          Export latest PDF
        </button>
      </div>

      {notice && (
        <div className="rounded-2xl border border-emerald-200 bg-white px-4 py-3 text-sm font-medium text-emerald-700 shadow-sm">
          {notice}
        </div>
      )}
      {loading && <p className="text-sm text-slate-500">Loading prescriptions...</p>}

      <div className="grid gap-4 sm:gap-5 lg:grid-cols-3">
        <div className="space-y-3">
          {!loading && prescriptions.length === 0 && (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-4 text-sm text-slate-500">
              No prescriptions found.
            </div>
          )}
          {prescriptions.map((item) => {
            const meta = getConsultationMeta(item.consultType);

            return (
              <button
                key={item.id}
                onClick={() => setSelectedId(item.id)}
                className={`w-full rounded-[24px] border p-4 text-left transition-colors ${
                  String(selectedId) === String(item.id)
                    ? 'border-teal-300 bg-white shadow-sm'
                    : 'border-slate-200 bg-white hover:border-slate-300'
                }`}
              >
                <div className="flex items-center justify-between gap-3">
                  <span className={`rounded-full px-2.5 py-1 text-[11px] font-semibold ${meta.tone}`}>
                    {item.consultType}
                  </span>
                  <span className={`rounded-full px-2.5 py-1 text-[11px] font-semibold ${
                    item.status === 'Active' ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-100 text-slate-600'
                  }`}>
                    {item.status}
                  </span>
                </div>
                <p className="mt-4 text-sm font-semibold text-slate-900">{item.concern}</p>
                <p className="mt-1 text-xs text-slate-500">{item.doctor}</p>
                <p className="mt-3 text-sm text-slate-600">{item.summary}</p>
                <p className="mt-3 text-xs text-slate-400">{item.date}</p>
              </button>
            );
          })}
        </div>

        <div className="lg:col-span-2">
          {selected ? (
            <div className="rounded-[28px] border border-slate-200 bg-white p-6 shadow-sm">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                <div>
                  <div className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${getConsultationMeta(selected.consultType).tone}`}>
                    {selected.consultType} Prescription
                  </div>
                  <h2 className="mt-3 text-xl sm:text-2xl font-bold text-slate-900">{selected.concern}</h2>
                  <p className="mt-2 text-sm text-slate-600">{selected.summary}</p>
                </div>
                <button
                  onClick={() => handleDownload(selected)}
                  className="inline-flex items-center gap-2 rounded-2xl bg-teal-600 px-4 py-3 text-sm font-semibold text-white transition-colors hover:bg-teal-700"
                >
                  <Download className="h-4 w-4" />
                  Download PDF
                </button>
              </div>

              <div className="mt-5 space-y-2 text-sm text-slate-700">
                <p><span className="font-semibold text-slate-900">Doctor:</span> {selected.doctor}</p>
                <p><span className="font-semibold text-slate-900">Date:</span> {selected.date}</p>
                <p><span className="font-semibold text-slate-900">Status:</span> {selected.status}</p>
                <p><span className="font-semibold text-slate-900">Follow-up:</span> {selected.followUp}</p>
                <p><span className="font-semibold text-slate-900">Stored File:</span> {selected.pdfName} (Available in your dashboard)</p>
              </div>

              <div className="mt-5">
                <div className="mb-4 flex items-center gap-2">
                  <Pill className="h-4 w-4 text-teal-700" />
                  <p className="text-sm font-semibold text-slate-900">Medication Instructions</p>
                </div>
                <div className="space-y-3">
                  {(selected.medications || []).map((medication) => (
                    <div key={medication.name} className="rounded-md border border-slate-200 bg-white p-3">
                      <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
                        <p className="text-sm font-semibold text-slate-900">{medication.name}</p>
                        <span className="text-xs font-semibold text-teal-700">{medication.duration}</span>
                      </div>
                      <p className="mt-1 text-sm text-slate-700">{medication.dosage}</p>
                      <p className="mt-1 text-xs text-slate-500">{medication.note}</p>
                    </div>
                  ))}
                </div>
              </div>

              <div className="mt-5 space-y-3">
                <p className="text-sm font-semibold text-slate-900">Care Notes</p>
                <ul className="space-y-2 text-sm text-slate-700">
                  {(selected.careNotes || []).map((note) => (
                    <li key={note}>• {note}</li>
                  ))}
                </ul>
                <p className="text-sm font-semibold text-slate-900">Patient Access</p>
                <p className="text-sm leading-6 text-slate-700">
                  Prescriptions are stored privately in your dashboard. You decide when to download, print, or share them with a pharmacy or another doctor.
                </p>
              </div>
            </div>
          ) : (
            !loading && (
              <div className="rounded-[28px] border border-slate-200 bg-white p-6 text-sm text-slate-500 shadow-sm">
                Select a prescription to view details.
              </div>
            )
          )}
        </div>
      </div>
    </div>
  );
}
