import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import DoctorRegister from '../../pages/auth/DoctorRegister';

const ROLES = [
  { key: 'patient', label: 'Patient', accent: 'teal', color: '#00b8a7', ring: 'ring-[#00b8a7] border-[#00b8a7]' },
  { key: 'doctor', label: 'Doctor', accent: 'emerald', color: '#10b981', ring: 'ring-emerald-400 border-emerald-400' },
];
function Toggle({ on, onToggle, label }) {
  return (
    <button type="button" onClick={onToggle} className="flex items-center gap-3 w-full">
      <span className={`relative w-10 h-5 rounded-full transition-colors ${on ? 'bg-[#00b8a7]' : 'bg-gray-300'}`}>
        <span className={`absolute top-0.5 left-0.5 w-4 h-4 bg-white rounded-full shadow transition-transform ${on ? 'translate-x-5' : ''}`} />
      </span>
      <span className="text-sm text-gray-700">{label}</span>
    </button>
  );
}

// Patient Registration Form Component
function PatientForm({ onClose, onSwitchToLogin }) {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // Mobile & OTP
  const [mobile, setMobile] = useState('');
  const [otp, setOtp] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [otpVerified, setOtpVerified] = useState(false);
  const [sendingOtp, setSendingOtp] = useState(false);
  const [verifyingOtp, setVerifyingOtp] = useState(false);
  const [resendTimer, setResendTimer] = useState(0);

  // Registration fields
  const [displayName, setDisplayName] = useState('');
  const [dob, setDob] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  // Health info
  const [drinks, setDrinks] = useState(false);
  const [smokes, setSmokes] = useState(false);
  const [hasDisease, setHasDisease] = useState(false);
  const [diseaseDetail, setDiseaseDetail] = useState('');
  const [takesMedicine, setTakesMedicine] = useState(false);
  const [medicineDetail, setMedicineDetail] = useState('');

  // Consent
  const [agreeTerms, setAgreeTerms] = useState(false);
  const [agreeNotEmergency, setAgreeNotEmergency] = useState(false);

  const validateMobile = () => /^\d{10}$/.test(mobile);

  const handleSendOtp = async () => {
    if (!validateMobile()) {
      setError('Enter a valid 10-digit mobile number');
      return;
    }
    setError('');
    setSendingOtp(true);
    await new Promise(r => setTimeout(r, 800));
    setOtpSent(true);
    setResendTimer(30);
    setSendingOtp(false);
    const interval = setInterval(() => {
      setResendTimer(t => {
        if (t <= 1) clearInterval(interval);
        return t - 1;
      });
    }, 1000);
  };

  const handleVerifyOtp = async () => {
    if (otp.length < 6) {
      setError('Enter 6-digit OTP');
      return;
    }
    setError('');
    setVerifyingOtp(true);
    await new Promise(r => setTimeout(r, 600));
    setOtpVerified(true);
    setVerifyingOtp(false);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validateMobile()) { setError('Enter valid mobile number'); return; }
    if (!otpVerified) { setError('Verify OTP first'); return; }
    if (password.length < 8) { setError('Password must be at least 8 characters'); return; }
    if (password !== confirmPassword) { setError('Passwords do not match'); return; }
    if (!agreeTerms) { setError('Please agree to Terms & Conditions'); return; }
    if (!agreeNotEmergency) { setError('Please acknowledge not for emergency use'); return; }
    
    setError('');
    setLoading(true);
    await new Promise(r => setTimeout(r, 800));
    await login(email || `${mobile}@patient.local`, password, 'patient');
    setLoading(false);
    onClose();
    navigate('/patient');
  };

  return (
    <div className="overflow-y-auto flex-1 px-5 py-4 space-y-5 bg-white">
      {error && (
        <div className="text-sm text-red-600 bg-red-50 border border-red-200 px-3 py-2 rounded-lg">{error}</div>
      )}

      {/* 1. Mobile Number with OTP Send Button */}
      <div className="space-y-2">
        <label className="block text-sm font-medium text-gray-700">Mobile Number <span className="text-red-500">*</span></label>
        <div className="flex gap-2 flex-wrap sm:flex-nowrap">
          <span className="flex items-center px-3 border border-gray-300 rounded-lg bg-gray-50 text-gray-600 text-sm shrink-0">+91</span>
          <input 
            type="tel" 
            value={mobile} 
            onChange={e => setMobile(e.target.value.replace(/\D/g, '').slice(0, 10))}
            placeholder="9876543210"
            maxLength={10}
            className="flex-1 min-w-[120px] border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#00b8a7]"
          />
          <button 
            type="button"
            onClick={handleSendOtp}
            disabled={sendingOtp || resendTimer > 0 || mobile.length < 10}
            className="shrink-0 px-4 py-2 bg-[#00b8a7] text-white rounded-lg text-sm font-medium disabled:opacity-50 hover:bg-[#00897b] transition-colors"
          >
            {sendingOtp ? 'Sending...' : resendTimer > 0 ? `${resendTimer}s` : otpSent ? 'Resend' : 'Send OTP'}
          </button>
        </div>
      </div>

      {/* 2. OTP Section */}
      <div className="space-y-2">
        <label className="block text-sm font-medium text-gray-700">OTP Verification <span className="text-red-500">*</span></label>
        <div className="flex gap-2">
          <input 
            type="text" 
            value={otp}
            onChange={e => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
            placeholder="6-digit OTP"
            maxLength={6}
            disabled={otpVerified}
            className={`flex-1 border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#00b8a7] ${otpVerified ? 'bg-green-50 border-green-300' : 'border-gray-300'}`}
          />
          {!otpVerified ? (
            <button 
              type="button"
              onClick={handleVerifyOtp}
              disabled={verifyingOtp || otp.length < 6}
              className="px-4 py-2 bg-[#00b8a7] text-white rounded-lg text-sm font-medium disabled:opacity-50 hover:bg-[#00897b] transition-colors"
            >
              {verifyingOtp ? 'Verifying...' : 'Verify'}
            </button>
          ) : (
            <span className="px-3 py-2 bg-green-100 text-green-700 rounded-lg text-sm font-medium">Verified</span>
          )}
        </div>
        {otpVerified && <p className="text-xs text-green-600">Mobile number verified successfully</p>}
      </div>

      {/* 3. Registration Fields */}
      <div className="space-y-3">
        <h3 className="text-sm font-semibold text-gray-900 border-b border-gray-200 pb-1">Registration Details</h3>
        
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Full Name <span className="text-red-500">*</span></label>
          <input 
            value={displayName} 
            onChange={e => setDisplayName(e.target.value)}
            placeholder="Your full name"
            className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#00b8a7]"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Date of Birth</label>
            <input 
              type="date"
              value={dob} 
              onChange={e => setDob(e.target.value)}
              className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#00b8a7]"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Email</label>
            <input 
              type="email"
              value={email} 
              onChange={e => setEmail(e.target.value)}
              placeholder="you@email.com"
              className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#00b8a7]"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Password <span className="text-red-500">*</span></label>
            <input 
              type="password"
              value={password} 
              onChange={e => setPassword(e.target.value)}
              placeholder="Min 8 characters"
              className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#00b8a7]"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Confirm Password <span className="text-red-500">*</span></label>
            <input 
              type="password"
              value={confirmPassword} 
              onChange={e => setConfirmPassword(e.target.value)}
              placeholder="Repeat password"
              className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#00b8a7]"
            />
          </div>
        </div>
      </div>

      {/* 4. Health Information */}
      <div className="space-y-3">
        <h3 className="text-sm font-semibold text-gray-900 border-b border-gray-200 pb-1">Health Information <span className="text-gray-400 font-normal">(optional)</span></h3>
        
        <Toggle on={drinks} onToggle={() => setDrinks(!drinks)} label="Do you drink alcohol?" />
        <Toggle on={smokes} onToggle={() => setSmokes(!smokes)} label="Do you smoke?" />
        
        <div className="space-y-2">
          <Toggle on={hasDisease} onToggle={() => setHasDisease(!hasDisease)} label="Any existing disease?" />
          {hasDisease && (
            <input 
              value={diseaseDetail}
              onChange={e => setDiseaseDetail(e.target.value)}
              placeholder="e.g. Diabetes, Hypertension"
              className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#00b8a7] ml-12"
            />
          )}
        </div>

        <div className="space-y-2">
          <Toggle on={takesMedicine} onToggle={() => setTakesMedicine(!takesMedicine)} label="Taking any medicines?" />
          {takesMedicine && (
            <input 
              value={medicineDetail}
              onChange={e => setMedicineDetail(e.target.value)}
              placeholder="e.g. Metformin, Aspirin"
              className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#00b8a7] ml-12"
            />
          )}
        </div>
      </div>

      {/* 5. Consent */}
      <div className="space-y-3">
        <h3 className="text-sm font-semibold text-gray-900 border-b border-gray-200 pb-1">Consent <span className="text-red-500">*</span></h3>
        
        <label className="flex items-start gap-3 cursor-pointer">
          <input 
            type="checkbox" 
            checked={agreeTerms}
            onChange={e => setAgreeTerms(e.target.checked)}
            className="mt-0.5 w-4 h-4 rounded border-gray-300 text-[#00b8a7] focus:ring-[#00b8a7]"
          />
          <span className="text-sm text-gray-600">I agree to the <span className="text-[#00b8a7] font-medium">Terms & Conditions</span> and <span className="text-[#00b8a7] font-medium">Privacy Policy</span></span>
        </label>

        <label className="flex items-start gap-3 cursor-pointer">
          <input 
            type="checkbox" 
            checked={agreeNotEmergency}
            onChange={e => setAgreeNotEmergency(e.target.checked)}
            className="mt-0.5 w-4 h-4 rounded border-gray-300 text-[#00b8a7] focus:ring-[#00b8a7]"
          />
          <span className="text-sm text-gray-600">I understand this platform is <span className="font-medium text-amber-600">not for emergency use</span>. I agree to seek immediate medical attention for emergencies.</span>
        </label>
      </div>

      {/* 6. Continue Button */}
      <button 
        type="button"
        onClick={handleSubmit}
        disabled={loading}
        className="w-full bg-[#00b8a7] text-white py-3 rounded-lg font-semibold text-base hover:bg-[#00897b] disabled:opacity-50 transition-colors"
      >
        {loading ? 'Creating Account...' : 'Create Account'}
      </button>

      {/* Footer */}
      <div className="text-center pt-2">
        <p className="text-sm text-gray-500">
          Already have an account?{' '}
          <button onClick={() => { onClose(); onSwitchToLogin?.(); }} className="text-[#00b8a7] font-medium hover:underline">
            Sign in
          </button>
        </p>
      </div>
    </div>
  );
}

