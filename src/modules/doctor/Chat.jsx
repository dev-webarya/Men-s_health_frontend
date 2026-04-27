import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  MessageSquare, Send, Paperclip, Phone, Video, MoreVertical, 
  Clock, CheckCircle, AlertCircle, ChevronLeft, User, FileText,
  Pill, Calendar, X, Loader2
} from 'lucide-react';
import { TYPE_COLORS, CONCERN_CATEGORIES } from '../../utils/constants/consultation';

// ============================================================================
// MOCK DATA - Active Chat Consultations
// ============================================================================
const ACTIVE_CHATS = [
  {
    id: 1,
    patient: 'User4729',
    patientName: 'Rahul K.',
    concern: 'Erectile Dysfunction',
    age: 32,
    status: 'active',
    startTime: '10:45 AM',
    duration: '14 min',
    unreadCount: 2,
    fee: 399,
    isPaid: true,
    messages: [
      { id: 1, from: 'patient', text: 'Hello Doctor, I have been experiencing some issues with performance for the past 3 months.', time: '10:45 AM', status: 'read' },
      { id: 2, from: 'doctor', text: 'Hello! I understand. Can you tell me more about your symptoms? Any stress or medical conditions?', time: '10:46 AM', status: 'read' },
      { id: 3, from: 'patient', text: 'Work stress is high. Otherwise healthy. No medications.', time: '10:47 AM', status: 'read' },
      { id: 4, from: 'patient', text: 'It started gradually and has been getting worse.', time: '10:48 AM', status: 'unread' },
    ],
    notes: [],
    attachments: [],
    lastActivity: new Date().toISOString(),
  },
  {
    id: 2,
    patient: 'User8822',
    patientName: 'Amit S.',
    concern: 'Testosterone & Energy',
    age: 38,
    status: 'active',
    startTime: '10:55 AM',
    duration: '6 min',
    unreadCount: 1,
    fee: 499,
    isPaid: true,
    messages: [
      { id: 1, from: 'patient', text: 'Doctor, my energy levels are very low lately.', time: '10:55 AM', status: 'read' },
      { id: 2, from: 'doctor', text: 'When did this start? Any other symptoms like low mood or sleep issues?', time: '10:56 AM', status: 'read' },
      { id: 3, from: 'patient', text: 'About 2 months. Sleep is disturbed too.', time: '10:57 AM', status: 'unread' },
    ],
    notes: [],
    attachments: [],
    lastActivity: new Date().toISOString(),
  },
  {
    id: 3,
    patient: 'User3309',
    patientName: 'Vikram M.',
    concern: 'Performance Anxiety',
    age: 28,
    status: 'waiting',
    startTime: null,
    duration: '-',
    unreadCount: 0,
    fee: 399,
    isPaid: true,
    messages: [
      { id: 1, from: 'system', text: 'Patient has joined the chat room. Waiting for doctor.', time: '11:00 AM', status: 'read' },
    ],
    notes: [],
    attachments: [],
    lastActivity: new Date().toISOString(),
  },
  {
    id: 4,
    patient: 'User5501',
    patientName: 'Priya P.',
    concern: 'Premature Ejaculation',
    age: 30,
    status: 'scheduled',
    startTime: '3:00 PM',
    duration: '-',
    unreadCount: 0,
    fee: 699,
    isPaid: false,
    messages: [],
    notes: [],
    attachments: [],
    lastActivity: new Date().toISOString(),
  },
];

