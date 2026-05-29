import React, { useEffect, useState } from 'react';
import { Pagination } from '../../components/common/Pagination';
import { adminAppointmentApi } from '../../apis/backendEndpoints';

export default function AdminAppointments() {
  const [appointments, setAppointments] = useState([]);
  const [summary, setSummary] = useState({ total: 0, upcoming: 0, completed: 0 });
  const [filter, setFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [selectedAppointment, setSelectedAppointment] = useState(null);
  const [loadingDetail, setLoadingDetail] = useState(false);

  const handleViewAppointment = async (appointment) => {
    setLoadingDetail(true);
    try {
      const detail = await adminAppointmentApi.getAppointmentById(appointment.id);
      setSelectedAppointment(detail);
    } catch (error) {
      console.error('Failed to load appointment details:', error);
      setSelectedAppointment(appointment);
    } finally {
      setLoadingDetail(false);
    }
  };
  const [currentPage, setCurrentPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const itemsPerPage = 10;

  useEffect(() => {
    let mounted = true;
    const loadAppointments = async () => {
      setLoading(true);
      setLoadError('');
      try {
        const data = await adminAppointmentApi.getAppointments({ status_filter: filter, search });
        if (!mounted) return;
        const visibleAppointments = hidePlaceholdersWhenRealExists(data.data || []);
        setAppointments(visibleAppointments);
        setSummary({
          total: visibleAppointments.length,
          upcoming: visibleAppointments.filter((item) => ['active', 'upcoming', 'booked', 'pending', 'confirmed'].includes(String(item.status || '').toLowerCase())).length,
          completed: visibleAppointments.filter((item) => String(item.status || '').toLowerCase() === 'completed').length,
        });
      } catch (error) {
        if (!mounted) return;
        setAppointments([]);
        setSummary({ total: 0, upcoming: 0, completed: 0 });
        setLoadError(error.message || 'Unable to load appointments');
      } finally {
        if (mounted) setLoading(false);
      }
    };
    loadAppointments();
    return () => {
      mounted = false;
    };
  }, [filter, search]);

  const filtered = appointments;
  const paginated = filtered.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage);
  const totalPages = Math.max(1, Math.ceil(filtered.length / itemsPerPage));

  useEffect(() => {
    setCurrentPage(1);
  }, [filter, search]);

  const statusStyles = {
    active: 'bg-teal-100 text-teal-700',
    upcoming: 'bg-blue-100 text-blue-700',
    booked: 'bg-blue-100 text-blue-700',
    completed: 'bg-emerald-100 text-emerald-700',
    cancelled: 'bg-red-100 text-red-600',
    no_show: 'bg-orange-100 text-orange-700',
    rescheduled: 'bg-purple-100 text-purple-700',
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold text-slate-800">Appointment Management</h1>
        <p className="text-slate-500 text-base">{summary.total} total appointments - {summary.upcoming} upcoming</p>
      </div>

      <div className="flex flex-col gap-3">
        <input
          className="border border-slate-200 rounded-xl px-4 py-2 text-base focus:outline-none focus:ring-2 focus:ring-purple-200"
          placeholder="Search by patient or doctor..."
          value={search}
          onChange={e => setSearch(e.target.value)}
        />
        <div className="flex gap-2 flex-wrap">
          <span className="text-base text-slate-400 self-center">Status:</span>
          {['all', 'active', 'upcoming', 'completed', 'cancelled'].map(f => (
            <button key={f} onClick={() => setFilter(f)} className={`px-3 py-1.5 rounded-xl text-base font-medium capitalize ${filter === f ? 'bg-purple-600 text-white' : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'}`}>{f.replace('_', ' ')}</button>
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
              {['Concern', 'Patient', 'Doctor', 'Type', 'Date', 'Time', 'Access', 'Status', 'Action'].map(h => (
                <th key={h} className="px-4 py-3 text-left text-base font-semibold text-slate-500 uppercase tracking-wide">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-50">
            {loading && (
              <tr>
                <td colSpan={9} className="px-4 py-10 text-center text-slate-500">Loading appointments...</td>
              </tr>
            )}
            {!loading && paginated.length === 0 && (
              <tr>
                <td colSpan={9} className="px-4 py-10 text-center text-slate-500">No appointments found.</td>
              </tr>
            )}
            {!loading && paginated.map(a => (
              <tr key={a.id} className="hover:bg-slate-50">
                <td className="px-4 py-3 text-slate-800">{a.reason || a.concern || 'Appointment'}</td>
                <td className="px-4 py-3 text-slate-700 font-medium">{a.patient || 'Patient'}</td>
                <td className="px-4 py-3 text-slate-600">{a.doctor && a.doctor !== 'Unassigned' ? a.doctor : <span className="text-red-500">Unassigned</span>}</td>
                <td className="px-4 py-3 text-slate-700">{a.type || 'Clinic'}</td>
                <td className="px-4 py-3 text-slate-600">{a.date}</td>
                <td className="px-4 py-3 text-slate-600">{a.time || '-'}</td>
                <td className="px-4 py-3 text-slate-700">{getAccessLabel(a)}</td>
                <td className="px-4 py-3">
                  <span className={`text-base px-2.5 py-1 rounded-full font-medium ${statusStyles[a.status] || 'bg-slate-100 text-slate-600'}`}>{a.status}</span>
                </td>
                <td className="px-4 py-3">
                  <button onClick={() => handleViewAppointment(a)} className="text-base text-blue-600 hover:text-blue-700 font-medium hover:underline">View</button>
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

      {selectedAppointment && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={() => setSelectedAppointment(null)} />
          <div className="relative bg-white rounded-2xl shadow-2xl max-w-3xl w-full max-h-[90vh] overflow-y-auto">
            <div className="sticky top-0 bg-white border-b border-slate-100 p-6 flex items-center justify-between">
              <h2 className="text-xl font-bold text-slate-800">Appointment Details</h2>
              <button onClick={() => setSelectedAppointment(null)} className="w-8 h-8 flex items-center justify-center rounded-full hover:bg-slate-100 text-slate-400">×</button>
            </div>
            {loadingDetail && (
              <div className="p-6 text-center text-slate-500">Loading details...</div>
            )}
            {!loadingDetail && (
              <div className="p-6 space-y-5">
                <div className="bg-white rounded-xl p-5 border border-slate-200">
                  <h3 className="font-bold text-slate-800 mb-4">Appointment Information</h3>
                  <div className="grid sm:grid-cols-2 gap-4">
                    <DetailField label="Patient" value={selectedAppointment.patient || 'Patient'} />
                    <DetailField label="Concern" value={selectedAppointment.concern || selectedAppointment.reason || 'Appointment'} />
                    <div className="sm:col-span-2"><DetailField label="Summary" value={selectedAppointment.summary || selectedAppointment.notes || '-'} /></div>
                    <DetailField label="Doctor" value={selectedAppointment.doctor || 'Unassigned'} />
                    <DetailField label="Specialty" value={selectedAppointment.specialty || '-'} />
                    <DetailField label="Type" value={selectedAppointment.type || 'Clinic'} />
                    <DetailField label="Schedule Type" value={selectedAppointment.scheduleType || 'Scheduled'} />
                    <DetailField label="Status" value={<span className={`text-base px-2.5 py-1 rounded-full font-medium ${statusStyles[selectedAppointment.status] || 'bg-slate-100 text-slate-600'}`}>{statusLabel(selectedAppointment.status)}</span>} />
                    <DetailField label="Date" value={selectedAppointment.date} />
                    <DetailField label="Time" value={selectedAppointment.time || '-'} />
                    <DetailField label="Access" value={getAccessLabel(selectedAppointment)} />
                    <DetailField label="Privacy" value={selectedAppointment.privacyMode || 'Alias'} />
                    <DetailField label="Notification" value={selectedAppointment.notificationLabel || '-'} />
                    <DetailField label="Preparation Note" value={selectedAppointment.prepNote || '-'} />
                    <DetailField label="Next Step" value={selectedAppointment.nextStep || '-'} />
                  </div>
                </div>
                
                {selectedAppointment.intakeData && Object.values(selectedAppointment.intakeData).some(v => v) && (
                  <div className="bg-white rounded-xl p-5 border border-slate-200">
                    <h3 className="font-bold text-slate-800 mb-4">Submitted Form Details</h3>
                    <div className="grid sm:grid-cols-2 gap-4">
                      {appointmentDetailRows(selectedAppointment).map((row) => (
                        <div key={row.label} className={['Issue Title', 'Description', 'Current Medications', 'Previous Diagnosis', 'Allergies'].includes(row.label) ? 'sm:col-span-2' : ''}>
                          <DetailField label={row.label} value={row.value} />
                        </div>
                      ))}
                    </div>
                  </div>
                )}
                
                {appointmentDocuments(selectedAppointment).length > 0 && (
                  <div className="bg-white rounded-xl p-5 border border-slate-200">
                    <h3 className="font-bold text-slate-800 mb-4">Uploaded Reports</h3>
                    <div className="space-y-3">
                      {appointmentDocuments(selectedAppointment).map((file, idx) => (
                        <div key={idx} className="flex items-center justify-between p-3 bg-slate-50 rounded-lg">
                          <div>
                            <p className="font-medium text-slate-800">{file.name || `Document ${idx + 1}`}</p>
                            <p className="text-xs text-slate-500">{file.type || 'Document'} {file.size ? `• ${formatFileSize(file.size)}` : ''}</p>
                          </div>
                          {(file.url || file.file_url) && (
                            <div className="flex gap-3">
                              <a href={file.url || file.file_url} target="_blank" rel="noreferrer" className="text-blue-600 hover:text-blue-700 text-sm font-medium">View</a>
                              <a href={file.downloadUrl || file.download_url || getDownloadUrl(file.url || file.file_url)} download={file.name} className="text-emerald-600 hover:text-emerald-700 text-sm font-medium">Download</a>
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                )}
                
                <button onClick={() => setSelectedAppointment(null)} className="w-full border border-slate-200 text-slate-600 px-4 py-2.5 rounded-xl font-medium hover:bg-slate-50">Close</button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

const INTAKE_DETAIL_FIELDS = [
  ['fullName', 'Full Name'],
  ['phoneNumber', 'Phone'],
  ['email', 'Email'],
  ['age', 'Age'],
  ['dob', 'DOB'],
  ['gender', 'Gender'],
  ['language', 'Language'],
  ['issueTitle', 'Issue Title'],
  ['description', 'Description'],
  ['duration', 'Duration'],
  ['severity', 'Severity'],
  ['medications', 'Current Medications'],
  ['previousDiagnosis', 'Previous Diagnosis'],
  ['allergies', 'Allergies'],
  ['aliasName', 'Alias Name'],
];

function appointmentDetailRows(appointment) {
  const source = { ...(appointment.intakeData || {}), ...(appointment.patientDetails || {}) };
  return INTAKE_DETAIL_FIELDS
    .map(([key, label]) => ({ label, value: formatDetailValue(source[key]) }))
    .filter((row) => row.value.trim() !== '');
}

function getAccessLabel(appointment) {
  if (appointment?.paymentStatus) return appointment.paymentStatus;
  if (appointment?.amount) return `Paid Rs. ${appointment.amount}`;
  return 'Free';
}

function isRealAdminAppointment(appointment) {
  const concern = String(appointment?.concern || appointment?.reason || '').trim().toLowerCase();
  const patient = String(appointment?.patient || '').trim().toLowerCase();
  const type = String(appointment?.type || '').trim().toLowerCase();
  const date = String(appointment?.date || '').trim();
  const time = String(appointment?.time || '').trim();
  const missingSlot = ['', '-', '—', 'â€”'].includes(date) || ['', '-', '—', 'â€”'].includes(time);
  const genericIdentity = ['', 'patient'].includes(patient) && ['', 'appointment', 'consultation'].includes(concern);
  const genericClinic = ['', 'clinic'].includes(type) && String(getAccessLabel(appointment)).toLowerCase() === 'free';
  return !(missingSlot && genericIdentity && genericClinic);
}

function hidePlaceholdersWhenRealExists(appointments) {
  const realRows = appointments.filter(isRealAdminAppointment);
  return realRows.length > 0 ? realRows : appointments;
}

function statusLabel(status) {
  const value = String(status || '').replace(/_/g, ' ');
  return value ? value.charAt(0).toUpperCase() + value.slice(1) : '-';
}

function appointmentDocuments(appointment) {
  const docs = [
    ...(appointment?.uploadedReports || []),
    ...(appointment?.files || []),
    ...(appointment?.attachments || []),
  ];
  const seen = new Set();
  return docs
    .map((doc, index) => normalizeDocument(doc, index))
    .filter((doc) => {
      if (!doc.name && !doc.url) return false;
      const key = `${String(doc.url || '').toLowerCase()}|${String(doc.name || '').toLowerCase()}|${doc.size || ''}`;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
}

function normalizeDocument(doc, index) {
  if (typeof doc === 'string') {
    return {
      name: doc.split('/').pop() || `Document ${index + 1}`,
      url: doc,
      downloadUrl: getDownloadUrl(doc),
      type: documentTypeFromName(doc),
      size: 0,
    };
  }
  const url = doc?.url || doc?.file_url || doc?.download_url || doc?.secure_url || '';
  const name = doc?.name || doc?.file_name || doc?.filename || doc?.attachment_name || (url ? url.split('/').pop() : '') || `Document ${index + 1}`;
  return {
    ...doc,
    name,
    url,
    downloadUrl: doc?.downloadUrl || doc?.download_url || getDownloadUrl(url),
    type: doc?.type || doc?.file_type || doc?.content_type || doc?.format || documentTypeFromName(name),
    size: doc?.size || doc?.file_size || doc?.file_size_bytes || 0,
  };
}

function documentTypeFromName(name) {
  const value = String(name || '').toLowerCase();
  if (value.endsWith('.png')) return 'image/png';
  if (value.endsWith('.jpg') || value.endsWith('.jpeg')) return 'image/jpeg';
  if (value.endsWith('.pdf')) return 'application/pdf';
  return '';
}

function getDownloadUrl(url) {
  if (!url) return '';
  if (!url.includes('/upload/') || url.includes('fl_attachment')) return url;
  return url.replace('/upload/', '/upload/fl_attachment/');
}

function formatDetailValue(value) {
  if (value === null || value === undefined || value === '') return '';
  if (typeof value !== 'object') return String(value);
  if (Array.isArray(value)) {
    return value.map((item) => formatDetailValue(item)).filter(Boolean).join(', ');
  }
  return value.name || value.file_name || value.filename || value.label || value.title || value.value || JSON.stringify(value);
}

function DetailField({ label, value }) {
  return (
    <div>
      <p className="text-xs text-slate-500 mb-1">{label}</p>
      <div className="font-medium text-slate-800">{value || '-'}</div>
    </div>
  );
}

function formatFileSize(bytes) {
  if (!bytes) return '';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}
