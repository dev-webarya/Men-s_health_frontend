import React, { useState } from 'react';

// PRIVACY-FIRST DATA MODEL
// Safe data = visible by default | Full data = requires access request
const mockConsultations = [
  {
    id: '#MH-4921',
    patientAlias: 'User9811',
    patientFullName: 'Arjun Mehta',
    doctor: 'Dr. Sneha Kapoor',
    type: 'Chat',
    issue: 'Hair loss concern',
    date: 'Apr 6, 2026',
    time: '2:30 PM',
    duration: '24 min',
    status: 'completed',
    paymentStatus: 'paid',
    amount: '₹399',
    rating: 4.8,
    // FULL DATA (locked by default)
    fullDescription: 'Patient experiencing hair thinning for 6 months. History of male pattern baldness in family. Currently using minoxidil 5% with minimal results.',
    uploadedFiles: [{ name: 'scalp_photo.jpg', size: '2.4 MB' }, { name: 'blood_report.pdf', size: '1.1 MB' }],
    messages: [{ sender: 'patient', text: 'Doctor, my hair is falling out rapidly', time: '14:30' }, { sender: 'doctor', text: 'I see. Let me review your photos', time: '14:32' }],
    prescription: { medication: 'Finasteride 1mg', dosage: 'Once daily', duration: '3 months' },
    accessLogs: []
  },
  {
    id: '#MH-4920',
    patientAlias: 'User7723',
    patientFullName: 'Rahul Sharma',
    doctor: 'Dr. Arun Iyer',
    type: 'Video',
    issue: 'Testosterone query',
    date: 'Apr 6, 2026',
    time: '1:15 PM',
    duration: '18 min',
    status: 'ongoing',
    paymentStatus: 'paid',
    amount: '₹699',
    rating: null,
    fullDescription: '32-year-old male with fatigue and low libido. Suspecting low testosterone levels. Previous tests showed borderline low T levels.',
    uploadedFiles: [{ name: 'test_results.pdf', size: '850 KB' }],
    messages: [],
    prescription: null,
    accessLogs: []
  },
  {
    id: '#MH-4919',
    patientAlias: 'User4423',
    patientFullName: 'Vikram Nair',
    doctor: 'Dr. Sneha Kapoor',
    type: 'Message',
    issue: 'Sleep issues',
    date: 'Apr 5, 2026',
    time: '11:00 AM',
    duration: '—',
    status: 'pending',
    paymentStatus: 'paid',
    amount: '₹299',
    rating: null,
    fullDescription: 'Insomnia for past 3 weeks. Difficulty falling asleep and staying asleep. Work stress identified as trigger. No current medications.',
    uploadedFiles: [],
    messages: [{ sender: 'patient', text: 'I cannot sleep properly doctor', time: '11:00' }],
    prescription: null,
    accessLogs: []
  },
  {
    id: '#MH-4918',
    patientAlias: 'User2156',
    patientFullName: 'Sneha Patel',
    doctor: 'Dr. Priya Nair',
    type: 'Audio',
    issue: 'Anxiety & stress',
    date: 'Apr 5, 2026',
    time: '4:45 PM',
    duration: '32 min',
    status: 'completed',
    paymentStatus: 'paid',
    amount: '₹499',
    rating: 4.9,
    fullDescription: 'Performance anxiety affecting intimate relationships. Patient reports stress from work spilling into personal life.',
    uploadedFiles: [],
    messages: [],
    prescription: { medication: 'Counseling sessions', dosage: 'Weekly', duration: '2 months' },
    accessLogs: []
  },
  {
    id: '#MH-4917',
    patientAlias: 'User8891',
    patientFullName: 'Dev Nair',
    doctor: null,
    type: 'Video',
    issue: 'Annual check-up',
    date: 'Apr 7, 2026',
    time: '10:00 AM',
    duration: '—',
    status: 'unassigned',
    paymentStatus: 'pending',
    amount: '₹699',
    rating: null,
    fullDescription: 'Routine annual sexual health check-up. No specific complaints.',
    uploadedFiles: [],
    messages: [],
    prescription: null,
    accessLogs: []
  },
  {
    id: '#MH-4916',
    patientAlias: 'User1129',
    patientFullName: 'Karan Patel',
    doctor: 'Dr. Sneha Kapoor',
    type: 'Chat',
    issue: 'ED concern',
    date: 'Apr 4, 2026',
    time: '6:20 PM',
    duration: '19 min',
    status: 'completed',
    paymentStatus: 'paid',
    amount: '₹399',
    rating: 4.7,
    fullDescription: 'Erectile dysfunction for 2 months. No morning erections. No history of diabetes or hypertension.',
    uploadedFiles: [{ name: 'medical_history.pdf', size: '1.2 MB' }],
    messages: [],
    prescription: { medication: 'Sildenafil 50mg', dosage: 'As needed', duration: '1 month' },
    accessLogs: [{ admin: 'Admin User', action: 'Viewed Full Data', reason: 'Patient complaint review', timestamp: '2026-04-06 10:30:15' }]
  },
  {
    id: '#MH-4915',
    patientAlias: 'User3347',
    patientFullName: 'Amit Kumar',
    doctor: null,
    type: 'Chat',
    issue: 'Premature ejaculation',
    date: 'Apr 8, 2026',
    time: '3:00 PM',
    duration: '—',
    status: 'unassigned',
    paymentStatus: 'paid',
    amount: '₹399',
    rating: null,
    fullDescription: 'Premature ejaculation since last 6 months. Duration less than 1 minute. No pain or other symptoms.',
    uploadedFiles: [],
    messages: [],
    prescription: null,
    accessLogs: []
  },
];

