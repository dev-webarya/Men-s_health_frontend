import React, { useState, useEffect } from 'react';
import { useAdminUsers } from '../../hooks/useVerification';
import { VerificationBadge } from '../../components/privacy/VerificationBadge';
import { Pagination } from '../../components/common/Pagination';

function StatCard({ label, value, color }) {
  return (
    <div className={`${color} rounded-xl p-4 border border-opacity-20 border-current`}>
      <p className="text-sm font-medium opacity-75">{label}</p>
      <p className="text-2xl font-bold mt-1">{value}</p>
    </div>
  );
}

function getDocumentUrl(doc) {
  if (!doc) return '';
  if (typeof doc === 'string') return doc;
  if (typeof doc === 'object') return doc.url || doc.href || doc.path || doc.location || '';
  return '';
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

function DocumentCard({ title, doc }) {
  const url = getDocumentUrl(doc);
  if (!doc) return null;
  return (
    <div className="bg-slate-50 rounded-lg px-3 py-2.5 border border-slate-200 min-w-0">
      <p className="text-sm font-semibold text-slate-800 truncate">{title}</p>
      <p className="text-xs text-slate-500 truncate mt-1" title={doc.name || url.split('/').pop() || 'document'}>{doc.name || url.split('/').pop() || 'document'}</p>
      <p className="text-xs text-slate-400 mt-1 truncate">{[doc.type, doc.format, doc.size, doc.storage].filter(Boolean).join(' | ') || 'Uploaded document'}</p>
      <div className="flex gap-2 mt-2">
        <button type="button" onClick={() => openDocument(doc)} disabled={!url} className="text-xs font-semibold text-blue-600 disabled:opacity-40">View</button>
        <button type="button" onClick={() => downloadDocument(doc)} disabled={!url} className="text-xs font-semibold text-emerald-600 disabled:opacity-40">Download</button>
      </div>
    </div>
  );
}

function DoctorDetailModal({ doctor, onClose, onApprove, onOpenReject }) {
  if (!doctor) return null;
  const extraDetails = Object.entries(doctor.registrationDetails || {}).filter(([key]) => ![
    'email', 'name', 'phone', 'qualification', 'specialization', 'experience_years',
    'registration_number', 'license_number', 'hospital', 'city', 'verification_status',
    'is_active', 'rating', 'total_reviews', 'online_status',
  ].includes(key));
  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-3 z-50">
      <div className="bg-white rounded-xl max-w-2xl w-full max-h-[78vh] overflow-y-auto">
        <div className="bg-white border-b border-slate-200 px-4 py-3 flex items-center justify-between sticky top-0">
          <div>
            <h2 className="text-lg font-bold text-slate-800">{doctor.name}</h2>
            <p className="text-sm text-slate-500">{doctor.email}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-slate-500 hover:text-slate-700 w-8 h-8 rounded-full flex items-center justify-center hover:bg-slate-100"
          >
            X
          </button>
        </div>

        <div className="p-4 space-y-4">
          <div className="flex items-center gap-3 pb-3 border-b border-slate-200">
            <span className="font-semibold text-slate-700">Status:</span>
            <VerificationBadge verified={doctor.verification_status === 'approved'} status={doctor.verification_status || doctor.status} />
          </div>

          {/* Single Card with All Information */}
          <div className="bg-white rounded-xl p-4 border border-slate-200">
            <h3 className="font-bold text-slate-800 mb-3">Registration Details</h3>
            
            {/* Personal Info */}
            <div className="grid sm:grid-cols-2 gap-3 mb-4 pb-3 border-b border-slate-100">
              <div>
                <p className="text-xs text-slate-500">Full Name</p>
                <p className="font-medium text-slate-800">{doctor.name}</p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Email</p>
                <p className="font-medium text-slate-800">{doctor.email}</p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Phone</p>
                <p className="font-medium text-slate-800">{doctor.phone || '-'}</p>
              </div>
              <div>
                <p className="text-xs text-slate-500">City</p>
                <p className="font-medium text-slate-800">{doctor.city || '-'}</p>
              </div>
            </div>

            {/* Professional Info */}
            <div className="grid sm:grid-cols-2 gap-3 mb-4 pb-3 border-b border-slate-100">
              <div>
                <p className="text-xs text-slate-500">Specialty</p>
                <p className="font-medium text-slate-800">{doctor.specialty || '-'}</p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Experience</p>
                <p className="font-medium text-slate-800">{doctor.experience_years ? `${doctor.experience_years} years` : '-'}</p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Degree</p>
                <p className="font-medium text-slate-800">{doctor.degree || '-'}</p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Registration #</p>
                <p className="font-medium text-slate-800">{doctor.registration_number || '-'}</p>
              </div>
              <div className="sm:col-span-2">
                <p className="text-xs text-slate-500">Hospital/Organization</p>
                <p className="font-medium text-slate-800">{doctor.hospital || '-'}</p>
              </div>
            </div>

            {/* Documents */}
            <div className="mb-4 pb-3 border-b border-slate-100">
              <p className="text-xs text-slate-500 mb-2 font-semibold">Documents</p>
              {doctor.degreeCert || doctor.regProof || doctor.idProof ? (
                <div className="grid sm:grid-cols-3 gap-2">
                  <DocumentCard title="Degree Certificate" doc={doctor.degreeCert} />
                  <DocumentCard title="Medical License" doc={doctor.regProof} />
                  <DocumentCard title="ID Proof" doc={doctor.idProof} />
                </div>
              ) : (
                <p className="text-sm text-slate-500">No documents uploaded</p>
              )}
            </div>

            {extraDetails.length > 0 && (
              <div className="mb-4 pb-3 border-b border-slate-100">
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

            {/* Registration Date */}
            <div>
              <p className="text-xs text-slate-500">Registered On</p>
              <p className="font-medium text-slate-800">
                {doctor.created_at
                  ? new Date(doctor.created_at).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })
                  : '-'}
              </p>
            </div>
          </div>

          {doctor.verification_status === 'pending' && (
            <div className="flex gap-3 pt-4 border-t border-slate-200">
              <button
                type="button"
                onClick={() => onApprove?.(doctor)}
                className="flex-1 bg-emerald-600 hover:bg-emerald-700 text-white font-bold py-2.5 rounded-lg transition-colors"
              >
                Approve
              </button>
              <button
                type="button"
                onClick={onOpenReject}
                className="flex-1 bg-red-600 hover:bg-red-700 text-white font-bold py-2.5 rounded-lg transition-colors"
              >
                Reject
              </button>
            </div>
          )}
          {doctor.verification_status === 'approved' && (
            <div className="bg-emerald-50 p-3 rounded-lg border border-emerald-200 text-emerald-700 font-medium text-center mt-4">
              Approved
            </div>
          )}
          {doctor.verification_status === 'rejected' && (
            <div className="bg-red-50 p-3 rounded-lg border border-red-200 mt-4">
              <p className="text-red-700 font-medium text-sm">Rejected</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function RejectModal({ rejectReason, onRejectReasonChange, onConfirmReject, onCancel }) {
  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-2xl max-w-md w-full p-6">
        <h3 className="text-lg font-bold text-slate-800 mb-4">Reject Doctor Registration?</h3>
        <div className="space-y-4 mb-6">
          <textarea
            value={rejectReason}
            onChange={(e) => onRejectReasonChange(e.target.value)}
            placeholder="Please provide a reason for rejection..."
            rows={4}
            className="w-full px-4 py-3 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500"
          />
        </div>
        <div className="flex gap-3">
          <button
            type="button"
            onClick={onConfirmReject}
            className="flex-1 bg-red-600 hover:bg-red-700 text-white font-bold py-2.5 rounded-lg transition-colors"
          >
            Confirm Rejection
          </button>
          <button
            type="button"
            onClick={onCancel}
            className="flex-1 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold py-2.5 rounded-lg transition-colors"
          >
            Cancel
          </button>
        </div>
      </div>
    </div>
  );
}

/**
 * Doctor Verification & Approval Page
 * Admin can review detailed registration info and approve/reject doctors
 */
export default function DoctorsVerification() {
  const { users, handleVerifyUser, fetchUsers } = useAdminUsers('doctors');
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [selectedUser, setSelectedUser] = useState(null);
  const [rejectReason, setRejectReason] = useState('');
  const [showRejectModal, setShowRejectModal] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;

  // Load data on mount
  useEffect(() => {
    fetchUsers();
  }, [fetchUsers]);

  const filteredUsers = users.filter(user => {
    const matchesSearch = (user.name || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      (user.email || '').toLowerCase().includes(searchTerm.toLowerCase());
    const matchesStatus = statusFilter === 'all' || user.verification_status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm, statusFilter]);

  const stats = {
    total: users.length,
    pending: users.filter(u => u.verification_status === 'pending').length,
    approved: users.filter(u => u.verification_status === 'approved').length,
    rejected: users.filter(u => u.verification_status === 'rejected').length,
  };

  const handleReject = async () => {
    if (selectedUser) {
      await handleVerifyUser(selectedUser.id, 'rejected', rejectReason);
      await fetchUsers(statusFilter);
      setShowRejectModal(false);
      setRejectReason('');
      setSelectedUser(null);
    }
  };

  const handleApprove = async (doctor) => {
    await handleVerifyUser(doctor.id, 'approved');
    await fetchUsers(statusFilter);
    setSelectedUser(null);
  };

  const StatCardLegacy = ({ label, value, color }) => (
    <div className={`${color} rounded-xl p-4 border border-opacity-20 border-current`}>
      <p className="text-sm font-medium opacity-75">{label}</p>
      <p className="text-2xl font-bold mt-1">{value}</p>
    </div>
  );

  const getDocumentUrl = (doc) => {
    if (!doc) return '';
    if (typeof doc === 'string') return doc;
    if (typeof doc === 'object') return doc.url || doc.href || doc.path || doc.location || '';
    return '';
  };

  const openDocument = (doc) => {
    const url = getDocumentUrl(doc);
    if (!url || typeof window === 'undefined') return;
    window.open(url, '_blank', 'noopener,noreferrer');
  };

  const DoctorDetailModalLegacy = ({ doctor, onClose }) => {
    if (!doctor) return null;
    return (
      <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
        <div className="bg-white rounded-2xl max-w-3xl w-full max-h-[90vh] overflow-y-auto">
          {/* Header */}
          <div className="bg-white border-b border-slate-200 px-6 py-4 flex items-center justify-between sticky top-0">
            <div>
              <h2 className="text-xl font-bold text-slate-800">{doctor.name}</h2>
              <p className="text-sm text-slate-500 mt-1">{doctor.email}</p>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="text-slate-500 hover:text-slate-700 w-8 h-8 rounded-full flex items-center justify-center hover:bg-slate-100"
            >
              X
            </button>
          </div>

          {/* Content */}
          <div className="p-6 space-y-5">
            {/* Status Badge */}
            <div className="flex items-center gap-3 pb-4 border-b border-slate-200">
              <span className="font-semibold text-slate-700">Status:</span>
              <VerificationBadge verified={doctor.verification_status === 'approved'} status={doctor.verification_status || doctor.status} />
            </div>

            {/* Personal Information */}
            <div>
              <h3 className="font-bold text-slate-800 mb-3">Personal Information</h3>
              <div className="grid sm:grid-cols-2 gap-6">
                <div>
                  <p className="text-xs font-semibold text-slate-500 uppercase mb-1">Full Name</p>
                  <p className="text-slate-800 font-medium">{doctor.name}</p>
                </div>
                <div>
                  <p className="text-xs font-semibold text-slate-500 uppercase mb-1">Email</p>
                  <p className="text-slate-800 font-medium">{doctor.email}</p>
                </div>
                <div>
                  <p className="text-xs font-semibold text-slate-500 uppercase mb-1">Phone</p>
                  <p className="text-slate-800 font-medium">{doctor.phone || 'Not provided'}</p>
                </div>
                <div>
                  <p className="text-xs font-semibold text-slate-500 uppercase mb-1">City</p>
                  <p className="text-slate-800 font-medium">{doctor.city || 'Not provided'}</p>
                </div>
              </div>
            </div>

            {/* Professional Information */}
            <div>
              <h3 className="font-bold text-slate-800 mb-3">Professional Information</h3>
              <div className="grid sm:grid-cols-2 gap-6">
                <div>
                  <p className="text-xs font-semibold text-slate-500 uppercase mb-1">Specialty</p>
                  <p className="text-slate-800 font-medium">{doctor.specialty || 'Not provided'}</p>
                </div>
                <div>
                  <p className="text-xs font-semibold text-slate-500 uppercase mb-1">Experience</p>
                  <p className="text-slate-800 font-medium">{doctor.experience_years || 'Not provided'} years</p>
                </div>
                <div>
                  <p className="text-xs font-semibold text-slate-500 uppercase mb-1">Degree</p>
                  <p className="text-slate-800 font-medium">{doctor.degree || 'Not provided'}</p>
                </div>
                <div>
                  <p className="text-xs font-semibold text-slate-500 uppercase mb-1">Registration #</p>
                  <p className="text-slate-800 font-medium">{doctor.registration_number || 'Not provided'}</p>
                </div>
                <div className="sm:col-span-2">
                  <p className="text-xs font-semibold text-slate-500 uppercase mb-1">Hospital/Organization</p>
                  <p className="text-slate-800 font-medium">{doctor.hospital || 'Not provided'}</p>
                </div>
              </div>
            </div>

            {/* Documents */}
            <div>
              <h3 className="font-bold text-slate-800 mb-3 flex items-center gap-2">
                <svg className="w-5 h-5 text-purple-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                </svg>
                Uploaded Documents
              </h3>
              {doctor.degreeCert || doctor.regProof || doctor.idProof ? (
                <div className="grid sm:grid-cols-3 gap-4">
                  {doctor.degreeCert && (
                    <div className="bg-gradient-to-br from-blue-50 to-blue-100 rounded-xl p-4 border border-blue-200">
                      <div className="flex items-start gap-3">
                        <div className="w-10 h-10 bg-blue-500 rounded-lg flex items-center justify-center shrink-0">
                          <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                          </svg>
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="font-semibold text-slate-800 text-sm">Degree Certificate</p>
                          <p className="text-xs text-slate-500 truncate mt-0.5">{doctor.degreeCert.name || 'degree_certificate.pdf'}</p>
                          <p className="text-xs text-slate-400 mt-1">{doctor.degreeCert.size || '2.4 MB'}</p>
                          <button
                            type="button"
                            onClick={() => openDocument(doctor.degreeCert)}
                            disabled={!getDocumentUrl(doctor.degreeCert)}
                            className="mt-2 text-xs font-medium text-blue-600 hover:text-blue-700 flex items-center gap-1 disabled:cursor-not-allowed disabled:opacity-50"
                          >
                            <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                            </svg>
                            View Document
                          </button>
                        </div>
                      </div>
                    </div>
                  )}
                  {doctor.regProof && (
                    <div className="bg-gradient-to-br from-emerald-50 to-emerald-100 rounded-xl p-4 border border-emerald-200">
                      <div className="flex items-start gap-3">
                        <div className="w-10 h-10 bg-emerald-500 rounded-lg flex items-center justify-center shrink-0">
                          <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                          </svg>
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="font-semibold text-slate-800 text-sm">Medical License</p>
                          <p className="text-xs text-slate-500 truncate mt-0.5">{doctor.regProof.name || 'medical_license.pdf'}</p>
                          <p className="text-xs text-slate-400 mt-1">{doctor.regProof.size || '1.8 MB'}</p>
                          <button
                            type="button"
                            onClick={() => openDocument(doctor.regProof)}
                            disabled={!getDocumentUrl(doctor.regProof)}
                            className="mt-2 text-xs font-medium text-emerald-600 hover:text-emerald-700 flex items-center gap-1 disabled:cursor-not-allowed disabled:opacity-50"
                          >
                            <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                            </svg>
                            View Document
                          </button>
                        </div>
                      </div>
                    </div>
                  )}
                  {doctor.idProof && (
                    <div className="bg-gradient-to-br from-amber-50 to-amber-100 rounded-xl p-4 border border-amber-200">
                      <div className="flex items-start gap-3">
                        <div className="w-10 h-10 bg-amber-500 rounded-lg flex items-center justify-center shrink-0">
                          <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H5a2 2 0 00-2 2v9a2 2 0 002 2h14a2 2 0 002-2V8a2 2 0 00-2-2h-5m-4 0V5a2 2 0 114 0v1m-4 0a2 2 0 104 0m-5 8a2 2 0 100-4 2 2 0 000 4zm0 0c1.306 0 2.417.835 2.83 2M9 14a3.001 3.001 0 00-2.83 2M15 11h3m-3 4h2" />
                          </svg>
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="font-semibold text-slate-800 text-sm">ID Proof</p>
                          <p className="text-xs text-slate-500 truncate mt-0.5">{doctor.idProof.name || 'id_proof.pdf'}</p>
                          <p className="text-xs text-slate-400 mt-1">{doctor.idProof.size || '1.2 MB'}</p>
                          <button
                            type="button"
                            onClick={() => openDocument(doctor.idProof)}
                            disabled={!getDocumentUrl(doctor.idProof)}
                            className="mt-2 text-xs font-medium text-amber-600 hover:text-amber-700 flex items-center gap-1 disabled:cursor-not-allowed disabled:opacity-50"
                          >
                            <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                            </svg>
                            View Document
                          </button>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                <div className="bg-slate-50 rounded-xl p-6 border border-slate-200 text-center">
                  <div className="w-12 h-12 bg-slate-100 rounded-full flex items-center justify-center mx-auto mb-3">
                    <svg className="w-6 h-6 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                    </svg>
                  </div>
                  <p className="text-slate-500 text-sm">No documents uploaded</p>
                </div>
              )}
            </div>

            {/* Registration Date */}
            <div className="pt-2">
              <p className="text-xs font-semibold text-slate-500 uppercase mb-1">Registration Date</p>
              <p className="text-slate-800 font-medium">{new Date(doctor.created_at).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })}</p>
            </div>

            {/* Action Buttons */}
            {doctor.verification_status === 'pending' && (
              <div className="flex gap-3 pt-4 border-t border-slate-200">
                <button
                  onClick={() => handleApprove(doctor)}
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
            {doctor.verification_status === 'approved' && (
              <div className="bg-emerald-50 p-3 rounded-lg border border-emerald-200 text-emerald-700 font-medium text-center mt-4">
                Approved
              </div>
            )}
            {doctor.verification_status === 'rejected' && (
              <div className="bg-red-50 p-3 rounded-lg border border-red-200 mt-4">
                <p className="text-red-700 font-medium text-sm">Rejected</p>
              </div>
            )}
          </div>
        </div>
      </div>
    );
  };

  const RejectModalLegacy = () => {
    return (
      <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
        <div className="bg-white rounded-2xl max-w-md w-full p-6">
          <h3 className="text-lg font-bold text-slate-800 mb-4">Reject Doctor Registration?</h3>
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
              className="flex-1 bg-red-600 hover:bg-red-700 text-white font-bold py-2.5 rounded-lg transition-colors"
            >
              Confirm Rejection
            </button>
            <button
              onClick={() => setShowRejectModal(false)}
              className="flex-1 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold py-2.5 rounded-lg transition-colors"
            >
              Cancel
            </button>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-800">Doctor Verification</h1>
        <p className="text-slate-500 mt-1">Review and approve doctor registrations</p>
      </div>

      {/* Stats */}
      <div className="grid sm:grid-cols-4 gap-4">
        <StatCard label="Total" value={stats.total} color="bg-purple-100 text-purple-700" />
        <StatCard label="Pending" value={stats.pending} color="bg-orange-100 text-orange-700" />
        <StatCard label="Approved" value={stats.approved} color="bg-emerald-100 text-emerald-700" />
        <StatCard label="Rejected" value={stats.rejected} color="bg-red-100 text-red-700" />
      </div>

      {/* Filters */}
      <div className="bg-white rounded-xl border border-slate-200 p-4 space-y-4 sm:space-y-0 sm:flex items-center gap-4">
        <input
          type="text"
          placeholder="Search by name or email..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="flex-1 px-4 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-400"
        />
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="px-4 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-400"
        >
          <option value="all">All Status</option>
          <option value="pending">Pending</option>
          <option value="approved">Approved</option>
          <option value="rejected">Rejected</option>
        </select>
      </div>

      {/* Doctors Table */}
      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
        {filteredUsers.length === 0 ? (
          <div className="text-center py-12 bg-slate-50">
            <p className="text-slate-500">No doctors found</p>
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-slate-50 border-b border-slate-200">
                  <tr>
                    <th className="px-6 py-3 text-left font-bold text-slate-700">Name</th>
                    <th className="px-6 py-3 text-left font-bold text-slate-700">Email</th>
                    <th className="px-6 py-3 text-left font-bold text-slate-700">Specialty</th>
                    <th className="px-6 py-3 text-left font-bold text-slate-700">Experience</th>
                    <th className="px-6 py-3 text-left font-bold text-slate-700">Hospital</th>
                    <th className="px-6 py-3 text-left font-bold text-slate-700">City</th>
                    <th className="px-6 py-3 text-left font-bold text-slate-700">Status</th>
                    <th className="px-6 py-3 text-center font-bold text-slate-700">Documents</th>
                    <th className="px-6 py-3 text-center font-bold text-slate-700">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredUsers
                    .slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage)
                    .map(doctor => (
                      <tr key={doctor.id} className="border-b border-slate-200 hover:bg-slate-50 transition-colors">
                        <td className="px-6 py-3">
                          <span className="font-medium text-slate-800">{doctor.name}</span>
                        </td>
                        <td className="px-6 py-3 text-slate-600">{doctor.email}</td>
                        <td className="px-6 py-3 text-slate-600">{doctor.specialty}</td>
                        <td className="px-6 py-3 text-slate-600">{doctor.experience_years} yrs</td>
                        <td className="px-6 py-3 text-slate-600">{doctor.hospital}</td>
                        <td className="px-6 py-3 text-slate-600">{doctor.city}</td>
                        <td className="px-6 py-3">
                          <VerificationBadge verified={doctor.verification_status === 'approved'} status={doctor.verification_status || doctor.status} size="sm" />
                        </td>
                        <td className="px-6 py-3 text-center">
                          {(() => {
                            const docCount = [doctor.degreeCert, doctor.regProof, doctor.idProof].filter(Boolean).length;
                            if (docCount === 0) return (
                              <span className="text-slate-400 text-xs">-</span>
                            );
                            return (
                              <span className="text-sm font-medium text-slate-700">{docCount}/3</span>
                            );
                          })()}
                        </td>
                        <td className="px-6 py-3 text-center">
                          <button
                            onClick={() => setSelectedUser(doctor)}
                            className="bg-purple-600 hover:bg-purple-700 text-white text-xs font-bold px-3 py-1.5 rounded-lg transition-colors"
                          >
                            View
                          </button>
                        </td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>

            {/* Pagination */}
            <div className="bg-white px-6 py-4 border-t border-slate-200">
              <Pagination
                currentPage={currentPage}
                totalPages={Math.ceil(filteredUsers.length / itemsPerPage)}
                onPageChange={setCurrentPage}
                itemsPerPage={itemsPerPage}
                totalItems={filteredUsers.length}
              />
            </div>
          </>
        )}
      </div>

      {/* Modals */}
      {selectedUser && !showRejectModal && (
        <DoctorDetailModal
          doctor={selectedUser}
          onClose={() => setSelectedUser(null)}
          onApprove={handleApprove}
          onOpenReject={() => setShowRejectModal(true)}
        />
      )}
      {showRejectModal && (
        <RejectModal
          rejectReason={rejectReason}
          onRejectReasonChange={setRejectReason}
          onConfirmReject={handleReject}
          onCancel={() => {
            setShowRejectModal(false);
            setRejectReason('');
          }}
        />
      )}
    </div>
  );
}
