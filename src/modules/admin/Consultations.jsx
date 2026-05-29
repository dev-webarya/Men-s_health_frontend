import React, { useEffect, useMemo, useState } from 'react';
import { Pagination } from '../../components/common/Pagination';
import { adminApi, adminConsultationApi } from '../../apis/backendEndpoints';

const statusStyles = {
  completed: 'bg-emerald-100 text-emerald-700',
  ongoing: 'bg-blue-100 text-blue-700',
  in_progress: 'bg-blue-100 text-blue-700',
  confirmed: 'bg-purple-100 text-purple-700',
  pending: 'bg-orange-100 text-orange-700',
  upcoming: 'bg-purple-100 text-purple-700',
  cancelled: 'bg-red-100 text-red-600',
  unassigned: 'bg-red-100 text-red-700',
};

const typeStyles = {
  Message: 'bg-blue-50 text-blue-600',
  Chat: 'bg-emerald-50 text-emerald-600',
  Audio: 'bg-orange-50 text-orange-600',
  Video: 'bg-purple-50 text-purple-600',
};

function normalizeDoctor(row) {
  return {
    id: row.id || row.user_id,
    name: row.name || row.fullName || row.email || 'Doctor',
    specialty: row.specialty || row.degree || 'General',
    available: row.status !== 'rejected' && row.verification_status !== 'rejected',
  };
}

