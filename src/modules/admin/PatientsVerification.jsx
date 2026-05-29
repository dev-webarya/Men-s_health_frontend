import React, { useEffect, useState } from 'react';
import { Activity, CheckCircle, XCircle, Clock } from 'lucide-react';
import { useAdminUsers } from '../../hooks/useVerification';
import { Pagination } from '../../components/common/Pagination';

const statusStyles = {
  pending: 'bg-amber-100 text-amber-700 border-amber-200',
  approved: 'bg-emerald-100 text-emerald-700 border-emerald-200',
  rejected: 'bg-red-100 text-red-700 border-red-200',
};

function getDocumentUrl(doc) {
  if (!doc) return '';
  if (typeof doc === 'string') return doc;
  return doc.url || doc.href || doc.path || doc.location || '';
}

function openDocument(doc) {
  const url = getDocumentUrl(doc);
  if (!url || typeof window === 'undefined') return;
  window.open(url, '_blank', 'noopener,noreferrer');
}

function downloadDocument(doc) {
  const url = getDocumentUrl(doc);
  if (!url || typeof document === 'undefined') return;
  const link = document.createElement('a');
  link.href = url;
  link.download = doc?.name || url.split('/').pop() || 'document';
  document.body.appendChild(link);
  link.click();
  link.remove();
}

function formatValue(value) {
  if (value === null || value === undefined || value === '') return '-';
  if (Array.isArray(value)) return value.length ? value.join(', ') : '-';
  if (typeof value === 'object') return JSON.stringify(value);
  return String(value);
}

function patientValue(patient, key, fallback = '-') {
  const details = patient.registrationDetails || {};
  const aliases = {
    alias: ['alias'],
    mobile: ['mobile', 'phone', 'mobile_number', 'contact_number'],
    city: ['city', 'location', 'address_city', 'current_city'],
    gender: ['gender', 'sex'],
    registrationDate: ['registrationDate', 'created_at'],
  };
  for (const candidate of aliases[key] || [key]) {
    const value = patient[candidate] ?? details[candidate];
    if (value !== undefined && value !== null && value !== '') return value;
  }
  return fallback;
}

