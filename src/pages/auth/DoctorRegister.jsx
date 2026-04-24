import React, { useState, useRef } from 'react';

const SPECIALIZATIONS = [
  'Sexual Health',
  'Urology',
  'Andrology',
  'General Physician',
];

const LANGUAGES = ['English', 'Hindi', 'Tamil', 'Telugu', 'Marathi', 'Gujarati', 'Bengali', 'Kannada', 'Malayalam', 'Punjabi'];

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

export default function DoctorRegister({ onSubmit, loading = false }) {
  const [formData, setFormData] = useState({
    // Basic Info
    name: '',
    phone: '',
    email: '',
    password: '',
    confirmPassword: '',
    // Professional Info
    qualification: '',
    specialization: '',
    experience: '',
    regNumber: '',
    // Work Details
    hospital: '',
    city: '',
    languages: [],
    // Consultation Setup
    videoConsult: false,
    audioConsult: false,
    chatConsult: false,
    messageConsult: false,
    // Pricing
    videoFee: '',
    audioFee: '',
    chatFee: '',
    messageFee: '',
    // Availability
    availableDays: [],
    startTime: '09:00',
    endTime: '17:00',
    slotDuration: '30',
    // Documents
    degreeCert: null,
    regProof: null,
    idProof: null,
    // Bio + Consent
    bio: '',
    agreeTerms: false,
    infoCorrect: false,
  });

  // OTP State
  const [otp, setOtp] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [otpVerified, setOtpVerified] = useState(false);
  const [sendingOtp, setSendingOtp] = useState(false);
  const [verifyingOtp, setVerifyingOtp] = useState(false);
  const [resendTimer, setResendTimer] = useState(0);

  const [errors, setErrors] = useState({});
  const [submitSuccess, setSubmitSuccess] = useState(false);
  const formRef = useRef(null);

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value,
    }));
    if (errors[name]) {
      setErrors(prev => ({ ...prev, [name]: '' }));
    }
  };

  const handleMultiSelect = (e) => {
    const { name, options } = e.target;
    const values = Array.from(options).filter(o => o.selected).map(o => o.value);
    setFormData(prev => ({ ...prev, [name]: values }));
  };

  const handleLanguageToggle = (lang) => {
    setFormData(prev => ({
      ...prev,
      languages: prev.languages.includes(lang)
        ? prev.languages.filter(l => l !== lang)
        : [...prev.languages, lang],
    }));
    if (errors.languages) {
      setErrors(prev => ({ ...prev, languages: '' }));
    }
  };

  const handleDayToggle = (day) => {
    setFormData(prev => ({
      ...prev,
      availableDays: prev.availableDays.includes(day)
        ? prev.availableDays.filter(d => d !== day)
        : [...prev.availableDays, day],
    }));
    if (errors.availableDays) {
      setErrors(prev => ({ ...prev, availableDays: '' }));
    }
  };

  const handleFileChange = (e) => {
    const { name, files } = e.target;
    const file = files[0];
    setFormData(prev => ({ ...prev, [name]: file }));
    if (errors[name]) {
      setErrors(prev => ({ ...prev, [name]: '' }));
    }
  };

  const handleSendOtp = async () => {
    if (!formData.phone.match(/^[6-9]\d{9}$/)) {
      setErrors(prev => ({ ...prev, phone: 'Enter valid 10-digit mobile number' }));
      return;
    }
    setErrors(prev => ({ ...prev, phone: '' }));
    setSendingOtp(true);
    await new Promise(r => setTimeout(r, 1000));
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
      setErrors(prev => ({ ...prev, otp: 'Enter 6-digit OTP' }));
      return;
    }
    setErrors(prev => ({ ...prev, otp: '' }));
    setVerifyingOtp(true);
    await new Promise(r => setTimeout(r, 800));
    setOtpVerified(true);
    setVerifyingOtp(false);
  };

  const scrollToError = (errorFields) => {
    const firstError = Object.keys(errorFields)[0];
    const element = document.querySelector(`[name="${firstError}"]`);
    if (element) {
      element.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  };

  const validate = () => {
    const newErrors = {};
    
    // Basic Info
    if (!formData.name.trim()) newErrors.name = 'Full name is required';
    if (!formData.phone.match(/^[6-9]\d{9}$/)) newErrors.phone = 'Enter valid 10-digit mobile number';
    if (!otpVerified) newErrors.otp = 'Please verify OTP';
    if (!formData.email.trim()) newErrors.email = 'Email is required';
    else if (!formData.email.match(/^[^\s@]+@[^\s@]+\.[^\s@]+$/)) newErrors.email = 'Enter valid email';
    if (!formData.password || formData.password.length < 6) newErrors.password = 'Password must be at least 6 characters';
    if (formData.password !== formData.confirmPassword) newErrors.confirmPassword = 'Passwords do not match';
    
    // Professional Info
    if (!formData.qualification.trim()) newErrors.qualification = 'Qualification is required';
    if (!formData.specialization) newErrors.specialization = 'Specialization is required';
    if (!formData.experience) newErrors.experience = 'Experience is required';
    if (!formData.regNumber.trim()) newErrors.regNumber = 'Registration number is required';
    
    // Work Details
    if (!formData.hospital.trim()) newErrors.hospital = 'Hospital/Organization is required';
    if (!formData.city.trim()) newErrors.city = 'City is required';
    if (formData.languages.length === 0) newErrors.languages = 'Select at least one language';
    
    // Consultation Setup
    const hasConsultation = formData.videoConsult || formData.audioConsult || formData.chatConsult || formData.messageConsult;
    if (!hasConsultation) newErrors.consultation = 'Select at least one consultation type';
    
    // Pricing
    if (formData.videoConsult && !formData.videoFee) newErrors.videoFee = 'Enter video consultation fee';
    if (formData.audioConsult && !formData.audioFee) newErrors.audioFee = 'Enter audio consultation fee';
    if (formData.chatConsult && !formData.chatFee) newErrors.chatFee = 'Enter chat consultation fee';
    if (formData.messageConsult && !formData.messageFee) newErrors.messageFee = 'Enter message consultation fee';
    
    // Availability
    if (formData.availableDays.length === 0) newErrors.availableDays = 'Select at least one day';
    
    // Documents
    if (!formData.degreeCert) newErrors.degreeCert = 'Degree certificate is required';
    if (!formData.regProof) newErrors.regProof = 'Registration proof is required';
    if (!formData.idProof) newErrors.idProof = 'ID proof is required';
    
    // Consent
    if (!formData.agreeTerms) newErrors.agreeTerms = 'You must agree to Terms & Conditions';
    if (!formData.infoCorrect) newErrors.infoCorrect = 'You must confirm information is correct';
    
    return newErrors;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const newErrors = validate();
    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      scrollToError(newErrors);
      return;
    }
    setErrors({});
    setSubmitSuccess(true);
    onSubmit?.(formData);
  };

  if (submitSuccess) {
    return (
      <div className="w-full max-w-4xl mx-auto p-6">
        <div className="bg-white rounded-xl shadow-lg p-8 text-center">
          <div className="w-16 h-16 bg-teal-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <svg className="w-8 h-8 text-teal-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
            </svg>
          </div>
          <h2 className="text-xl font-bold text-gray-900 mb-2">Application Submitted!</h2>
          <p className="text-gray-600">Your account is under review. You will be notified after approval.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full max-w-4xl mx-auto p-4 md:p-6" ref={formRef}>
      <form onSubmit={handleSubmit} className="space-y-6">
        
        {/* Section 1: Basic Info */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-5 md:p-6">
          <h3 className="text-lg font-bold text-gray-900 mb-4 pb-2 border-b border-gray-200">1. Basic Information</h3>
          
          <div className="grid md:grid-cols-2 gap-4">
            {/* Full Name */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Full Name *</label>
              <input
                type="text"
                name="name"
                value={formData.name}
                onChange={handleChange}
                placeholder="Dr. Full Name"
                className={`w-full px-3 py-2 border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#00bcc1] ${errors.name ? 'border-red-500' : 'border-gray-300'}`}
              />
              {errors.name && <p className="text-red-500 text-xs mt-1">{errors.name}</p>}
            </div>

            {/* Mobile Number with Send OTP Button */}
            <div className="md:col-span-2">
              <label className="block text-sm font-medium text-gray-700 mb-1">Mobile Number *</label>
              <div className="flex gap-2 flex-wrap sm:flex-nowrap">
                <span className="flex items-center px-3 border border-gray-300 rounded-lg bg-gray-50 text-sm shrink-0">+91</span>
                <input
                  type="tel"
                  name="phone"
                  value={formData.phone}
                  onChange={handleChange}
                  placeholder="9876543210"
                  maxLength="10"
                  className={`flex-1 min-w-[120px] px-3 py-2 border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#00b8a7] ${errors.phone ? 'border-red-500' : 'border-gray-300'}`}
                />
                <button
                  type="button"
                  onClick={handleSendOtp}
                  disabled={sendingOtp || resendTimer > 0 || formData.phone.length < 10}
                  className="shrink-0 px-4 py-2 bg-[#00b8a7] text-white rounded-lg text-sm font-medium disabled:opacity-50 hover:bg-[#00897b] transition-colors"
                >
                  {sendingOtp ? 'Sending...' : resendTimer > 0 ? `${resendTimer}s` : otpSent ? 'Resend' : 'Send OTP'}
                </button>
              </div>
              {errors.phone && <p className="text-red-500 text-xs mt-1">{errors.phone}</p>}
            </div>

            {/* OTP Verification */}
            <div className="md:col-span-2">
              <label className="block text-sm font-medium text-gray-700 mb-1">OTP Verification *</label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={otp}
                  onChange={e => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  placeholder="6-digit OTP"
                  maxLength="6"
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
              {otpVerified && <p className="text-xs text-green-600 mt-1">Mobile number verified successfully</p>}
              {errors.otp && <p className="text-red-500 text-xs mt-1">{errors.otp}</p>}
            </div>

            {/* Email */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Email *</label>
              <input
                type="email"
                name="email"
                value={formData.email}
                onChange={handleChange}
                placeholder="doctor@email.com"
                className={`w-full px-3 py-2 border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#00bcc1] ${errors.email ? 'border-red-500' : 'border-gray-300'}`}
              />
              {errors.email && <p className="text-red-500 text-xs mt-1">{errors.email}</p>}
            </div>

            {/* Password */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Password *</label>
              <input
                type="password"
                name="password"
                value={formData.password}
                onChange={handleChange}
                placeholder="Min 6 characters"
                className={`w-full px-3 py-2 border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#00bcc1] ${errors.password ? 'border-red-500' : 'border-gray-300'}`}
              />
              {errors.password && <p className="text-red-500 text-xs mt-1">{errors.password}</p>}
            </div>

            {/* Confirm Password */}
            <div className="md:col-span-2">
              <label className="block text-sm font-medium text-gray-700 mb-1">Confirm Password *</label>
              <input
                type="password"
                name="confirmPassword"
                value={formData.confirmPassword}
                onChange={handleChange}
                placeholder="Repeat password"
                className={`w-full md:w-1/2 px-3 py-2 border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#00bcc1] ${errors.confirmPassword ? 'border-red-500' : 'border-gray-300'}`}
              />
              {errors.confirmPassword && <p className="text-red-500 text-xs mt-1">{errors.confirmPassword}</p>}
            </div>
          </div>
        </div>

        {/* Section 2: Professional Info */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-5 md:p-6">
          <h3 className="text-lg font-bold text-gray-900 mb-4 pb-2 border-b border-gray-200">2. Professional Information</h3>
          
          <div className="grid md:grid-cols-2 gap-4">
            {/* Qualification */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Qualification *</label>
              <input
                type="text"
                name="qualification"
                value={formData.qualification}
                onChange={handleChange}
                placeholder="e.g., MBBS, MD"
                className={`w-full px-3 py-2 border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#00bcc1] ${errors.qualification ? 'border-red-500' : 'border-gray-300'}`}
              />
              {errors.qualification && <p className="text-red-500 text-xs mt-1">{errors.qualification}</p>}
            </div>

            {/* Specialization */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Specialization *</label>
              <select
                name="specialization"
                value={formData.specialization}
                onChange={handleChange}
                className={`w-full px-3 py-2 border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#00bcc1] ${errors.specialization ? 'border-red-500' : 'border-gray-300'}`}
              >
                <option value="">Select specialization</option>
                {SPECIALIZATIONS.map(spec => <option key={spec} value={spec}>{spec}</option>)}
              </select>
              {errors.specialization && <p className="text-red-500 text-xs mt-1">{errors.specialization}</p>}
            </div>

            {/* Experience */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Years of Experience *</label>
              <input
                type="number"
                name="experience"
                value={formData.experience}
                onChange={handleChange}
                placeholder="e.g., 10"
                min="0"
                max="70"
                className={`w-full px-3 py-2 border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#00bcc1] ${errors.experience ? 'border-red-500' : 'border-gray-300'}`}
              />
              {errors.experience && <p className="text-red-500 text-xs mt-1">{errors.experience}</p>}
            </div>

            {/* Registration Number */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Medical Registration Number *</label>
              <input
                type="text"
                name="regNumber"
                value={formData.regNumber}
                onChange={handleChange}
                placeholder="e.g., MCI-12345"
                className={`w-full px-3 py-2 border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#00bcc1] ${errors.regNumber ? 'border-red-500' : 'border-gray-300'}`}
              />
              {errors.regNumber && <p className="text-red-500 text-xs mt-1">{errors.regNumber}</p>}
            </div>
          </div>
        </div>

        {/* Section 3: Work Details */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-5 md:p-6">
          <h3 className="text-lg font-bold text-gray-900 mb-4 pb-2 border-b border-gray-200">3. Work Details</h3>
          
          <div className="grid md:grid-cols-2 gap-4">
            {/* Hospital */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Current Hospital / Organization *</label>
              <input
                type="text"
                name="hospital"
                value={formData.hospital}
                onChange={handleChange}
                placeholder="Hospital or Clinic Name"
                className={`w-full px-3 py-2 border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#00bcc1] ${errors.hospital ? 'border-red-500' : 'border-gray-300'}`}
              />
              {errors.hospital && <p className="text-red-500 text-xs mt-1">{errors.hospital}</p>}
            </div>

            {/* City */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">City *</label>
              <input
                type="text"
                name="city"
                value={formData.city}
                onChange={handleChange}
                placeholder="City Name"
                className={`w-full px-3 py-2 border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#00bcc1] ${errors.city ? 'border-red-500' : 'border-gray-300'}`}
              />
              {errors.city && <p className="text-red-500 text-xs mt-1">{errors.city}</p>}
            </div>
          </div>

          {/* Languages */}
          <div className="mt-4">
            <label className="block text-sm font-medium text-gray-700 mb-2">Languages Known *</label>
            <div className="flex flex-wrap gap-2">
              {LANGUAGES.map(lang => (
                <button
                  key={lang}
                  type="button"
                  onClick={() => handleLanguageToggle(lang)}
                  className={`px-3 py-1.5 rounded-full text-sm border transition-colors ${
                    formData.languages.includes(lang)
                      ? 'bg-[#00bcc1] text-white border-[#00bcc1]'
                      : 'bg-white text-gray-700 border-gray-300 hover:border-[#00bcc1]'
                  }`}
                >
                  {lang}
                </button>
              ))}
            </div>
            {errors.languages && <p className="text-red-500 text-xs mt-1">{errors.languages}</p>}
          </div>
        </div>

        {/* Section 4: Consultation Setup */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-5 md:p-6">
          <h3 className="text-lg font-bold text-gray-900 mb-4 pb-2 border-b border-gray-200">4. Consultation Setup</h3>
          
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            {[
              { key: 'videoConsult', label: 'Video Consult' },
              { key: 'audioConsult', label: 'Audio Consult' },
              { key: 'chatConsult', label: 'Chat Consult' },
              { key: 'messageConsult', label: 'Message' },
            ].map(({ key, label }) => (
              <label key={key} className="flex items-center gap-2 p-3 border border-gray-200 rounded-lg cursor-pointer hover:border-[#00bcc1]">
                <input
                  type="checkbox"
                  name={key}
                  checked={formData[key]}
                  onChange={handleChange}
                  className="w-4 h-4 text-[#00bcc1] rounded focus:ring-[#00bcc1]"
                />
                <span className="text-sm text-gray-700">{label}</span>
              </label>
            ))}
          </div>
          {errors.consultation && <p className="text-red-500 text-xs mt-2">{errors.consultation}</p>}
        </div>

        {/* Section 5: Pricing */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-5 md:p-6">
          <h3 className="text-lg font-bold text-gray-900 mb-4 pb-2 border-b border-gray-200">5. Consultation Fees (in INR)</h3>
          
          <div className="grid md:grid-cols-2 gap-4">
            {/* Video Fee */}
            <div>
              <label className={`block text-sm font-medium mb-1 ${formData.videoConsult ? 'text-gray-700' : 'text-gray-400'}`}>
                Video Consultation Fee
              </label>
              <input
                type="number"
                name="videoFee"
                value={formData.videoFee}
                onChange={handleChange}
                placeholder="e.g., 500"
                disabled={!formData.videoConsult}
                className={`w-full px-3 py-2 border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#00bcc1] ${
                  !formData.videoConsult ? 'bg-gray-100 cursor-not-allowed' : 'bg-white border-gray-300'
                } ${errors.videoFee ? 'border-red-500' : ''}`}
              />
              {errors.videoFee && <p className="text-red-500 text-xs mt-1">{errors.videoFee}</p>}
            </div>

            {/* Audio Fee */}
            <div>
              <label className={`block text-sm font-medium mb-1 ${formData.audioConsult ? 'text-gray-700' : 'text-gray-400'}`}>
                Audio Consultation Fee
              </label>
              <input
                type="number"
                name="audioFee"
                value={formData.audioFee}
                onChange={handleChange}
                placeholder="e.g., 300"
                disabled={!formData.audioConsult}
                className={`w-full px-3 py-2 border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#00bcc1] ${
                  !formData.audioConsult ? 'bg-gray-100 cursor-not-allowed' : 'bg-white border-gray-300'
                } ${errors.audioFee ? 'border-red-500' : ''}`}
              />
              {errors.audioFee && <p className="text-red-500 text-xs mt-1">{errors.audioFee}</p>}
            </div>

            {/* Chat Fee */}
            <div>
              <label className={`block text-sm font-medium mb-1 ${formData.chatConsult ? 'text-gray-700' : 'text-gray-400'}`}>
                Chat Consultation Fee
              </label>
              <input
                type="number"
                name="chatFee"
                value={formData.chatFee}
                onChange={handleChange}
                placeholder="e.g., 200"
                disabled={!formData.chatConsult}
                className={`w-full px-3 py-2 border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#00bcc1] ${
                  !formData.chatConsult ? 'bg-gray-100 cursor-not-allowed' : 'bg-white border-gray-300'
                } ${errors.chatFee ? 'border-red-500' : ''}`}
              />
              {errors.chatFee && <p className="text-red-500 text-xs mt-1">{errors.chatFee}</p>}
            </div>

            {/* Message Fee */}
            <div>
              <label className={`block text-sm font-medium mb-1 ${formData.messageConsult ? 'text-gray-700' : 'text-gray-400'}`}>
                Message Fee
              </label>
              <input
                type="number"
                name="messageFee"
                value={formData.messageFee}
                onChange={handleChange}
                placeholder="e.g., 100"
                disabled={!formData.messageConsult}
                className={`w-full px-3 py-2 border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#00bcc1] ${
                  !formData.messageConsult ? 'bg-gray-100 cursor-not-allowed' : 'bg-white border-gray-300'
                } ${errors.messageFee ? 'border-red-500' : ''}`}
              />
              {errors.messageFee && <p className="text-red-500 text-xs mt-1">{errors.messageFee}</p>}
            </div>
          </div>
        </div>

        {/* Section 6: Availability */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-5 md:p-6">
          <h3 className="text-lg font-bold text-gray-900 mb-4 pb-2 border-b border-gray-200">6. Availability Schedule</h3>
          
          {/* Days */}
          <div className="mb-4">
            <label className="block text-sm font-medium text-gray-700 mb-2">Available Days *</label>
            <div className="flex flex-wrap gap-2">
              {DAYS.map(day => (
                <button
                  key={day}
                  type="button"
                  onClick={() => handleDayToggle(day)}
                  className={`px-3 py-1.5 rounded-lg text-sm border transition-colors ${
                    formData.availableDays.includes(day)
                      ? 'bg-[#00bcc1] text-white border-[#00bcc1]'
                      : 'bg-white text-gray-700 border-gray-300 hover:border-[#00bcc1]'
                  }`}
                >
                  {day.slice(0, 3)}
                </button>
              ))}
            </div>
            {errors.availableDays && <p className="text-red-500 text-xs mt-1">{errors.availableDays}</p>}
          </div>

          {/* Time & Duration */}
          <div className="grid md:grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Start Time</label>
              <input
                type="time"
                name="startTime"
                value={formData.startTime}
                onChange={handleChange}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#00bcc1]"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">End Time</label>
              <input
                type="time"
                name="endTime"
                value={formData.endTime}
                onChange={handleChange}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#00bcc1]"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Slot Duration</label>
              <select
                name="slotDuration"
                value={formData.slotDuration}
                onChange={handleChange}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#00bcc1]"
              >
                <option value="15">15 minutes</option>
                <option value="30">30 minutes</option>
                <option value="45">45 minutes</option>
                <option value="60">60 minutes</option>
              </select>
            </div>
          </div>
        </div>

        {/* Section 7: Documents Upload */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-5 md:p-6">
          <h3 className="text-lg font-bold text-gray-900 mb-4 pb-2 border-b border-gray-200">7. Document Upload</h3>
          
          <div className="grid md:grid-cols-3 gap-4">
            {/* Degree Certificate */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Degree Certificate *</label>
              <div className={`border-2 border-dashed rounded-lg p-4 text-center ${errors.degreeCert ? 'border-red-500 bg-red-50' : 'border-gray-300 hover:border-[#00bcc1]'}`}>
                <input type="file" name="degreeCert" onChange={handleFileChange} accept=".pdf,.jpg,.jpeg,.png" className="hidden" id="degreeCert" />
                <label htmlFor="degreeCert" className="cursor-pointer block">
                  <svg className="w-8 h-8 mx-auto mb-2 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
                  </svg>
                  <p className="text-xs text-gray-600">Click to upload</p>
                </label>
              </div>
              {formData.degreeCert && <p className="text-green-600 text-xs mt-1">✓ {formData.degreeCert.name}</p>}
              {errors.degreeCert && <p className="text-red-500 text-xs mt-1">{errors.degreeCert}</p>}
            </div>

            {/* Registration Proof */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Registration Proof *</label>
              <div className={`border-2 border-dashed rounded-lg p-4 text-center ${errors.regProof ? 'border-red-500 bg-red-50' : 'border-gray-300 hover:border-[#00bcc1]'}`}>
                <input type="file" name="regProof" onChange={handleFileChange} accept=".pdf,.jpg,.jpeg,.png" className="hidden" id="regProof" />
                <label htmlFor="regProof" className="cursor-pointer block">
                  <svg className="w-8 h-8 mx-auto mb-2 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
                  </svg>
                  <p className="text-xs text-gray-600">Click to upload</p>
                </label>
              </div>
              {formData.regProof && <p className="text-green-600 text-xs mt-1">✓ {formData.regProof.name}</p>}
              {errors.regProof && <p className="text-red-500 text-xs mt-1">{errors.regProof}</p>}
            </div>

            {/* ID Proof */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Government ID Proof *</label>
              <div className={`border-2 border-dashed rounded-lg p-4 text-center ${errors.idProof ? 'border-red-500 bg-red-50' : 'border-gray-300 hover:border-[#00bcc1]'}`}>
                <input type="file" name="idProof" onChange={handleFileChange} accept=".pdf,.jpg,.jpeg,.png" className="hidden" id="idProof" />
                <label htmlFor="idProof" className="cursor-pointer block">
                  <svg className="w-8 h-8 mx-auto mb-2 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
                  </svg>
                  <p className="text-xs text-gray-600">Click to upload</p>
                </label>
              </div>
              {formData.idProof && <p className="text-green-600 text-xs mt-1">✓ {formData.idProof.name}</p>}
              {errors.idProof && <p className="text-red-500 text-xs mt-1">{errors.idProof}</p>}
            </div>
          </div>
        </div>

        {/* Section 8: Bio + Consent */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-5 md:p-6">
          <h3 className="text-lg font-bold text-gray-900 mb-4 pb-2 border-b border-gray-200">8. Bio & Consent</h3>
          
          {/* Bio */}
          <div className="mb-4">
            <label className="block text-sm font-medium text-gray-700 mb-1">Short Bio</label>
            <textarea
              name="bio"
              value={formData.bio}
              onChange={handleChange}
              placeholder="Tell patients about your experience, expertise, and approach to treatment..."
              rows="4"
              className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#00bcc1] resize-none"
            />
          </div>

          {/* Consent Checkboxes */}
          <div className="space-y-3">
            <label className="flex items-start gap-3 cursor-pointer">
              <input
                type="checkbox"
                name="agreeTerms"
                checked={formData.agreeTerms}
                onChange={handleChange}
                className="w-4 h-4 mt-0.5 text-[#00bcc1] rounded focus:ring-[#00bcc1]"
              />
              <span className="text-sm text-gray-700">
                I agree to the <span className="text-[#00bcc1] font-medium">Terms & Conditions</span> and <span className="text-[#00bcc1] font-medium">Privacy Policy</span> *
              </span>
            </label>
            {errors.agreeTerms && <p className="text-red-500 text-xs ml-7">{errors.agreeTerms}</p>}

            <label className="flex items-start gap-3 cursor-pointer">
              <input
                type="checkbox"
                name="infoCorrect"
                checked={formData.infoCorrect}
                onChange={handleChange}
                className="w-4 h-4 mt-0.5 text-[#00bcc1] rounded focus:ring-[#00bcc1]"
              />
              <span className="text-sm text-gray-700">
                I confirm that all the information provided is accurate and complete. I understand that providing false information may result in account suspension. *
              </span>
            </label>
            {errors.infoCorrect && <p className="text-red-500 text-xs ml-7">{errors.infoCorrect}</p>}
          </div>
        </div>

        {/* Submit Button */}
        <button
          type="submit"
          disabled={loading}
          className="w-full bg-[#00b8a7] hover:bg-[#00897b] disabled:opacity-50 text-white font-semibold py-3 rounded-lg text-base transition-colors"
        >
          {loading ? 'Creating Account...' : 'Create Account'}
        </button>
      </form>
    </div>
  );
}