export default function RegisterModal({ isOpen, onClose, onSwitchToLogin }) {
  const [role, setRole] = useState('patient');

  if (!isOpen) return null;

  const isDoctor = role === 'doctor';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/50" onClick={onClose} />
      
      <div className={`relative bg-white rounded-xl shadow-xl w-full ${isDoctor ? 'max-w-4xl' : 'max-w-md'} max-h-[90vh] flex flex-col overflow-hidden`}>
        {/* Header with Role Toggle - Just like Login */}
        <div className="flex flex-col px-5 py-4 border-b border-gray-200 bg-white flex-shrink-0">
          <div className="flex items-center justify-between mb-3">
            <div>
              <h2 className="text-lg font-semibold text-gray-900">Create Account</h2>
              <p className="text-sm text-gray-500">Register as {role === 'patient' ? 'Patient' : 'Doctor'}</p>
            </div>
            <button onClick={onClose} className="w-8 h-8 flex items-center justify-center rounded-full hover:bg-gray-100 text-gray-400">✕</button>
          </div>
          
          {/* Role Toggle - Same style as Login */}
          <div className="grid grid-cols-2 gap-2">
            {ROLES.map(r => {
              const sel = role === r.key;
              return (
                <button
                  key={r.key}
                  onClick={() => setRole(r.key)}
                  className={`py-2.5 rounded-xl border-2 text-sm font-semibold transition-all ${
                    sel ? `ring-2 ${r.ring} text-gray-900` : 'border-gray-200 text-gray-500 hover:border-gray-300'
                  }`}
                >
                  {r.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Body - Patient or Doctor Form */}
        {role === 'patient' ? (
          <PatientForm onClose={onClose} onSwitchToLogin={onSwitchToLogin} />
        ) : (
          <div className="overflow-y-auto flex-1 bg-gray-50">
            <DoctorRegister onSubmit={() => { onClose(); }} />
          </div>
        )}
      </div>
    </div>
  );
}