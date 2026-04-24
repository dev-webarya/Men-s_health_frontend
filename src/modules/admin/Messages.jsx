import React, { useState } from 'react';

// PRIVACY-FIRST: Limited message thread data
// Admin only sees metadata, NOT actual messages
const mockThreads = [
  {
    id: 'THR001',
    patientAlias: 'User9811',
    patientFullName: 'Arjun Mehta',
    doctor: 'Dr. Sneha Kapoor',
    subject: 'Hair loss concern',
    status: 'awaiting_doctor',
    created: 'Apr 6, 2026',
    messageCount: 12,
    lastActivity: '2 hours ago',
    // FULL DATA - locked by default
    messages: [
      { sender: 'patient', text: 'Doctor, my hair is still falling', time: '10:30 AM' },
      { sender: 'doctor', text: 'Continue the medication for 2 more weeks', time: '11:00 AM' }
    ],
    accessLogs: []
  },
  {
    id: 'THR002',
    patientAlias: 'User4423',
    patientFullName: 'Rahul Sharma',
    doctor: null,
    subject: 'Sleep issues follow-up',
    status: 'unassigned',
    created: 'Apr 5, 2026',
    messageCount: 3,
    lastActivity: '1 day ago',
    messages: [{ sender: 'patient', text: 'I need a doctor to review my case', time: 'Apr 5, 9:00 AM' }],
    accessLogs: []
  },
  {
    id: 'THR003',
    patientAlias: 'User7723',
    patientFullName: 'Dev Nair',
    doctor: 'Dr. Arun Iyer',
    subject: 'Medication query',
    status: 'active',
    created: 'Apr 4, 2026',
    messageCount: 8,
    lastActivity: '30 min ago',
    messages: [
      { sender: 'patient', text: 'Can I take this with food?', time: '2:00 PM' },
      { sender: 'doctor', text: 'Yes, preferably after meals', time: '2:15 PM' }
    ],
    accessLogs: [{ admin: 'Admin User', action: 'Unlocked Conversation', reason: 'Complaint investigation', timestamp: '2026-04-06 14:30:00' }]
  },
  {
    id: 'THR004',
    patientAlias: 'User2156',
    patientFullName: 'Anonymous User',
    doctor: 'Dr. Sneha Kapoor',
    subject: 'Erectile dysfunction',
    status: 'closed',
    created: 'Apr 3, 2026',
    messageCount: 24,
    lastActivity: '3 days ago',
    messages: [],
    accessLogs: []
  },
];

const currentAdmin = 'Admin User';

