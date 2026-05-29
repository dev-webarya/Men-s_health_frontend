import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { X, Eye, Send, Paperclip, ChevronDown, ChevronUp } from 'lucide-react';
import { TYPE_COLORS } from '../../utils/constants/consultation';
import AttachmentActions from '../../components/common/AttachmentActions';
import Pagination, { usePagination } from '../../components/doctor/Pagination';
import { formatSubmittedTime } from '../../components/doctor/LiveWaitTime';
import { doctorApi } from '../../apis/backendEndpoints';

const STATUS_INFO = {
  awaiting_doctor_reply: { label: 'Awaiting My Reply', cls: 'bg-amber-100 text-amber-700', dot: 'bg-amber-400 animate-pulse' },
  awaiting_patient_reply: { label: 'Awaiting Patient', cls: 'bg-blue-100 text-blue-700', dot: 'bg-blue-300' },
  closed: { label: 'Closed', cls: 'bg-slate-100 text-slate-600', dot: 'bg-slate-400' },
  free_first_message: { label: 'Free First Message', cls: 'bg-green-100 text-green-700', dot: 'bg-green-400' },
  converted_to_consultation: { label: 'Converted', cls: 'bg-purple-100 text-purple-700', dot: 'bg-purple-400' },
};

const safeText = (value) => {
  if (value === null || value === undefined) return '-';
  if (typeof value === 'string' && value.trim() === '') return '-';
  return value;
};