export default function AdminConsultations() {
  const [consultations, setConsultations] = useState([]);
  const [availableDoctors, setAvailableDoctors] = useState([]);
  const [filter, setFilter] = useState('all');
  const [typeFilter, setTypeFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [selectedConsultation, setSelectedConsultation] = useState(null);
  const [showAssignModal, setShowAssignModal] = useState(false);
  const [loadingDetail, setLoadingDetail] = useState(false);

  const handleViewConsultation = async (consultation) => {
    setLoadingDetail(true);
    try {
      const detail = await adminConsultationApi.getConsultationById(consultation.id);
      setSelectedConsultation(detail);
    } catch (error) {
      console.error('Failed to load consultation details:', error);
      setSelectedConsultation(consultation);
    } finally {
      setLoadingDetail(false);
    }
  };
  const [selectedDoctor, setSelectedDoctor] = useState(null);
  const [assignmentNote, setAssignmentNote] = useState('');
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [loadingAction, setLoadingAction] = useState(false);
  const [actionError, setActionError] = useState(null);
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;

  useEffect(() => {
    let mounted = true;
    const loadConsultations = async () => {
      setLoading(true);
      setLoadError('');
      try {
        const data = await adminConsultationApi.getConsultations({
          status_filter: filter,
          type_filter: typeFilter === 'all' ? 'all' : typeFilter.toLowerCase(),
          search,
        });
        if (!mounted) return;
        setConsultations(data.data || []);
      } catch (error) {
        if (!mounted) return;
        setConsultations([]);
        setLoadError(error.message || 'Unable to load consultations');
      } finally {
        if (mounted) setLoading(false);
      }
    };
    loadConsultations();
    return () => {
      mounted = false;
    };
  }, [filter, typeFilter, search]);

  useEffect(() => {
    let mounted = true;
    const loadDoctors = async () => {
      try {
        const data = await adminApi.getDoctors({ status_filter: 'approved' });
        if (!mounted) return;
        setAvailableDoctors((data.users || []).map(normalizeDoctor).filter(item => item.id));
      } catch {
        if (mounted) setAvailableDoctors([]);
      }
    };
    loadDoctors();
    return () => {
      mounted = false;
    };
  }, []);

  const handleAssignDoctor = async () => {
    if (!selectedDoctor || !selectedConsultation) return;

    const doctor = availableDoctors.find(d => d.id === selectedDoctor);
    setLoadingAction(true);
    setActionError(null);

    try {
      const updated = await adminConsultationApi.assignDoctor(selectedConsultation.id, {
        doctor_id: selectedDoctor,
        doctor_name: doctor?.name || '',
        note: assignmentNote,
      });
      setConsultations(prev => prev.map(c => c.id === updated.id ? updated : c));
      setSelectedConsultation(updated);
      setShowAssignModal(false);
      setSelectedDoctor(null);
      setAssignmentNote('');
    } catch (err) {
      setActionError(err.message || 'Failed to assign doctor');
    } finally {
      setLoadingAction(false);
    }
  };

  const stats = useMemo(() => ({
    total: consultations.length,
    completed: consultations.filter(c => c.status === 'completed').length,
    ongoing: consultations.filter(c => ['ongoing', 'in_progress', 'confirmed'].includes(c.status)).length,
    pending: consultations.filter(c => c.status === 'pending').length,
    unassigned: consultations.filter(c => !c.doctor || c.status === 'unassigned').length,
  }), [consultations]);

  const filtered = consultations.filter(c => {
    const query = search.toLowerCase();
    const matchStatus = filter === 'all' || c.status === filter || (filter === 'unassigned' && !c.doctor);
    const matchType = typeFilter === 'all' || c.type === typeFilter;
    const matchSearch = (c.patientAlias || '').toLowerCase().includes(query) ||
      (c.patientFullName || '').toLowerCase().includes(query) ||
      (c.doctor || '').toLowerCase().includes(query);
    return matchStatus && matchType && matchSearch;
  });
  const paginated = filtered.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage);
  const totalPages = Math.ceil(filtered.length / itemsPerPage);

  useEffect(() => {
    setCurrentPage(1);
  }, [filter, typeFilter, search]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold text-slate-800">Consultation Management</h1>
        <p className="text-slate-500 text-base">{stats.total} total consultations - {stats.completed} completed - {stats.ongoing} ongoing</p>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
        {[
          { label: 'Total', value: stats.total, color: 'blue' },
          { label: 'Completed', value: stats.completed, color: 'emerald' },
          { label: 'Ongoing', value: stats.ongoing, color: 'orange' },
          { label: 'Pending', value: stats.pending, color: 'purple' },
          { label: 'Unassigned', value: stats.unassigned, color: 'red' },
        ].map(s => (
          <button key={s.label} className={`text-left bg-${s.color}-50 border border-${s.color}-100 rounded-xl p-4 hover:shadow-md transition-shadow ${filter === s.label.toLowerCase() ? 'ring-2 ring-purple-400' : ''}`} onClick={() => setFilter(s.label === 'Total' ? 'all' : s.label.toLowerCase())}>
            <p className={`text-base font-semibold text-${s.color}-700`}>{s.value}</p>
            <p className={`text-base text-${s.color}-600`}>{s.label}</p>
          </button>
        ))}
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
          {['all', 'completed', 'confirmed', 'in_progress', 'pending', 'cancelled', 'unassigned'].map(f => (
            <button key={f} onClick={() => setFilter(f)} className={`px-3 py-1.5 rounded-xl text-base font-medium capitalize ${filter === f ? 'bg-purple-600 text-white' : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'}`}>{f.replace('_', ' ')}</button>
          ))}
          <span className="text-base text-slate-400 self-center ml-2">Type:</span>
          {['all', 'Message', 'Chat', 'Audio', 'Video'].map(f => (
            <button key={f} onClick={() => setTypeFilter(f)} className={`px-3 py-1.5 rounded-xl text-base font-medium ${typeFilter === f ? 'bg-purple-600 text-white' : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'}`}>{f}</button>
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
                <td colSpan={9} className="px-4 py-10 text-center text-slate-500">Loading consultations...</td>
              </tr>
            )}
            {!loading && paginated.length === 0 && (
              <tr>
                <td colSpan={9} className="px-4 py-10 text-center text-slate-500">No consultations found.</td>
              </tr>
            )}
            {!loading && paginated.map(c => (
              <tr key={c.id} className="hover:bg-slate-50">
                <td className="px-4 py-3 text-slate-800">{c.issue || c.concern || 'Consultation'}</td>
                <td className="px-4 py-3 text-slate-700 font-medium">{c.patientAlias || c.patientFullName || 'Patient'}</td>
                <td className="px-4 py-3 text-slate-700">{c.doctor || <span className="text-red-500">Not assigned</span>}</td>
                <td className="px-4 py-3"><span className={`text-base px-2.5 py-1 rounded-full font-medium ${typeStyles[c.type] || 'bg-slate-50 text-slate-600'}`}>{c.type}</span></td>
                <td className="px-4 py-3 text-slate-600">{c.date}</td>
                <td className="px-4 py-3 text-slate-600">{c.time || '-'}</td>
                <td className="px-4 py-3 text-slate-700">{c.paymentStatus || c.amount || 'Free'}</td>
                <td className="px-4 py-3"><span className={`text-base px-2.5 py-1 rounded-full font-medium ${statusStyles[c.status] || 'bg-slate-100 text-slate-600'}`}>{c.status}</span></td>
                <td className="px-4 py-3">
                  <div className="flex gap-2">
                    <button onClick={() => handleViewConsultation(c)} className="text-base text-blue-600 hover:text-blue-700 font-medium hover:underline">View</button>
                    {(!c.doctor || c.status === 'unassigned') && (
                      <button onClick={() => { setSelectedConsultation(c); setShowAssignModal(true); }} className="text-base text-red-600 hover:text-red-700 font-medium hover:underline">Assign</button>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        <div className="px-4 pb-4">
          <Pagination currentPage={currentPage} totalPages={totalPages} onPageChange={setCurrentPage} itemsPerPage={itemsPerPage} totalItems={filtered.length} />
        </div>
      </div>

      {showAssignModal && selectedConsultation && (
        <div className="fixed inset-0 z-60 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={() => !loadingAction && setShowAssignModal(false)} />
          <div className="relative bg-white rounded-2xl shadow-2xl max-w-lg w-full p-6">
            <h2 className="text-xl font-bold text-slate-800 mb-2">Assign Doctor</h2>
            <p className="text-sm text-slate-500 mb-4">Consultation: <span className="font-mono">{selectedConsultation.id}</span></p>
            {actionError && <div className="bg-red-50 border border-red-200 rounded-lg p-3 mb-4"><p className="text-red-700 text-sm">{actionError}</p></div>}
            <div className="space-y-3 mb-4">
              <label className="block text-sm font-medium text-slate-700">Select Doctor</label>
              {availableDoctors.length === 0 && <div className="rounded-xl border border-slate-200 p-4 text-sm text-slate-500">No approved doctors found.</div>}
              {availableDoctors.map(doc => (
                <button key={doc.id} onClick={() => setSelectedDoctor(doc.id)} disabled={!doc.available || loadingAction} className={`w-full text-left p-4 rounded-xl border-2 transition-all ${selectedDoctor === doc.id ? 'border-purple-500 bg-purple-50' : doc.available ? 'border-slate-200 hover:border-purple-300' : 'border-slate-100 opacity-50 cursor-not-allowed'}`}>
                  <div className="flex items-center justify-between">
                    <div><p className="font-semibold text-slate-800">{doc.name}</p><p className="text-sm text-slate-500">{doc.specialty}</p></div>
                    <span className={`text-xs px-2 py-1 rounded-full ${doc.available ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-100 text-slate-500'}`}>{doc.available ? 'Available' : 'Offline'}</span>
                  </div>
                </button>
              ))}
            </div>
            <textarea value={assignmentNote} onChange={e => setAssignmentNote(e.target.value)} placeholder="Assignment note..." rows={2} disabled={loadingAction} className="w-full border border-slate-200 rounded-xl px-4 py-2 text-base focus:outline-none focus:ring-2 focus:ring-purple-200 disabled:bg-slate-50 mb-4" />
            <div className="flex gap-3">
              <button onClick={handleAssignDoctor} disabled={!selectedDoctor || loadingAction} className="flex-1 bg-purple-600 text-white px-4 py-2.5 rounded-xl font-medium hover:bg-purple-700 disabled:opacity-50 disabled:cursor-not-allowed">{loadingAction ? 'Assigning...' : 'Confirm Assignment'}</button>
              <button onClick={() => { if (!loadingAction) { setShowAssignModal(false); setSelectedDoctor(null); setAssignmentNote(''); setActionError(null); } }} disabled={loadingAction} className="flex-1 border border-slate-200 text-slate-600 px-4 py-2.5 rounded-xl font-medium hover:bg-slate-50 disabled:opacity-50">Cancel</button>
            </div>
          </div>
        </div>
      )}

      {selectedConsultation && !showAssignModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={() => setSelectedConsultation(null)} />
          <div className="relative bg-white rounded-2xl shadow-2xl max-w-3xl w-full max-h-[90vh] overflow-y-auto">
            <div className="sticky top-0 bg-white border-b border-slate-100 p-6 flex items-center justify-between">
              <h2 className="text-xl font-bold text-slate-800">Consultation Details</h2>
              <button onClick={() => setSelectedConsultation(null)} className="w-8 h-8 flex items-center justify-center rounded-full hover:bg-slate-100 text-slate-400">×</button>
            </div>
            {loadingDetail && (
              <div className="p-6 text-center text-slate-500">Loading details...</div>
            )}
            {!loadingDetail && (
              <div className="p-6 space-y-5">
                <div className="bg-white rounded-xl p-5 border border-slate-200">
                  <h3 className="font-bold text-slate-800 mb-4">Consultation Details</h3>
                  <div className="grid sm:grid-cols-2 gap-4">
                    <DetailField label="Concern" value={selectedConsultation.issue || selectedConsultation.concern || 'Consultation'} />
                    <DetailField label="Status" value={<span className={`text-base px-2.5 py-1 rounded-full font-medium ${statusStyles[selectedConsultation.status] || 'bg-slate-100 text-slate-600'}`}>{selectedConsultation.status}</span>} />
                    <DetailField label="Patient" value={selectedConsultation.patientAlias || selectedConsultation.patientFullName || 'Patient'} />
                    <DetailField label="Doctor" value={selectedConsultation.doctor || 'Not assigned'} />
                    <DetailField label="Specialty" value={selectedConsultation.specialty || '-'} />
                    <DetailField label="Type" value={selectedConsultation.type} />
                    <DetailField label="Schedule Type" value={selectedConsultation.scheduleType || 'Scheduled'} />
                    <DetailField label="Date" value={selectedConsultation.date} />
                    <DetailField label="Time" value={selectedConsultation.time || '-'} />
                    <DetailField label="Access" value={selectedConsultation.paymentStatus || selectedConsultation.amount || 'Free'} />
                    {selectedConsultation.duration && <DetailField label="Duration" value={selectedConsultation.duration} />}
                    <DetailField label="Privacy" value={selectedConsultation.privacyMode || 'Alias'} />
                    {selectedConsultation.summary && <div className="sm:col-span-2"><DetailField label="Summary" value={selectedConsultation.summary} /></div>}
                    {selectedConsultation.fullDescription && <div className="sm:col-span-2"><DetailField label="Description" value={selectedConsultation.fullDescription} /></div>}
                  </div>
                </div>
                
                {selectedConsultation.intakeData && Object.values(selectedConsultation.intakeData).some(v => v) && (
                  <div className="bg-white rounded-xl p-5 border border-slate-200">
                    <h3 className="font-bold text-slate-800 mb-4">Patient Information</h3>
                    <div className="grid sm:grid-cols-2 gap-4">
                      {selectedConsultation.intakeData.fullName && <DetailField label="Full Name" value={selectedConsultation.intakeData.fullName} />}
                      {selectedConsultation.intakeData.aliasName && <DetailField label="Alias Name" value={selectedConsultation.intakeData.aliasName} />}
                      {selectedConsultation.intakeData.phoneNumber && <DetailField label="Phone" value={selectedConsultation.intakeData.phoneNumber} />}
                      {selectedConsultation.intakeData.email && <DetailField label="Email" value={selectedConsultation.intakeData.email} />}
                      {selectedConsultation.intakeData.age && <DetailField label="Age" value={selectedConsultation.intakeData.age} />}
                      {selectedConsultation.intakeData.gender && <DetailField label="Gender" value={selectedConsultation.intakeData.gender} />}
                      {selectedConsultation.intakeData.language && <DetailField label="Language" value={selectedConsultation.intakeData.language} />}
                      {selectedConsultation.intakeData.issueTitle && <div className="sm:col-span-2"><DetailField label="Issue Title" value={selectedConsultation.intakeData.issueTitle} /></div>}
                      {selectedConsultation.intakeData.description && <div className="sm:col-span-2"><DetailField label="Description" value={selectedConsultation.intakeData.description} /></div>}
                      {selectedConsultation.intakeData.medications && <div className="sm:col-span-2"><DetailField label="Current Medications" value={selectedConsultation.intakeData.medications} /></div>}
                      {selectedConsultation.intakeData.allergies && <div className="sm:col-span-2"><DetailField label="Allergies" value={selectedConsultation.intakeData.allergies} /></div>}
                    </div>
                  </div>
                )}
                
                {selectedConsultation.uploadedReports && selectedConsultation.uploadedReports.length > 0 && (
                  <div className="bg-white rounded-xl p-5 border border-slate-200">
                    <h3 className="font-bold text-slate-800 mb-4">Uploaded Reports</h3>
                    <div className="space-y-3">
                      {selectedConsultation.uploadedReports.map((file, idx) => (
                        <div key={idx} className="flex items-center justify-between p-3 bg-slate-50 rounded-lg">
                          <div>
                            <p className="font-medium text-slate-800">{file.name || `Document ${idx + 1}`}</p>
                            <p className="text-xs text-slate-500">{file.type || 'Document'} {file.size ? `• ${formatFileSize(file.size)}` : ''}</p>
                          </div>
                          {file.url && (
                            <a href={file.url} target="_blank" rel="noreferrer" className="text-blue-600 hover:text-blue-700 text-sm font-medium">View</a>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                )}
                
                <div className="flex gap-3 pt-2">
                  {(!selectedConsultation.doctor || selectedConsultation.status === 'unassigned') && <button onClick={() => setShowAssignModal(true)} className="flex-1 bg-red-600 text-white px-4 py-2.5 rounded-xl font-medium hover:bg-red-700">Assign Doctor</button>}
                  <button onClick={() => setSelectedConsultation(null)} className="flex-1 border border-slate-200 text-slate-600 px-4 py-2.5 rounded-xl font-medium hover:bg-slate-50">Close</button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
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
