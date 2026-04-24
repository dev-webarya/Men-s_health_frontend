import React, { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import DoctorSelect from '../components/common/DoctorSelect';
import { colorMap } from '../utils/constants/mockDoctors';
import { openRazorpay } from '../utils/razorpay';

const TRUST = ['Doctor replies within 2�4 hours','Written record of consultation saved','100% confidential, anonymous option','Certified & verified specialists','Follow-up messages included','?0 cancellation fee'];

export default function MessagePage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const urlStep = searchParams.get('step') || 'select';
  
  const [step, setStepState] = useState(urlStep);
  const [doctor, setDoctor] = useState(null);
  const [anon, setAnon] = useState(false);
  const [message, setMessage] = useState('');
  const [symptoms, setSymptoms] = useState([]);
  const [duration, setDuration] = useState('');
  const [schedMode, setSchedMode] = useState('now');
  const [schedDay, setSchedDay] = useState(null);
  const [schedTime, setSchedTime] = useState(null);
  const [patientInfo, setPatientInfo] = useState(null);
  const MAX = 2000;

  const ANON_ID = 'User' + 4829;
  
  // Helper function to update step and URL
  const setStep = (newStep) => {
    setStepState(newStep);
    setSearchParams({ step: newStep }, { replace: false });
  };

  // Sync URL to state on mount and when URL changes
  useEffect(() => {
    if (urlStep && urlStep !== step) {
      setStepState(urlStep);
    }
  }, [urlStep]);

  const SYMPTOM_OPTIONS = [
    'Erectile Dysfunction','Premature Ejaculation','Low Libido','Testosterone Issues',
    'Hair Loss','Infertility / Low Sperm Count','Performance Anxiety','STI Concern',
    'Urinary Issues','Prostate Concern','Skin Issues','Other',
  ];

  const toggleSymptom = s => setSymptoms(prev => prev.includes(s) ? prev.filter(x => x !== s) : [...prev, s]);

  // -- Schedule Picker Component -------------------------------------------------
  function SchedulePicker({ doctor, onBack, onConfirm }) {
    const [mode, setMode] = useState('now');
    const [day, setDay] = useState(null);
    const [time, setTime] = useState(null);
    const [selectedIdx, setSelectedIdx] = useState(null);

    const days = [];
    for (let i = 0; i < 7; i++) {
      const d = new Date(); d.setDate(d.getDate() + i);
      days.push({
        label: i === 0 ? 'Today' : i === 1 ? 'Tomorrow' : d.toLocaleDateString('en-IN', { weekday: 'short' }),
        full: d.toLocaleDateString('en-IN', { weekday: 'short', month: 'short', day: 'numeric' }),
        date: d.toDateString()
      });
    }

    const generateSlots = () => {
      const slots = [];
      for (let h = 9; h < 19; h++) {
        for (let m = 0; m < 60; m += 20) {
          slots.push(`${String(h % 12 || 12).padStart(2, '0')}:${String(m).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}`);
        }
      }
      return slots;
    };

    const slots = generateSlots();

    return (
      <div className="max-w-md mx-auto space-y-4">
        <h2 className="font-extrabold text-slate-800 text-base">When do you want to consult?</h2>
        
        <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm space-y-4">
          <div>
            <label className="block text-base font-semibold text-slate-700 mb-3">Consultation Mode</label>
            <div className="flex gap-3">
              <button onClick={() => setMode('now')} className={`flex-1 py-2.5 rounded-xl text-base font-semibold transition-all ${mode === 'now' ? 'bg-blue-600 text-white' : 'border border-slate-200 text-slate-600 hover:border-blue-300'}`}>Immediate</button>
              <button onClick={() => setMode('later')} className={`flex-1 py-2.5 rounded-xl text-base font-semibold transition-all ${mode === 'later' ? 'bg-blue-600 text-white' : 'border border-slate-200 text-slate-600 hover:border-blue-300'}`}>Schedule for Later</button>
            </div>
          </div>

          {mode === 'later' && (
            <>
              <div>
                <label className="block text-base font-semibold text-slate-700 mb-2">Select Date</label>
                <input type="date" value={day || ''} onChange={(e) => setDay(e.target.value)} min={new Date().toISOString().split('T')[0]}
                  className="w-full border border-slate-200 rounded-xl px-4 py-2.5 text-base focus:outline-none focus:ring-2 focus:ring-blue-200"
                />
              </div>

              <div>
                <label className="block text-base font-semibold text-slate-700 mb-2">Select Time</label>
                <div className="grid grid-cols-4 gap-2">
                  {slots.map((s, i) => (
                    <button key={s} onClick={() => {setTime(s); setSelectedIdx(i);}}
                      className={`py-2 rounded-lg text-base font-medium transition-all ${selectedIdx === i ? 'bg-blue-600 text-white' : 'border border-slate-200 text-slate-600 hover:border-blue-300'}`}
                    >{s}</button>
                  ))}
                </div>
              </div>
            </>
          )}
        </div>

        <div className="flex gap-3">
          <button onClick={onBack} className="flex-1 border border-slate-200 text-slate-600 font-semibold px-6 py-2.5 rounded-xl hover:bg-slate-50 text-base">Back</button>
          <button onClick={() => onConfirm(mode, day, time)} disabled={mode === 'later' && (!day || !time)} className="flex-1 bg-blue-600 text-white font-semibold px-6 py-2.5 rounded-xl hover:bg-blue-700 disabled:opacity-50 text-base">Next</button>
        </div>
      </div>
    );
  }

  // -- Patient Info Form Component -----------------------------------------------
  function PatientInfoForm({ onSubmit, onBack }) {
    const [fullName, setFullName] = useState('');
    const [mobile, setMobile] = useState('');
    const [age, setAge] = useState('');
    const [email, setEmail] = useState('');
    const [problem, setProblem] = useState('');
    const [errors, setErrors] = useState({});

    const validateForm = () => {
      const newErrors = {};
      if (!fullName.trim()) newErrors.fullName = 'Please enter your full name';
      if (!mobile.trim()) newErrors.mobile = 'Please enter your mobile number';
      if (!/^[6-9]\d{9}$/.test(mobile)) newErrors.mobile = 'Please enter a valid 10-digit mobile number';
      if (!age || age < 18 || age > 100) newErrors.age = 'Please enter a valid age (18-100)';
      if (!email.trim()) newErrors.email = 'Please enter your email';
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) newErrors.email = 'Please enter a valid email';
      if (!problem.trim()) newErrors.problem = 'Please describe your problem or concern';
      return newErrors;
    };

    const handleSubmit = (e) => {
      e.preventDefault();
      const newErrors = validateForm();
      if (Object.keys(newErrors).length === 0) {
        onSubmit({ fullName, mobile, age, email, problem });
      } else {
        setErrors(newErrors);
      }
    };

    return (
      <div className="max-w-md mx-auto">
        <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm">
          <h2 className="font-extrabold text-slate-800 text-base mb-1">Your Details</h2>
          <p className="text-slate-500 text-base mb-6">Share your information and describe your concern</p>
          
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-base font-semibold text-slate-700 mb-2">Full Name *</label>
              <input type="text" value={fullName} onChange={(e) => setFullName(e.target.value)}
                placeholder="Enter your full name"
                className={`w-full px-4 py-2.5 border rounded-xl text-base outline-none transition-colors ${
                  errors.fullName ? 'border-red-300 bg-red-50' : 'border-slate-200 hover:border-slate-300 focus:border-blue-500'
                }`}
              />
              {errors.fullName && <p className="text-red-500 text-base mt-1">{errors.fullName}</p>}
            </div>

            <div>
              <label className="block text-base font-semibold text-slate-700 mb-2">Mobile Number *</label>
              <input type="tel" value={mobile} onChange={(e) => setMobile(e.target.value.replace(/\D/g, '').slice(0, 10))}
                placeholder="10-digit mobile number" maxLength="10"
                className={`w-full px-4 py-2.5 border rounded-xl text-base outline-none transition-colors ${
                  errors.mobile ? 'border-red-300 bg-red-50' : 'border-slate-200 hover:border-slate-300 focus:border-blue-500'
                }`}
              />
              {errors.mobile && <p className="text-red-500 text-base mt-1">{errors.mobile}</p>}
            </div>

            <div>
              <label className="block text-base font-semibold text-slate-700 mb-2">Age *</label>
              <input type="number" value={age} onChange={(e) => setAge(e.target.value)}
                placeholder="Your age" min="18" max="100"
                className={`w-full px-4 py-2.5 border rounded-xl text-base outline-none transition-colors ${
                  errors.age ? 'border-red-300 bg-red-50' : 'border-slate-200 hover:border-slate-300 focus:border-blue-500'
                }`}
              />
              {errors.age && <p className="text-red-500 text-base mt-1">{errors.age}</p>}
            </div>

            <div>
              <label className="block text-base font-semibold text-slate-700 mb-2">Email Address *</label>
              <input type="email" value={email} onChange={(e) => setEmail(e.target.value)}
                placeholder="your.email@example.com"
                className={`w-full px-4 py-2.5 border rounded-xl text-base outline-none transition-colors ${
                  errors.email ? 'border-red-300 bg-red-50' : 'border-slate-200 hover:border-slate-300 focus:border-blue-500'
                }`}
              />
              {errors.email && <p className="text-red-500 text-base mt-1">{errors.email}</p>}
            </div>

            <div>
              <label className="block text-base font-semibold text-slate-700 mb-2">What's your concern? *</label>
              <textarea value={problem} onChange={(e) => setProblem(e.target.value)}
                placeholder="Describe your health concern or question..." rows={4}
                className={`w-full px-4 py-2.5 border rounded-xl text-base outline-none transition-colors resize-none ${
                  errors.problem ? 'border-red-300 bg-red-50' : 'border-slate-200 hover:border-slate-300 focus:border-blue-500'
                }`}
              />
              {errors.problem && <p className="text-red-500 text-base mt-1">{errors.problem}</p>}
            </div>

            <div className="flex gap-3 pt-3 border-t border-slate-100">
              <button type="button" onClick={onBack} className="flex-1 border border-slate-200 text-slate-600 font-semibold px-6 py-2.5 rounded-xl hover:bg-slate-50 text-base transition-colors">Back</button>
              <button type="submit" className="flex-1 bg-blue-600 text-white font-semibold px-6 py-2.5 rounded-xl hover:bg-blue-700 text-base transition-colors">Next</button>
            </div>
          </form>
        </div>
      </div>
    );
  }

  // -- Payment Step Component ---------------------------------------------------
  function PaymentStep({ doctor, mode, day, time, onBack, onPaid }) {
    const [loading, setLoading] = useState(false);
    const amount = doctor.price.message;

    const handlePay = () => {
      setLoading(true);
      openRazorpay({
        amount,
        doctorName: doctor.name,
        consultType: 'Message',
        onSuccess: (pid) => { 
          setLoading(false); 
          onPaid(pid); 
        },
        onDismiss: () => {
          setLoading(false);
        },
      });
    };

    return (
      <div className="max-w-md mx-auto space-y-4">
        <h2 className="font-extrabold text-slate-800 text-base">Review & Pay</h2>
        <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm">
          <div className="flex items-center gap-3 pb-4 border-b border-slate-100 mb-4">
            <div className={`w-11 h-11 rounded-xl flex items-center justify-center font-bold text-base ${colorMap[doctor.color].bg} ${colorMap[doctor.color].text}`}>{doctor.initials}</div>
            <div>
              <p className="font-bold text-slate-800 text-base">{doctor.name}</p>
              <p className="text-slate-400 text-base">{doctor.specialty}</p>
            </div>
          </div>
          <div className="space-y-2.5 mb-4">
            <div className="flex justify-between"><span className="text-slate-500 text-base">Consultation type</span><span className="font-semibold text-slate-700 text-base">Message</span></div>
            <div className="flex justify-between"><span className="text-slate-500 text-base">Timing</span><span className="font-semibold text-slate-700 text-base">{mode==='now' ? 'Immediate' : `${day}, ${time}`}</span></div>
            <div className="flex justify-between"><span className="text-slate-500 text-base">Expected reply</span><span className="font-semibold text-slate-700 text-base">{doctor.waitTime}</span></div>
            <div className="flex justify-between"><span className="text-slate-500 text-base">Follow-ups</span><span className="font-semibold text-slate-700 text-base">Unlimited free</span></div>
            <div className="flex justify-between"><span className="text-slate-500 text-base">Platform fee</span><span className="font-semibold text-emerald-600 text-base">Free</span></div>
          </div>
          <div className="border-t border-slate-100 pt-3 flex justify-between items-center">
            <span className="font-extrabold text-slate-800 text-base">Total Payable</span>
            <span className="font-extrabold text-blue-600 text-base">₹{amount}</span>
          </div>
        </div>

        <div className="bg-slate-50 border border-slate-200 rounded-2xl p-3 flex items-start gap-2 text-base text-slate-500">
          <svg className="w-4 h-4 text-emerald-500 flex-shrink-0 mt-0.5" fill="currentColor" viewBox="0 0 24 24"><path d="M12 1L3 5v6c0 5.55 3.84 10.74 9 12 5.16-1.26 9-6.45 9-12V5l-9-4z"/></svg>
          Secure payment via Razorpay – 256-bit SSL encrypted – UPI, Cards, Net Banking & Wallets accepted.
        </div>

        <div className="flex gap-3">
          <button onClick={onBack} className="border border-slate-200 text-slate-600 font-semibold px-5 py-3 rounded-xl hover:bg-slate-50 text-base">Back</button>
          <button onClick={handlePay} disabled={loading}
            className="flex-1 bg-blue-600 hover:bg-blue-700 text-white font-bold py-3 rounded-xl text-base disabled:opacity-70 shadow-md flex items-center justify-center gap-2 transition-colors">
            {loading
              ? <><svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z"/></svg>Opening Payment...</>
              : <><svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z"/></svg>Pay ₹{amount}</>
            }
          </button>
        </div>
      </div>
    );
  }

  if (step === 'done') {
    const c = colorMap[doctor.color];
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center px-4 py-12">
        <div className="max-w-md w-full">
          <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-8 text-center mb-4">
            <div className="w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <svg className="w-8 h-8 text-blue-600" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" /></svg>
            </div>
            <h2 className="text-base font-extrabold text-slate-800 mb-2">Message Sent Successfully!</h2>
            <p className="text-slate-500 text-base mb-4">Your message has been securely delivered to</p>
            <div className="flex items-center gap-3 bg-slate-50 border border-slate-200 rounded-xl p-3 text-left mb-4">
              <div className={`w-10 h-10 rounded-xl flex items-center justify-center font-bold text-base ${c.bg} ${c.text}`}>{doctor.initials}</div>
              <div>
                <p className="font-bold text-slate-800 text-base">{doctor.name}</p>
                <p className="text-slate-400 text-base">{doctor.specialty}</p>
              </div>
            </div>
            <div className="bg-blue-50 border border-blue-100 rounded-xl p-4 text-left mb-5">
              <p className="text-base text-blue-600 font-bold uppercase tracking-wider mb-2">What happens next?</p>
              <div className="space-y-2 text-base text-slate-600">
                {['Dr. '+doctor.name.split(' ')[1]+' will review your message shortly','You\'ll get an SMS/notification when they reply','Expected reply time: '+doctor.waitTime,'All follow-up messages are free in this session'].map(t => (
                  <div key={t} className="flex gap-2">
                    <svg className="w-4 h-4 text-blue-500 flex-shrink-0 mt-0.5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" /></svg>
                    {t}
                  </div>
                ))}
              </div>
            </div>
            <button onClick={() => navigate('/')} className="w-full border border-slate-200 text-slate-600 font-semibold py-3 rounded-xl hover:bg-slate-50 text-base transition-colors">Back to Home</button>
          </div>
          <div className="bg-white border border-slate-200 rounded-2xl p-4 text-center">
            <p className="text-base text-slate-400">Want a faster response? Try</p>
            <button onClick={() => navigate('/chat')} className="text-base font-semibold text-blue-600 hover:underline mt-1">Live Chat ?</button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Hero banner */}
      <div className="bg-gradient-to-r from-blue-600 to-blue-700 text-white py-8 px-4">
        <div className="max-w-7xl mx-auto">
          <div className="flex flex-col sm:flex-row sm:items-center gap-4">
            <div className="flex-1">
              <h1 className="text-xl font-extrabold mb-1">Consult via Message</h1>
              <p className="text-blue-100 text-base">Write your concern once. Get a detailed written response from a specialist doctor.</p>
            </div>
            <div className="grid grid-cols-3 gap-3 sm:gap-4">
              {[['2�4 hrs','Reply time'],['?199+','Starting price'],['100%','Confidential']].map(([v,l]) => (
                <div key={l} className="bg-white/10 border border-white/15 rounded-xl p-3 text-center">
                  <p className="font-extrabold text-base">{v}</p>
                  <p className="text-blue-200 text-base mt-0.5">{l}</p>
                </div>
              ))}
            </div>
          </div>
          {/* Breadcrumb steps */}
          <div className="flex items-center gap-2 mt-5 flex-wrap">
            {[['1','Choose Doctor', step==='select'],['2','Schedule', step==='schedule'],['3','Details', step==='info'],['4','Message', step==='compose'],['5','Payment', step==='payment']].map(([n,l,active], i) => (
              <React.Fragment key={l}>
                <div className={`flex items-center gap-1.5 text-base font-semibold rounded-full px-3 py-1.5 ${active ? 'bg-white text-blue-700' : 'bg-white/15 text-white/70'}`}>
                  <span className={`w-4 h-4 rounded-full flex items-center justify-center text-base ${active ? 'bg-blue-600 text-white' : 'bg-white/20 text-white'}`}>{n}</span>
                  {l}
                </div>
                {i < 4 && <svg className="w-4 h-4 text-white/30" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" /></svg>}
              </React.Fragment>
            ))}
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 py-8">
        {/* STEP 1: Select Doctor */}
        {step === 'select' && (
          <>
            <div className="grid md:grid-cols-3 gap-5 mb-8">
              <div className="md:col-span-2 bg-white border border-slate-200 rounded-2xl p-6 shadow-sm">
                <p className="font-bold text-slate-800 text-base mb-4">Why Message Consultation?</p>
                <div className="grid sm:grid-cols-2 gap-2">
                  {TRUST.map(t => (
                    <div key={t} className="flex items-center gap-2 text-base text-slate-600">
                      <svg className="w-4 h-4 text-blue-500 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" /></svg>
                      {t}
                    </div>
                  ))}
                </div>
              </div>
              <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-6">
                <p className="font-bold text-emerald-800 text-base mb-2">Privacy First</p>
                <p className="text-base text-emerald-700 leading-relaxed">Your real identity is protected. Enable anonymous mode to use a pseudonym during the consultation.</p>
              </div>
            </div>
            <h2 className="font-extrabold text-slate-800 text-base mb-5">Select a Doctor</h2>
            <DoctorSelect mode="message" modeLabel="Send Message" onSelect={d => { setDoctor(d); setStep('schedule'); }} />
          </>
        )}

        {/* STEP 2 – Schedule */}
        {step==='schedule' && doctor && (
          <SchedulePicker doctor={doctor} onBack={() => setStep('select')}
            onConfirm={(m, d, t) => { setSchedMode(m); setSchedDay(d); setSchedTime(t); setStep('info'); }}
          />
        )}

        {/* STEP 3 – Patient Details */}
        {step==='info' && doctor && (
          <PatientInfoForm onSubmit={(info) => { setPatientInfo(info); setStep('compose'); }} onBack={() => setStep('schedule')} />
        )}

        {/* STEP 2: Compose */}
        {step === 'compose' && doctor && (
          <div className="grid lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 space-y-4">
              {/* Free first message badge */}
              <div className="flex items-center gap-3 bg-emerald-50 border border-emerald-200 rounded-2xl px-5 py-3">
                <span className="text-xl font-extrabold text-emerald-600">?0</span>
                <div>
                  <p className="font-bold text-emerald-800 text-base">Your first message is free</p>
                  <p className="text-base text-emerald-600">No payment needed to send your first message to this doctor.</p>
                </div>
              </div>
              {/* Selected doctor summary */}
              <div className="bg-white border border-slate-200 rounded-2xl p-4 flex items-center gap-4">
                <div className={`w-12 h-12 rounded-xl flex items-center justify-center font-bold ${colorMap[doctor.color].bg} ${colorMap[doctor.color].text}`}>{doctor.initials}</div>
                <div className="flex-1">
                  <p className="font-bold text-slate-800 text-base">{doctor.name}</p>
                  <p className="text-slate-400 text-base">{doctor.specialty} � {doctor.experience} yrs exp</p>
                </div>
                <button onClick={() => setStep('select')} className="text-base text-blue-600 hover:underline font-medium">Change</button>
              </div>

              {/* Anonymous toggle */}
              <div className={`border-2 rounded-2xl p-4 transition-all ${anon ? 'border-emerald-400 bg-emerald-50' : 'border-slate-200 bg-white'}`}>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className={`w-8 h-8 rounded-xl flex items-center justify-center ${anon ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-100 text-slate-500'}`}>
                      <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24"><path d="M12 1L3 5v6c0 5.55 3.84 10.74 9 12 5.16-1.26 9-6.45 9-12V5l-9-4z" /></svg>
                    </div>
                    <div>
                      <p className={`font-semibold text-base ${anon ? 'text-emerald-800' : 'text-slate-700'}`}>Consult Anonymously</p>
                      <p className="text-base text-slate-400">Doctor sees pseudonym, not your real name</p>
                    </div>
                  </div>
                  <button onClick={() => setAnon(a=>!a)} className={`relative w-11 h-6 rounded-full transition-colors ${anon ? 'bg-emerald-500' : 'bg-slate-300'}`}>
                    <span className={`absolute top-0.5 left-0.5 w-5 h-5 bg-white rounded-full shadow transition-transform ${anon ? 'translate-x-5' : ''}`} />
                  </button>
                </div>
                {anon && (
                  <div className="mt-3 flex items-center justify-between bg-white border border-emerald-200 rounded-xl px-4 py-2">
                    <span className="text-slate-400 text-base">Doctor will see</span>
                    <span className="font-mono text-emerald-700 font-bold">{ANON_ID}</span>
                  </div>
                )}
              </div>

              <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm space-y-5">
                {/* Symptom tags */}
                <div>
                  <label className="block text-base font-semibold text-slate-700 mb-2">Select your concern <span className="font-normal text-slate-400">(tick all that apply)</span></label>
                  <div className="flex flex-wrap gap-2">
                    {SYMPTOM_OPTIONS.map(s => (
                      <button key={s} onClick={() => toggleSymptom(s)} className={`text-base px-3 py-1.5 rounded-full border font-medium transition-all ${symptoms.includes(s) ? 'bg-[#00b8a7] border-[#00b8a7] text-white' : 'border-slate-200 text-slate-600 hover:border-[#00b8a7]'}`}>{s}</button>
                    ))}
                  </div>
                </div>

                {/* Duration */}
                <div>
                  <label className="block text-base font-semibold text-slate-700 mb-1.5">How long have you had this concern?</label>
                  <select value={duration} onChange={e => setDuration(e.target.value)} className="w-full border border-slate-200 rounded-xl px-4 py-2.5 text-base text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-200 bg-white">
                    <option value="">Select duration</option>
                    {['Less than a week','1�2 weeks','1 month','2�3 months','6 months','More than a year'].map(d => <option key={d}>{d}</option>)}
                  </select>
                </div>

                {/* Message */}
                <div>
                  <label className="block text-base font-semibold text-slate-700 mb-1.5">Describe your concern in detail</label>
                  <textarea value={message} onChange={e => setMessage(e.target.value)} maxLength={MAX} rows={8} placeholder={`Dear Dr. ${doctor.name.split(' ')[1]},\n\nI have been experiencing...\n\n(Be as specific as you're comfortable with. The more detail you provide, the better the advice you'll receive.)`} className="w-full border border-slate-200 rounded-xl px-4 py-3 text-base focus:outline-none focus:ring-2 focus:ring-blue-200 resize-none text-slate-700 leading-relaxed" />
                  <div className="flex justify-between mt-1">
                    <p className="text-base text-slate-400">Include symptoms, triggers, medications you've tried</p>
                    <p className="text-base text-slate-400">{message.length}/{MAX}</p>
                  </div>
                </div>
              </div>

              <div className="flex gap-3">
                <button onClick={() => setStep('schedule')} className="border border-slate-200 text-slate-600 font-semibold px-6 py-3 rounded-xl hover:bg-slate-50 text-base transition-colors">Back</button>
                <button onClick={() => setStep('payment')} disabled={!message.trim() || message.length < 20} className="flex-1 bg-blue-600 text-white font-bold py-3 rounded-xl hover:bg-blue-700 transition-colors text-base disabled:opacity-40 disabled:cursor-not-allowed shadow-lg">
                  Review & Proceed ?
                </button>
              </div>
            </div>

            {/* Tips sidebar */}
            <div className="lg:col-span-1 space-y-4">
              <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm">
                <p className="font-bold text-slate-700 text-base mb-3">Tips for a better response</p>
                <div className="space-y-2.5 text-base text-slate-500 leading-relaxed">
                  {['Mention how long you\'ve had the concern','List all medications you\'re currently taking','Share any test reports or previous diagnoses','Note if the issue is worsening or improving','Be honest � everything is strictly confidential'].map(t => (
                    <div key={t} className="flex gap-2">
                      <span className="text-blue-400 mt-0.5">?</span> {t}
                    </div>
                  ))}
                </div>
              </div>
              <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4">
                <p className="text-base font-bold text-amber-800 mb-1">? Medical Disclaimer</p>
                <p className="text-base text-amber-700 leading-relaxed">This is an online consultation. For emergencies or critical conditions, please visit a hospital immediately.</p>
              </div>
            </div>
          </div>
        )}

        {/* STEP 4 – Payment */}
        {step==='payment' && doctor && (
          <PaymentStep doctor={doctor} mode={schedMode} day={schedDay} time={schedTime}
            onBack={() => setStep('compose')}
            onPaid={(paymentId) => { setStep('done'); }}
          />
        )}
      </div>
    </div>
  );
}


