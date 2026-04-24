import React, { useState } from 'react';
import { Activity, CheckCircle, XCircle, Clock } from 'lucide-react';

// ============================================================================
// MOCK PATIENT DATA - Matching PatientForm fields from RegisterModal.jsx
// ============================================================================
const mockPatients = [
  {
    id: 'PAT001',
    alias: 'Patient-A1',
    fullName: 'Rahul Sharma',
    mobile: '+91 9876543210',
    email: 'rahul.s@email.com',
    dob: '1990-05-15',
    city: 'Mumbai',
    gender: 'Male',
    otpVerified: true,
    registrationDate: '2026-04-20T10:30:00',
    status: 'pending',
    healthInfo: {
      drinks: true,
      smokes: false,
      hasDisease: true,
      diseaseDetail: 'Type 2 Diabetes since 2020',
      takesMedicine: true,
      medicineDetail: 'Metformin 500mg daily',
    },
    consent: {
      agreeTerms: true,
      agreeNotEmergency: true,
    },
    documents: [
      { label: 'ID Proof', name: 'id_proof_pat001.pdf', url: '' },
      { label: 'Medical Report', name: 'report_pat001.pdf', url: '' },
    ],
    accessLogs: [
      { admin: 'Admin User', action: 'VIEWED_FULL_DATA', reason: 'Initial verification review', timestamp: '2026-04-20T11:00:00' },
    ],
  },
  {
    id: 'PAT002',
    alias: 'Patient-B2',
    fullName: 'Priya Patel',
    mobile: '+91 9123456789',
    email: 'priya.p@email.com',
    dob: '1995-08-22',
    city: 'Delhi',
    gender: 'Female',
    otpVerified: true,
    registrationDate: '2026-04-21T14:15:00',
    status: 'approved',
    healthInfo: {
      drinks: false,
      smokes: false,
      hasDisease: false,
      diseaseDetail: '',
      takesMedicine: false,
      medicineDetail: '',
    },
    consent: {
      agreeTerms: true,
      agreeNotEmergency: true,
    },
    documents: [],
    accessLogs: [],
  },
  {
    id: 'PAT003',
    alias: 'Patient-C3',
    fullName: 'Amit Kumar',
    mobile: '+91 9988776655',
    email: 'amit.k@email.com',
    dob: '1988-12-03',
    city: 'Bangalore',
    gender: 'Male',
    otpVerified: true,
    registrationDate: '2026-04-22T09:45:00',
    status: 'pending',
    healthInfo: {
      drinks: false,
      smokes: true,
      hasDisease: true,
      diseaseDetail: 'Hypertension',
      takesMedicine: true,
      medicineDetail: 'Amlodipine 5mg',
    },
    consent: {
      agreeTerms: true,
      agreeNotEmergency: true,
    },
    documents: [
      { label: 'ID Proof', name: 'id_proof_pat003.pdf', url: '' },
    ],
    accessLogs: [],
  },
  {
    id: 'PAT004',
    alias: 'Patient-D4',
    fullName: 'Sneha Gupta',
    mobile: '+91 7766554433',
    email: 'sneha.g@email.com',
    dob: '1992-03-18',
    city: 'Chennai',
    gender: 'Female',
    otpVerified: true,
    registrationDate: '2026-04-22T16:20:00',
    status: 'rejected',
    healthInfo: {
      drinks: false,
      smokes: false,
      hasDisease: false,
      diseaseDetail: '',
      takesMedicine: false,
      medicineDetail: '',
    },
    consent: {
      agreeTerms: true,
      agreeNotEmergency: true,
    },
    documents: [],
    accessLogs: [],
    rejectionReason: 'Incomplete registration details',
  },
  {
    id: 'PAT005',
    alias: 'Patient-E5',
    fullName: 'Vikram Singh',
    mobile: '+91 8899001122',
    email: 'vikram.s@email.com',
    dob: '1985-07-30',
    city: 'Hyderabad',
    gender: 'Male',
    otpVerified: true,
    registrationDate: '2026-04-23T08:00:00',
    status: 'approved',
    healthInfo: {
      drinks: true,
      smokes: false,
      hasDisease: false,
      diseaseDetail: '',
      takesMedicine: false,
      medicineDetail: '',
    },
    consent: {
      agreeTerms: true,
      agreeNotEmergency: true,
    },
    documents: [],
    accessLogs: [
      { admin: 'Admin User', action: 'VIEWED_FULL_DATA', reason: 'Health profile verification', timestamp: '2026-04-23T09:30:00' },
    ],
  },
];