const availableDoctors = [
  { id: 'DOC001', name: 'Dr. Sneha Kapoor', specialty: "Men's Health", available: true },
  { id: 'DOC002', name: 'Dr. Arun Iyer', specialty: 'Urology', available: true },
  { id: 'DOC003', name: 'Dr. Priya Nair', specialty: 'Psychiatry', available: false },
  { id: 'DOC004', name: 'Dr. Raj Patel', specialty: 'Andrology', available: true },
];

const currentAdmin = 'Admin User'; // Mock current admin

const statusStyles = {
  completed: 'bg-emerald-100 text-emerald-700',
  ongoing: 'bg-blue-100 text-blue-700',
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

export default function AdminConsultations() {
  const [consultations, setConsultations] = useState(mockConsultations);
  const [filter, setFilter] = useState('all');
  const [typeFilter, setTypeFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [selectedConsultation, setSelectedConsultation] = useState(null);
  const [showAssignModal, setShowAssignModal] = useState(false);
  const [selectedDoctor, setSelectedDoctor] = useState(null);
  const [assignmentNote, setAssignmentNote] = useState('');

  // PRIVACY-FIRST: Full access state
  const [unlockedConsultations, setUnlockedConsultations] = useState(() => {
    // Pre-unlock consultations that already have access logs (e.g., #MH-4916)
    return mockConsultations.filter(c => c.accessLogs.length > 0).map(c => c.id);
  });
  const [showAccessModal, setShowAccessModal] = useState(false);
  const [accessReason, setAccessReason] = useState('');

  const filtered = consultations.filter(c => {
    const matchStatus = filter === 'all' || c.status === filter;
    const matchType = typeFilter === 'all' || c.type === typeFilter;
    const matchSearch = c.id.toLowerCase().includes(search.toLowerCase()) ||
      c.patientAlias.toLowerCase().includes(search.toLowerCase()) ||
      (c.doctor || '').toLowerCase().includes(search.toLowerCase());
    return matchStatus && matchType && matchSearch;
  });

  // PRIVACY-FIRST: Check if consultation has full access unlocked
  const hasFullAccess = (consultationId) => unlockedConsultations.includes(consultationId);

  // PRIVACY-FIRST: Request full access
  const handleRequestAccess = () => {
    if (!accessReason.trim() || !selectedConsultation) return;

    const newLog = {
      admin: currentAdmin,
      action: 'Viewed Full Data',
      reason: accessReason,
      timestamp: new Date().toISOString().replace('T', ' ').slice(0, 19)
    };

    // Update consultation with new access log
    setConsultations(prev => prev.map(c =>
      c.id === selectedConsultation.id
        ? { ...c, accessLogs: [...c.accessLogs, newLog] }
        : c
    ));

    // Unlock this consultation
    setUnlockedConsultations(prev => [...prev, selectedConsultation.id]);

    // Log to console (would be API call in production)
    console.log(`[AUDIT] ${currentAdmin} unlocked ${selectedConsultation.id} - Reason: ${accessReason}`);

    setShowAccessModal(false);
    setAccessReason('');
  };

  const handleAssignDoctor = () => {
    if (!selectedDoctor || !selectedConsultation) return;
    
    const doctor = availableDoctors.find(d => d.id === selectedDoctor);
    
    setConsultations(prev => prev.map(c => 
      c.id === selectedConsultation.id 
        ? { ...c, doctor: doctor.name, status: 'pending' }
        : c
    ));
    
    // Log the assignment action (would integrate with audit log API)
    console.log(`[AUDIT] Admin assigned ${doctor.name} to consultation ${selectedConsultation.id} at ${new Date().toISOString()}`);
    
    setShowAssignModal(false);
    setSelectedDoctor(null);
    setAssignmentNote('');
    setSelectedConsultation(null);
  };

  const stats = {
    total: consultations.length,
    completed: consultations.filter(c => c.status === 'completed').length,
    ongoing: consultations.filter(c => c.status === 'ongoing').length,
    pending: consultations.filter(c => c.status === 'pending').length,
    unassigned: consultations.filter(c => c.status === 'unassigned').length,
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold text-slate-800">Consultation Management</h1>
        <p className="text-slate-500 text-base">{stats.total} total consultations • {stats.completed} completed • {stats.ongoing} ongoing</p>
      </div>

      {/* Quick stats */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
        {[
          { label: 'Total', value: stats.total, icon: '💬', color: 'blue' },
          { label: 'Completed', value: stats.completed, icon: '✅', color: 'emerald' },
          { label: 'Ongoing', value: stats.ongoing, icon: '⏳', color: 'orange' },
          { label: 'Pending', value: stats.pending, icon: '❓', color: 'purple' },
          { label: 'Unassigned', value: stats.unassigned, icon: '⚠️', color: 'red' },
        ].map(s => (
          <div key={s.label} className={`bg-${s.color}-50 border border-${s.color}-100 rounded-xl p-4 cursor-pointer hover:shadow-md transition-shadow ${filter === s.label.toLowerCase() ? 'ring-2 ring-purple-400' : ''}`} onClick={() => setFilter(s.label.toLowerCase() === 'total' ? 'all' : s.label.toLowerCase())}>
            <div className="text-2xl mb-1">{s.icon}</div>
            <p className={`text-base font-semibold text-${s.color}-700`}>{s.value}</p>
            <p className={`text-base text-${s.color}-600`}>{s.label}</p>
          </div>
        ))}
      </div>

      {/* Quick Actions */}
      {stats.unassigned > 0 && (
        <div className="bg-red-50 border border-red-200 rounded-xl p-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <span className="text-2xl">⚠️</span>
            <div>
              <p className="font-semibold text-red-700">{stats.unassigned} consultations need doctor assignment</p>
              <p className="text-sm text-red-600">Some patients are waiting for doctor assignment</p>
            </div>
          </div>
          <button 
            onClick={() => setFilter('unassigned')}
            className="bg-red-600 text-white px-4 py-2 rounded-xl text-sm font-medium hover:bg-red-700"
          >
            View Unassigned
          </button>
        </div>
      )}

      {/* Controls */}
      <div className="flex flex-col gap-3">
        <input
          className="border border-slate-200 rounded-xl px-4 py-2 text-base focus:outline-none focus:ring-2 focus:ring-purple-200"
          placeholder="Search by ID, patient or doctor…"
          value={search}
          onChange={e => setSearch(e.target.value)}
        />
        <div className="flex gap-2 flex-wrap">
          <span className="text-base text-slate-400 self-center">Status:</span>
          {['all', 'completed', 'ongoing', 'pending', 'upcoming', 'unassigned'].map(f => (
            <button key={f} onClick={() => setFilter(f)} className={`px-3 py-1.5 rounded-xl text-base font-medium capitalize ${filter === f ? 'bg-purple-600 text-white' : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'}`}>{f === 'unassigned' ? '⚠️ ' + f : f}</button>
          ))}
          <span className="text-base text-slate-400 self-center ml-2">Type:</span>
          {['all', 'Message', 'Chat', 'Audio', 'Video'].map(f => (
            <button key={f} onClick={() => setTypeFilter(f)} className={`px-3 py-1.5 rounded-xl text-base font-medium ${typeFilter === f ? 'bg-purple-600 text-white' : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'}`}>{f}</button>
          ))}
        </div>
      </div>

      {/* Table */}
      <div className="bg-white rounded-2xl border border-slate-100 overflow-x-auto">
        <table className="w-full text-base">
          <thead className="bg-slate-50 border-b border-slate-100">
            <tr>
              {['ID', 'Patient', 'Doctor', 'Type', 'Issue', 'Date & Time', 'Duration', 'Amount', 'Status', 'Action'].map(h => (
                <th key={h} className="px-4 py-3 text-left text-base font-semibold text-slate-500 uppercase tracking-wide">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-50">
            {filtered.map(c => (
              <tr key={c.id} className="hover:bg-slate-50">
                <td className="px-4 py-3 font-mono text-base text-slate-500">{c.id}</td>
                <td className="px-4 py-3 text-slate-700 font-medium">
                  <div className="flex items-center gap-2">
                    <span>{c.patientAlias}</span>
                    <span className="text-xs text-slate-400">(Alias)</span>
                  </div>
                </td>
                <td className="px-4 py-3 text-slate-700">
                  {c.doctor || <span className="text-red-500 font-medium">⚠️ Not assigned</span>}
                </td>
                <td className="px-4 py-3">
                  <span className={`text-base px-2.5 py-1 rounded-full font-medium ${typeStyles[c.type]}`}>{c.type}</span>
                </td>
                <td className="px-4 py-3 text-slate-500 max-w-xs truncate">{c.issue}</td>
                <td className="px-4 py-3 text-slate-600 text-base">
                  <div>{c.date}</div>
                  <div className="text-slate-400 text-sm">{c.time}</div>
                </td>
                <td className="px-4 py-3 text-slate-500">{c.duration}</td>
                <td className="px-4 py-3 font-semibold text-slate-700">{c.amount}</td>
                <td className="px-4 py-3">
                  <span className={`text-base px-2.5 py-1 rounded-full font-medium ${statusStyles[c.status]}`}>{c.status}</span>
                </td>
                <td className="px-4 py-3">
                  <div className="flex gap-2">
                    <button onClick={() => setSelectedConsultation(c)} className="text-base text-blue-600 hover:text-blue-700 font-medium hover:underline">View</button>
                    {c.status === 'unassigned' && (
                      <button 
                        onClick={() => {
                          setSelectedConsultation(c);
                          setShowAssignModal(true);
                        }} 
                        className="text-base text-red-600 hover:text-red-700 font-medium hover:underline"
                      >
                        Assign
                      </button>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {filtered.length === 0 && (
          <div className="py-12 text-center text-slate-400">No consultations match your filter.</div>
        )}
      </div>

      {/* Assignment Modal */}
      {showAssignModal && selectedConsultation && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={() => setShowAssignModal(false)} />
          <div className="relative bg-white rounded-2xl shadow-2xl max-w-lg w-full p-6">
            <h2 className="text-xl font-bold text-slate-800 mb-2">Assign Doctor</h2>
            <p className="text-sm text-slate-500 mb-4">
              Consultation: <span className="font-mono">{selectedConsultation.id}</span> | Patient: {selectedConsultation.patient}
            </p>
            
            <div className="space-y-3 mb-4">
              <label className="block text-sm font-medium text-slate-700">Select Available Doctor</label>
              {availableDoctors.map(doc => (
                <button
                  key={doc.id}
                  onClick={() => setSelectedDoctor(doc.id)}
                  disabled={!doc.available}
                  className={`w-full text-left p-4 rounded-xl border-2 transition-all ${
                    selectedDoctor === doc.id 
                      ? 'border-purple-500 bg-purple-50' 
                      : doc.available 
                        ? 'border-slate-200 hover:border-purple-300' 
                        : 'border-slate-100 opacity-50 cursor-not-allowed'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="font-semibold text-slate-800">{doc.name}</p>
                      <p className="text-sm text-slate-500">{doc.specialty}</p>
                    </div>
                    <span className={`text-xs px-2 py-1 rounded-full ${doc.available ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-100 text-slate-500'}`}>
                      {doc.available ? 'Available' : 'Offline'}
                    </span>
                  </div>
                </button>
              ))}
            </div>

            <div className="mb-4">
              <label className="block text-sm font-medium text-slate-700 mb-2">Assignment Note (optional)</label>
              <textarea
                value={assignmentNote}
                onChange={e => setAssignmentNote(e.target.value)}
                placeholder="Add a note about this assignment..."
                rows={2}
                className="w-full border border-slate-200 rounded-xl px-4 py-2 text-base focus:outline-none focus:ring-2 focus:ring-purple-200"
              />
            </div>

            <div className="flex gap-3">
              <button
                onClick={handleAssignDoctor}
                disabled={!selectedDoctor}
                className="flex-1 bg-purple-600 text-white px-4 py-2.5 rounded-xl font-medium hover:bg-purple-700 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Confirm Assignment
              </button>
              <button
                onClick={() => {
                  setShowAssignModal(false);
                  setSelectedDoctor(null);
                  setAssignmentNote('');
                }}
                className="flex-1 border border-slate-200 text-slate-600 px-4 py-2.5 rounded-xl font-medium hover:bg-slate-50"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Detail Modal */}
      {selectedConsultation && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={() => setSelectedConsultation(null)} />
          <div className="relative bg-white rounded-2xl shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            <div className="sticky top-0 bg-white border-b border-slate-100 p-6 flex items-center justify-between">
              <h2 className="text-xl font-bold text-slate-800">Consultation Details</h2>
              <button onClick={() => setSelectedConsultation(null)} className="w-8 h-8 flex items-center justify-center rounded-full hover:bg-slate-100 text-slate-400">✕</button>
            </div>
            <div className="p-6 space-y-6">
              {/* Header info */}
              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <p className="text-sm text-slate-500 uppercase font-semibold">Consultation ID</p>
                  <p className="text-base font-mono text-slate-800 mt-1">{selectedConsultation.id}</p>
                </div>
                <div>
                  <p className="text-sm text-slate-500 uppercase font-semibold">Status</p>
                  <div className="mt-1">
                    <span className={`text-base px-3 py-1 rounded-full font-medium ${statusStyles[selectedConsultation.status]}`}>{selectedConsultation.status}</span>
                  </div>
                </div>
              </div>

              {/* Patient & Doctor - SAFE DATA ONLY */}
              <div className="grid sm:grid-cols-2 gap-4">
                <div className="p-4 bg-slate-50 rounded-xl">
                  <p className="text-sm text-slate-500 uppercase font-semibold mb-2">Patient</p>
                  <div className="flex items-center gap-2">
                    <p className="text-base font-semibold text-slate-800">{selectedConsultation.patientAlias}</p>
                    <span className="text-xs bg-blue-100 text-blue-700 px-2 py-0.5 rounded-full">Alias</span>
                  </div>
                  <p className="text-xs text-slate-400 mt-1">Full name protected</p>
                </div>
                <div className={`p-4 rounded-xl ${selectedConsultation.doctor ? 'bg-slate-50' : 'bg-red-50 border border-red-200'}`}>
                  <p className="text-sm text-slate-500 uppercase font-semibold mb-2">Doctor</p>
                  <p className="text-base font-semibold text-slate-800">
                    {selectedConsultation.doctor || <span className="text-red-600">⚠️ Not assigned - Action required</span>}
                  </p>
                </div>
              </div>

              {/* PRIVACY-FIRST: Access Control Banner */}
              {!hasFullAccess(selectedConsultation.id) ? (
                <div className="bg-amber-50 border border-amber-200 rounded-xl p-4">
                  <div className="flex items-start gap-3">
                    <span className="text-amber-600 text-xl">🔒</span>
                    <div className="flex-1">
                      <p className="font-semibold text-amber-800">Full Data Locked</p>
                      <p className="text-sm text-amber-600 mt-1">Description, files, messages, and prescription are hidden for privacy.</p>
                    </div>
                    <button
                      onClick={() => setShowAccessModal(true)}
                      className="bg-amber-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-amber-700"
                    >
                      Request Full Access
                    </button>
                  </div>
                </div>
              ) : (
                <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-4">
                  <div className="flex items-center gap-3">
                    <span className="text-emerald-600 text-xl">🔓</span>
                    <div>
                      <p className="font-semibold text-emerald-800">Full Data Unlocked</p>
                      <p className="text-sm text-emerald-600">You have full access to this consultation</p>
                    </div>
                  </div>
                </div>
              )}

              {/* Details */}
              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <p className="text-sm text-slate-500 uppercase font-semibold">Type</p>
                  <p className="text-base mt-1"><span className={`px-2.5 py-1 rounded-full font-medium text-base ${typeStyles[selectedConsultation.type]}`}>{selectedConsultation.type}</span></p>
                </div>
                <div>
                  <p className="text-sm text-slate-500 uppercase font-semibold">Amount</p>
                  <p className="text-base font-bold text-slate-800 mt-1">{selectedConsultation.amount}</p>
                </div>
                <div>
                  <p className="text-sm text-slate-500 uppercase font-semibold">Date & Time</p>
                  <p className="text-base text-slate-800 mt-1">{selectedConsultation.date} at {selectedConsultation.time}</p>
                </div>
                <div>
                  <p className="text-sm text-slate-500 uppercase font-semibold">Duration</p>
                  <p className="text-base text-slate-800 mt-1">{selectedConsultation.duration}</p>
                </div>
              </div>

              {/* Issue - Always visible (safe) */}
              <div>
                <p className="text-sm text-slate-500 uppercase font-semibold mb-2">Chief Complaint</p>
                <p className="text-base text-slate-700 p-3 bg-slate-50 rounded-lg">{selectedConsultation.issue}</p>
              </div>

              {/* PRIVACY-FIRST: Full Data Section (conditional) */}
              {hasFullAccess(selectedConsultation.id) && (
                <div className="space-y-4 border-t border-slate-200 pt-4">
                  <h4 className="font-bold text-slate-800 flex items-center gap-2">
                    <span>🔓</span> Full Consultation Data
                  </h4>

                  {/* Full Description */}
                  <div>
                    <p className="text-sm text-slate-500 uppercase font-semibold mb-2">Detailed Description</p>
                    <p className="text-base text-slate-700 p-3 bg-slate-50 rounded-lg">{selectedConsultation.fullDescription}</p>
                  </div>

                  {/* Uploaded Files */}
                  {selectedConsultation.uploadedFiles.length > 0 && (
                    <div>
                      <p className="text-sm text-slate-500 uppercase font-semibold mb-2">Uploaded Files</p>
                      <div className="space-y-2">
                        {selectedConsultation.uploadedFiles.map((file, i) => (
                          <div key={i} className="flex items-center justify-between p-3 bg-slate-50 rounded-lg">
                            <div className="flex items-center gap-3">
                              <span className="text-2xl">📄</span>
                              <div>
                                <p className="font-medium text-slate-800">{file.name}</p>
                                <p className="text-sm text-slate-500">{file.size}</p>
                              </div>
                            </div>
                            <button className="text-blue-600 hover:text-blue-700 font-medium text-sm">Download</button>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Messages */}
                  {selectedConsultation.messages.length > 0 && (
                    <div>
                      <p className="text-sm text-slate-500 uppercase font-semibold mb-2">Messages</p>
                      <div className="space-y-2 max-h-48 overflow-y-auto">
                        {selectedConsultation.messages.map((msg, i) => (
                          <div key={i} className={`p-3 rounded-lg ${msg.sender === 'patient' ? 'bg-blue-50 ml-4' : 'bg-emerald-50 mr-4'}`}>
                                <p className="text-sm font-medium text-slate-700">{msg.sender === 'patient' ? 'Patient' : 'Doctor'}</p>
                                <p className="text-sm text-slate-600">{msg.text}</p>
                                <p className="text-xs text-slate-400 mt-1">{msg.time}</p>
                              </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Prescription */}
                  {selectedConsultation.prescription && (
                    <div>
                      <p className="text-sm text-slate-500 uppercase font-semibold mb-2">Prescription</p>
                      <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-xl">
                        <p className="font-medium text-slate-800">{selectedConsultation.prescription.medication}</p>
                        <p className="text-sm text-slate-600">Dosage: {selectedConsultation.prescription.dosage}</p>
                        <p className="text-sm text-slate-600">Duration: {selectedConsultation.prescription.duration}</p>
                      </div>
                    </div>
                  )}

                  {/* Access Logs */}
                  {selectedConsultation.accessLogs.length > 0 && (
                    <div>
                      <p className="text-sm text-slate-500 uppercase font-semibold mb-2">Access Audit Log</p>
                      <div className="space-y-2">
                        {selectedConsultation.accessLogs.map((log, i) => (
                          <div key={i} className="flex items-center gap-3 p-3 bg-slate-50 rounded-lg text-sm">
                            <span className="text-blue-600">👤</span>
                            <div className="flex-1">
                              <p className="font-medium text-slate-800">{log.admin}</p>
                              <p className="text-slate-600">{log.action} • {log.reason}</p>
                            </div>
                            <p className="text-slate-400 text-xs">{log.timestamp}</p>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Rating */}
              {selectedConsultation.rating && (
                <div>
                  <p className="text-sm text-slate-500 uppercase font-semibold mb-2">Patient Rating</p>
                  <div className="flex items-center gap-2">
                    <span className="text-2xl">⭐</span>
                    <span className="text-base font-bold text-slate-800">{selectedConsultation.rating} / 5</span>
                  </div>
                </div>
              )}

              {/* Actions */}
              <div className="flex gap-3 pt-4 border-t border-slate-100">
                {selectedConsultation.status === 'unassigned' && (
                  <button 
                    onClick={() => setShowAssignModal(true)}
                    className="flex-1 bg-red-600 text-white px-4 py-2.5 rounded-xl font-medium hover:bg-red-700"
                  >
                    ⚠️ Assign Doctor Now
                  </button>
                )}
                <button className="flex-1 bg-blue-600 text-white px-4 py-2.5 rounded-xl font-medium hover:bg-blue-700">Download Report</button>
                <button onClick={() => setSelectedConsultation(null)} className="flex-1 border border-slate-200 text-slate-600 px-4 py-2.5 rounded-xl font-medium hover:bg-slate-50">Close</button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* PRIVACY-FIRST: Access Request Modal */}
      {showAccessModal && selectedConsultation && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={() => setShowAccessModal(false)} />
          <div className="relative bg-white rounded-2xl shadow-2xl max-w-md w-full p-6">
            <div className="flex items-center gap-3 mb-4">
              <span className="text-2xl">🔒</span>
              <h2 className="text-xl font-bold text-slate-800">Request Full Access</h2>
            </div>

            <p className="text-sm text-slate-500 mb-4">
              You are requesting access to full consultation data for <span className="font-mono font-medium">{selectedConsultation.id}</span>.
            </p>

            <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 mb-4">
              <p className="text-sm font-medium text-amber-800">⚠️ This will reveal:</p>
              <ul className="text-sm text-amber-700 mt-2 space-y-1">
                <li>• Full patient description</li>
                <li>• Uploaded medical files</li>
                <li>• Messages/chat history</li>
                <li>• Prescription details</li>
              </ul>
            </div>

            <div className="mb-4">
              <label className="block text-sm font-semibold text-slate-700 mb-2">
                Reason for Access <span className="text-red-500">*</span>
              </label>
              <textarea
                value={accessReason}
                onChange={(e) => setAccessReason(e.target.value)}
                placeholder="e.g., Patient complaint review, Doctor verification, Legal request..."
                rows={3}
                className="w-full border border-slate-200 rounded-xl px-4 py-2 text-base focus:outline-none focus:ring-2 focus:ring-amber-200"
              />
              <p className="text-xs text-slate-400 mt-1">This will be logged for audit purposes.</p>
            </div>

            <div className="flex gap-3">
              <button
                onClick={handleRequestAccess}
                disabled={!accessReason.trim()}
                className="flex-1 bg-amber-600 text-white px-4 py-2.5 rounded-xl font-medium hover:bg-amber-700 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Confirm & Unlock
              </button>
              <button
                onClick={() => {
                  setShowAccessModal(false);
                  setAccessReason('');
                }}
                className="flex-1 border border-slate-200 text-slate-600 px-4 py-2.5 rounded-xl font-medium hover:bg-slate-50"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}


