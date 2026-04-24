import React, { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { openRazorpay } from '../utils/razorpay';

const CLINICS = [
  { id:1, name:"Apollo Men's Health Clinic", area:'Bandra West, Mumbai', slots:12, rating:'4.9', dist:'1.2 km', img:'A', fee:800, nowSlots:['10:30 AM','11:30 AM','02:00 PM'] },
  { id:2, name:"Medanta Men's Wellness",    area:'Andheri East, Mumbai', slots:7,  rating:'4.7', dist:'3.5 km', img:'M', fee:700, nowSlots:['11:00 AM','03:30 PM'] },
  { id:3, name:'Max Healthcare Centre',     area:'Powai, Mumbai',        slots:5,  rating:'4.8', dist:'5.0 km', img:'X', fee:900, nowSlots:['02:30 PM','04:00 PM'] },
  { id:4, name:'Fortis Health Hub',         area:'Dadar, Mumbai',        slots:15, rating:'4.6', dist:'2.8 km', img:'F', fee:650, nowSlots:['10:00 AM','11:00 AM','03:00 PM','05:00 PM'] },
];

const getDays = () => {
  const days = [];
  for (let i = 0; i < 7; i++) {
    const d = new Date(); d.setDate(d.getDate() + i);
    days.push({
      full:  d.toLocaleDateString('en-IN', { weekday:'short', month:'short', day:'numeric' }),
      date:  d.toDateString(),
      label: i===0 ? 'Today' : i===1 ? 'Tomorrow' : d.toLocaleDateString('en-IN',{ weekday:'short' }),
    });
  }
  return days;
};

const TIMES   = ['09:00 AM','09:30 AM','10:00 AM','10:30 AM','11:00 AM','11:30 AM','12:00 PM','02:00 PM','02:30 PM','03:00 PM','03:30 PM','04:00 PM','04:30 PM','05:00 PM'];
const UNAVAIL = new Set([1, 4, 7, 11]);

export default function ClinicPage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const urlStep = searchParams.get('step') || 'clinic';
  
  const [step, setStepState]          = useState(urlStep);
  const [clinicId, setClinicId]       = useState(null);
  const [consultMode, setConsultMode] = useState('schedule');
  const [day, setDay]                 = useState(null);
  const [time, setTime]               = useState(null);
  const [payMethod, setPayMethod]     = useState('online');
  const [payLoading, setPayLoading]   = useState(false);
  const [patientInfo, setPatientInfo] = useState(null);
  const [bookingId]                   = useState('MH' + Math.random().toString(36).substring(2,8).toUpperCase());
  const days   = getDays();
  const clinic = CLINICS.find(c => c.id === clinicId);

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

  // -- Patient Info Form Component -----------------------------------------------
  const CONCERN_CATEGORIES = [
    'Erectile Dysfunction',
    'Premature Ejaculation',
    'Low Libido',
    'Fertility Issues',
    'STI Concerns',
    'Urinary Issues',
    'Genital Skin Issues',
    'Prostate Concerns',
    'Hormone Concerns',
    'Performance Anxiety',
    'General Sexual Wellness',
    'Other'
  ];

  function PatientInfoForm({ onSubmit, onBack }) {
    const [fullName, setFullName] = useState('');
    const [mobile, setMobile] = useState('');
    const [age, setAge] = useState('');
    const [email, setEmail] = useState('');
    const [concern, setConcern] = useState('');
    const [problem, setProblem] = useState('');
    const [uploadedFile, setUploadedFile] = useState(null);
    const [errors, setErrors] = useState({});

    const validateForm = () => {
      const newErrors = {};
      if (!fullName.trim()) newErrors.fullName = 'Please enter your full name';
      if (!mobile.trim()) newErrors.mobile = 'Please enter your mobile number';
      if (!/^[6-9]\d{9}$/.test(mobile)) newErrors.mobile = 'Please enter a valid 10-digit mobile number';
      if (!age || age < 18 || age > 100) newErrors.age = 'Please enter a valid age (18-100)';
      if (!email.trim()) newErrors.email = 'Please enter your email';
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) newErrors.email = 'Please enter a valid email';
      if (!concern) newErrors.concern = 'Please select a concern category';
      if (!problem.trim()) newErrors.problem = 'Please describe your health concern';
      return newErrors;
    };

    const handleFileChange = (e) => {
      const file = e.target.files?.[0];
      if (file) {
        if (file.size > 5 * 1024 * 1024) {
          setErrors(prev => ({ ...prev, file: 'File size must be less than 5MB' }));
          setUploadedFile(null);
        } else {
          setUploadedFile(file);
          setErrors(prev => ({ ...prev, file: '' }));
        }
      }
    };

    const handleSubmit = (e) => {
      e.preventDefault();
      const newErrors = validateForm();
      if (Object.keys(newErrors).length === 0) {
        onSubmit({ fullName, mobile, age, email, concern, problem, uploadedFile });
      } else {
        setErrors(newErrors);
      }
    };

    return (
      <div className="max-w-md mx-auto">
        <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm">
          <h2 className="font-extrabold text-slate-800 text-sm mb-1">Your Details</h2>
          <p className="text-slate-500 text-xs mb-6">Share your information for clinic visit</p>
          
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-2">Full Name *</label>
              <input type="text" value={fullName} onChange={(e) => setFullName(e.target.value)}
                placeholder="Enter your full name"
                className={`w-full px-4 py-2.5 border rounded-xl text-xs outline-none transition-colors ${
                  errors.fullName ? 'border-red-300 bg-red-50' : 'border-slate-200 hover:border-slate-300 focus:border-teal-500'
                }`}
              />
              {errors.fullName && <p className="text-red-500 text-xs mt-1">{errors.fullName}</p>}
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-2">Mobile Number *</label>
              <input type="tel" value={mobile} onChange={(e) => setMobile(e.target.value.replace(/\D/g, '').slice(0, 10))}
                placeholder="10-digit mobile number" maxLength="10"
                className={`w-full px-4 py-2.5 border rounded-xl text-xs outline-none transition-colors ${
                  errors.mobile ? 'border-red-300 bg-red-50' : 'border-slate-200 hover:border-slate-300 focus:border-teal-500'
                }`}
              />
              {errors.mobile && <p className="text-red-500 text-xs mt-1">{errors.mobile}</p>}
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-2">Age *</label>
              <input type="number" value={age} onChange={(e) => setAge(e.target.value)}
                placeholder="Your age" min="18" max="100"
                className={`w-full px-4 py-2.5 border rounded-xl text-xs outline-none transition-colors ${
                  errors.age ? 'border-red-300 bg-red-50' : 'border-slate-200 hover:border-slate-300 focus:border-teal-500'
                }`}
              />
              {errors.age && <p className="text-red-500 text-xs mt-1">{errors.age}</p>}
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-2">Email Address *</label>
              <input type="email" value={email} onChange={(e) => setEmail(e.target.value)}
                placeholder="your.email@example.com"
                className={`w-full px-4 py-2.5 border rounded-xl text-xs outline-none transition-colors ${
                  errors.email ? 'border-red-300 bg-red-50' : 'border-slate-200 hover:border-slate-300 focus:border-teal-500'
                }`}
              />
              {errors.email && <p className="text-red-500 text-xs mt-1">{errors.email}</p>}
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-2">Concern Category *</label>
              <select value={concern} onChange={(e) => setConcern(e.target.value)}
                className={`w-full px-4 py-2.5 border rounded-xl text-xs outline-none transition-colors ${
                  errors.concern ? 'border-red-300 bg-red-50' : 'border-slate-200 hover:border-slate-300 focus:border-teal-500'
                }`}
              >
                <option value="">Select a concern category</option>
                {CONCERN_CATEGORIES.map(cat => (
                  <option key={cat} value={cat}>{cat}</option>
                ))}
              </select>
              {errors.concern && <p className="text-red-500 text-xs mt-1">{errors.concern}</p>}
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-2">Describe Your Concern *</label>
              <textarea value={problem} onChange={(e) => setProblem(e.target.value)}
                placeholder="Provide details about your health concern..." rows={3}
                className={`w-full px-4 py-2.5 border rounded-xl text-xs outline-none transition-colors resize-none ${
                  errors.problem ? 'border-red-300 bg-red-50' : 'border-slate-200 hover:border-slate-300 focus:border-teal-500'
                }`}
              />
              {errors.problem && <p className="text-red-500 text-xs mt-1">{errors.problem}</p>}
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-2">Upload Reports (Optional)</label>
              <div className="relative">
                <input type="file" onChange={handleFileChange}
                  accept=".pdf,.jpg,.jpeg,.png,.doc,.docx"
                  className="w-full px-4 py-2.5 border border-slate-200 rounded-xl text-xs outline-none cursor-pointer hover:border-slate-300 focus:border-teal-500 transition-colors"
                />
              </div>
              {uploadedFile && <p className="text-emerald-600 text-xs mt-1">✓ {uploadedFile.name}</p>}
              {errors.file && <p className="text-red-500 text-xs mt-1">{errors.file}</p>}
              <p className="text-slate-400 text-xs mt-1">Accepted: PDF, JPG, PNG, DOC (Max 5MB) - completely confidential</p>
            </div>

            <div className="flex gap-3 pt-3 border-t border-slate-100">
              <button type="button" onClick={onBack} className="flex-1 border border-slate-200 text-slate-600 font-semibold px-6 py-2.5 rounded-xl hover:bg-slate-50 text-xs transition-colors">Back</button>
              <button type="submit" className="flex-1 bg-teal-600 text-white font-semibold px-6 py-2.5 rounded-xl hover:bg-teal-700 text-xs transition-colors">Next</button>
            </div>
          </form>
        </div>
      </div>
    );
  }

  if (step === 'confirmed') {
    const displayDate = consultMode === 'now' ? `Today, ${time}` : `${day}, ${time}`;
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center px-4">
        <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-8 max-w-md w-full text-center">
          <div className="w-16 h-16 bg-emerald-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <svg className="w-8 h-8 text-emerald-600" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" /></svg>
          </div>
          <h2 className="text-sm font-extrabold text-slate-800 mb-1">Appointment Confirmed!</h2>
          <p className="text-slate-500 text-xs mb-5">Confirmation sent to your registered mobile number</p>
          <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 text-left space-y-2.5 mb-4">
            <div className="flex justify-between"><span className="text-slate-400 text-xs">Booking ID</span><span className="font-bold text-blue-600 font-mono text-xs">{bookingId}</span></div>
            <div className="flex justify-between"><span className="text-slate-400 text-xs">Clinic</span><span className="font-semibold text-slate-700 text-xs text-right max-w-[60%]">{clinic?.name}</span></div>
            <div className="flex justify-between"><span className="text-slate-400 text-xs">Date & Time</span><span className="font-semibold text-slate-700 text-xs">{displayDate}</span></div>
            <div className="flex justify-between">
              <span className="text-slate-400 text-xs">Payment</span>
              <span className={`font-semibold text-xs ${payMethod==='cash' ? 'text-amber-600' : 'text-emerald-600'}`}>
                {payMethod === 'cash' ? `Pay at clinic ₹ ${clinic?.fee}` : `Paid ₹ ${clinic?.fee} online`}
              </span>
            </div>
          </div>
          <div className="flex items-center gap-2 bg-blue-50 border border-blue-100 rounded-xl p-3 mb-5 text-xs text-blue-700 text-left">
            <svg className="w-4 h-4 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
            {payMethod === 'cash'
              ? `Please carry ₹ ${clinic?.fee} in cash and Booking ID (${bookingId}) to the clinic.`
              : 'Visit is completely discreet. Staff is professionally trained.'}
          </div>
          <button onClick={() => navigate('/')} className="w-full bg-[#00b8a7] text-white font-bold py-3 rounded-xl hover:bg-[#009e8f] transition-colors text-xs">Back to Home</button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <div className="bg-gradient-to-r from-[#004d47] to-[#00897b] text-white py-10 px-4">
        <div className="max-w-7xl mx-auto">
          <div className="flex flex-col sm:flex-row sm:items-center gap-6">
            <div className="flex-1">
              <h1 className="text-2xl font-extrabold mb-2">Book a Clinic Visit</h1>
              <p className="text-teal-100 text-xs leading-relaxed">Visit a verified men's health clinic near you. Discreet appointments, trained staff.</p>
            </div>
            <div className="grid grid-cols-3 gap-3">
              {[['4+','Verified Clinics'],['Same Day','Appointments'],['Discreet','Guaranteed']].map(([v,l]) => (
                <div key={l} className="bg-white/10 border border-white/15 rounded-xl p-3 text-center">
                  <p className="font-extrabold text-xs">{v}</p>
                  <p className="text-teal-200 text-xs mt-0.5">{l}</p>
                </div>
              ))}
            </div>
          </div>
          <div className="flex items-center gap-2 mt-5 flex-wrap">
            {[['1','Choose Clinic','clinic'],['2','Timing','timing'],['3','Details','patient'],['4','Payment','payment'],['5','Confirmed','confirmed']].map(([n,l,s],i) => (
              <React.Fragment key={l}>
                <div className={`flex items-center gap-1.5 text-xs font-semibold rounded-full px-3 py-1.5 ${step===s?'bg-white text-teal-700':'bg-white/15 text-white/70'}`}>
                  <span className={`w-4 h-4 rounded-full flex items-center justify-center text-xs ${step===s?'bg-teal-600 text-white':'bg-white/20 text-white'}`}>{n}</span>{l}
                </div>
                {i<4 && <svg className="w-4 h-4 text-white/30" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" /></svg>}
              </React.Fragment>
            ))}
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 py-8">

        {step === 'clinic' && (
          <>
            <div className="mb-6">
              <h2 className="text-xs font-extrabold text-slate-800">Choose a Clinic</h2>
              <p className="text-slate-500 text-xs mt-1">All clinics are verified and follow strict privacy protocols.</p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {CLINICS.map(c => (
                <button key={c.id} onClick={() => setClinicId(c.id)}
                  className={`text-left bg-white rounded-2xl border-2 p-5 shadow-sm hover:shadow-xl hover:-translate-y-1 transition-all flex flex-col gap-3 ${clinicId===c.id?'border-teal-500 ring-2 ring-teal-100':'border-transparent hover:border-slate-200'}`}>
                  <div className="flex items-center justify-between">
                    <div className="w-12 h-12 bg-gradient-to-br from-teal-400 to-teal-600 text-white rounded-2xl flex items-center justify-center font-extrabold text-sm shadow-md">{c.img}</div>
                    <div className={`w-6 h-6 rounded-full border-2 flex items-center justify-center flex-shrink-0 transition-colors ${clinicId===c.id?'bg-teal-600 border-teal-600':'border-slate-300'}`}>
                      {clinicId===c.id && <svg className="w-3.5 h-3.5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" /></svg>}
                    </div>
                  </div>
                  <div>
                    <p className="font-bold text-slate-800 text-xs leading-snug">{c.name}</p>
                    <p className="text-slate-400 text-xs mt-1 flex items-center gap-1">
                      <svg className="w-3 h-3 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z"/><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z"/></svg>
                      {c.area}
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    <span className="text-xs bg-amber-50 text-amber-700 border border-amber-200 rounded-full px-2 py-0.5 font-semibold flex items-center gap-1">
                      <svg className="w-3 h-3 text-amber-400" fill="currentColor" viewBox="0 0 24 24"><path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" /></svg>
                      {c.rating}
                    </span>
                    <span className="text-xs bg-slate-50 text-slate-500 border border-slate-200 rounded-full px-2 py-0.5">{c.dist}</span>
                    <span className="text-xs bg-emerald-50 text-emerald-700 border border-emerald-200 rounded-full px-2 py-0.5 font-medium">{c.slots} slots</span>
                  </div>
                  <div className="border-t border-slate-100 pt-2.5 flex items-center justify-between mt-auto">
                    <span className="text-xs text-slate-400">Consultation fee</span>
                    <span className="text-xs font-extrabold text-teal-700">₹ {c.fee}</span>
                  </div>
                </button>
              ))}
            </div>
            <div className="flex justify-end mt-8">
              <button onClick={() => setStep('timing')} disabled={!clinicId}
                className="bg-gradient-to-r from-[#00897b] to-[#004d47] text-white font-bold px-8 py-3 rounded-xl hover:opacity-90 transition-all disabled:opacity-40 disabled:cursor-not-allowed text-xs shadow-lg">
                Next ?
              </button>
            </div>
          </>
        )}

        {step === 'timing' && clinic && (
          <div className="max-w-xl mx-auto">
            <div className="mb-5">
              <h2 className="text-xs font-extrabold text-slate-800">Select Appointment Time</h2>
              <p className="text-slate-500 text-xs mt-1">Choose when you'd like to visit <span className="font-semibold text-slate-700">{clinic.name}</span></p>
            </div>
            <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm space-y-5">
              <div className="flex items-center gap-3 pb-4 border-b border-slate-100">
                <div className="w-10 h-10 bg-gradient-to-br from-teal-400 to-teal-600 text-white rounded-xl flex items-center justify-center font-extrabold text-xs shadow">{clinic.img}</div>
                <div className="flex-1 min-w-0">
                  <p className="font-bold text-slate-800 text-xs truncate">{clinic.name}</p>
                  <p className="text-slate-400 text-xs">{clinic.area}</p>
                </div>
                <span className="text-xs font-extrabold text-teal-700 bg-teal-50 border border-teal-200 rounded-full px-2.5 py-1 flex-shrink-0">₹ {clinic.fee}</span>
              </div>
              <div>
                <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-3">Appointment Type</p>
                <div className="grid grid-cols-2 gap-3">
                  {[
                    { v:'now',      label:'Consult Now',   sub:`Today \u00b7 Next: ${clinic.nowSlots[0]}`, disabled: clinic.nowSlots.length === 0 },
                    { v:'schedule', label:'Schedule Visit', sub:'Pick your preferred date & time', disabled: false },
                  ].map(({ v, label, sub, disabled }) => (
                    <button key={v} 
                      onClick={() => { if (!disabled) { setConsultMode(v); setTime(null); setDay(v==='now'?'Today':null); } }}
                      disabled={disabled}
                      className={`relative p-4 rounded-xl border-2 text-left transition-all ${
                        disabled 
                          ? 'border-slate-100 bg-slate-50 cursor-not-allowed opacity-50' 
                          : consultMode===v
                            ? 'border-teal-600 bg-teal-50'
                            : 'border-slate-200 hover:border-slate-300 bg-white'
                      }`}>
                      {consultMode===v && !disabled && (
                        <span className="absolute top-2.5 right-2.5 w-4 h-4 bg-teal-600 rounded-full flex items-center justify-center">
                          <svg className="w-2.5 h-2.5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7"/></svg>
                        </span>
                      )}
                      <p className={`text-xs font-bold mb-0.5 ${disabled ? 'text-slate-400' : consultMode===v ? 'text-teal-700' : 'text-slate-700'}`}>{label}</p>
                      <p className={`text-xs leading-snug ${disabled ? 'text-slate-300' : 'text-slate-400'}`}>
                        {disabled ? 'No slots available' : sub}
                      </p>
                    </button>
                  ))}
                </div>
              </div>

              {consultMode === 'now' && (
                <div>
                  <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">Available Today</p>
                  <div className="grid grid-cols-2 gap-2">
                    {clinic.nowSlots.map(s => (
                      <button key={s} onClick={() => setTime(s)}
                        className={`py-2.5 rounded-xl border text-xs font-medium transition-all ${time===s?'bg-teal-600 border-teal-600 text-white':'border-slate-200 text-slate-600 hover:border-teal-500 hover:text-teal-700'}`}>{s}</button>
                    ))}
                  </div>
                </div>
              )}

              {consultMode === 'schedule' && (
                <div className="space-y-4">
                  <div>
                    <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">Select Date</p>
                    <input type="date" value={day || ''} onChange={(e) => { setDay(e.target.value); setTime(null); }} min={new Date().toISOString().split('T')[0]}
                      className="w-full border border-slate-200 rounded-xl px-4 py-2.5 text-xs focus:outline-none focus:ring-2 focus:ring-teal-200 mb-3"
                    />
                  </div>
                  {day && (
                    <div>
                      <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">Available Slots</p>
                      <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
                        {TIMES.map((t, i) => (
                          <button key={t} onClick={() => !UNAVAIL.has(i) && setTime(t)} disabled={UNAVAIL.has(i)}
                            className={`py-2 rounded-xl border text-xs font-medium transition-all ${UNAVAIL.has(i)?'bg-slate-50 border-slate-100 text-slate-300 cursor-not-allowed':time===t?'bg-[#00b8a7] border-[#00b8a7] text-white':'border-slate-200 text-slate-600 hover:border-[#00b8a7]'}`}>{t}</button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}

              <div className="flex gap-3 pt-1">
                <button onClick={() => setStep('clinic')} className="border border-slate-200 text-slate-600 font-semibold px-5 py-2.5 rounded-xl hover:bg-slate-50 text-xs">Back</button>
                <button onClick={() => setStep('patient')} disabled={!time}
                  className="flex-1 bg-[#00b8a7] hover:bg-[#009e8f] text-white font-bold py-2.5 rounded-xl text-xs transition-colors disabled:opacity-40 shadow-md">
                  Proceed to Details ?
                </button>
              </div>
            </div>
          </div>
        )}

        {step === 'patient' && clinic && (
          <PatientInfoForm onSubmit={(info) => { setPatientInfo(info); setStep('payment'); }} onBack={() => setStep('timing')} />
        )}

        {step === 'payment' && clinic && (
          <div className="max-w-md mx-auto space-y-4">
            <h2 className="font-extrabold text-slate-800 text-xs">Review & Pay</h2>
            <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm">
              <div className="flex items-center gap-3 pb-4 border-b border-slate-100 mb-4">
                <div className="w-10 h-10 bg-gradient-to-br from-teal-400 to-teal-600 text-white rounded-xl flex items-center justify-center font-extrabold text-xs shadow">{clinic.img}</div>
                <div className="flex-1 min-w-0">
                  <p className="font-bold text-slate-800 text-xs truncate">{clinic.name}</p>
                  <p className="text-slate-400 text-xs">{clinic.area}</p>
                </div>
              </div>
              <div className="space-y-2.5 mb-4">
                <div className="flex justify-between"><span className="text-slate-500 text-xs">Appointment</span><span className="font-semibold text-slate-700 text-xs">{consultMode==='now'?'Consult Now (Today)':'Scheduled Visit'}</span></div>
                <div className="flex justify-between"><span className="text-slate-500 text-xs">Date & Time</span><span className="font-semibold text-slate-700 text-xs">{consultMode==='now'?`Today, ${time}`:`${day}, ${time}`}</span></div>
                <div className="flex justify-between"><span className="text-slate-500 text-xs">Platform fee</span><span className="font-semibold text-emerald-600 text-xs">Free</span></div>
              </div>
              <div className="border-t border-slate-100 pt-3 flex justify-between items-center">
                <span className="font-extrabold text-slate-800 text-xs">Consultation Fee</span>
                <span className="font-extrabold text-teal-600 text-sm">₹ {clinic.fee}</span>
              </div>
            </div>

            <div>
              <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-3">Choose Payment Method</p>
              <div className="grid grid-cols-2 gap-3">
                {[
                  { v:'online', label:'Pay Online',   sub:'Razorpay \u00b7 UPI, Cards, Net Banking', icon:<svg className="w-5 h-5 text-blue-600" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z"/></svg> },
                  { v:'cash',   label:'Pay at Clinic', sub:'Pay in cash when you arrive',              icon:<svg className="w-5 h-5 text-emerald-600" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 9V7a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2m2 4h10a2 2 0 002-2v-6a2 2 0 00-2-2H9a2 2 0 00-2 2v6a2 2 0 002 2zm7-5a2 2 0 11-4 0 2 2 0 014 0z"/></svg> },
                ].map(({ v, label, sub, icon }) => (
                  <button key={v} onClick={() => setPayMethod(v)}
                    className={`relative p-4 rounded-xl border-2 text-left transition-all ${payMethod===v?'border-teal-600 bg-teal-50':'border-slate-200 hover:border-slate-300 bg-white'}`}>
                    {payMethod===v && (
                      <span className="absolute top-2.5 right-2.5 w-4 h-4 bg-teal-600 rounded-full flex items-center justify-center">
                        <svg className="w-2.5 h-2.5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7"/></svg>
                      </span>
                    )}
                    <div className="mb-2">{icon}</div>
                    <p className={`text-xs font-bold mb-0.5 ${payMethod===v?'text-teal-700':'text-slate-700'}`}>{label}</p>
                    <p className="text-xs text-slate-400">{sub}</p>
                  </button>
                ))}
              </div>
            </div>

            {payMethod === 'online' && (
              <div className="bg-slate-50 border border-slate-200 rounded-2xl p-3 flex items-start gap-2 text-xs text-slate-500">
                <svg className="w-4 h-4 text-emerald-500 flex-shrink-0 mt-0.5" fill="currentColor" viewBox="0 0 24 24"><path d="M12 1L3 5v6c0 5.55 3.84 10.74 9 12 5.16-1.26 9-6.45 9-12V5l-9-4z"/></svg>
                Secure payment via Razorpay \u00b7 256-bit SSL encrypted \u00b7 UPI, Cards, Net Banking & Wallets accepted.
              </div>
            )}
            {payMethod === 'cash' && (
              <div className="bg-amber-50 border border-amber-200 rounded-2xl p-3 flex items-start gap-2 text-xs text-amber-700">
                <svg className="w-4 h-4 text-amber-500 flex-shrink-0 mt-0.5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"/></svg>
                Please carry ₹ {clinic.fee} in cash. Show your Booking ID <span className="font-bold">({bookingId})</span> at the clinic reception.
              </div>
            )}

            <div className="flex gap-3">
              <button onClick={() => setStep('timing')} className="border border-slate-200 text-slate-600 font-semibold px-5 py-3 rounded-xl hover:bg-slate-50 text-xs">Back</button>
              <button
                onClick={async () => {
                  if (payMethod === 'cash') { setStep('confirmed'); return; }
                  setPayLoading(true);
                  await openRazorpay({
                    amount: clinic.fee,
                    doctorName: clinic.name,
                    consultType: 'Clinic Visit',
                    onSuccess: () => { setPayLoading(false); setStep('confirmed'); },
                    onDismiss: () => setPayLoading(false),
                  });
                }}
                disabled={payLoading}
                className="flex-1 bg-[#00897b] hover:bg-[#004d47] text-white font-bold py-3 rounded-xl text-xs disabled:opacity-70 shadow-md flex items-center justify-center gap-2 transition-colors">
                {payLoading
                  ? <><svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z"/></svg>Opening Payment...</>
                  : payMethod === 'cash'
                    ? 'Confirm Booking (Pay at Clinic)'
                    : <>Pay Now ?{clinic.fee}</>
                }
              </button>
            </div>
          </div>
        )}

      </div>
    </div>
  );
}