export default function DoctorMessages() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [messages, setMessages] = useState([]);
  const [messageStats, setMessageStats] = useState({});
  const [messagesLoading, setMessagesLoading] = useState(true);
  const [messagesError, setMessagesError] = useState('');
  const [selectedMessageId, setSelectedMessageId] = useState(null);
  const [showPatientDataModal, setShowPatientDataModal] = useState(false);
  const [showReplyView, setShowReplyView] = useState(false);
  const [selectedMessage, setSelectedMessage] = useState(null);
  const [notification, setNotification] = useState(null);
  const [replyText, setReplyText] = useState('');
  const [activeDoctorAction, setActiveDoctorAction] = useState('');
  const [doctorNoteText, setDoctorNoteText] = useState('');
  const [prescriptionText, setPrescriptionText] = useState('');
  const [followUpText, setFollowUpText] = useState('Follow-up recommended after 7 days.');
  const [sentNotes, setSentNotes] = useState([]);
  const [sentPrescriptions, setSentPrescriptions] = useState([]);
  const [sentFollowUps, setSentFollowUps] = useState([]);
  const [editingNoteId, setEditingNoteId] = useState(null);
  const [editingPrescriptionId, setEditingPrescriptionId] = useState(null);
  const [editingFollowUpId, setEditingFollowUpId] = useState(null);

  useEffect(() => {
    setMessagesLoading(true);
    setMessagesError('');
    doctorApi.getMessages({ page: 1, page_size: 100 })
      .then((data) => {
        const rows = Array.isArray(data?.messages) ? data.messages : [];
        setMessages(rows);
        setMessageStats(data?.summary || {});
        setSelectedMessageId(rows[0]?.id || null);
      })
      .catch((err) => {
        setMessages([]);
        setMessageStats({});
        setMessagesError(err.message || 'Unable to load messages.');
      })
      .finally(() => setMessagesLoading(false));
  }, []);

  useEffect(() => {
    if (notification) {
      const timer = setTimeout(() => setNotification(null), 3000);
      return () => clearTimeout(timer);
    }
    return undefined;
  }, [notification]);

  const unreadCount = messageStats.unreadCount ?? messages.filter((msg) => msg.unread).length;
  const awaitingDoctorCount = messageStats.awaitingDoctorCount ?? messages.filter((msg) => msg.status === 'awaiting_doctor_reply').length;
  const awaitingPatientCount = messageStats.awaitingPatientCount ?? messages.filter((msg) => msg.status === 'awaiting_patient_reply').length;
  const closedCount = messageStats.closedCount ?? messages.filter((msg) => msg.status === 'closed').length;
  const freeFirstCount = messageStats.freeFirstCount ?? messages.filter((msg) => msg.status === 'free_first_message').length;
  const convertedCount = messageStats.convertedCount ?? messages.filter((msg) => msg.status === 'converted_to_consultation').length;
  const messagePagination = usePagination(messages, 10);

  const selectedMsg = messages.find((msg) => msg.id === selectedMessageId) || messages[0];
  const activeMessageId = searchParams.get('active');
  const activeMode = searchParams.get('mode');

  const setActiveMessageParam = (message, mode = 'reply') => {
    const nextParams = new URLSearchParams(searchParams);
    nextParams.set('tab', 'messages');
    nextParams.set('active', message.threadId || message.id);
    nextParams.set('mode', mode);
    setSearchParams(nextParams, { replace: true });
  };

  const clearActiveMessageParam = () => {
    const nextParams = new URLSearchParams(searchParams);
    nextParams.delete('active');
    nextParams.delete('mode');
    setSearchParams(nextParams, { replace: true });
  };

  useEffect(() => {
    if (!activeMessageId || !messages.length || selectedMessage) return;
    const message = messages.find((item) => item.id === activeMessageId || item.threadId === activeMessageId);
    if (!message) return;
    setSelectedMessage(message);
    setSelectedMessageId(message.id);
    if (activeMode === 'view') {
      setShowPatientDataModal(true);
    } else {
      setShowReplyView(true);
    }
  }, [activeMessageId, activeMode, messages, selectedMessage]);

  const handleViewPatientData = (message) => {
    setSelectedMessage(message);
    setSelectedMessageId(message.id);
    setShowPatientDataModal(true);
    setActiveMessageParam(message, 'view');
  };

  const handleReplyMessage = (message) => {
    setSelectedMessage(message);
    setSelectedMessageId(message.id);
    setShowReplyView(true);
    setActiveMessageParam(message, 'reply');
  };

  const handleSendReply = () => {
    if (!replyText.trim()) return;
    
    setNotification({
      type: 'success',
      msg: `Reply sent to ${selectedMessage.patient}`,
    });
    setReplyText('');
    setShowReplyView(false);
    clearActiveMessageParam();
  };

  const handleBackToList = () => {
    setShowReplyView(false);
    setReplyText('');
    clearActiveMessageParam();
  };

  if (showReplyView && selectedMessage) {
    return (
      <div className="space-y-4">
        <button
          onClick={handleBackToList}
          className="inline-flex items-center rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-bold text-slate-700 transition hover:bg-slate-50"
        >
          ← Back to messages
        </button>

        <div className="grid lg:grid-cols-2 gap-5">
          {/* Left: Patient Details */}
          <div className="bg-white rounded-lg border border-slate-200 p-6 space-y-4">
            <h2 className="text-lg font-bold text-slate-800">Patient Details</h2>
            
            <section className="border border-slate-200 rounded-lg p-4">
              <h3 className="text-sm font-semibold text-slate-700 mb-3">Patient Information</h3>
              <div className="space-y-2 text-sm">
                <p><span className="text-slate-500">Name:</span> <span className="text-slate-800 font-medium">{safeText(selectedMessage.patientName)}</span></p>
                <p><span className="text-slate-500">Alias:</span> <span className="text-slate-800 font-medium">{safeText(selectedMessage.patient)}</span></p>
                <p><span className="text-slate-500">Age:</span> <span className="text-slate-800 font-medium">{safeText(selectedMessage.age)}</span></p>
                <p><span className="text-slate-500">DOB:</span> <span className="text-slate-800 font-medium">{safeText(selectedMessage.dob)}</span></p>
                <p><span className="text-slate-500">Gender:</span> <span className="text-slate-800 font-medium">{safeText(selectedMessage.gender)}</span></p>
                <p><span className="text-slate-500">Language:</span> <span className="text-slate-800 font-medium">{safeText(selectedMessage.language)}</span></p>
              </div>
            </section>

            <section className="border border-slate-200 rounded-lg p-4">
              <h3 className="text-sm font-semibold text-slate-700 mb-3">Message Details</h3>
              <div className="space-y-2 text-sm">
                <p><span className="text-slate-500">Concern:</span> <span className="text-slate-800 font-medium">{safeText(selectedMessage.concern)}</span></p>
                <p><span className="text-slate-500">Title:</span> <span className="text-slate-800 font-medium">{safeText(selectedMessage.title)}</span></p>
                <p><span className="text-slate-500">Description:</span> <span className="text-slate-800 font-medium">{safeText(selectedMessage.description)}</span></p>
                <p><span className="text-slate-500">Duration:</span> <span className="text-slate-800 font-medium">{safeText(selectedMessage.duration)}</span></p>
                <p><span className="text-slate-500">Severity:</span> <span className="text-slate-800 font-medium">{safeText(selectedMessage.severity)}</span></p>
                <p><span className="text-slate-500">Medications:</span> <span className="text-slate-800 font-medium">{safeText(selectedMessage.medications)}</span></p>
                <p><span className="text-slate-500">Previous Diagnosis:</span> <span className="text-slate-800 font-medium">{safeText(selectedMessage.previousDiagnosis)}</span></p>
                <p><span className="text-slate-500">Created:</span> <span className="text-slate-800 font-medium">{safeText(selectedMessage.createdAt)}</span></p>
              </div>
            </section>

            <section className="border border-slate-200 rounded-lg p-4">
              <h3 className="text-sm font-semibold text-slate-700 mb-3">Uploaded Files</h3>
              <AttachmentActions files={selectedMessage.uploads || []} emptyText="No files uploaded" compact />
            </section>
          </div>

          {/* Right: Secure Message */}
          <div className="bg-white rounded-lg border border-slate-200 p-6 space-y-4">
            <div className="bg-gradient-to-r from-teal-50 to-white border border-slate-200 rounded-lg p-4">
              <p className="text-xs font-bold uppercase tracking-wide text-slate-600">Secure Message</p>
              <h2 className="mt-1 text-xl font-bold text-slate-800">{selectedMessage.patientName || selectedMessage.patient}</h2>
              <p className="mt-1 text-sm text-slate-600">{selectedMessage.concern}</p>
              <p className="text-xs text-slate-500 mt-1">Created: {selectedMessage.createdAt}</p>
            </div>

            <div className="border border-slate-200 rounded-lg p-4 bg-slate-50">
              <p className="text-xs font-bold uppercase tracking-wide text-slate-600 mb-2">Patient Message</p>
              <p className="text-sm text-slate-700">{selectedMessage.description}</p>
            </div>

            <div className="border border-slate-200 rounded-lg p-4 bg-white space-y-3">
              <p className="text-xs font-bold uppercase tracking-wide text-slate-600">Doctor Actions</p>
              <div className="grid gap-2">
                {[
                  ['note', 'Write consultation note'],
                  ['prescription', 'Create prescription'],
                  ['followup', 'Recommend follow-up'],
                ].map(([key, action]) => (
                  <button
                    key={action}
                    type="button"
                    onClick={() => setActiveDoctorAction((current) => current === key ? '' : key)}
                    className={`rounded-lg border px-3 py-2 text-left text-sm font-medium transition flex items-center justify-between ${
                      activeDoctorAction === key
                        ? 'border-teal-200 bg-teal-50 text-teal-800'
                        : 'border-slate-200 text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    <span>{action}</span>
                    {activeDoctorAction === key ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
                  </button>
                ))}
              </div>

              {activeDoctorAction === 'note' && (
                <div className="rounded-lg border border-slate-100 bg-slate-50 p-3">
                  {sentNotes.length > 0 && (
                    <div className="mb-3 space-y-2">
                      <p className="text-xs font-bold text-slate-600">Sent Notes:</p>
                      {sentNotes.map((note) => (
                        <div key={note.id} className="rounded-lg border border-slate-200 bg-white p-3">
                          {editingNoteId === note.id ? (
                            <>
                              <textarea
                                value={note.text}
                                onChange={(e) => setSentNotes(sentNotes.map(n => n.id === note.id ? {...n, text: e.target.value} : n))}
                                rows={3}
                                className="w-full resize-none rounded-lg border border-slate-200 px-2 py-1.5 text-sm outline-none focus:border-teal-500"
                              />
                              <div className="mt-2 flex gap-2">
                                <button
                                  onClick={() => {
                                    setEditingNoteId(null);
                                    setNotification({ type: 'success', msg: 'Note updated successfully' });
                                  }}
                                  className="flex-1 rounded-lg bg-teal-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-teal-700"
                                >
                                  Save
                                </button>
                                <button
                                  onClick={() => setEditingNoteId(null)}
                                  className="flex-1 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-50"
                                >
                                  Cancel
                                </button>
                              </div>
                            </>
                          ) : (
                            <>
                              <p className="text-sm text-slate-700">{note.text}</p>
                              <p className="mt-1 text-xs text-slate-500">{note.sentAt}</p>
                              <button
                                onClick={() => setEditingNoteId(note.id)}
                                className="mt-2 text-xs font-bold text-teal-600 hover:text-teal-700"
                              >
                                Edit
                              </button>
                            </>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                  <textarea
                    value={doctorNoteText}
                    onChange={(e) => setDoctorNoteText(e.target.value)}
                    rows={4}
                    placeholder="Private consultation note for doctor records..."
                    className="w-full resize-none rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-teal-500 focus:ring-2 focus:ring-teal-500/10"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      if (doctorNoteText.trim()) {
                        const newNote = {
                          id: Date.now(),
                          text: doctorNoteText.trim(),
                          sentAt: new Date().toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })
                        };
                        setSentNotes([...sentNotes, newNote]);
                        setNotification({ type: 'success', msg: 'Consultation note sent successfully' });
                        setDoctorNoteText('');
                        setActiveDoctorAction('');
                      }
                    }}
                    disabled={!doctorNoteText.trim()}
                    className="mt-2 w-full rounded-lg bg-teal-600 px-3 py-2 text-sm font-bold text-white transition hover:bg-teal-700 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    Send consultation note
                  </button>
                </div>
              )}

              {activeDoctorAction === 'prescription' && (
                <div className="rounded-lg border border-slate-100 bg-slate-50 p-3">
                  {sentPrescriptions.length > 0 && (
                    <div className="mb-3 space-y-2">
                      <p className="text-xs font-bold text-slate-600">Sent Prescriptions:</p>
                      {sentPrescriptions.map((prescription) => (
                        <div key={prescription.id} className="rounded-lg border border-slate-200 bg-white p-3">
                          {editingPrescriptionId === prescription.id ? (
                            <>
                              <textarea
                                value={prescription.text}
                                onChange={(e) => setSentPrescriptions(sentPrescriptions.map(p => p.id === prescription.id ? {...p, text: e.target.value} : p))}
                                rows={4}
                                className="w-full resize-none rounded-lg border border-slate-200 px-2 py-1.5 text-sm outline-none focus:border-teal-500"
                              />
                              <div className="mt-2 flex gap-2">
                                <button
                                  onClick={() => {
                                    setEditingPrescriptionId(null);
                                    setNotification({ type: 'success', msg: 'Prescription updated successfully' });
                                  }}
                                  className="flex-1 rounded-lg bg-teal-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-teal-700"
                                >
                                  Save
                                </button>
                                <button
                                  onClick={() => setEditingPrescriptionId(null)}
                                  className="flex-1 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-50"
                                >
                                  Cancel
                                </button>
                              </div>
                            </>
                          ) : (
                            <>
                              <p className="text-sm text-slate-700 whitespace-pre-wrap">{prescription.text}</p>
                              <p className="mt-1 text-xs text-slate-500">{prescription.sentAt}</p>
                              <button
                                onClick={() => setEditingPrescriptionId(prescription.id)}
                                className="mt-2 text-xs font-bold text-teal-600 hover:text-teal-700"
                              >
                                Edit
                              </button>
                            </>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                  <textarea
                    value={prescriptionText}
                    onChange={(e) => setPrescriptionText(e.target.value)}
                    rows={5}
                    placeholder="Example: Medicine name, dose, timing, duration, precautions..."
                    className="w-full resize-none rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-teal-500 focus:ring-2 focus:ring-teal-500/10"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      if (prescriptionText.trim()) {
                        const newPrescription = {
                          id: Date.now(),
                          text: prescriptionText.trim(),
                          sentAt: new Date().toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })
                        };
                        setSentPrescriptions([...sentPrescriptions, newPrescription]);
                        setNotification({ type: 'success', msg: 'Prescription sent to patient successfully' });
                        setPrescriptionText('');
                        setActiveDoctorAction('');
                      }
                    }}
                    disabled={!prescriptionText.trim()}
                    className="mt-2 w-full rounded-lg bg-teal-600 px-3 py-2 text-sm font-bold text-white transition hover:bg-teal-700 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    Send prescription
                  </button>
                </div>
              )}

              {activeDoctorAction === 'followup' && (
                <div className="rounded-lg border border-slate-100 bg-slate-50 p-3">
                  {sentFollowUps.length > 0 && (
                    <div className="mb-3 space-y-2">
                      <p className="text-xs font-bold text-slate-600">Sent Follow-ups:</p>
                      {sentFollowUps.map((followUp) => (
                        <div key={followUp.id} className="rounded-lg border border-slate-200 bg-white p-3">
                          {editingFollowUpId === followUp.id ? (
                            <>
                              <textarea
                                value={followUp.text}
                                onChange={(e) => setSentFollowUps(sentFollowUps.map(f => f.id === followUp.id ? {...f, text: e.target.value} : f))}
                                rows={3}
                                className="w-full resize-none rounded-lg border border-slate-200 px-2 py-1.5 text-sm outline-none focus:border-teal-500"
                              />
                              <div className="mt-2 flex gap-2">
                                <button
                                  onClick={() => {
                                    setEditingFollowUpId(null);
                                    setNotification({ type: 'success', msg: 'Follow-up updated successfully' });
                                  }}
                                  className="flex-1 rounded-lg bg-teal-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-teal-700"
                                >
                                  Save
                                </button>
                                <button
                                  onClick={() => setEditingFollowUpId(null)}
                                  className="flex-1 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-50"
                                >
                                  Cancel
                                </button>
                              </div>
                            </>
                          ) : (
                            <>
                              <p className="text-sm text-slate-700">{followUp.text}</p>
                              <p className="mt-1 text-xs text-slate-500">{followUp.sentAt}</p>
                              <button
                                onClick={() => setEditingFollowUpId(followUp.id)}
                                className="mt-2 text-xs font-bold text-teal-600 hover:text-teal-700"
                              >
                                Edit
                              </button>
                            </>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                  <textarea
                    value={followUpText}
                    onChange={(e) => setFollowUpText(e.target.value)}
                    rows={3}
                    placeholder="Follow-up recommendation..."
                    className="w-full resize-none rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-teal-500 focus:ring-2 focus:ring-teal-500/10"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      if (followUpText.trim()) {
                        const newFollowUp = {
                          id: Date.now(),
                          text: followUpText.trim(),
                          sentAt: new Date().toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })
                        };
                        setSentFollowUps([...sentFollowUps, newFollowUp]);
                        setNotification({ type: 'success', msg: 'Follow-up recommendation sent successfully' });
                        setFollowUpText('Follow-up recommended after 7 days.');
                        setActiveDoctorAction('');
                      }
                    }}
                    disabled={!followUpText.trim()}
                    className="mt-2 w-full rounded-lg bg-teal-600 px-3 py-2 text-sm font-bold text-white transition hover:bg-teal-700 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    Send follow-up
                  </button>
                </div>
              )}
            </div>

            <div className="border border-slate-200 rounded-lg p-4 bg-white">
              <textarea
                value={replyText}
                onChange={(e) => setReplyText(e.target.value)}
                placeholder="Type your response to patient's question..."
                rows={6}
                className="w-full px-3 py-2 border border-slate-200 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-teal-400"
              />
            </div>

            <button
              onClick={handleSendReply}
              disabled={!replyText.trim()}
              className="w-full px-4 py-3 rounded-lg bg-teal-600 hover:bg-teal-700 text-white font-medium transition-colors disabled:opacity-50 flex items-center justify-center gap-2"
            >
              <Send className="h-4 w-4" />
              Send Reply
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {notification && (
        <div className={`px-4 py-3 rounded-lg text-sm font-medium fixed top-4 right-4 z-40 max-w-sm ${notification.type === 'success'
          ? 'bg-emerald-100 text-emerald-700 border border-emerald-200'
          : 'bg-blue-100 text-blue-700 border border-blue-200'
          }`}
        >
          {notification.msg}
        </div>
      )}

      {/* Patient Data Modal */}
      {showPatientDataModal && selectedMessage && (
        <div className="fixed inset-0  flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg max-w-2xl w-full max-h-[90vh] overflow-y-auto shadow-xl">
            <div className="sticky top-0 bg-white border-b border-slate-200 px-6 py-4 flex items-center justify-between">
              <h2 className="text-lg font-bold text-slate-800">Patient Information</h2>
              <button
                onClick={() => {
                  setShowPatientDataModal(false);
                  clearActiveMessageParam();
                }}
                className="p-1 hover:bg-slate-100 rounded-full transition"
              >
                <X className="h-5 w-5 text-slate-600" />
              </button>
            </div>

            <div className="p-6 space-y-4">
              <section className="border border-slate-200 rounded-lg p-4">
                <h3 className="text-sm font-semibold text-slate-700 mb-3">Patient Details</h3>
                <div className="grid grid-cols-2 gap-3 text-sm">
                  <div><span className="text-slate-500">Name:</span> <span className="text-slate-800 font-medium">{safeText(selectedMessage.patientName)}</span></div>
                  <div><span className="text-slate-500">Alias:</span> <span className="text-slate-800 font-medium">{safeText(selectedMessage.patient)}</span></div>
                  <div><span className="text-slate-500">Age:</span> <span className="text-slate-800 font-medium">{safeText(selectedMessage.age)}</span></div>
                  <div><span className="text-slate-500">DOB:</span> <span className="text-slate-800 font-medium">{safeText(selectedMessage.dob)}</span></div>
                  <div><span className="text-slate-500">Gender:</span> <span className="text-slate-800 font-medium">{safeText(selectedMessage.gender)}</span></div>
                  <div><span className="text-slate-500">Language:</span> <span className="text-slate-800 font-medium">{safeText(selectedMessage.language)}</span></div>
                </div>
              </section>

              <section className="border border-slate-200 rounded-lg p-4">
                <h3 className="text-sm font-semibold text-slate-700 mb-3">Message Details</h3>
                <div className="space-y-2 text-sm">
                  <div><span className="text-slate-500">Concern:</span> <span className="text-slate-800 font-medium">{safeText(selectedMessage.concern)}</span></div>
                  <div><span className="text-slate-500">Title:</span> <span className="text-slate-800 font-medium">{safeText(selectedMessage.title)}</span></div>
                  <div><span className="text-slate-500">Description:</span> <span className="text-slate-800 font-medium">{safeText(selectedMessage.description)}</span></div>
                  <div><span className="text-slate-500">Duration:</span> <span className="text-slate-800 font-medium">{safeText(selectedMessage.duration)}</span></div>
                  <div><span className="text-slate-500">Severity:</span> <span className="text-slate-800 font-medium">{safeText(selectedMessage.severity)}</span></div>
                  <div><span className="text-slate-500">Medications:</span> <span className="text-slate-800 font-medium">{safeText(selectedMessage.medications)}</span></div>
                  <div><span className="text-slate-500">Previous Diagnosis:</span> <span className="text-slate-800 font-medium">{safeText(selectedMessage.previousDiagnosis)}</span></div>
                  <div><span className="text-slate-500">Created:</span> <span className="text-slate-800 font-medium">{safeText(selectedMessage.createdAt)}</span></div>
                </div>
              </section>

              <section className="border border-slate-200 rounded-lg p-4">
                <h3 className="text-sm font-semibold text-slate-700 mb-3">Uploaded Files</h3>
                <AttachmentActions files={selectedMessage.uploads || []} emptyText="No files uploaded" compact />
              </section>
            </div>
          </div>
        </div>
      )}


      <div>
        <h1 className="text-lg sm:text-xl font-bold text-slate-800">Secure Messages</h1>
        <p className="text-slate-500 text-sm sm:text-base">
          {unreadCount > 0 && <span className="text-red-600 font-semibold">{unreadCount} unread · </span>}
          {awaitingDoctorCount} awaiting my reply · {messagesLoading ? 'Loading' : messages.length} total messages
        </p>
      </div>

      {messagesError && (
        <div className="rounded-lg border border-red-100 bg-red-50 px-4 py-3 text-sm font-semibold text-red-700">
          {messagesError}
        </div>
      )}

      {/* Stats Row */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-7 gap-3">
        {[
          { label: 'All Messages', value: messages.length, color: 'bg-slate-50 border-slate-200 text-slate-700' },
          { label: 'Unread', value: unreadCount, color: 'bg-red-50 border-red-200 text-red-700' },
          { label: 'Awaiting My Reply', value: awaitingDoctorCount, color: 'bg-amber-50 border-amber-200 text-amber-700' },
          { label: 'Awaiting Patient', value: awaitingPatientCount, color: 'bg-blue-50 border-blue-200 text-blue-700' },
          { label: 'Closed', value: closedCount, color: 'bg-slate-50 border-slate-200 text-slate-600' },
          { label: 'Free First Message', value: freeFirstCount, color: 'bg-green-50 border-green-200 text-green-700' },
          { label: 'Converted', value: convertedCount, color: 'bg-purple-50 border-purple-200 text-purple-700' },
        ].map((stat) => (
          <div key={stat.label} className={`rounded-lg border ${stat.color} p-3`}>
            <p className="text-2xl font-bold">{stat.value}</p>
            <p className="text-xs font-medium mt-1">{stat.label}</p>
          </div>
        ))}
      </div>

      <div className="bg-white rounded-lg border border-slate-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-base">
            <thead className="bg-slate-50 border-b border-slate-200">
              <tr>
                {['Type', 'Patient', 'Concern', 'Created', 'Status', 'Action'].map((heading) => (
                  <th key={heading} className="text-left px-2.5 sm:px-4 py-2 sm:py-3 text-xs sm:text-sm font-semibold text-slate-500 uppercase tracking-wider whitespace-nowrap">{heading}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {messagesLoading ? (
                <tr>
                  <td colSpan={6} className="px-4 py-10 text-center text-sm font-semibold text-slate-500">
                    Loading messages...
                  </td>
                </tr>
              ) : messagePagination.paginatedItems.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-10 text-center text-sm font-semibold text-slate-500">
                    No messages found.
                  </td>
                </tr>
              ) : messagePagination.paginatedItems.map((msg) => {
                const status = STATUS_INFO[msg.status] || STATUS_INFO.awaiting_doctor_reply;
                const patientLabel = msg.patient || msg.patientName || 'Patient';
                const submittedAt = msg.submittedAt || msg.createdAtIso || msg.createdAt;
                return (
                  <tr
                    key={msg.id}
                    className="cursor-pointer transition-colors hover:bg-slate-50/60"
                  >
                    <td className="px-2.5 sm:px-4 py-2 sm:py-3.5">
                      <span className={`text-sm px-2 py-0.5 rounded-full font-medium ${TYPE_COLORS[msg.type]}`}>{msg.type}</span>
                    </td>
                    <td className="px-2.5 sm:px-4 py-2 sm:py-3.5">
                      <div className="flex items-center gap-2">
                        <div className="min-w-0">
                          <p className="truncate text-base font-medium text-slate-800">{patientLabel}</p>
                          <p className="text-xs font-medium text-slate-400">{formatSubmittedTime(submittedAt)}</p>
                        </div>
                        {msg.unread && <span className="w-2 h-2 bg-red-500 rounded-full"></span>}
                      </div>
                    </td>
                    <td className="px-4 py-3.5 text-sm text-slate-600">{msg.concern}</td>
                    <td className="px-4 py-3.5 text-sm text-slate-500 whitespace-nowrap">{formatSubmittedTime(submittedAt)}</td>
                    <td className="px-2.5 sm:px-4 py-2 sm:py-3.5">
                      <div className="flex items-center gap-1.5">
                        <span className={`w-1.5 h-1.5 rounded-full ${status.dot}`} />
                        <span className={`text-sm px-2 py-0.5 rounded-full font-medium ${status.cls}`}>{status.label}</span>
                      </div>
                    </td>
                    <td className="px-2.5 sm:px-4 py-2 sm:py-3.5">
                      <div className="flex gap-2">
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            handleViewPatientData(msg);
                          }}
                          className="text-sm bg-blue-500 hover:bg-blue-600 text-white px-3 py-1.5 rounded-md font-semibold transition-colors whitespace-nowrap flex items-center gap-1"
                        >
                          <Eye className="h-3.5 w-3.5" />
                          View
                        </button>
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            handleReplyMessage(msg);
                          }}
                          className="text-sm bg-emerald-500 hover:bg-emerald-600 text-white px-3 py-1.5 rounded-md font-semibold transition-colors whitespace-nowrap flex items-center gap-1"
                        >
                          <Send className="h-3.5 w-3.5" />
                          Reply
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <Pagination {...messagePagination} onPageChange={messagePagination.setPage} />
      </div>
    </div>
  );
}