const statusStyles = {
  pending: 'bg-amber-100 text-amber-700 border-amber-200',
  approved: 'bg-emerald-100 text-emerald-700 border-emerald-200',
  rejected: 'bg-red-100 text-red-700 border-red-200',
};

export default function PatientsVerification() {
  const [patients, setPatients] = useState(mockPatients);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [selectedPatient, setSelectedPatient] = useState(null);
  const [showRejectModal, setShowRejectModal] = useState(false);
  const [rejectReason, setRejectReason] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 5;

  const stats = {
    total: patients.length,
    pending: patients.filter(p => p.status === 'pending').length,
    approved: patients.filter(p => p.status === 'approved').length,
    rejected: patients.filter(p => p.status === 'rejected').length,
  };

  const filteredPatients = patients.filter(patient => {
    const searchLower = searchTerm.toLowerCase();
    const matchesSearch = 
      patient.alias.toLowerCase().includes(searchLower) ||
      patient.fullName.toLowerCase().includes(searchLower) ||
      patient.email.toLowerCase().includes(searchLower) ||
      patient.mobile.includes(searchTerm);
    const matchesStatus = statusFilter === 'all' || patient.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const paginatedPatients = filteredPatients.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage);
  const totalPages = Math.ceil(filteredPatients.length / itemsPerPage);

  const handleApprove = (patientId) => {
    setPatients(prev => prev.map(p => 
      p.id === patientId ? { ...p, status: 'approved' } : p
    ));
    if (selectedPatient?.id === patientId) {
      setSelectedPatient(prev => ({ ...prev, status: 'approved' }));
    }
  };

  const handleReject = () => {
    if (!rejectReason.trim() || !selectedPatient) return;
    
    setPatients(prev => prev.map(p => 
      p.id === selectedPatient.id 
        ? { ...p, status: 'rejected', rejectionReason: rejectReason }
        : p
    ));
    
    setSelectedPatient(prev => ({ ...prev, status: 'rejected', rejectionReason: rejectReason }));
    setShowRejectModal(false);
    setRejectReason('');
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

    return (
      <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
        <div className="bg-white rounded-2xl max-w-3xl w-full max-h-[90vh] overflow-y-auto">
          <div className="bg-white border-b border-slate-200 px-6 py-4 flex items-center justify-between sticky top-0 z-10">
            <div>
              <h2 className="text-xl font-bold text-slate-800">{selectedPatient.fullName}</h2>
              <p className="text-sm text-slate-500">ID: {selectedPatient.id}</p>
            </div>
            <button 
              onClick={() => setSelectedPatient(null)} 
              className="text-slate-500 hover:text-slate-700 w-8 h-8 rounded-full flex items-center justify-center hover:bg-slate-100"
            >
              X
            </button>
          </div>

          <div className="p-6 space-y-6">
            <div className="flex items-center gap-3 pb-4 border-b border-slate-200">
              <span className="font-semibold text-slate-700">Status:</span>
              <span className={`px-3 py-1 rounded-full text-sm font-medium border ${statusStyles[selectedPatient.status]}`}>
                {selectedPatient.status.charAt(0).toUpperCase() + selectedPatient.status.slice(1)}
              </span>
              {selectedPatient.otpVerified && (
                <span className="text-emerald-700 text-sm font-medium">Mobile Verified</span>
              )}
            </div>

            {/* Single Card with All Information */}
            <div className="bg-white rounded-xl p-5 border border-slate-200">
              <h3 className="font-bold text-slate-800 mb-4">Registration Details</h3>
              
              {/* Personal Info */}
              <div className="grid sm:grid-cols-2 gap-4 mb-5 pb-4 border-b border-slate-100">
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
              <div className="mb-5 pb-4 border-b border-slate-100">
                <p className="text-xs text-slate-500 mb-3 font-semibold">Health Information</p>
                <div className="grid sm:grid-cols-2 gap-3">
                  <div className="flex items-center gap-2">
                    <div className={`w-2 h-2 rounded-full ${selectedPatient.healthInfo.drinks ? 'bg-red-500' : 'bg-emerald-500'}`} />
                    <span className="text-sm text-slate-700">Alcohol: {selectedPatient.healthInfo.drinks ? 'Yes' : 'No'}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className={`w-2 h-2 rounded-full ${selectedPatient.healthInfo.smokes ? 'bg-red-500' : 'bg-emerald-500'}`} />
                    <span className="text-sm text-slate-700">Smoking: {selectedPatient.healthInfo.smokes ? 'Yes' : 'No'}</span>
                  </div>
                </div>
                {selectedPatient.healthInfo.hasDisease && (
                  <div className="mt-2">
                    <span className="text-xs text-slate-500">Disease: </span>
                    <span className="text-sm text-slate-700">{selectedPatient.healthInfo.diseaseDetail || 'Yes'}</span>
                  </div>
                )}
                {selectedPatient.healthInfo.takesMedicine && (
                  <div className="mt-1">
                    <span className="text-xs text-slate-500">Medications: </span>
                    <span className="text-sm text-slate-700">{selectedPatient.healthInfo.medicineDetail || 'Yes'}</span>
                  </div>
                )}
              </div>

              {/* Documents */}
              <div className="mb-5 pb-4 border-b border-slate-100">
                <p className="text-xs text-slate-500 mb-2 font-semibold">Documents</p>
                {selectedPatient.documents && selectedPatient.documents.length > 0 ? (
                  <div className="flex flex-wrap gap-2">
                    {selectedPatient.documents.map((doc, idx) => (
                      <div key={idx} className="bg-slate-50 rounded-lg px-3 py-2 border border-slate-200">
                        <p className="text-sm font-medium text-slate-800">{doc.label || 'Document'}</p>
                        <p className="text-xs text-slate-500">{doc.name || 'file.pdf'}</p>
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
                  <span className="text-sm text-slate-700">Terms: {selectedPatient.consent.agreeTerms ? 'Yes' : 'No'}</span>
                  <span className="text-sm text-slate-700">Non-Emergency: {selectedPatient.consent.agreeNotEmergency ? 'Yes' : 'No'}</span>
                </div>
              </div>
            </div>

            {selectedPatient.status === 'pending' && (
              <div className="flex gap-3 pt-4 border-t border-slate-200">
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
                    <th className="px-6 py-3 text-left font-bold text-slate-700">ID</th>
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
                      <td className="px-6 py-3 font-mono text-slate-600">{patient.id}</td>
                      <td className="px-6 py-3">
                        <span className="font-medium text-slate-800">{patient.alias}</span>
                      </td>
                      <td className="px-6 py-3 text-slate-600">{patient.mobile}</td>
                      <td className="px-6 py-3 text-slate-600">{patient.city}</td>
                      <td className="px-6 py-3 text-slate-600 capitalize">{patient.gender}</td>
                      <td className="px-6 py-3 text-slate-600">{formatDate(patient.registrationDate)}</td>
                      <td className="px-6 py-3">
                        <span className={`px-3 py-1 rounded-full text-xs font-medium border ${statusStyles[patient.status]}`}>
                          {patient.status.charAt(0).toUpperCase() + patient.status.slice(1)}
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

            {totalPages > 1 && (
              <div className="bg-white px-6 py-4 border-t border-slate-200 flex items-center justify-between">
                <p className="text-sm text-slate-500">
                  Showing {(currentPage - 1) * itemsPerPage + 1} to {Math.min(currentPage * itemsPerPage, filteredPatients.length)} of {filteredPatients.length}
                </p>
                <div className="flex gap-2">
                  <button
                    onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                    disabled={currentPage === 1}
                    className="px-3 py-1 border border-slate-200 rounded-lg text-sm font-medium disabled:opacity-50 hover:bg-slate-50"
                  >
                    Previous
                  </button>
                  <span className="px-3 py-1 text-sm font-medium text-slate-700">
                    Page {currentPage} of {totalPages}
                  </span>
                  <button
                    onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                    disabled={currentPage === totalPages}
                    className="px-3 py-1 border border-slate-200 rounded-lg text-sm font-medium disabled:opacity-50 hover:bg-slate-50"
                  >
                    Next
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </div>

      {selectedPatient && !showRejectModal && <PatientDetailModal />}
      {showRejectModal && <RejectModal />}
    </div>
  );
}
