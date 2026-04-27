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


  const filtered = consultations.filter(c => {
    const matchStatus = filter === 'all' || c.status === filter;
    const matchType = typeFilter === 'all' || c.type === typeFilter;
    const matchSearch = c.id.toLowerCase().includes(search.toLowerCase()) ||
      c.patientAlias.toLowerCase().includes(search.toLowerCase()) ||
      (c.doctor || '').toLowerCase().includes(search.toLowerCase());
    return matchStatus && matchType && matchSearch;
  });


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

      {/* Table - Minimal Columns */}
      <div className="bg-white rounded-2xl border border-slate-100 overflow-x-auto">
        <table className="w-full text-base">
          <thead className="bg-slate-50 border-b border-slate-100">
            <tr>
              {['ID', 'Patient', 'Doctor', 'Type', 'Date', 'Amount', 'Status', 'Action'].map(h => (
                <th key={h} className="px-4 py-3 text-left text-base font-semibold text-slate-500 uppercase tracking-wide">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-50">
            {filtered.map(c => (
              <tr key={c.id} className="hover:bg-slate-50">
                <td className="px-4 py-3 font-mono text-base text-slate-500">{c.id}</td>
                <td className="px-4 py-3 text-slate-700 font-medium">{c.patientAlias}</td>
                <td className="px-4 py-3 text-slate-700">
                  {c.doctor || <span className="text-red-500">Not assigned</span>}
                </td>
                <td className="px-4 py-3">
                  <span className={`text-base px-2.5 py-1 rounded-full font-medium ${typeStyles[c.type]}`}>{c.type}</span>
                </td>
                <td className="px-4 py-3 text-slate-600">{c.date}</td>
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
        <div className="fixed inset-0 z-60 flex items-center justify-center p-4">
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
            <div className="p-6 space-y-5">
              {/* Single Card with All Details */}
              <div className="bg-white rounded-xl p-5 border border-slate-200">
                <h3 className="font-bold text-slate-800 mb-4">Consultation Details</h3>
                
                {/* Basic Info */}
                <div className="grid sm:grid-cols-2 gap-4 mb-5 pb-4 border-b border-slate-100">
                  <div>
                    <p className="text-xs text-slate-500">Consultation ID</p>
                    <p className="font-medium text-slate-800 font-mono">{selectedConsultation.id}</p>
                  </div>
                  <div>
                    <p className="text-xs text-slate-500">Status</p>
                    <span className={`text-base px-2.5 py-1 rounded-full font-medium ${statusStyles[selectedConsultation.status]}`}>{selectedConsultation.status}</span>
                  </div>
                  <div>
                    <p className="text-xs text-slate-500">Patient</p>
                    <p className="font-medium text-slate-800">{selectedConsultation.patientAlias}</p>
                  </div>
                  <div>
                    <p className="text-xs text-slate-500">Doctor</p>
                    <p className="font-medium text-slate-800">{selectedConsultation.doctor || 'Not assigned'}</p>
                  </div>
                </div>

                {/* Consultation Info */}
                <div className="grid sm:grid-cols-2 gap-4 mb-5 pb-4 border-b border-slate-100">
                  <div>
                    <p className="text-xs text-slate-500">Type</p>
                    <span className={`text-base px-2.5 py-1 rounded-full font-medium ${typeStyles[selectedConsultation.type]}`}>{selectedConsultation.type}</span>
                  </div>
                  <div>
                    <p className="text-xs text-slate-500">Amount (Doctor Fee)</p>
                    <p className="font-medium text-slate-800">{selectedConsultation.amount}</p>
                  </div>
                  <div>
                    <p className="text-xs text-slate-500">Date & Time</p>
                    <p className="font-medium text-slate-800">{selectedConsultation.date} at {selectedConsultation.time}</p>
                  </div>
                  <div>
                    <p className="text-xs text-slate-500">Duration</p>
                    <p className="font-medium text-slate-800">{selectedConsultation.duration}</p>
                  </div>
                </div>

                {/* Issue */}
                <div className="mb-5 pb-4 border-b border-slate-100">
                  <p className="text-xs text-slate-500 mb-1">Chief Complaint</p>
                  <p className="font-medium text-slate-800">{selectedConsultation.issue}</p>
                </div>

                {/* Full Description */}
                <div className="mb-5 pb-4 border-b border-slate-100">
                  <p className="text-xs text-slate-500 mb-1">Detailed Description</p>
                  <p className="text-sm text-slate-700">{selectedConsultation.fullDescription}</p>
                </div>

                {/* Files */}
                {selectedConsultation.uploadedFiles.length > 0 && (
                  <div className="mb-5 pb-4 border-b border-slate-100">
                    <p className="text-xs text-slate-500 mb-2">Uploaded Files</p>
                    <div className="flex flex-wrap gap-2">
                      {selectedConsultation.uploadedFiles.map((file, i) => (
                        <div key={i} className="bg-slate-50 rounded-lg px-3 py-2 border border-slate-200">
                          <p className="text-sm font-medium text-slate-800">{file.name}</p>
                          <p className="text-xs text-slate-500">{file.size}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Messages */}
                {selectedConsultation.messages.length > 0 && (
                  <div className="mb-5 pb-4 border-b border-slate-100">
                    <p className="text-xs text-slate-500 mb-2">Messages</p>
                    <div className="space-y-2 max-h-48 overflow-y-auto bg-slate-50 rounded-lg p-3">
                      {selectedConsultation.messages.map((msg, i) => (
                        <div key={i} className={`p-2 rounded-lg text-sm ${msg.sender === 'patient' ? 'bg-blue-50 ml-4' : 'bg-emerald-50 mr-4'}`}>
                          <p className="font-medium text-slate-700">{msg.sender === 'patient' ? 'Patient' : 'Doctor'}</p>
                          <p className="text-slate-600">{msg.text}</p>
                          <p className="text-xs text-slate-400">{msg.time}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Prescription */}
                {selectedConsultation.prescription && (
                  <div className="mb-5 pb-4 border-b border-slate-100">
                    <p className="text-xs text-slate-500 mb-2">Prescription</p>
                    <div className="bg-emerald-50 border border-emerald-200 rounded-lg p-3">
                      <p className="font-medium text-slate-800">{selectedConsultation.prescription.medication}</p>
                      <p className="text-sm text-slate-600">Dosage: {selectedConsultation.prescription.dosage}</p>
                      <p className="text-sm text-slate-600">Duration: {selectedConsultation.prescription.duration}</p>
                    </div>
                  </div>
                )}

                {/* Rating */}
                {selectedConsultation.rating && (
                  <div>
                    <p className="text-xs text-slate-500 mb-1">Patient Rating</p>
                    <p className="font-medium text-slate-800">⭐ {selectedConsultation.rating} / 5</p>
                  </div>
                )}
              </div>

              {/* Actions */}
              <div className="flex gap-3 pt-2">
                {selectedConsultation.status === 'unassigned' && (
                  <button 
                    onClick={() => setShowAssignModal(true)}
                    className="flex-1 bg-red-600 text-white px-4 py-2.5 rounded-xl font-medium hover:bg-red-700"
                  >
                    Assign Doctor
                  </button>
                )}
                <button className="flex-1 bg-blue-600 text-white px-4 py-2.5 rounded-xl font-medium hover:bg-blue-700">Download Report</button>
                <button onClick={() => setSelectedConsultation(null)} className="flex-1 border border-slate-200 text-slate-600 px-4 py-2.5 rounded-xl font-medium hover:bg-slate-50">Close</button>
              </div>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}