const CHAT_HISTORY = [
  {
    id: 101,
    patient: 'User1234',
    patientName: 'Sanjay R.',
    concern: 'Hair Loss',
    age: 35,
    date: 'Apr 4, 2026',
    duration: '18 min',
    fee: 299,
    status: 'completed',
    summary: 'Discussed male pattern baldness. Recommended Minoxidil 5% and Finasteride.',
    messages: [
      { id: 1, from: 'patient', text: 'Hair thinning at crown, family history.', time: 'Apr 4, 9:00 AM' },
      { id: 2, from: 'doctor', text: 'Classic androgenetic alopecia. Start Minoxidil 5% twice daily.', time: 'Apr 4, 2:00 PM' },
    ],
  },
  {
    id: 102,
    patient: 'User9932',
    patientName: 'Anonymous',
    concern: 'STI Concerns',
    age: 29,
    date: 'Mar 30, 2026',
    duration: '12 min',
    fee: 299,
    status: 'completed',
    summary: 'Provided guidance on STI screening options and window periods.',
    messages: [
      { id: 1, from: 'patient', text: 'Recent exposure, need screening advice.', time: 'Mar 30, 11:00 AM' },
      { id: 2, from: 'doctor', text: 'Get HIV 4th gen, Syphilis RPR, Gonorrhoea/Chlamydia NAAT.', time: 'Mar 30, 3:00 PM' },
    ],
  },
];

// ============================================================================
// STATUS CONFIG
// ============================================================================
const STATUS_INFO = {
  active: { label: 'Active', cls: 'bg-emerald-100 text-emerald-700', dot: 'bg-emerald-500', icon: CheckCircle },
  waiting: { label: 'Waiting', cls: 'bg-amber-100 text-amber-700', dot: 'bg-amber-500', icon: Clock },
  scheduled: { label: 'Scheduled', cls: 'bg-blue-100 text-blue-700', dot: 'bg-blue-500', icon: Calendar },
  completed: { label: 'Completed', cls: 'bg-slate-100 text-slate-600', dot: 'bg-slate-400', icon: CheckCircle },
};

// ============================================================================
// CHAT MESSAGE COMPONENT
// ============================================================================
function ChatMessage({ message, isDoctor }) {
  const isPatient = message.from === 'patient';
  const isSystem = message.from === 'system';

  if (isSystem) {
    return (
      <div className="flex justify-center my-3">
        <span className="text-xs text-slate-400 bg-slate-100 px-3 py-1 rounded-full">
          {message.text}
        </span>
      </div>
    );
  }

  return (
    <div className={`flex ${isPatient ? 'justify-start' : 'justify-end'} mb-3`}>
      <div className={`max-w-[80%] lg:max-w-[70%]`}>
        <div 
          className={`px-4 py-3 rounded-2xl text-sm leading-relaxed ${
            isPatient 
              ? 'bg-white border border-slate-200 text-slate-800 rounded-tl-sm' 
              : 'bg-emerald-600 text-white rounded-tr-sm'
          }`}
        >
          <p>{message.text}</p>
        </div>
        <div className={`flex items-center gap-1 mt-1 text-xs ${isPatient ? 'text-slate-400' : 'text-emerald-600'}`}>
          <span>{message.time}</span>
          {!isPatient && message.status === 'read' && (
            <CheckCircle className="w-3 h-3" />
          )}
        </div>
      </div>
    </div>
  );
}

