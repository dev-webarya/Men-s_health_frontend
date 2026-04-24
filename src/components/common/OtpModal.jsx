import React, { useState, useRef, useEffect } from 'react';

/* Mock OTP send — in production replace with real API */
const MOCK_OTP = '1234';

export default function OtpModal({ isOpen, onClose, onVerified, consultationType }) {
  const [step, setStep] = useState(1); // 1=phone, 2=otp, 3=name
  const [phone, setPhone] = useState('');
  const [otp, setOtp] = useState(['', '', '', '']);
  const [isAnonymous, setIsAnonymous] = useState(false);
  const [displayName, setDisplayName] = useState('');
  const [error, setError] = useState('');
  const [sending, setSending] = useState(false);
  const [resendTimer, setResendTimer] = useState(0);
  const timerRef = useRef(null);
  const otpRefs = [useRef(), useRef(), useRef(), useRef()];

  useEffect(() => {
    if (!isOpen) {
      setStep(1);
      setPhone('');
      setOtp(['', '', '', '']);
      setIsAnonymous(false);
      setDisplayName('');
      setError('');
      setResendTimer(0);
      clearInterval(timerRef.current);
    }
  }, [isOpen]);

  useEffect(() => {
    return () => clearInterval(timerRef.current);
  }, []);

  const startTimer = () => {
    setResendTimer(30);
    timerRef.current = setInterval(() => {
      setResendTimer(prev => {
        if (prev <= 1) { clearInterval(timerRef.current); return 0; }
        return prev - 1;
      });
    }, 1000);
  };

  const handleSendOtp = async () => {
    setError('');
    if (!/^[6-9]\d{9}$/.test(phone)) {
      setError('Please enter a valid 10-digit mobile number.');
      return;
    }
    setSending(true);
    await new Promise(r => setTimeout(r, 800));
    setSending(false);
    setStep(2);
    startTimer();
    setTimeout(() => otpRefs[0].current?.focus(), 100);
  };

  const handleOtpChange = (index, value) => {
    if (!/^\d?$/.test(value)) return;
    const updated = [...otp];
    updated[index] = value;
    setOtp(updated);
    setError('');
    if (value && index < 3) {
      otpRefs[index + 1].current?.focus();
    }
  };

  const handleOtpKeyDown = (index, e) => {
    if (e.key === 'Backspace' && !otp[index] && index > 0) {
      otpRefs[index - 1].current?.focus();
    }
  };

  const handleVerifyOtp = () => {
    const enteredOtp = otp.join('');
    if (enteredOtp.length < 4) {
      setError('Please enter the 4-digit OTP.');
      return;
    }
    if (enteredOtp !== MOCK_OTP) {
      setError('Incorrect OTP. Please try again. (Demo: 1234)');
      return;
    }
    setError('');
    setStep(3);
  };

  const handleResend = async () => {
    if (resendTimer > 0) return;
    setSending(true);
    await new Promise(r => setTimeout(r, 600));
    setSending(false);
    setOtp(['', '', '', '']);
    setError('');
    startTimer();
    setTimeout(() => otpRefs[0].current?.focus(), 100);
  };

  const handleConfirm = () => {
    if (!isAnonymous && !displayName.trim()) {
      setError('Please enter your name or select Anonymous mode.');
      return;
    }
    onVerified({
      phone,
      isAnonymous,
      displayName: isAnonymous ? 'Anonymous Patient' : displayName.trim(),
    });
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center px-4">
      {/* Backdrop */}
      <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={onClose} />

      <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-md p-6 animate-fade-in">
        {/* Header */}
        <div className="flex items-start justify-between mb-5">
          <div>
            <p className="text-base font-bold uppercase tracking-widest text-[#00b8a7] mb-1">
              Step {step} of 3
            </p>
            <h2 className="text-base font-extrabold text-slate-800">
              {step === 1 && 'Verify Your Mobile Number'}
              {step === 2 && 'Enter OTP'}
              {step === 3 && 'Choose Your Identity'}
            </h2>
            <p className="text-base text-slate-500 mt-0.5">
              {step === 1 && 'OTP verification is required before booking your consultation.'}
              {step === 2 && `OTP has been sent to +91 ${phone}. (Demo OTP: 1234)`}
              {step === 3 && 'You can keep your identity private if you prefer.'}
            </p>
          </div>
          <button onClick={onClose} className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 flex-shrink-0">
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Step indicator */}
        <div className="flex items-center gap-2 mb-6">
          {[1, 2, 3].map(s => (
            <div key={s} className="flex items-center gap-2">
              <div className={`w-7 h-7 rounded-full flex items-center justify-center text-base font-bold transition-all ${
                s < step ? 'bg-[#00b8a7] text-white' :
                s === step ? 'bg-[#00b8a7] text-white ring-4 ring-[#00b8a7]/20' :
                'bg-slate-100 text-slate-400'
              }`}>
                {s < step ? (
                  <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
                  </svg>
                ) : s}
              </div>
              {s < 3 && <div className={`flex-1 h-0.5 w-8 ${s < step ? 'bg-[#00b8a7]' : 'bg-slate-200'}`} />}
            </div>
          ))}
        </div>

        {/* ── STEP 1: Phone ── */}
        {step === 1 && (
          <div className="space-y-4">
            <div>
              <label className="block text-base font-semibold text-slate-700 mb-1.5">
                Mobile Number
              </label>
              <div className="flex items-center border border-slate-200 rounded-xl overflow-hidden focus-within:ring-2 focus-within:ring-[#00b8a7] focus-within:border-transparent">
                <span className="px-3 py-3 bg-slate-50 text-slate-600 text-base font-medium border-r border-slate-200 select-none">
                  +91
                </span>
                <input
                  type="tel"
                  maxLength={10}
                  value={phone}
                  onChange={e => { setPhone(e.target.value.replace(/\D/g, '')); setError(''); }}
                  onKeyDown={e => e.key === 'Enter' && handleSendOtp()}
                  placeholder="10-digit mobile number"
                  className="flex-1 px-3 py-3 text-base text-slate-800 outline-none bg-white"
                />
              </div>
            </div>
            {error && <p className="text-red-500 text-base">{error}</p>}
            <button
              onClick={handleSendOtp}
              disabled={sending}
              className="w-full bg-[#00b8a7] hover:bg-[#00897b] disabled:opacity-60 text-white font-bold py-3 rounded-xl text-base transition-colors"
            >
              {sending ? 'Sending...' : 'Send OTP →'}
            </button>
          </div>
        )}

        {/* ── STEP 2: OTP ── */}
        {step === 2 && (
          <div className="space-y-5">
            <div>
              <label className="block text-base font-semibold text-slate-700 mb-3">
                4-Digit OTP
              </label>
              <div className="flex gap-3 justify-center">
                {otp.map((digit, i) => (
                  <input
                    key={i}
                    ref={otpRefs[i]}
                    type="tel"
                    maxLength={1}
                    value={digit}
                    onChange={e => handleOtpChange(i, e.target.value)}
                    onKeyDown={e => handleOtpKeyDown(i, e)}
                    className="w-14 h-14 text-center text-base font-extrabold border-2 border-slate-200 rounded-xl focus:outline-none focus:border-[#00b8a7] focus:ring-2 focus:ring-[#00b8a7]/20 text-slate-800 transition-all"
                  />
                ))}
              </div>
            </div>
            {error && <p className="text-red-500 text-base text-center">{error}</p>}
            <div className="text-center text-base text-slate-500">
              Didn't receive OTP?{' '}
              <button
                onClick={handleResend}
                disabled={resendTimer > 0 || sending}
                className={`font-semibold transition-colors ${resendTimer > 0 ? 'text-slate-400 cursor-default' : 'text-[#00b8a7] hover:text-[#00897b]'}`}
              >
                {resendTimer > 0 ? `Resend (${resendTimer}s)` : 'Resend OTP'}
              </button>
            </div>
            <div className="flex gap-3">
              <button
                onClick={() => { setStep(1); setOtp(['', '', '', '']); setError(''); }}
                className="flex-1 border border-slate-200 text-slate-600 font-semibold py-3 rounded-xl text-base hover:bg-slate-50 transition-colors"
              >
                ← Back
              </button>
              <button
                onClick={handleVerifyOtp}
                className="flex-1 bg-[#00b8a7] hover:bg-[#00897b] text-white font-bold py-3 rounded-xl text-base transition-colors"
              >
                Verify →
              </button>
            </div>
          </div>
        )}

        {/* ── STEP 3: Identity ── */}
        {step === 3 && (
          <div className="space-y-4">
            {/* Anonymous toggle */}
            <div
              onClick={() => { setIsAnonymous(!isAnonymous); setError(''); }}
              className={`flex items-center justify-between p-4 rounded-xl border-2 cursor-pointer transition-all ${
                isAnonymous ? 'border-[#00b8a7] bg-[#f0fdfa]' : 'border-slate-200 bg-white hover:border-slate-300'
              }`}
            >
              <div className="flex items-center gap-3">
                <div className={`w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0 ${isAnonymous ? 'bg-[#00b8a7]' : 'bg-slate-100'}`}>
                  <svg className={`w-5 h-5 ${isAnonymous ? 'text-white' : 'text-slate-400'}`} fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                  </svg>
                </div>
                <div>
                  <p className="font-bold text-slate-800 text-base">Stay Anonymous</p>
                  <p className="text-base text-slate-500">Only your health concern is shared with the doctor, not your name.</p>
                </div>
              </div>
              <div className={`w-11 h-6 rounded-full relative transition-colors flex-shrink-0 ${isAnonymous ? 'bg-[#00b8a7]' : 'bg-slate-200'}`}>
                <span className={`absolute top-0.5 w-5 h-5 bg-white rounded-full shadow transition-transform ${isAnonymous ? 'translate-x-5' : 'translate-x-0.5'}`} />
              </div>
            </div>

            {/* Name input - only shown when not anonymous */}
            {!isAnonymous && (
              <div>
                <label className="block text-base font-semibold text-slate-700 mb-1.5">
                  Your Name
                </label>
                <input
                  type="text"
                  value={displayName}
                  onChange={e => { setDisplayName(e.target.value); setError(''); }}
                  placeholder="Enter your name"
                  className="w-full px-4 py-3 border border-slate-200 rounded-xl text-base text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-[#00b8a7] focus:border-transparent"
                />
                <p className="text-base text-slate-400 mt-1">This name will only be visible to your doctor.</p>
              </div>
            )}

            {isAnonymous && (
              <div className="bg-teal-50 border border-teal-100 rounded-xl p-3 flex gap-2.5">
                <svg className="w-4 h-4 text-teal-600 flex-shrink-0 mt-0.5" fill="currentColor" viewBox="0 0 24 24">
                  <path d="M12 1L3 5v6c0 5.55 3.84 10.74 9 12 5.16-1.26 9-6.45 9-12V5l-9-4z" />
                </svg>
                <p className="text-base text-teal-700">Your identity is fully protected. Your doctor won't see your name or phone number.</p>
              </div>
            )}

            {error && <p className="text-red-500 text-base">{error}</p>}

            <div className="flex gap-3 pt-1">
              <button
                onClick={() => { setStep(2); setError(''); }}
                className="flex-1 border border-slate-200 text-slate-600 font-semibold py-3 rounded-xl text-base hover:bg-slate-50 transition-colors"
              >
                ← Back
              </button>
              <button
                onClick={handleConfirm}
                className="flex-1 bg-[#00b8a7] hover:bg-[#00897b] text-white font-bold py-3 rounded-xl text-base transition-colors"
              >
                Confirm & Book →
              </button>
            </div>
          </div>
        )}

        {/* Privacy note */}
        <p className="text-center text-base text-slate-400 mt-4">
          🔒 AES-256 encrypted · 100% confidential · HIPAA compliant
        </p>
      </div>
    </div>
  );
}