export default function AdminMessages() {
  const [threads, setThreads] = useState(mockThreads);
  const [filter, setFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [selectedThread, setSelectedThread] = useState(null);

  // PRIVACY-FIRST: Track unlocked threads
  const [unlockedThreads, setUnlockedThreads] = useState(() => {
    return mockThreads.filter(t => t.accessLogs.length > 0).map(t => t.id);
  });
  const [showUnlockModal, setShowUnlockModal] = useState(false);
  const [unlockReason, setUnlockReason] = useState('');

  const filtered = threads.filter(t => {
    const matchFilter = filter === 'all' || t.status === filter;
    const matchSearch = t.patientAlias.toLowerCase().includes(search.toLowerCase()) ||
      t.subject.toLowerCase().includes(search.toLowerCase());
    return matchFilter && matchSearch;
  });

  const statusStyles = {
    awaiting_doctor: 'bg-orange-100 text-orange-700',
    unassigned: 'bg-red-100 text-red-600',
    active: 'bg-blue-100 text-blue-700',
    closed: 'bg-slate-100 text-slate-500',
  };

  const handleAssignDoctor = (threadId, doctorName) => {
    setThreads(prev => prev.map(t => t.id === threadId ? { ...t, doctor: doctorName, status: 'awaiting_doctor' } : t));
    setSelectedThread(null);
  };

  // PRIVACY-FIRST: Check if thread is unlocked
  const hasFullAccess = (threadId) => unlockedThreads.includes(threadId);

  // PRIVACY-FIRST: Unlock conversation
  const handleUnlockConversation = () => {
    if (!unlockReason.trim() || !selectedThread) return;

    const newLog = {
      admin: currentAdmin,
      action: 'Unlocked Conversation',
      reason: unlockReason,
      timestamp: new Date().toISOString().replace('T', ' ').slice(0, 19)
    };

    setThreads(prev => prev.map(t =>
      t.id === selectedThread.id
        ? { ...t, accessLogs: [...t.accessLogs, newLog] }
        : t
    ));

    setUnlockedThreads(prev => [...prev, selectedThread.id]);
    console.log(`[AUDIT] ${currentAdmin} unlocked thread ${selectedThread.id} - Reason: ${unlockReason}`);

    setShowUnlockModal(false);
    setUnlockReason('');
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold text-slate-800">Message Thread Management</h1>
        <p className="text-slate-500 text-base">{threads.length} total threads · {threads.filter(t => t.status === 'awaiting_doctor').length} awaiting reply</p>
      </div>

      {/* Controls */}
      <div className="flex flex-col gap-3">
        <input
          className="border border-slate-200 rounded-xl px-4 py-2 text-base focus:outline-none focus:ring-2 focus:ring-purple-200"
          placeholder="Search by patient or subject…"
          value={search}
          onChange={e => setSearch(e.target.value)}
        />
        <div className="flex gap-2 flex-wrap">
          <span className="text-base text-slate-400 self-center">Status:</span>
          {['all', 'unassigned', 'awaiting_doctor', 'active', 'closed'].map(f => (
            <button key={f} onClick={() => setFilter(f)} className={`px-3 py-1.5 rounded-xl text-base font-medium capitalize ${filter === f ? 'bg-purple-600 text-white' : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'}`}>{f.replace('_', ' ')}</button>
          ))}
        </div>
      </div>

      {/* PRIVACY-FIRST: Table - Shows metadata only, NOT messages */}
      <div className="bg-white rounded-2xl border border-slate-100 overflow-x-auto">
        <table className="w-full text-base">
          <thead className="bg-slate-50 border-b border-slate-100">
            <tr>
              {['ID', 'Patient', 'Subject', 'Messages', 'Doctor', 'Status', 'Last Activity', 'Action'].map(h => (
                <th key={h} className="px-4 py-3 text-left text-base font-semibold text-slate-500 uppercase tracking-wide">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-50">
            {filtered.map(t => (
              <tr key={t.id} className="hover:bg-slate-50">
                <td className="px-4 py-3 font-mono text-base text-slate-500">{t.id}</td>
                <td className="px-4 py-3 text-slate-700 font-medium">
                  <div className="flex items-center gap-2">
                    <span>{t.patientAlias}</span>
                    <span className="text-xs bg-blue-100 text-blue-700 px-2 py-0.5 rounded-full">Alias</span>
                  </div>
                </td>
                <td className="px-4 py-3 text-slate-500 max-w-xs truncate">{t.subject}</td>
                <td className="px-4 py-3 text-slate-600">
                  <span className="bg-slate-100 text-slate-600 px-2 py-1 rounded-full text-sm">{t.messageCount} messages</span>
                </td>
                <td className="px-4 py-3 text-slate-600">{t.doctor || <span className="text-red-500">Not assigned</span>}</td>
                <td className="px-4 py-3">
                  <span className={`text-base px-2.5 py-1 rounded-full font-medium ${statusStyles[t.status]}`}>{t.status.replace('_', ' ')}</span>
                </td>
                <td className="px-4 py-3 text-slate-400 text-sm">{t.lastActivity}</td>
                <td className="px-4 py-3">
                  <button onClick={() => setSelectedThread(t)} className="text-base text-blue-600 hover:text-blue-700 font-medium hover:underline">
                    {t.doctor ? 'View' : 'Assign'}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Assign Doctor Modal */}
      {selectedThread && !selectedThread.doctor && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={() => setSelectedThread(null)} />
          <div className="relative bg-white rounded-2xl shadow-2xl max-w-md w-full p-6">
            <h2 className="text-lg font-bold text-slate-800 mb-4">Assign Doctor</h2>
            <p className="text-sm text-slate-500 mb-4">Thread: {selectedThread.subject}</p>
            <div className="space-y-2">
              {['Dr. Sneha Kapoor', 'Dr. Arun Iyer', 'Dr. Priya Nair'].map(doc => (
                <button
                  key={doc}
                  onClick={() => handleAssignDoctor(selectedThread.id, doc)}
                  className="w-full text-left px-4 py-3 rounded-lg border border-slate-200 hover:bg-purple-50 hover:border-purple-300 transition-colors"
                >
                  {doc}
                </button>
              ))}
            </div>
            <button onClick={() => setSelectedThread(null)} className="mt-4 w-full py-2.5 border border-slate-200 text-slate-600 rounded-xl hover:bg-slate-50">Cancel</button>
          </div>
        </div>
      )}

      {/* PRIVACY-FIRST: Thread Detail Modal */}
      {selectedThread && selectedThread.doctor && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={() => setSelectedThread(null)} />
          <div className="relative bg-white rounded-2xl shadow-2xl max-w-lg w-full max-h-[90vh] overflow-y-auto">
            <div className="sticky top-0 bg-white border-b border-slate-100 p-6 flex items-center justify-between">
              <h2 className="text-xl font-bold text-slate-800">Thread Details</h2>
              <button onClick={() => setSelectedThread(null)} className="w-8 h-8 flex items-center justify-center rounded-full hover:bg-slate-100 text-slate-400">✕</button>
            </div>
            <div className="p-6 space-y-4">
              {/* Thread Info - SAFE DATA */}
              <div className="grid sm:grid-cols-2 gap-4">
                <div className="p-4 bg-slate-50 rounded-xl">
                  <p className="text-sm text-slate-500 uppercase font-semibold mb-2">Patient</p>
                  <div className="flex items-center gap-2">
                    <p className="text-base font-semibold text-slate-800">{selectedThread.patientAlias}</p>
                    <span className="text-xs bg-blue-100 text-blue-700 px-2 py-0.5 rounded-full">Alias</span>
                  </div>
                </div>
                <div className="p-4 bg-slate-50 rounded-xl">
                  <p className="text-sm text-slate-500 uppercase font-semibold mb-2">Doctor</p>
                  <p className="text-base font-semibold text-slate-800">{selectedThread.doctor}</p>
                </div>
              </div>

              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <p className="text-sm text-slate-500 uppercase font-semibold">Subject</p>
                  <p className="text-base text-slate-800 mt-1">{selectedThread.subject}</p>
                </div>
                <div>
                  <p className="text-sm text-slate-500 uppercase font-semibold">Status</p>
                  <span className={`text-base px-3 py-1 rounded-full font-medium ${statusStyles[selectedThread.status]}`}>{selectedThread.status.replace('_', ' ')}</span>
                </div>
              </div>

              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <p className="text-sm text-slate-500 uppercase font-semibold">Message Count</p>
                  <p className="text-base text-slate-800 mt-1">{selectedThread.messageCount} messages</p>
                </div>
                <div>
                  <p className="text-sm text-slate-500 uppercase font-semibold">Last Activity</p>
                  <p className="text-base text-slate-800 mt-1">{selectedThread.lastActivity}</p>
                </div>
              </div>

              {/* PRIVACY-FIRST: Messages are LOCKED */}
              {!hasFullAccess(selectedThread.id) ? (
                <div className="bg-amber-50 border border-amber-200 rounded-xl p-4">
                  <div className="flex items-start gap-3">
                    <span className="text-amber-600 text-xl">🔒</span>
                    <div className="flex-1">
                      <p className="font-semibold text-amber-800">Messages Hidden</p>
                      <p className="text-sm text-amber-600 mt-1">Actual message content is hidden for privacy. You can only see metadata.</p>
                    </div>
                    <button
                      onClick={() => setShowUnlockModal(true)}
                      className="bg-amber-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-amber-700"
                    >
                      Unlock Conversation
                    </button>
                  </div>
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-4 flex items-center gap-3">
                    <span className="text-emerald-600 text-xl">🔓</span>
                    <div>
                      <p className="font-semibold text-emerald-800">Conversation Unlocked</p>
                      <p className="text-sm text-emerald-600">You have access to view messages</p>
                    </div>
                  </div>

                  {/* Messages */}
                  {selectedThread.messages.length > 0 && (
                    <div>
                      <p className="text-sm text-slate-500 uppercase font-semibold mb-2">Messages</p>
                      <div className="space-y-2 max-h-64 overflow-y-auto bg-slate-50 rounded-xl p-4">
                        {selectedThread.messages.map((msg, i) => (
                          <div key={i} className={`p-3 rounded-lg ${msg.sender === 'patient' ? 'bg-blue-50 ml-4' : 'bg-emerald-50 mr-4'}`}>
                            <p className="text-sm font-medium text-slate-700">{msg.sender === 'patient' ? 'Patient' : 'Doctor'}</p>
                            <p className="text-sm text-slate-600">{msg.text}</p>
                            <p className="text-xs text-slate-400 mt-1">{msg.time}</p>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Access Logs */}
                  {selectedThread.accessLogs.length > 0 && (
                    <div>
                      <p className="text-sm text-slate-500 uppercase font-semibold mb-2">Access Audit Log</p>
                      <div className="space-y-2">
                        {selectedThread.accessLogs.map((log, i) => (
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

              <button onClick={() => setSelectedThread(null)} className="w-full border border-slate-200 text-slate-600 px-4 py-2.5 rounded-xl font-medium hover:bg-slate-50">Close</button>
            </div>
          </div>
        </div>
      )}

      {/* PRIVACY-FIRST: Unlock Conversation Modal */}
      {showUnlockModal && selectedThread && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={() => setShowUnlockModal(false)} />
          <div className="relative bg-white rounded-2xl shadow-2xl max-w-md w-full p-6">
            <div className="flex items-center gap-3 mb-4">
              <span className="text-2xl">🔓</span>
              <h2 className="text-xl font-bold text-slate-800">Unlock Conversation</h2>
            </div>

            <p className="text-sm text-slate-500 mb-4">
              You are requesting access to view messages for thread <span className="font-mono font-medium">{selectedThread.id}</span>.
            </p>

            <div className="bg-red-50 border border-red-200 rounded-xl p-4 mb-4">
              <p className="text-sm font-medium text-red-800">⚠️ Privacy Warning</p>
              <p className="text-sm text-red-600 mt-1">Unlocking will give you access to private patient-doctor conversations. This action is logged.</p>
            </div>

            <div className="mb-4">
              <label className="block text-sm font-semibold text-slate-700 mb-2">
                Reason for Unlock <span className="text-red-500">*</span>
              </label>
              <textarea
                value={unlockReason}
                onChange={(e) => setUnlockReason(e.target.value)}
                placeholder="e.g., Complaint investigation, Legal request..."
                rows={3}
                className="w-full border border-slate-200 rounded-xl px-4 py-2 text-base focus:outline-none focus:ring-2 focus:ring-amber-200"
              />
              <p className="text-xs text-slate-400 mt-1">This will be logged for audit purposes.</p>
            </div>

            <div className="flex gap-3">
              <button
                onClick={handleUnlockConversation}
                disabled={!unlockReason.trim()}
                className="flex-1 bg-amber-600 text-white px-4 py-2.5 rounded-xl font-medium hover:bg-amber-700 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Confirm & Unlock
              </button>
              <button
                onClick={() => {
                  setShowUnlockModal(false);
                  setUnlockReason('');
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