// ============================================================================
// PRESCRIPTION MODAL
// ============================================================================
function PrescriptionModal({ isOpen, onClose, patient, onPrescribe }) {
  const [medication, setMedication] = useState('');
  const [dosage, setDosage] = useState('');
  const [duration, setDuration] = useState('');
  const [instructions, setInstructions] = useState('');

  if (!isOpen) return null;

  const handleSubmit = (e) => {
    e.preventDefault();
    onPrescribe({ medication, dosage, duration, instructions });
    onClose();
    setMedication('');
    setDosage('');
    setDuration('');
    setInstructions('');
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-xl max-w-md w-full shadow-xl">
        <div className="flex items-center justify-between p-4 border-b">
          <h3 className="font-semibold text-slate-800 flex items-center gap-2">
            <Pill className="w-5 h-5 text-emerald-600" />
            Issue Prescription
          </h3>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-4 space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Medication</label>
            <input
              type="text"
              value={medication}
              onChange={(e) => setMedication(e.target.value)}
              placeholder="e.g., Sildenafil 50mg"
              className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-400"
              required
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Dosage</label>
            <input
              type="text"
              value={dosage}
              onChange={(e) => setDosage(e.target.value)}
              placeholder="e.g., 1 tablet daily"
              className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-400"
              required
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Duration</label>
            <input
              type="text"
              value={duration}
              onChange={(e) => setDuration(e.target.value)}
              placeholder="e.g., 30 days"
              className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-400"
              required
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Instructions</label>
            <textarea
              value={instructions}
              onChange={(e) => setInstructions(e.target.value)}
              placeholder="Additional instructions for patient..."
              rows="3"
              className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-400 resize-none"
            />
          </div>
          <div className="flex gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 border border-slate-200 text-slate-600 py-2 rounded-lg font-medium hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="flex-1 bg-emerald-600 text-white py-2 rounded-lg font-medium hover:bg-emerald-700"
            >
              Issue Prescription
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// ============================================================================
// MAIN CHAT COMPONENT
// ============================================================================
export default function DoctorChat() {
  const navigate = useNavigate();
  const messagesEndRef = useRef(null);

  const [activeTab, setActiveTab] = useState('active'); // active | history
  const [activeChats, setActiveChats] = useState(ACTIVE_CHATS);
  const [selectedChat, setSelectedChat] = useState(null);
  const [messageInput, setMessageInput] = useState('');
  const [showPrescriptionModal, setShowPrescriptionModal] = useState(false);
  const [isMobileListVisible, setIsMobileListVisible] = useState(true);
  const [doctorNotes, setDoctorNotes] = useState('');
  const [showNotes, setShowNotes] = useState(false);

  // Auto-scroll to bottom
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [selectedChat?.messages]);

  // Filter chats based on tab
  const filteredChats = activeTab === 'active' 
    ? activeChats.filter(c => c.status !== 'completed')
    : CHAT_HISTORY;

  const activeCount = activeChats.filter(c => c.status === 'active').length;
  const waitingCount = activeChats.filter(c => c.status === 'waiting').length;

  // Handle sending message
  const handleSendMessage = () => {
    if (!messageInput.trim() || !selectedChat) return;

    const newMessage = {
      id: Date.now(),
      from: 'doctor',
      text: messageInput.trim(),
      time: new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' }),
      status: 'sent',
    };

    setActiveChats(prev => prev.map(chat => 
      chat.id === selectedChat.id 
        ? { ...chat, messages: [...chat.messages, newMessage], unreadCount: 0 }
        : chat
    ));

    setSelectedChat(prev => ({
      ...prev,
      messages: [...prev.messages, newMessage],
      unreadCount: 0,
    }));

    setMessageInput('');

    // Simulate patient reply after 2 seconds (demo)
    setTimeout(() => {
      const patientReply = {
        id: Date.now() + 1,
        from: 'patient',
        text: 'Thank you Doctor. I will follow your advice.',
        time: new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' }),
        status: 'read',
      };
      
      setActiveChats(prev => prev.map(chat => 
        chat.id === selectedChat.id 
          ? { ...chat, messages: [...chat.messages, newMessage, patientReply] }
          : chat
      ));

      setSelectedChat(prev => ({
        ...prev,
        messages: [...prev.messages, newMessage, patientReply],
      }));
    }, 2000);
  };

  // Handle prescription
  const handlePrescribe = (prescription) => {
    const prescriptionMessage = {
      id: Date.now(),
      from: 'doctor',
      text: `**Prescription Issued**\n\nMedication: ${prescription.medication}\nDosage: ${prescription.dosage}\nDuration: ${prescription.duration}\n\nInstructions: ${prescription.instructions}`,
      time: new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' }),
      status: 'sent',
      isPrescription: true,
    };

    setActiveChats(prev => prev.map(chat => 
      chat.id === selectedChat.id 
        ? { ...chat, messages: [...chat.messages, prescriptionMessage] }
        : chat
    ));

    setSelectedChat(prev => ({
      ...prev,
      messages: [...prev.messages, prescriptionMessage],
    }));
  };

  // End consultation
  const handleEndConsultation = () => {
    if (window.confirm('Are you sure you want to end this consultation?')) {
      setActiveChats(prev => prev.map(chat => 
        chat.id === selectedChat.id 
          ? { ...chat, status: 'completed' }
          : chat
      ));
      setSelectedChat(null);
      setIsMobileListVisible(true);
    }
  };

  // Join waiting chat
  const handleJoinChat = (chat) => {
    setActiveChats(prev => prev.map(c => 
      c.id === chat.id 
        ? { ...c, status: 'active', startTime: new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' }) }
        : c
    ));
    setSelectedChat({ ...chat, status: 'active', startTime: new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' }) });
    setIsMobileListVisible(false);
  };

  return (
    <div className="h-[calc(100vh-100px)] flex flex-col">
      {/* Header */}
      <div className="flex items-center justify-between mb-4">
        <div>
          <h1 className="text-xl font-bold text-slate-800">Chat Consultations</h1>
          <p className="text-slate-500 text-sm">
            {activeCount > 0 && <span className="text-emerald-600 font-semibold">{activeCount} active </span>}
            {waitingCount > 0 && <span className="text-amber-600 font-semibold">· {waitingCount} waiting </span>}
            · Live chat with patients
          </p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={() => setActiveTab('active')}
            className={`px-3 py-1.5 rounded-full text-sm font-medium transition-colors ${
              activeTab === 'active' 
                ? 'bg-emerald-600 text-white' 
                : 'bg-white border border-slate-200 text-slate-600 hover:border-slate-300'
            }`}
          >
            Active
          </button>
          <button
            onClick={() => setActiveTab('history')}
            className={`px-3 py-1.5 rounded-full text-sm font-medium transition-colors ${
              activeTab === 'history' 
                ? 'bg-emerald-600 text-white' 
                : 'bg-white border border-slate-200 text-slate-600 hover:border-slate-300'
            }`}
          >
            History
          </button>
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 grid lg:grid-cols-3 gap-4 min-h-0">
        
        {/* Chat List */}
        <div className={`${isMobileListVisible ? 'block' : 'hidden lg:block'} lg:col-span-1 bg-white rounded-xl border border-slate-200 overflow-hidden flex flex-col`}>
          <div className="p-3 border-b border-slate-100 bg-slate-50">
            <p className="text-sm font-medium text-slate-600">
              {activeTab === 'active' ? 'Active Consultations' : 'Past Consultations'}
            </p>
          </div>
          
          <div className="overflow-y-auto flex-1">
            {filteredChats.length === 0 ? (
              <div className="py-12 text-center text-slate-400">
                <MessageSquare className="w-10 h-10 mx-auto mb-3 opacity-50" />
                <p className="text-sm">No {activeTab} consultations</p>
              </div>
            ) : (
              <div className="divide-y divide-slate-100">
                {filteredChats.map(chat => {
                  const status = STATUS_INFO[chat.status];
                  const StatusIcon = status.icon;
                  const isSelected = selectedChat?.id === chat.id;

                  return (
                    <button
                      key={chat.id}
                      onClick={() => {
                        if (chat.status === 'waiting') {
                          handleJoinChat(chat);
                        } else {
                          setSelectedChat(chat);
                          setIsMobileListVisible(false);
                        }
                      }}
                      className={`w-full text-left p-4 hover:bg-slate-50 transition-colors ${
                        isSelected ? 'bg-emerald-50 border-r-2 border-emerald-500' : ''
                      }`}
                    >
                      <div className="flex items-start gap-3">
                        <div className="relative shrink-0">
                          <div className="w-10 h-10 bg-emerald-100 rounded-full flex items-center justify-center">
                            <span className="text-sm font-bold text-emerald-700">{chat.patient.slice(-2)}</span>
                          </div>
                          {chat.unreadCount > 0 && (
                            <span className="absolute -top-0.5 -right-0.5 w-5 h-5 bg-red-500 text-white text-xs rounded-full flex items-center justify-center border-2 border-white">
                              {chat.unreadCount}
                            </span>
                          )}
                          <div className={`absolute -bottom-0.5 -right-0.5 w-3 h-3 ${status.dot} rounded-full border-2 border-white`} />
                        </div>
                        
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center justify-between gap-2 mb-1">
                            <span className="font-semibold text-slate-800 text-sm truncate">{chat.patient}</span>
                            <span className="text-xs text-slate-400 shrink-0">{chat.startTime || chat.date}</span>
                          </div>
                          <p className="text-sm text-slate-600 truncate mb-1">{chat.concern}</p>
                          <div className="flex items-center gap-2">
                            <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${status.cls} flex items-center gap-1`}>
                              <StatusIcon className="w-3 h-3" />
                              {status.label}
                            </span>
                            {chat.status === 'active' && (
                              <span className="text-xs text-slate-400">{chat.duration}</span>
                            )}
                          </div>
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Chat Area */}
        <div className={`${!isMobileListVisible ? 'block' : 'hidden lg:block'} lg:col-span-2 bg-white rounded-xl border border-slate-200 flex flex-col overflow-hidden`}>
          {selectedChat ? (
            <>
              {/* Chat Header */}
              <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between bg-white">
                <div className="flex items-center gap-3">
                  <button
                    onClick={() => setIsMobileListVisible(true)}
                    className="lg:hidden text-slate-400 hover:text-slate-600"
                  >
                    <ChevronLeft className="w-5 h-5" />
                  </button>
                  <div className="w-10 h-10 bg-emerald-100 rounded-full flex items-center justify-center">
                    <span className="text-sm font-bold text-emerald-700">{selectedChat.patient.slice(-2)}</span>
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-slate-800">{selectedChat.patient}</span>
                      {selectedChat.status === 'active' && (
                        <span className="w-2 h-2 bg-emerald-500 rounded-full animate-pulse" />
                      )}
                    </div>
                    <div className="flex items-center gap-2 text-sm text-slate-500">
                      <span>{selectedChat.concern}</span>
                      <span>·</span>
                      <span>Age {selectedChat.age}</span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={() => setShowPrescriptionModal(true)}
                    className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 rounded-lg text-sm font-medium transition-colors"
                  >
                    <Pill className="w-4 h-4" />
                    Prescribe
                  </button>
                  <button
                    onClick={() => setShowNotes(!showNotes)}
                    className={`hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${
                      showNotes ? 'bg-blue-100 text-blue-700' : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
                    }`}
                  >
                    <FileText className="w-4 h-4" />
                    Notes
                  </button>
                  <button
                    onClick={() => navigate('/doctor/calls')}
                    className="p-2 hover:bg-slate-100 rounded-lg text-slate-600"
                    title="Switch to Video/Audio"
                  >
                    <Video className="w-5 h-5" />
                  </button>
                  <button
                    onClick={handleEndConsultation}
                    className="p-2 hover:bg-red-50 rounded-lg text-red-600"
                    title="End Consultation"
                  >
                    <Phone className="w-5 h-5 rotate-135" />
                  </button>
                </div>
              </div>

              {/* Messages */}
              <div className="flex-1 overflow-y-auto p-4 bg-slate-50/50">
                {selectedChat.messages.length === 0 ? (
                  <div className="h-full flex items-center justify-center text-slate-400">
                    <div className="text-center">
                      <MessageSquare className="w-12 h-12 mx-auto mb-3 opacity-30" />
                      <p className="text-sm">No messages yet</p>
                      <p className="text-xs">Start the conversation</p>
                    </div>
                  </div>
                ) : (
                  selectedChat.messages.map(msg => (
                    <ChatMessage key={msg.id} message={msg} isDoctor={true} />
                  ))
                )}
                <div ref={messagesEndRef} />
              </div>

              {/* Quick Actions */}
              <div className="px-4 py-2 border-t border-slate-100 bg-white flex gap-2 overflow-x-auto">
                {['Type your symptoms', 'Any allergies?', 'Current medications?', 'When did this start?'].map((quick) => (
                  <button
                    key={quick}
                    onClick={() => setMessageInput(quick)}
                    className="text-xs bg-slate-100 hover:bg-slate-200 text-slate-600 px-3 py-1.5 rounded-full whitespace-nowrap transition-colors"
                  >
                    {quick}
                  </button>
                ))}
              </div>

              {/* Input Area */}
              {selectedChat.status === 'active' && (
                <div className="p-3 border-t border-slate-100 bg-white">
                  <div className="flex gap-2 items-end">
                    <button className="p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-lg transition-colors">
                      <Paperclip className="w-5 h-5" />
                    </button>
                    <textarea
                      value={messageInput}
                      onChange={(e) => setMessageInput(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' && !e.shiftKey) {
                          e.preventDefault();
                          handleSendMessage();
                        }
                      }}
                      placeholder="Type your message... (Enter to send)"
                      rows={1}
                      className="flex-1 text-sm border border-slate-200 rounded-xl px-4 py-2.5 focus:outline-none focus:ring-2 focus:ring-emerald-400 resize-none min-h-[42px] max-h-32"
                      style={{ height: 'auto', minHeight: '42px' }}
                    />
                    <button
                      onClick={handleSendMessage}
                      disabled={!messageInput.trim()}
                      className="p-2.5 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-40 disabled:hover:bg-emerald-600 text-white rounded-xl transition-colors"
                    >
                      <Send className="w-5 h-5" />
                    </button>
                  </div>
                </div>
              )}

              {selectedChat.status === 'completed' && (
                <div className="p-3 border-t border-slate-100 bg-slate-50 text-center text-sm text-slate-500">
                  This consultation has ended
                </div>
              )}
            </>
          ) : (
            <div className="h-full flex items-center justify-center text-slate-400">
              <div className="text-center">
                <MessageSquare className="w-16 h-16 mx-auto mb-4 opacity-30" />
                <p className="text-lg font-medium text-slate-500">Select a chat to start</p>
                <p className="text-sm mt-1">Choose an active consultation from the list</p>
              </div>
            </div>
          )}
        </div>

        {/* Notes Panel (Conditional) */}
        {showNotes && selectedChat && (
          <div className="hidden xl:block col-span-1 bg-white rounded-xl border border-slate-200 overflow-hidden">
            <div className="p-3 border-b border-slate-100 bg-slate-50 flex items-center justify-between">
              <p className="text-sm font-medium text-slate-700 flex items-center gap-2">
                <FileText className="w-4 h-4" />
                Consultation Notes
              </p>
              <button onClick={() => setShowNotes(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-3 h-full">
              <textarea
                value={doctorNotes}
                onChange={(e) => setDoctorNotes(e.target.value)}
                placeholder="Add your clinical notes here...\n\n- Symptoms observed\n- Diagnosis\n- Treatment plan\n- Follow-up recommendations"
                className="w-full h-[calc(100%-60px)] text-sm border border-slate-200 rounded-lg p-3 focus:outline-none focus:ring-2 focus:ring-emerald-400 resize-none"
              />
              <button className="mt-2 w-full py-2 bg-emerald-600 text-white rounded-lg text-sm font-medium hover:bg-emerald-700">
                Save Notes
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Prescription Modal */}
      <PrescriptionModal
        isOpen={showPrescriptionModal}
        onClose={() => setShowPrescriptionModal(false)}
        patient={selectedChat}
        onPrescribe={handlePrescribe}
      />
    </div>
  );
}