export default function PatientsVerification() {
  const { users: patients, handleVerifyUser, fetchUsers } = useAdminUsers('patients');
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [selectedPatient, setSelectedPatient] = useState(null);
  const [showRejectModal, setShowRejectModal] = useState(false);
  const [rejectReason, setRejectReason] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;

  useEffect(() => {
    fetchUsers();
  }, [fetchUsers]);

  const stats = {
    total: patients.length,
    pending: patients.filter(p => (p.status || p.verification_status) === 'pending').length,
    approved: patients.filter(p => (p.status || p.verification_status) === 'approved').length,
    rejected: patients.filter(p => (p.status || p.verification_status) === 'rejected').length,
  };

  const filteredPatients = patients.filter(patient => {
    const searchLower = searchTerm.toLowerCase();
    const matchesSearch = 
      String(patientValue(patient, 'alias', '')).toLowerCase().includes(searchLower) ||
      (patient.fullName || patient.name || '').toLowerCase().includes(searchLower) ||
      (patient.email || '').toLowerCase().includes(searchLower) ||
      String(patientValue(patient, 'mobile', '')).includes(searchTerm);
    const matchesStatus = statusFilter === 'all' || (patient.status || patient.verification_status) === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const paginatedPatients = filteredPatients.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage);
  const totalPages = Math.ceil(filteredPatients.length / itemsPerPage);

  useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm, statusFilter]);

  const handleApprove = async (patientId) => {
    await handleVerifyUser(patientId, 'approved');
    await fetchUsers(statusFilter);
    setSelectedPatient(null);
  };

  const handleReject = async () => {
    if (!rejectReason.trim() || !selectedPatient) return;
    await handleVerifyUser(selectedPatient.id, 'rejected', rejectReason);
    await fetchUsers(statusFilter);
    setShowRejectModal(false);
    setRejectReason('');
    setSelectedPatient(null);
  };

  const formatDate = (dateString) => {
    if (!dateString) return '-';
    return new Date(dateString).toLocaleDateString('en-IN', { 
      day: 'numeric', 
      month: 'short', 
      year: 'numeric' 
    });
  };

  const formatDateTime = (dateString) => {
    if (!dateString) return '-';
    return new Date(dateString).toLocaleString('en-IN', { 
      day: 'numeric', 
      month: 'short', 
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const StatCard = ({ label, value, color }) => (
    <div className={`${color} rounded-xl p-4 border border-current border-opacity-20`}>
      <p className="text-sm font-medium opacity-75">{label}</p>
      <p className="text-2xl font-bold mt-1">{value}</p>
    </div>
  );

  const RejectModal = () => (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-2xl max-w-md w-full p-6">
        <h3 className="text-lg font-bold text-slate-800 mb-4">Reject Patient Registration?</h3>
        <div className="space-y-4 mb-6">
          <textarea
            value={rejectReason}
            onChange={(e) => setRejectReason(e.target.value)}
            placeholder="Please provide a reason for rejection..."
            rows={4}
            className="w-full px-4 py-3 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500"
          />
        </div>
        <div className="flex gap-3">
          <button
            onClick={handleReject}
            disabled={!rejectReason.trim()}
            className="flex-1 bg-red-600 hover:bg-red-700 disabled:opacity-50 text-white font-bold py-2.5 rounded-lg transition-colors"
          >
            Confirm Rejection
          </button>
          <button
            onClick={() => { setShowRejectModal(false); setRejectReason(''); }}
            className="flex-1 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold py-2.5 rounded-lg transition-colors"
          >
            Cancel
          </button>
        </div>
      </div>
    </div>
  );

  const PatientDetailModal = () => {
    if (!selectedPatient) return null;
    const healthInfo = selectedPatient.healthInfo || {};
    const consent = selectedPatient.consent || {};
    const extraDetails = Object.entries(selectedPatient.registrationDetails || {}).filter(([key]) => ![
      'email', 'name', 'phone', 'dob', 'city', 'gender', 'verification_status',
    ].includes(key));

    return (
      <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-3 z-50">
        <div className="bg-white rounded-xl max-w-2xl w-full max-h-[78vh] overflow-y-auto">
          <div className="bg-white border-b border-slate-200 px-4 py-3 flex items-center justify-between sticky top-0 z-10">
            <div>
              <h2 className="text-lg font-bold text-slate-800">{selectedPatient.fullName}</h2>
              <p className="text-sm text-slate-500">{selectedPatient.email}</p>
            </div>
            <button 
              onClick={() => setSelectedPatient(null)} 
              className="text-slate-500 hover:text-slate-700 w-8 h-8 rounded-full flex items-center justify-center hover:bg-slate-100"
            >
              X
            </button>
          </div>

          <div className="p-4 space-y-4">
            <div className="flex items-center gap-3 pb-3 border-b border-slate-200">
              <span className="font-semibold text-slate-700">Status:</span>
              <span className={`px-3 py-1 rounded-full text-sm font-medium border ${statusStyles[selectedPatient.status]}`}>
                {selectedPatient.status.charAt(0).toUpperCase() + selectedPatient.status.slice(1)}
              </span>
              {selectedPatient.otpVerified && (
                <span className="text-emerald-700 text-sm font-medium">Mobile Verified</span>
              )}
            </div>

            {/* Single Card with All Information */}
            <div className="bg-white rounded-xl p-4 border border-slate-200">
              <h3 className="font-bold text-slate-800 mb-3">Registration Details</h3>
              
              {/* Personal Info */}
              <div className="grid sm:grid-cols-2 gap-3 mb-4 pb-3 border-b border-slate-100">
                <div>
                  <p className="text-xs text-slate-500">Full Name</p>
                  <p className="font-medium text-slate-800">{selectedPatient.fullName}</p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">Patient Alias</p>
                  <p className="font-medium text-slate-800">{selectedPatient.alias}</p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">Mobile</p>
                  <p className="font-medium text-slate-800">{selectedPatient.mobile}</p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">Email</p>
                  <p className="font-medium text-slate-800">{selectedPatient.email}</p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">City</p>
                  <p className="font-medium text-slate-800">{selectedPatient.city}</p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">Date of Birth</p>
                  <p className="font-medium text-slate-800">{formatDate(selectedPatient.dob)}</p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">Gender</p>
                  <p className="font-medium text-slate-800 capitalize">{selectedPatient.gender}</p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">Registered On</p>
                  <p className="font-medium text-slate-800">{formatDateTime(selectedPatient.registrationDate)}</p>
                </div>
              </div>

              {/* Health Info */}
              <div className="mb-4 pb-3 border-b border-slate-100">
                <p className="text-xs text-slate-500 mb-3 font-semibold">Health Information</p>
                <div className="grid sm:grid-cols-2 gap-3">
                  <div className="flex items-center gap-2">
                    <div className={`w-2 h-2 rounded-full ${healthInfo.drinks ? 'bg-red-500' : 'bg-emerald-500'}`} />
                    <span className="text-sm text-slate-700">Alcohol: {healthInfo.drinks ? 'Yes' : 'No'}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className={`w-2 h-2 rounded-full ${healthInfo.smokes ? 'bg-red-500' : 'bg-emerald-500'}`} />
                    <span className="text-sm text-slate-700">Smoking: {healthInfo.smokes ? 'Yes' : 'No'}</span>
                  </div>
                </div>
                {healthInfo.hasDisease && (
                  <div className="mt-2">
                    <span className="text-xs text-slate-500">Disease: </span>
                    <span className="text-sm text-slate-700">{healthInfo.diseaseDetail || 'Yes'}</span>
                  </div>
                )}
                {healthInfo.takesMedicine && (
                  <div className="mt-1">
                    <span className="text-xs text-slate-500">Medications: </span>
                    <span className="text-sm text-slate-700">{healthInfo.medicineDetail || 'Yes'}</span>
                  </div>
                )}
              </div>

              {/* Documents */}
              <div className="mb-4 pb-3 border-b border-slate-100">
                <p className="text-xs text-slate-500 mb-2 font-semibold">Documents</p>
                {selectedPatient.documents && selectedPatient.documents.length > 0 ? (
                  <div className="grid sm:grid-cols-2 gap-2">
                    {selectedPatient.documents.map((doc, idx) => (
                      <div key={idx} className="bg-slate-50 rounded-lg px-3 py-2 border border-slate-200 min-w-0">
                        <p className="text-sm font-medium text-slate-800 truncate">{doc.label || 'Document'}</p>
                        <p className="text-xs text-slate-500 truncate" title={doc.name || 'file.pdf'}>{doc.name || 'file.pdf'}</p>
                        <p className="text-xs text-slate-400 truncate">{[doc.type, doc.format, doc.size].filter(Boolean).join(' | ')}</p>
                        <div className="flex gap-2 mt-2">
                          <button type="button" onClick={() => openDocument(doc)} disabled={!getDocumentUrl(doc)} className="text-xs font-semibold text-blue-600 disabled:opacity-40">View</button>
                          <button type="button" onClick={() => downloadDocument(doc)} disabled={!getDocumentUrl(doc)} className="text-xs font-semibold text-emerald-600 disabled:opacity-40">Download</button>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-sm text-slate-500">No documents uploaded</p>
                )}
              </div>

              {/* Consent */}
              <div>
                <p className="text-xs text-slate-500 mb-2 font-semibold">Consent</p>
                <div className="flex flex-wrap gap-4">
                  <span className="text-sm text-slate-700">Terms: {consent.agreeTerms ? 'Yes' : 'No'}</span>
                  <span className="text-sm text-slate-700">Non-Emergency: {consent.agreeNotEmergency ? 'Yes' : 'No'}</span>
                </div>
              </div>

              {extraDetails.length > 0 && (
                <div className="mt-4 pt-3 border-t border-slate-100">
                  <p className="text-xs text-slate-500 mb-3 font-semibold">Other Submitted Details</p>
                  <div className="grid sm:grid-cols-2 gap-3">
                    {extraDetails.map(([key, value]) => (
                      <div key={key}>
                        <p className="text-xs text-slate-500 capitalize">{key.replaceAll('_', ' ')}</p>
                        <p className="font-medium text-slate-800 break-words">{formatValue(value)}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {selectedPatient.status === 'pending' && (
              <div className="flex gap-3 pt-3 border-t border-slate-200">
                <button
                  onClick={() => handleApprove(selectedPatient.id)}
                  className="flex-1 bg-emerald-600 hover:bg-emerald-700 text-white font-bold py-2.5 rounded-lg transition-colors"
                >
                  Approve
                </button>
                <button
                  onClick={() => setShowRejectModal(true)}
                  className="flex-1 bg-red-600 hover:bg-red-700 text-white font-bold py-2.5 rounded-lg transition-colors"
                >
                  Reject
                </button>
              </div>
            )}
            {selectedPatient.status === 'approved' && (
              <div className="bg-emerald-50 p-4 rounded-xl border border-emerald-200 text-emerald-700 font-medium text-center">
                Approved
              </div>
            )}
            {selectedPatient.status === 'rejected' && (
              <div className="bg-red-50 p-4 rounded-xl border border-red-200">
                <p className="text-red-700 font-medium">Rejected</p>
                {selectedPatient.rejectionReason && (
                  <p className="text-red-600 text-sm mt-1">Reason: {selectedPatient.rejectionReason}</p>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-800">Patient Verification</h1>
        <p className="text-slate-500 mt-1">Review and approve patient registrations</p>
      </div>

      <div className="grid sm:grid-cols-4 gap-4">
        <StatCard label="Total" value={stats.total} color="bg-blue-100 text-blue-700" />
        <StatCard label="Pending" value={stats.pending} color="bg-amber-100 text-amber-700" />
        <StatCard label="Approved" value={stats.approved} color="bg-emerald-100 text-emerald-700" />
        <StatCard label="Rejected" value={stats.rejected} color="bg-red-100 text-red-700" />
      </div>

      <div className="bg-white rounded-xl border border-slate-200 p-4 space-y-4 sm:space-y-0 sm:flex items-center gap-4">
        <input
          type="text"
          placeholder="Search by alias, name, email or mobile..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="flex-1 px-4 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-400"
        />
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="px-4 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-400"
        >
          <option value="all">All Status</option>
          <option value="pending">Pending</option>
          <option value="approved">Approved</option>
          <option value="rejected">Rejected</option>
        </select>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
        {filteredPatients.length === 0 ? (
          <div className="text-center py-12 bg-slate-50">
            <p className="text-slate-500">No patients found</p>
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-slate-50 border-b border-slate-200">
                  <tr>
                    <th className="px-6 py-3 text-left font-bold text-slate-700">Alias</th>
                    <th className="px-6 py-3 text-left font-bold text-slate-700">Mobile</th>
                    <th className="px-6 py-3 text-left font-bold text-slate-700">City</th>
                    <th className="px-6 py-3 text-left font-bold text-slate-700">Gender</th>
                    <th className="px-6 py-3 text-left font-bold text-slate-700">Reg. Date</th>
                    <th className="px-6 py-3 text-left font-bold text-slate-700">Status</th>
                    <th className="px-6 py-3 text-center font-bold text-slate-700">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {paginatedPatients.map(patient => (
                    <tr key={patient.id} className="border-b border-slate-200 hover:bg-slate-50 transition-colors">
                      <td className="px-6 py-3">
                        <span className="font-medium text-slate-800">{patientValue(patient, 'alias')}</span>
                      </td>
                      <td className="px-6 py-3 text-slate-600">{patientValue(patient, 'mobile')}</td>
                      <td className="px-6 py-3 text-slate-600">{patientValue(patient, 'city')}</td>
                      <td className="px-6 py-3 text-slate-600 capitalize">{patientValue(patient, 'gender')}</td>
                      <td className="px-6 py-3 text-slate-600">{formatDate(patientValue(patient, 'registrationDate', patient.created_at))}</td>
                      <td className="px-6 py-3">
                        <span className={`px-3 py-1 rounded-full text-xs font-medium border ${statusStyles[patient.status || patient.verification_status] || statusStyles.pending}`}>
                          {(patient.status || patient.verification_status || 'pending').charAt(0).toUpperCase() + (patient.status || patient.verification_status || 'pending').slice(1)}
                        </span>
                      </td>
                      <td className="px-6 py-3 text-center">
                        <button
                          onClick={() => setSelectedPatient(patient)}
                          className="bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold px-3 py-1.5 rounded-lg transition-colors"
                        >
                          View
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="bg-white px-6 py-4 border-t border-slate-200">
              <Pagination
                currentPage={currentPage}
                totalPages={totalPages}
                onPageChange={setCurrentPage}
                itemsPerPage={itemsPerPage}
                totalItems={filteredPatients.length}
              />
            </div>
          </>
        )}
      </div>

      {selectedPatient && !showRejectModal && <PatientDetailModal />}
      {showRejectModal && <RejectModal />}
    </div>
  );
}
