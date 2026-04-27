import React, { useState, useEffect, useRef } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Clock, MapPin, Star, Users, CheckCircle, Mic, MicOff, Video, VideoOff, Phone, Settings, MessageSquare, Send, ChevronRight, ChevronLeft, Upload, FileText } from 'lucide-react';
import { colorMap } from '../utils/constants/mockDoctors';
import { openRazorpay } from '../utils/razorpay';
import { useConsultationStep } from '../components/layout/ConsultationLayout';
import { useAuth } from '../context/AuthContext';
import BackButton from '../components/common/BackButton';
import Footer from '../components/layout/Footer';
import ConsultationTimingSelector from '../components/common/ConsultationTimingSelector';
import ConsultationRatingAction from '../components/common/ConsultationRatingAction';
import { useConsultationRatings } from '../context/ConsultationRatingContext';
import { buildLatestAppointmentData, saveLatestAppointment } from '../utils/latestAppointment';
import { buildConsultationRequestPayload } from '../utils/consultationTiming';

const DOCTORS = [
  {
    id: 1,
    name: 'Dr. Arjun Sharma',
    initials: 'AS',
    specialty: "Men's Health & Urology",
    experience: 14,
    rating: 4.9,
    reviews: 2341,
    available: true,
    waitTime: '< 5 min',
    color: 'blue',
    price: 799,
    image: 'https://images.unsplash.com/photo-1612349317150-e413f6a5b16d?w=400&q=80',
    tags: ['Erectile Dysfunction', 'Sexual Health']
  },
  {
    id: 2,
    name: 'Dr. Ravi Mehta',
    initials: 'RM',
    specialty: 'Andrology & Sexual Medicine',
    experience: 10,
    rating: 4.8,
    reviews: 1874,
    available: true,
    waitTime: '~10 min',
    color: 'emerald',
    price: 849,
    image: 'https://images.unsplash.com/photo-1559839734-2b71ea197ec2?w=400&q=80',
    tags: ['Premature Ejaculation', 'Male Infertility']
  },
  {
    id: 3,
    name: 'Dr. Suresh Nair',
    initials: 'SN',
    specialty: 'Sexual Health & Psychiatry',
    experience: 8,
    rating: 4.7,
    reviews: 1102,
    available: false,
    waitTime: 'Today 5:00 PM',
    color: 'purple',
    price: 899,
    image: 'https://images.unsplash.com/photo-1537368910025-700350fe46c7?w=400&q=80',
    tags: ['Performance Anxiety', 'Stress']
  },
  {
    id: 4,
    name: 'Dr. Pradeep Gupta',
    initials: 'PG',
    specialty: "Urology & Men's Reconstructive Surgery",
    experience: 18,
    rating: 4.9,
    reviews: 3210,
    available: true,
    waitTime: '< 5 min',
    color: 'orange',
    price: 999,
    image: 'https://images.unsplash.com/photo-1622253692010-333f2da6031d?w=400&q=80',
    tags: ['Penile Disorders', 'Prostate']
  },
];

// ============================================================================
// MOCK API - Auto Assign Doctor
// ============================================================================
const autoAssignDoctor = async (intakeData) => {
  // Simulate API delay
  await new Promise(resolve => setTimeout(resolve, 1500));
  
  // Return a random available doctor
  const availableDoctors = DOCTORS.filter(d => d.available);
  const doctor = availableDoctors[Math.floor(Math.random() * availableDoctors.length)];
  
  console.log('Assigned doctor:', doctor);
  return doctor;
};

// ============================================================================
// PROGRESS INDICATOR (Copied from Video.jsx)
// ============================================================================
function ProgressIndicator({ currentStep }) {
  const steps = [
    { num: 1, label: 'Intake' },
    { num: 2, label: 'Payment' },
    { num: 3, label: 'Consult' }
  ];

  return (
    <div className="bg-white border-b border-gray-200 z-40 shadow-sm">
      <div className="max-w-4xl mx-auto px-3 sm:px-4 py-3 sm:py-4">
        <div className="flex items-center justify-between">
          {steps.map((step, idx) => (
            <React.Fragment key={step.num}>
              <div className="flex items-center gap-2 sm:gap-3">
                <div
                  className={`w-8 h-8 sm:w-10 sm:h-10 rounded-full flex items-center justify-center font-bold text-xs sm:text-sm transition-all ${
                    currentStep === step.num
                      ? 'bg-[#00b8a7] text-white ring-2 sm:ring-4 ring-[#00b8a7]/20'
                      : currentStep > step.num
                      ? 'bg-green-500 text-white'
                      : 'bg-gray-200 text-gray-500'
                  }`}
                >
                  {currentStep > step.num ? '✓' : step.num}
                </div>
                <div className="hidden sm:block">
                  <p className={`text-sm font-semibold ${currentStep === step.num ? 'text-[#00b8a7]' : 'text-gray-600'}`}>
                    Step {step.num}
                  </p>
                  <p className="text-xs text-gray-500">{step.label}</p>
                </div>
                <div className="block sm:hidden">
                  <p className={`text-xs font-semibold ${currentStep === step.num ? 'text-[#00b8a7]' : 'text-gray-600'}`}>
                    {step.label}
                  </p>
                </div>
              </div>
              {idx < steps.length - 1 && (
                <div
                  className={`flex-1 h-0.5 sm:h-1 mx-2 sm:mx-4 rounded-full transition-all ${
                    currentStep > step.num ? 'bg-green-500' : 'bg-gray-200'
                  }`}
                />
              )}
            </React.Fragment>
          ))}
        </div>
      </div>
    </div>
  );
}

// ============================================================================
// STEP 1: INTAKE FORM (Copied from Video.jsx)
// ============================================================================
function Step1_IntakeAuth({ onComplete, initialData, onRequireAuth }) {
  const { isAuthenticated, user } = useAuth();

  // Consultation mode: 'instant' or 'scheduled'
  const [consultationMode, setConsultationMode] = useState(initialData?.consultationType || 'instant');
  const [selectedDate, setSelectedDate] = useState(initialData?.scheduleDate || '');
  const [selectedTime, setSelectedTime] = useState(initialData?.scheduleTime || '');

  // Intake form state
  const [intakeData, setIntakeData] = useState({
    phoneNumber: initialData?.phoneNumber || user?.phone || '',
    fullName: initialData?.fullName || user?.name || '',
    email: initialData?.email || user?.email || '',
    age: initialData?.age || '',
    dob: initialData?.dob || '',
    gender: initialData?.gender || 'Male',
    concernCategory: initialData?.concernCategory || '',
    issueTitle: initialData?.issueTitle || '',
    description: initialData?.description || '',
    duration: initialData?.duration || '',
    severity: initialData?.severity || 'Medium',
    medications: initialData?.medications || '',
    previousDiagnosis: initialData?.previousDiagnosis || '',
    allergies: initialData?.allergies || '',
    language: initialData?.language || 'English',
    useAlias: initialData?.useAlias || false,
    aliasName: initialData?.aliasName || '',
    files: initialData?.files || []
  });

  const [errors, setErrors] = useState({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  const concernCategories = [
    'Sexual Health (ED, PE, Low Libido)',
    'Hair Loss & Skin Issues',
    'Mental Wellness & Stress',
    'Fitness & Nutrition',
    'General Health Check',
    'Other'
  ];

  const languages = ['English', 'Hindi', 'Tamil', 'Telugu', 'Marathi', 'Gujarati', 'Bengali', 'Kannada', 'Malayalam', 'Punjabi'];

  const durations = ['Less than 1 week', '1-2 weeks', '2-4 weeks', '1-3 months', 'More than 3 months'];

  // Handle file upload
  const handleFileUpload = (e) => {
    const newFiles = Array.from(e.target.files);
    setIntakeData(prev => ({ ...prev, files: [...prev.files, ...newFiles] }));
  };

  const removeFile = (index) => {
    setIntakeData(prev => ({ ...prev, files: prev.files.filter((_, i) => i !== index) }));
  };

  const handleConsultationModeChange = (nextMode) => {
    setConsultationMode(nextMode);

    if (nextMode === 'instant') {
      setSelectedDate('');
      setSelectedTime('');
    }

    setErrors(prev => ({
      ...prev,
      scheduleDate: '',
      scheduleTime: '',
    }));
  };

  // Validate and submit
  const handleSubmit = async () => {
    // Check authentication first
    if (!isAuthenticated) {
      onRequireAuth?.();
      return;
    }

    const newErrors = {};
    if (!intakeData.phoneNumber || intakeData.phoneNumber.length !== 10) newErrors.phoneNumber = 'Valid 10-digit phone required';
    if (!intakeData.concernCategory) newErrors.concernCategory = 'Please select a concern category';
    if (!intakeData.description || intakeData.description.length < 20) newErrors.description = 'Please describe your concern (min 20 characters)';
    if (!intakeData.age) newErrors.age = 'Age is required';
    if (!intakeData.gender) newErrors.gender = 'Please select gender';
    if (!intakeData.language) newErrors.language = 'Please select a language';
    if (consultationMode === 'scheduled' && !selectedDate) newErrors.scheduleDate = 'Please select a consultation date';
    if (consultationMode === 'scheduled' && !selectedTime) newErrors.scheduleTime = 'Please select a time slot';

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }

    setIsSubmitting(true);

    try {
      const requestPayload = buildConsultationRequestPayload({
        consultationType: consultationMode,
        phone: intakeData.phoneNumber,
        email: intakeData.email,
        date: selectedDate,
        time: selectedTime,
      });
      const submissionIntakeData = {
        ...intakeData,
        consultationType: requestPayload.type,
        scheduleDate: requestPayload.date || '',
        scheduleTime: requestPayload.time || '',
      };

      // Call auto_assign_doctor API
      const doctor = await autoAssignDoctor(submissionIntakeData);

      if (doctor) {
        const appointmentData = await buildLatestAppointmentData(submissionIntakeData, 'Chat');
        saveLatestAppointment(appointmentData);
        onComplete({
          type: requestPayload.type,
          intakeData: submissionIntakeData,
          requestPayload,
          assignedDoctor: doctor,
          schedule: requestPayload.type === 'scheduled'
            ? { date: requestPayload.date, time: requestPayload.time }
            : null,
        });
      } else {
        setErrors({ submit: 'Unable to assign a doctor. Please try again.' });
      }
    } catch (error) {
      console.error('Error assigning doctor:', error);
      setErrors({ submit: 'Something went wrong. Please try again.' });
    } finally {
      setIsSubmitting(false);
    }
  };
  return (
    <div className="max-w-3xl mx-auto px-3 sm:px-4 py-4 sm:py-6">
      {/* Intake Form */}
      <div className="bg-white rounded-2xl shadow-lg p-4 sm:p-6 border border-gray-200">
        <div className="flex items-center gap-3 mb-4 sm:mb-6">
          <div className="w-8 h-8 sm:w-10 sm:h-10 bg-[#00b8a7]/10 rounded-full flex items-center justify-center flex-shrink-0">
            <FileText className="w-4 h-4 sm:w-5 sm:h-5 text-[#00b8a7]" />
          </div>
          <div>
            <h3 className="text-lg sm:text-xl font-bold text-gray-900">Consultation Intake</h3>
            <p className="text-xs sm:text-sm text-gray-600">Help us understand your concern better</p>
          </div>
        </div>

        <div className="space-y-4 sm:space-y-5">
          <ConsultationTimingSelector
            value={consultationMode}
            onChange={handleConsultationModeChange}
            selectedDate={selectedDate}
            onDateChange={(value) => {
              setSelectedDate(value);
              setErrors(prev => ({ ...prev, scheduleDate: '' }));
            }}
            selectedTime={selectedTime}
            onTimeChange={(value) => {
              setSelectedTime(value);
              setErrors(prev => ({ ...prev, scheduleTime: '' }));
            }}
            errors={errors}
          />
          {/* Contact Info */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 sm:gap-4">
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">Phone Number *</label>
              <input
                type="tel"
                value={intakeData.phoneNumber}
                onChange={(e) => {
                  setIntakeData({ ...intakeData, phoneNumber: e.target.value.replace(/\D/g, '').slice(0, 10) });
                  setErrors({ ...errors, phoneNumber: '' });
                }}
                placeholder="10-digit mobile number"
                maxLength={10}
                className={`w-full px-3 sm:px-4 py-2.5 sm:py-3 border rounded-xl focus:outline-none focus:ring-2 focus:ring-[#00b8a7] text-sm sm:text-base ${errors.phoneNumber ? 'border-red-500' : 'border-gray-300'}`}
              />
              {errors.phoneNumber && <p className="text-red-500 text-xs mt-1">{errors.phoneNumber}</p>}
            </div>
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">Email</label>
              <input
                type="email"
                value={intakeData.email}
                onChange={(e) => setIntakeData({ ...intakeData, email: e.target.value })}
                placeholder="your@email.com"
                className="w-full px-3 sm:px-4 py-2.5 sm:py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#00b8a7] text-sm sm:text-base"
              />
            </div>
          </div>

          {/* Basic Info */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-3 sm:gap-4">
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">Full Name</label>
              <input
                type="text"
                value={intakeData.fullName}
                onChange={(e) => setIntakeData({ ...intakeData, fullName: e.target.value })}
                placeholder="Your name (optional)"
                className="w-full px-3 sm:px-4 py-2.5 sm:py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#00b8a7] text-sm sm:text-base"
              />
            </div>
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">Age *</label>
              <input
                type="number"
                value={intakeData.age}
                onChange={(e) => {
                  setIntakeData({ ...intakeData, age: e.target.value });
                  setErrors({ ...errors, age: '' });
                }}
                placeholder="Your age"
                className={`w-full px-3 sm:px-4 py-2.5 sm:py-3 border rounded-xl focus:outline-none focus:ring-2 focus:ring-[#00b8a7] text-sm sm:text-base ${errors.age ? 'border-red-500' : 'border-gray-300'}`}
              />
              {errors.age && <p className="text-red-500 text-xs mt-1">{errors.age}</p>}
            </div>
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">DOB</label>
              <input
                type="date"
                value={intakeData.dob}
                onChange={(e) => setIntakeData({ ...intakeData, dob: e.target.value })}
                className="w-full px-3 sm:px-4 py-2.5 sm:py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#00b8a7] text-sm sm:text-base"
              />
            </div>
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">Gender *</label>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setIntakeData({ ...intakeData, gender: 'Male' });
                    setErrors({ ...errors, gender: '' });
                  }}
                  className={`flex-1 px-3 sm:px-4 py-2.5 sm:py-3 border rounded-xl text-sm sm:text-base font-medium transition-all ${
                    intakeData.gender === 'Male'
                      ? 'bg-[#00b8a7] text-white border-[#00b8a7]'
                      : errors.gender ? 'bg-white text-gray-700 border-red-500' : 'bg-white text-gray-700 border-gray-300 hover:border-[#00b8a7]/50'
                  }`}
                >
                  Male
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setIntakeData({ ...intakeData, gender: 'Other' });
                    setErrors({ ...errors, gender: '' });
                  }}
                  className={`flex-1 px-3 sm:px-4 py-2.5 sm:py-3 border rounded-xl text-sm sm:text-base font-medium transition-all ${
                    intakeData.gender === 'Other'
                      ? 'bg-[#00b8a7] text-white border-[#00b8a7]'
                      : errors.gender ? 'bg-white text-gray-700 border-red-500' : 'bg-white text-gray-700 border-gray-300 hover:border-[#00b8a7]/50'
                  }`}
                >
                  Other
                </button>
              </div>
              {errors.gender && <p className="text-red-500 text-xs mt-1">{errors.gender}</p>}
            </div>
          </div>

          {/* Concern Category */}
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-3">Primary Concern *</label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {concernCategories.map((category) => (
                <button
                  key={category}
                  onClick={() => {
                    setIntakeData({ ...intakeData, concernCategory: category });
                    setErrors({ ...errors, concernCategory: '' });
                  }}
                  className={`p-3 rounded-xl border-2 text-left transition-all ${
                    intakeData.concernCategory === category
                      ? 'border-[#00b8a7] bg-[#00b8a7]/10 text-[#00b8a7]'
                      : 'border-gray-200 hover:border-[#00b8a7]/50'
                  }`}
                >
                  {intakeData.concernCategory === category && '✓ '}{category}
                </button>
              ))}
            </div>
            {errors.concernCategory && <p className="text-red-500 text-xs mt-2">{errors.concernCategory}</p>}
          </div>

          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">Issue Title</label>
            <input
              type="text"
              value={intakeData.issueTitle}
              onChange={(e) => setIntakeData({ ...intakeData, issueTitle: e.target.value })}
              placeholder="Short title for your concern"
              className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#00b8a7]"
            />
          </div>

          {/* Description */}
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">Describe Your Concern *</label>
            <textarea
              value={intakeData.description}
              onChange={(e) => {
                setIntakeData({ ...intakeData, description: e.target.value });
                setErrors({ ...errors, description: '' });
              }}
              placeholder="Please describe your symptoms, when they started, and any triggers you've noticed..."
              rows={4}
              className={`w-full px-4 py-3 border rounded-xl focus:outline-none focus:ring-2 focus:ring-[#00b8a7] resize-none ${errors.description ? 'border-red-500' : 'border-gray-300'}`}
            />
            {errors.description && <p className="text-red-500 text-xs mt-1">{errors.description}</p>}
            <p className="text-xs text-gray-500 mt-1">{intakeData.description.length}/500 characters</p>
          </div>

          {/* Duration */}
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-3">How long have you had this concern?</label>
            <div className="flex flex-wrap gap-2">
              {durations.map((duration) => (
                <button
                  key={duration}
                  onClick={() => setIntakeData({ ...intakeData, duration })}
                  className={`px-4 py-2 rounded-full border-2 text-sm font-medium transition-all ${
                    intakeData.duration === duration
                      ? 'border-[#00b8a7] bg-[#00b8a7] text-white'
                      : 'border-gray-200 hover:border-[#00b8a7]/50'
                  }`}
                >
                  {duration}
                </button>
              ))}
            </div>
          </div>

          {/* Medications & Allergies */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">Current Medications</label>
              <textarea
                value={intakeData.medications}
                onChange={(e) => setIntakeData({ ...intakeData, medications: e.target.value })}
                placeholder="List any medicines you're taking..."
                rows={3}
                className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#00b8a7] resize-none"
              />
            </div>
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">Known Allergies</label>
              <textarea
                value={intakeData.allergies}
                onChange={(e) => setIntakeData({ ...intakeData, allergies: e.target.value })}
                placeholder="Any medication or food allergies..."
                rows={3}
                className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#00b8a7] resize-none"
              />
            </div>
          </div>

          {/* Previous Diagnosis */}
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">Previous Diagnosis (if any)</label>
            <input
              type="text"
              value={intakeData.previousDiagnosis}
              onChange={(e) => setIntakeData({ ...intakeData, previousDiagnosis: e.target.value })}
              placeholder="Any previous medical conditions or diagnoses related to this concern..."
              className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#00b8a7]"
            />
          </div>

          {/* File Upload - Simplified */}
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">Upload Files (Optional)</label>
            <div className="flex items-center gap-2">
              <label className="flex items-center gap-2 px-4 py-2 bg-gray-100 hover:bg-gray-200 rounded-lg cursor-pointer transition-colors">
                <Upload className="w-4 h-4 text-gray-600" />
                <span className="text-sm text-gray-700">{intakeData.files.length > 0 ? `${intakeData.files.length} file(s)` : 'Choose Files'}</span>
                <input type="file" multiple onChange={handleFileUpload} className="hidden" accept=".jpg,.jpeg,.png,.pdf,.doc,.docx" />
              </label>
              {intakeData.files.length > 0 && (
                <button onClick={() => setIntakeData(prev => ({ ...prev, files: [] }))} className="text-red-500 hover:text-red-700 text-sm">
                  Clear all
                </button>
              )}
            </div>
            {intakeData.files.length > 0 && (
              <div className="mt-2 flex flex-wrap gap-2">
                {intakeData.files.map((file, idx) => (
                  <span key={idx} className="text-xs bg-gray-100 text-gray-600 px-2 py-1 rounded flex items-center gap-1">
                    {file.name.length > 15 ? file.name.slice(0, 15) + '...' : file.name}
                    <button onClick={() => removeFile(idx)} className="text-red-500 hover:text-red-700">✕</button>
                  </span>
                ))}
              </div>
            )}
          </div>

          {/* Language */}
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-3">
              Preferred Language <span className="text-red-500">*</span>
            </label>
            <div className="flex flex-wrap gap-2">
              {languages.map((lang) => (
                <button
                  key={lang}
                  onClick={() => {
                    setIntakeData({ ...intakeData, language: lang });
                    setErrors({ ...errors, language: '' });
                  }}
                  className={`px-4 py-2 rounded-full border-2 text-sm font-medium transition-all ${
                    intakeData.language === lang
                      ? 'border-[#00b8a7] bg-[#00b8a7]/10 text-[#00b8a7]'
                      : errors.language
                        ? 'border-red-300 hover:border-red-400'
                        : 'border-gray-200 hover:border-[#00b8a7]/50'
                  }`}
                >
                  {lang}
                </button>
              ))}
            </div>
            {errors.language && (
              <p className="text-red-500 text-sm mt-2">{errors.language}</p>
            )}
          </div>

          {/* Privacy / Alias */}
          <div className="bg-gray-50 rounded-xl p-4">
            <label className="flex items-start gap-3 cursor-pointer">
              <input
                type="checkbox"
                checked={intakeData.useAlias}
                onChange={(e) => setIntakeData({ ...intakeData, useAlias: e.target.checked })}
                className="w-5 h-5 rounded border-gray-300 text-[#00b8a7] focus:ring-[#00b8a7] mt-0.5"
              />
              <div>
                <p className="font-medium text-gray-900">Use an alias for this consultation</p>
                <p className="text-sm text-gray-600">Your real name won't be shared with the doctor</p>
              </div>
            </label>
            {intakeData.useAlias && (
              <input
                type="text"
                value={intakeData.aliasName}
                onChange={(e) => setIntakeData({ ...intakeData, aliasName: e.target.value })}
                placeholder="Enter alias name"
                className="w-full mt-3 px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#00b8a7]"
              />
            )}
          </div>

          {/* Submit Button */}
          <button
            onClick={handleSubmit}
            disabled={isSubmitting}
            className="w-full bg-[#00b8a7] text-white py-3 sm:py-4 rounded-xl font-bold text-base sm:text-lg hover:bg-[#00897b] transition-all disabled:opacity-50 flex items-center justify-center gap-2"
          >
            {isSubmitting ? (
              <>
                <div className="animate-spin rounded-full h-4 w-4 sm:h-5 sm:w-5 border-2 border-white border-t-transparent" />
                Processing...
              </>
            ) : (
              <>
                Continue to Payment
                <ChevronRight className="w-4 h-4 sm:w-5 sm:h-5" />
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}

// ============================================================================
// STEP 2: DOCTOR PREVIEW + PAYMENT (Copied from Video.jsx)
// ============================================================================
function Step2_DoctorPayment({ doctor, intakeData, consultationType, schedule, onComplete, onBack }) {
  const [paymentMethod, setPaymentMethod] = useState('free');
  const [isProcessing, setIsProcessing] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  const handlePayment = () => {
    if (paymentMethod === 'free') {
      setShowConfirm(true);
      setTimeout(() => {
        onComplete({ paymentId: 'free-consultation', status: 'success' });
      }, 2000);
      return;
    }

    setIsProcessing(true);
    openRazorpay({
      amount: doctor.price,
      doctorName: doctor.name,
      consultType: 'Chat',
      onSuccess: (paymentId) => {
        setIsProcessing(false);
        onComplete({ paymentId, status: 'success' });
      },
      onDismiss: () => {
        setIsProcessing(false);
      }
    });
  };

  return (
    <div className="max-w-2xl mx-auto px-4 py-6">
      {/* Single White Card - All Content */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
        {/* Header */}
        <div className="flex items-center gap-2 text-[#00b8a7] mb-6">
          <CheckCircle className="w-5 h-5" />
          <span className="font-semibold">Doctor Auto-Assigned</span>
        </div>

        {/* Doctor Info - Compact */}
        <div className="flex gap-4 mb-6 pb-6 border-b border-gray-100">
          <img
            src={doctor.image}
            alt={doctor.name}
            className="w-20 h-20 rounded-xl object-cover"
          />
          <div className="flex-1">
            <h3 className="text-lg font-bold text-gray-900">{doctor.name}</h3>
            <p className="text-gray-600 text-sm">{doctor.specialty}</p>
            <div className="flex flex-wrap gap-3 mt-2 text-xs text-gray-500">
              <span className="flex items-center gap-1">
                <Star className="w-3 h-3 text-amber-500 fill-current" />
                {doctor.rating} ({doctor.reviews})
              </span>
              <span>{doctor.experience} years exp.</span>
              <span className="text-green-600">Available {doctor.waitTime}</span>
            </div>
          </div>
          <div className="text-right">
            <p className="text-xl font-bold text-gray-900">₹{doctor.price}</p>
            <p className="text-xs text-gray-500">per consult</p>
          </div>
        </div>

        {/* Summary */}
        <div className="mb-6 pb-6 border-b border-gray-100">
          <h4 className="font-semibold text-gray-900 mb-3">Your Summary</h4>
          <div className="grid grid-cols-3 gap-4 text-sm">
            <div>
              <p className="text-gray-500">Concern</p>
              <p className="font-medium text-gray-900">{intakeData.concernCategory}</p>
            </div>
            <div>
              <p className="text-gray-500">Language</p>
              <p className="font-medium text-gray-900">{intakeData.language}</p>
            </div>
            <div>
              <p className="text-gray-500">Privacy</p>
              <p className="font-medium text-gray-900">{intakeData.useAlias ? 'Alias' : 'Standard'}</p>
            </div>
          </div>

          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-3">Severity</label>
            <div className="flex flex-wrap gap-2">
              {['Mild', 'Medium', 'High', 'Severe'].map((level) => (
                <button
                  key={level}
                  onClick={() => setIntakeData({ ...intakeData, severity: level })}
                  className={`px-4 py-2 rounded-full border-2 text-sm font-medium transition-all ${
                    intakeData.severity === level
                      ? 'border-[#00b8a7] bg-[#00b8a7] text-white'
                      : 'border-gray-200 hover:border-[#00b8a7]/50'
                  }`}
                >
                  {level}
                </button>
              ))}
            </div>
          </div>
        </div>

        {consultationType === 'scheduled' && schedule && (
          <div className="mb-6 pb-6 border-b border-gray-100">
            <h4 className="font-semibold text-gray-900 mb-3">Appointment Details</h4>
            <div className="grid grid-cols-2 gap-4 text-sm">
              <div>
                <p className="text-gray-500">Date</p>
                <p className="font-medium text-gray-900">
                  {new Date(schedule.date).toLocaleDateString('en-IN', {
                    weekday: 'short',
                    day: 'numeric',
                    month: 'long',
                    year: 'numeric'
                  })}
                </p>
              </div>
              <div>
                <p className="text-gray-500">Time</p>
                <p className="font-medium text-gray-900">{schedule.time}</p>
              </div>
            </div>
          </div>
        )}

        {/* Payment Options */}
        <div className="mb-6">
          <h4 className="font-semibold text-gray-900 mb-3">Choose Payment</h4>
          <div className="space-y-2">
            {/* Free */}
            <button
              onClick={() => setPaymentMethod('free')}
              className={`w-full p-3 rounded-lg border text-left flex items-center justify-between transition-all ${
                paymentMethod === 'free'
                  ? 'border-[#00b8a7] bg-[#00b8a7]/5'
                  : 'border-gray-200 hover:border-gray-300'
              }`}
            >
              <div className="flex items-center gap-3">
                <div className={`w-4 h-4 rounded-full border-2 flex items-center justify-center ${
                  paymentMethod === 'free' ? 'border-[#00b8a7] bg-[#00b8a7]' : 'border-gray-300'
                }`}>
                  {paymentMethod === 'free' && <div className="w-1.5 h-1.5 bg-white rounded-full" />}
                </div>
                <div>
                  <p className="font-medium text-gray-900">🎉 First Consultation FREE</p>
                  <p className="text-xs text-gray-500">Start at no cost</p>
                </div>
              </div>
              <span className="font-bold text-green-600">₹0</span>
            </button>

            {/* Pay Now */}
            <button
              onClick={() => setPaymentMethod('now')}
              className={`w-full p-3 rounded-lg border text-left flex items-center justify-between transition-all ${
                paymentMethod === 'now'
                  ? 'border-[#00b8a7] bg-[#00b8a7]/5'
                  : 'border-gray-200 hover:border-gray-300'
              }`}
            >
              <div className="flex items-center gap-3">
                <div className={`w-4 h-4 rounded-full border-2 flex items-center justify-center ${
                  paymentMethod === 'now' ? 'border-[#00b8a7] bg-[#00b8a7]' : 'border-gray-300'
                }`}>
                  {paymentMethod === 'now' && <div className="w-1.5 h-1.5 bg-white rounded-full" />}
                </div>
                <div>
                  <p className="font-medium text-gray-900">💳 Pay Now</p>
                  <p className="text-xs text-gray-500">Priority support</p>
                </div>
              </div>
              <span className="font-bold text-gray-900">₹{doctor.price}</span>
            </button>
          </div>
        </div>

        {/* Buttons */}
        <div className="flex gap-3">
          <button
            onClick={onBack}
            className="px-6 py-2.5 border border-gray-300 text-gray-700 rounded-lg font-medium hover:bg-gray-50"
          >
            Back
          </button>
          <button
            onClick={handlePayment}
            disabled={isProcessing}
            className="flex-1 bg-[#00b8a7] text-white py-2.5 rounded-lg font-bold hover:bg-[#00897b] disabled:opacity-50"
          >
            {isProcessing ? 'Processing...' : paymentMethod === 'free' ? 'Start Free Consultation' : `Pay ₹${doctor.price}`}
          </button>
        </div>

        <p className="text-center text-xs text-gray-400 mt-4">
          Secure payment powered by Razorpay
        </p>
      </div>
    </div>
  );
}

// ============================================================================
// CONSULTATION LANDING PAGE
// ============================================================================
function ConsultationLandingPage({ onStartConsultation }) {
  const [activeFAQ, setActiveFAQ] = useState(null);

  const faqs = [
    {
      id: 1,
      question: "How does the chat consultation work?",
      answer: "Describe your health concern in the chat. An available specialist responds with medical advice, diagnosis, and treatment plan. You can continue chatting for follow-ups. All messages are encrypted and stored securely."
    },
    {
      id: 2,
      question: "How long do I wait for a response?",
      answer: "Average response time is 1-2 hours. Our doctors check and respond to messages throughout the day. Urgent concerns may get faster responses. All responses include detailed diagnosis and treatment recommendations."
    },
    {
      id: 3,
      question: "How is my privacy protected?",
      answer: "All consultations are encrypted end-to-end. Only verified specialists can access your health records. You remain anonymous throughout the process if you choose."
    },
    {
      id: 4,
      question: "Can I send photos or test reports through chat?",
      answer: "Yes! You can attach photos, test reports, and medical documents directly in the chat. This helps doctors diagnose accurately. All files are encrypted and stored securely in your account."
    },
    {
      id: 5,
      question: "How do follow-up chats work?",
      answer: "After your initial consultation, you can continue chatting with your doctor for follow-ups, doubts, or new concerns. All conversations are linked to your medical record for continuity of care."
    },
    {
      id: 6,
      question: "What payment methods are accepted?",
      answer: "We accept all major credit/debit cards, UPI, net banking, and digital wallets. Payment is secure and encrypted."
    }
  ];

  const testimonials = [
    {
      name: "Amit Kumar",
      location: "Mumbai",
      text: "Quick, convenient, and very professional. Got my issue resolved in one consultation. Highly recommended!",
      rating: 5
    },
    {
      name: "Rajesh Singh",
      location: "Delhi",
      text: "Best chat consultation service I've used. Explained everything clearly through messages. Got treatment plan instantly!",
      rating: 5
    },
    {
      name: "Vikram Patel",
      location: "Bangalore",
      text: "Saved me a lot of time and money. No waiting, direct consultation with a qualified specialist.",
      rating: 5
    }
  ];

  return (
    <div className="min-h-screen bg-white">
      {/* Hero Section - Compact with Background Image */}
      <div className="relative text-white px-3 sm:px-6 overflow-hidden min-h-[200px] sm:min-h-[260px] md:min-h-[320px] flex items-center" style={{ backgroundImage: 'url(https://images.unsplash.com/photo-1758691462848-31a39258dbd8?q=80&w=1332&auto=format&fit=crop&ixlib=rb-4.1.0&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D)', backgroundSize: 'cover', backgroundPosition: 'center' }}>
        <div className="absolute inset-0 bg-linear-to-r from-teal-600/75 via-teal-500/72 to-emerald-600/70"></div>
        <div className="absolute top-3 sm:top-4 left-3 sm:left-6 z-20">
          <BackButton show={true} className="bg-white/10 text-white hover:bg-white/20 text-xs sm:text-sm px-2 py-1 sm:px-3 sm:py-2" />
        </div>
        <div className="max-w-7xl mx-auto w-full relative z-10 px-1 sm:px-0">
          <div className="grid grid-cols-1 gap-2 sm:gap-4 items-center">
            <div className="space-y-2 sm:space-y-3">
              <div className="inline-block bg-white/20 backdrop-blur-sm px-2 sm:px-3 py-0.5 sm:py-1 rounded-full border border-white/30">
                <p className="text-[10px] sm:text-xs font-semibold text-white">🏥 Trusted Men's Health Platform</p>
              </div>
              <h1 className="text-xl sm:text-4xl md:text-5xl font-bold leading-tight tracking-tight">Men's Health Online Chat Consultations</h1>
              <p className="text-xs sm:text-base text-teal-50 leading-relaxed max-w-2xl">Chat with verified doctors about men's health issues - skin, hair loss, sexual health & fitness. Message specialists anytime from your phone. Instant responses. 24/7 available.</p>
              <button onClick={onStartConsultation} className="bg-white text-teal-600 px-4 sm:px-8 py-1.5 sm:py-2 rounded-lg font-bold text-xs sm:text-base hover:bg-emerald-50 transition-all transform hover:scale-105 shadow-2xl mt-1 sm:mt-0">Consult Now</button>
            </div>
          </div>
        </div>
      </div>
      {/* Benefits Section with Enhanced Text */}
      <div className="py-10 px-6 bg-white">
        <div className="max-w-7xl mx-auto">
          <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 mb-3 text-center">Why Choose Online Chat Consultations?</h2>
          <p className="text-center text-slate-700 text-sm sm:text-base mb-8 sm:mb-12 max-w-3xl mx-auto font-medium px-2">Text-based health consultations designed for men who value privacy, convenience, and instant expert responses. Message your health concerns and get detailed diagnosis with treatment plans from verified doctors - anytime, anywhere.</p>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[
              {  title: "⚡ Instant Messaging", desc: "No waiting hours at clinics. Message your health concern anytime and get expert response within 1-2 hours. Chat while commuting, at work, or home - convenience at your fingertips.", subdesc: "Average response time: 1-2 hours", image: "https://plus.unsplash.com/premium_photo-1661670286182-594fc380db0e?w=600&auto=format&fit=crop&q=60&ixlib=rb-4.1.0&ixid=M3wxMjA3fDB8MHxzZWFyY2h8NXx8b25saW5lJTIwY29uc3VsdGF0aW9uJTIwd2l0aCUyMGRvY3RvciUyMEluc3RhbnQlMjBBY2Nlc3N8ZW58MHx8MHx8fDA%3D" },
              { title: "🔒 Complete Privacy", desc: "Chat is completely anonymous if you choose. Military-grade encryption ensures your messages and medical history stay between you and your doctor. No clinic visits, no face-to-face embarrassment.", subdesc: "End-to-end encrypted", image: "https://images.unsplash.com/photo-1758691463333-c79215e8bc3b?w=600&auto=format&fit=crop&q=60&ixlib=rb-4.1.0&ixid=M3wxMjA3fDB8MHxzZWFyY2h8NHx8b25saW5lJTIwY29uc3VsdGF0aW9uJTIwd2l0aCUyMGRvY3RvciUyMDEwMCUyNSUyMFByaXZhdGV8ZW58MHx8MHx8fDA%3D" },
              { title: "💵 Most Affordable", desc: "Chat consultations cost 60-70% less than clinic visits or video consultations. No travel costs, no waiting time, no setup fees. Just transparent, affordable healthcare.", subdesc: "Starting at just ₹199", image: "https://plus.unsplash.com/premium_photo-1661720744861-caa87c576e2f?w=600&auto=format&fit=crop&q=60&ixlib=rb-4.1.0&ixid=M3wxMjA3fDB8MHxzZWFyY2h8MTd8fG9ubGluZSUyMGNvbnN1bHRhdGlvbiUyMHdpdGglMjBkb2N0b3IlMjBBZmZvcmRhYmxlfGVufDB8fDB8fHww" }
            ].map((item, idx) => (
              <div key={idx} className="bg-gradient-to-br from-slate-50 to-slate-100 rounded-2xl overflow-hidden shadow-md hover:shadow-xl transition-all border border-slate-200">
                <img src={item.image} alt={item.title} className="w-full h-40 object-cover" />
                <div className="p-5">
                  <div className="text-3xl mb-2">{item.icon}</div>
                  <h3 className="font-bold text-slate-900 mb-2 text-xl">{item.title}</h3>
                  <p className="text-slate-700 text-base mb-2">{item.desc}</p>
                  <p className="text-teal-600 font-semibold text-sm">{item.subdesc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Why Men Choose Our Platform */}
      <div className="py-10 px-6 bg-gradient-to-b from-white via-teal-50 to-white">
        <div className="max-w-6xl mx-auto">
          <h2 className="text-2xl sm:text-3xl md:text-5xl font-bold text-slate-900 mb-4 text-center">Why Men Choose Our Platform</h2>
          <p className="text-center text-slate-700 text-base sm:text-lg mb-8 sm:mb-16 max-w-3xl mx-auto font-medium px-2">Men deserve healthcare solutions that fit their busy lives without embarrassment. Chat consultations remove the stress of appointments, travel, and face-to-face discussions. Get expert medical advice on your terms - privately, affordably, and instantly.</p>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[
              {
                icon: "💬",
                title: "Pure Text-Based Chat",
                description: "No video, no pressure to look presentable, no awkward eye contact. Simply describe your health issue in detail and get comprehensive medical advice from specialists experienced in treating men's health concerns."
              },
              {
                icon: "🔒",
                title: "Total Anonymity Option",
                description: "Chat completely anonymously if you prefer. Your doctor only sees your symptoms, not your appearance or identity. Perfect for sensitive health issues about sexual health, fitness, or skin concerns."
              },
              {
                icon: "💰",
                title: "Transparent Pricing",
                description: "No hidden charges, no surprise fees. Chat consultations start at ₹199 - significantly cheaper than clinic visits or video calls. Pay only for what you use, with flexible payment options."
              },
              {
                icon: "⏰",
                title: "Fits Your Schedule",
                description: "Message doctors around your work schedule. Responses come within 1-2 hours, not weeks. No need to take time off work or adjust your routine - healthcare on your terms."
              },
              {
                icon: "👨‍⚕️",
                title: "Verified Male Health Experts",
                description: "All doctors are verified specialists in men's health - dermatology, andrology, sexual medicine, fitness, and mental wellness. They understand men's unique health challenges."
              },
              {
                icon: "📱",
                title: "Always in Your Pocket",
                description: "Access medical consultations directly from your phone. Chat from your bed, office, or anywhere private. Continue conversations with follow-up questions for 24 hours after consultation."
              }
            ].map((item, idx) => (
              <div key={idx} className="bg-white rounded-2xl p-7 border-2 border-teal-200 hover:bg-[#00b8a7] hover:border-[#00b8a7] hover:shadow-2xl transition-all duration-300 transform hover:-translate-y-1 group">
                <h3 className="text-2xl font-bold text-slate-900 mb-3 group-hover:text-white">{item.title}</h3>
                <p className="text-slate-700 leading-relaxed text-base group-hover:text-white">{item.description}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* How It Works - Chat Process */}
      <div className="py-16 px-6 bg-gradient-to-b from-teal-50 to-white">
        <div className="max-w-6xl mx-auto">
          <h2 className="text-2xl sm:text-3xl md:text-4xl font-bold text-slate-900 mb-3 text-center">Simple 3-Step Chat Process</h2>
          <p className="text-center text-slate-700 text-sm sm:text-base mb-8 sm:mb-12 max-w-3xl mx-auto font-medium px-2">Healthcare made simple. Message your health concern, get expert response, download treatment plan. That's all.</p>
          
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 mb-12">
            <div className="relative">
              <div className="flex items-center justify-center">
                <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-full bg-gradient-to-br from-teal-500 to-emerald-500 flex items-center justify-center text-white text-2xl sm:text-3xl font-bold">1️⃣</div>
              </div>
              <h3 className="text-lg sm:text-xl font-bold text-slate-900 mt-4 mb-2 text-center">Describe Your Health Issue</h3>
              <p className="text-slate-700 text-sm sm:text-base text-center px-2">Write a detailed message about your health concern. Include symptoms, duration, and any relevant medical history. You can attach photos or test reports.</p>
            </div>
            
            <div className="relative">
              <div className="flex items-center justify-center">
                <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-full bg-gradient-to-br from-emerald-500 to-teal-500 flex items-center justify-center text-white text-2xl sm:text-3xl font-bold">2️⃣</div>
              </div>
              <h3 className="text-lg sm:text-xl font-bold text-slate-900 mt-4 mb-2 text-center">Get Expert Response</h3>
              <p className="text-slate-700 text-sm sm:text-base text-center px-2">A verified doctor reviews your message and responds within 1-2 hours with detailed diagnosis, treatment plan, and medical recommendations.</p>
            </div>
            
            <div className="relative">
              <div className="flex items-center justify-center">
                <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-full bg-gradient-to-br from-teal-500 to-emerald-500 flex items-center justify-center text-white text-2xl sm:text-3xl font-bold">3️⃣</div>
              </div>
              <h3 className="text-lg sm:text-xl font-bold text-slate-900 mt-4 mb-2 text-center">Get Digital Prescription</h3>
              <p className="text-slate-700 text-sm sm:text-base text-center px-2">Download your digital prescription and treatment plan. Share with pharmacies or keep for your records. Access anytime from your account.</p>
            </div>
          </div>
        </div>
      </div>

      {/* Common Health Issues We Treat */}
      <div className="py-12 px-6 bg-white">
        <div className="max-w-6xl mx-auto">
          <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 mb-3 text-center">Health Issues We Specialize In</h2>
          <p className="text-center text-slate-700 text-sm sm:text-base mb-8 sm:mb-12 max-w-3xl mx-auto font-medium px-2">Our specialists treat a wide range of men's health concerns with proven expertise and discreet service.</p>
          
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {[
              { emoji: "🔴", title: "Skin & Dermatology", issues: "Acne, eczema, fungal infections, psoriasis, warts" },
              { emoji: "💇", title: "Hair Loss & Growth", issues: "Male pattern baldness, hair thinning, dandruff" },
              { emoji: "❤️", title: "Sexual Health", issues: "Erectile dysfunction, premature ejaculation, STIs" },
              { emoji: "💪", title: "Fitness & Weight", issues: "Weight loss, muscle gain, nutrition guidance" },
              { emoji: "🧠", title: "Mental Health", issues: "Stress, anxiety, depression, sleep issues" },
              { emoji: "➕", title: "General Health", issues: "BP, diabetes, immunity, preventive care" }
            ].map((item, idx) => (
              <div key={idx} className="bg-gradient-to-br from-slate-50 to-slate-100 rounded-xl p-6 border-l-4 border-teal-600 hover:shadow-lg transition-all">
                <p className="text-3xl mb-2">{item.emoji}</p>
                <h4 className="font-bold text-slate-900 text-lg mb-2">{item.title}</h4>
                <p className="text-slate-700 text-base">{item.issues}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Testimonials - Men's Health Focused */}
      <div className="py-10 px-6 bg-teal-50">
        <div className="max-w-7xl mx-auto">
          <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 mb-3 text-center">What Our Patients Say</h2>
          <p className="text-center text-slate-700 text-sm sm:text-base mb-2 max-w-3xl mx-auto font-medium px-2">Join thousands of men who've found solutions for their health concerns with chat consultations.</p>
          <p className="text-center text-slate-700 text-sm sm:text-base mb-6 sm:mb-10 max-w-3xl mx-auto px-2">From dermatology to sexual health, hair loss treatments to fitness guidance - our patients have experienced life-changing results through simple chat messaging, with complete privacy and convenience.</p>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {testimonials.map((testimonial, idx) => (
              <div key={idx} className="bg-white rounded-xl p-6 shadow-md border-l-4 border-amber-400 hover:shadow-lg transition-all">
                <div className="flex items-center gap-3 mb-3">
                  <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-full bg-linear-to-br from-teal-500 to-emerald-500 flex items-center justify-center text-white font-bold text-base sm:text-lg">{testimonial.name[0]}</div>
                  <div>
                    <p className="font-bold text-slate-900 text-base">{testimonial.name}</p>
                    <p className="text-slate-500 text-sm">📍 {testimonial.location}</p>
                  </div>
                </div>
                <div className="flex mb-2 sm:mb-3">{[...Array(testimonial.rating)].map((_, i) => (<span key={i} className="text-yellow-400 text-base sm:text-lg">★</span>))}</div>
                <p className="text-slate-700 text-sm sm:text-base italic">"{testimonial.text}"</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Stats Section - Men's Health */}
      <div className="py-16 px-6 bg-white">
        <div className="max-w-6xl mx-auto">
          <p className="text-center text-teal-600 text-sm sm:text-base mb-4 max-w-3xl mx-auto font-medium px-2">Trusted by thousands of men for professional, discreet healthcare. Our men's health specialists have helped treat countless cases of skin conditions, hair loss, sexual health issues, and fitness concerns.</p>
          <p className="text-center text-slate-700 text-sm sm:text-base mb-8 sm:mb-10 max-w-3xl mx-auto px-2">With zero judgment, complete confidentiality, and expert guidance - men's health has never been easier to access.</p>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 sm:gap-6 text-center">
            <div><div className="text-2xl sm:text-4xl font-bold text-teal-600 mb-1">50K+</div><p className="text-slate-700 text-xs sm:text-base">Healthy Men</p></div>
            <div><div className="text-2xl sm:text-4xl font-bold text-teal-600 mb-1">200+</div><p className="text-slate-700 text-xs sm:text-base">Men's Specialists</p></div>
            <div><div className="text-2xl sm:text-4xl font-bold text-teal-600 mb-1">4.9★</div><p className="text-slate-700 text-xs sm:text-base">Rating</p></div>
            <div><div className="text-2xl sm:text-4xl font-bold text-teal-600 mb-1">24/7</div><p className="text-slate-700 text-xs sm:text-base">Available</p></div>
          </div>
        </div>
      </div>

    
    </div>
  );
}

// ============================================================================
// AUTO-ASSIGN DOCTOR PAGE (Finding Available Doctor)
// ============================================================================
function AssignDoctorPage({ onDoctorAssigned }) {
  const [isSearching, setIsSearching] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    // Simulate finding an available doctor from backend
    const findAvailableDoctor = setTimeout(() => {
      const availableDoctors = DOCTORS.filter(doc => doc.available);
      
      if (availableDoctors.length > 0) {
        // Auto-assign a random available doctor
        const randomDoctor = availableDoctors[Math.floor(Math.random() * availableDoctors.length)];
        // Auto-proceed without showing doctor details
        onDoctorAssigned(randomDoctor);
      } else {
        setError('No doctors available right now. Please try again later.');
        setIsSearching(false);
      }
    }, 2000); // Simulate 2-second backend search

    return () => clearTimeout(findAvailableDoctor);
  }, [onDoctorAssigned]);

  return (
    <div className="min-h-screen bg-gradient-to-b from-teal-50 to-slate-50 flex items-center justify-center px-6 py-8">
      <div className="max-w-md w-full">
        {isSearching ? (
          <div className="bg-white rounded-2xl shadow-lg p-12 text-center">
            <div className="mb-6 flex justify-center">
              <div className="relative w-16 h-16">
                <div className="absolute inset-0 bg-teal-100 rounded-full animate-pulse"></div>
                <div className="absolute inset-2 bg-teal-600 rounded-full animate-spin" style={{ animationDuration: '2s' }}></div>
                <div className="absolute inset-0 flex items-center justify-center">
                  <Users className="w-8 h-8 text-white" />
                </div>
              </div>
            </div>
            
            <h2 className="text-2xl font-bold text-slate-900 mb-2">Finding Available Doctor</h2>
            <p className="text-slate-600 text-base mb-2">Connecting you with an online specialist...</p>
            <p className="text-slate-400 text-sm">Please wait while we match you</p>

            <div className="mt-8 space-y-3">
              <div className="bg-teal-50 rounded-lg p-3 flex items-center gap-3">
                <CheckCircle className="w-5 h-5 text-teal-600 flex-shrink-0" />
                <span className="text-sm text-teal-700">Checking available doctors</span>
              </div>
              <div className="bg-teal-50 rounded-lg p-3 flex items-center gap-3">
                <Clock className="w-5 h-5 text-teal-600 flex-shrink-0" />
                <span className="text-sm text-teal-700">Verifying online status</span>
              </div>
              <div className="bg-teal-50 rounded-lg p-3 flex items-center gap-3">
                <Users className="w-5 h-5 text-teal-600 flex-shrink-0" />
                <span className="text-sm text-teal-700">Automatic assignment in progress</span>
              </div>
            </div>
          </div>
        ) : error ? (
          <div className="bg-white rounded-2xl shadow-lg p-8 text-center">
            <div className="mb-6 flex justify-center">
              <div className="bg-red-100 p-4 rounded-full">
                <svg className="w-8 h-8 text-red-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4v.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              </div>
            </div>
            <h2 className="text-2xl font-bold text-slate-900 mb-3">No Doctors Online</h2>
            <p className="text-slate-600 text-base mb-6">Sorry, no verified doctors are available right now. Please try again in a few moments.</p>
            <button
              onClick={() => window.location.href = '/'}
              className="w-full bg-teal-600 hover:bg-teal-700 text-white font-bold py-3 rounded-xl transition-colors text-base"
            >
              Back to Home
            </button>
          </div>
        ) : null}
      </div>
    </div>
  );
}

// ============================================================================
// BOOKING FLOW
// ============================================================================
function ConsultationBookingPage({ doctor, onBack, onConfirm }) {
  const [mode, setMode] = useState('now');
  const [selectedDate, setSelectedDate] = useState(null);
  const [selectedTime, setSelectedTime] = useState(null);

  const generateTimeSlots = () => {
    const slots = [];
    for (let h = 9; h <= 19; h++) {
      for (let m = 0; m < 60; m += 20) {
        const hour12 = h > 12 ? h - 12 : h === 12 ? 12 : h;
        const ampm = h >= 12 ? 'PM' : 'AM';
        slots.push(`${String(hour12).padStart(2, '0')}:${String(m).padStart(2, '0')} ${ampm}`);
      }
    }
    return slots;
  };

  const timeSlots = generateTimeSlots();

  return (
    <div className="min-h-screen bg-slate-50 py-8 px-6">
      <div className="max-w-2xl mx-auto">
        {/* Booking Options */}
        <div className="bg-white rounded-2xl shadow-lg p-8">
          <div className="mb-6 pb-6 border-b border-slate-200">
            <h3 className="text-2xl font-bold text-slate-900 mb-4">Start Your Chat Consultation</h3>
            <div className="flex items-center gap-4">
              <div className="w-14 h-14 rounded-full bg-gradient-to-br from-teal-500 to-emerald-600 flex items-center justify-center text-white font-bold text-lg border-2 border-teal-200">
                {doctor?.initials}
              </div>
              <div>
                <p className="font-semibold text-slate-900 text-base">Dr. {doctor?.name}</p>
                <p className="text-slate-600 text-sm">{doctor?.specialty}</p>
              </div>
            </div>
          </div>
          <p className="text-slate-600 text-base mb-6">Describe your health concern to this specialist. They will respond via secure chat within 1-2 hours with diagnosis and treatment plan:</p>

          {/* Mode Selection */}
          <div className="grid grid-cols-2 gap-4 mb-8">
            {[
              { value: 'now', label: 'Start Chat Now', desc: 'Message doctor immediately' },
              { value: 'schedule', label: 'Schedule Chat', desc: 'Choose time to chat' }
            ].map(opt => (
              <button
                key={opt.value}
                onClick={() => setMode(opt.value)}
                className={`p-4 rounded-xl border-2 text-left transition-all ${
                  mode === opt.value
                    ? 'border-teal-600 bg-teal-50'
                    : 'border-slate-200 bg-white hover:border-teal-300'
                }`}
              >
                <p className="font-bold text-slate-900 text-base">{opt.label}</p>
                <p className="text-slate-500 text-sm">{opt.desc}</p>
              </button>
            ))}
          </div>

          {/* Schedule Options */}
          {mode === 'schedule' && (
            <>
              <div className="mb-6">
                <label className="block text-base font-semibold text-slate-700 mb-3">Select Date</label>
                <input
                  type="date"
                  value={selectedDate || ''}
                  onChange={(e) => setSelectedDate(e.target.value)}
                  min={new Date().toISOString().split('T')[0]}
                  className="w-full px-4 py-3 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-500 text-base"
                />
              </div>

              {selectedDate && (
                <div className="mb-6">
                  <label className="block text-base font-semibold text-slate-700 mb-3">Select Time</label>
                  <div className="grid grid-cols-4 gap-2 max-h-64 overflow-y-auto">
                    {timeSlots.map(time => (
                      <button
                        key={time}
                        onClick={() => setSelectedTime(time)}
                        className={`px-3 py-2 rounded-lg border font-semibold text-sm transition-all ${
                          selectedTime === time
                            ? 'border-teal-600 bg-teal-600 text-white'
                            : 'border-slate-200 bg-white text-slate-700 hover:border-teal-300'
                        }`}
                      >
                        {time}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </>
          )}

          {/* Action Buttons */}
          <div className="flex gap-3 mt-8">
            <button
              onClick={onBack}
              className="flex-1 border border-slate-200 text-slate-700 font-bold px-6 py-3 rounded-xl hover:bg-slate-50 transition-colors text-base"
            >
              Cancel
            </button>
            <button
              onClick={() => onConfirm(mode, selectedDate, selectedTime)}
              disabled={mode === 'schedule' && (!selectedDate || !selectedTime)}
              className="flex-1 bg-teal-600 hover:bg-teal-700 text-white font-bold px-6 py-3 rounded-xl transition-colors disabled:opacity-50 disabled:cursor-not-allowed text-base"
            >
              Continue to Payment
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

// ============================================================================
// PAYMENT PAGE
// ============================================================================
function PaymentPage({ doctor, mode, date, time, onBack, onPaymentSuccess }) {
  const [isProcessing, setIsProcessing] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState('free');
  const [showSuccess, setShowSuccess] = useState(false);

  const handlePaymentNow = () => {
    setIsProcessing(true);
    openRazorpay({
      amount: doctor.price,
      doctorName: doctor.name,
      consultType: 'Chat',
      onSuccess: (paymentId) => {
        setIsProcessing(false);
        onPaymentSuccess(paymentId);
      },
      onDismiss: () => {
        setIsProcessing(false);
      },
    });
  };

  const handlePayLater = () => {
    setShowSuccess(true);
    setTimeout(() => {
      onPaymentSuccess('pay-later');
    }, 3000);
  };

  const handleFreConsultation = () => {
    onPaymentSuccess('free-consultation');
  };

  if (showSuccess) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-teal-50 to-blue-50 flex items-center justify-center px-6">
        <div className="text-center max-w-md">
          <div className="mb-6 flex justify-center">
            <div className="bg-green-100 p-6 rounded-full animate-bounce">
              <CheckCircle className="w-16 h-16 text-green-600" />
            </div>
          </div>
          <h2 className="text-3xl font-bold text-slate-900 mb-3">Chat Consultation Ready! ✅</h2>
          <p className="text-slate-600 text-lg mb-6">Payment successful. Your chat with the doctor is now active.</p>
          <p className="text-slate-500 text-base">Opening your chat interface...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 py-8 px-6">
      <div className="max-w-2xl mx-auto">
        <div className="bg-white rounded-2xl shadow-lg p-8 mb-6">
          <h3 className="text-2xl font-bold text-slate-900 mb-2">Choose Your Chat Payment Option</h3>
          <p className="text-slate-600 text-base mb-6">Get your first chat consultation completely FREE! Describe your symptoms and get expert response.</p>

          {/* Payment Options */}
          <div className="space-y-3 mb-6">
            
            {/* Option 2: Pay Now */}
            <button
              onClick={() => setPaymentMethod('now')}
              className={`w-full text-left p-4 rounded-xl border-2 transition-all ${
                paymentMethod === 'now'
                  ? 'border-teal-600 bg-teal-50'
                  : 'border-slate-200 hover:border-teal-300'
              }`}
            >
              <div className="flex items-start justify-between">
                <div>
                  <p className="font-bold text-slate-900 text-base">💳 Pay Now for Priority</p>
                  <p className="text-slate-600 text-sm mt-1">Get priority response & unlimited follow-up chats (Optional)</p>
                </div>
                <div className={`w-5 h-5 rounded-full border-2 ${paymentMethod === 'now' ? 'border-teal-600 bg-teal-600' : 'border-slate-300'}`}></div>
              </div>
            </button>

            {/* Option 3: Pay Later */}
            <button
              onClick={() => setPaymentMethod('later')}
              className={`w-full text-left p-4 rounded-xl border-2 transition-all ${
                paymentMethod === 'later'
                  ? 'border-teal-600 bg-teal-50'
                  : 'border-slate-200 hover:border-teal-300'
              }`}
            >
              <div className="flex items-start justify-between">
                <div>
                  <p className="font-bold text-slate-900 text-base">⏰ Chat First, Pay Later</p>
                  <p className="text-slate-600 text-sm mt-1">Try consultation first, decide after</p>
                </div>
                <div className={`w-5 h-5 rounded-full border-2 ${paymentMethod === 'later' ? 'border-teal-600 bg-teal-600' : 'border-slate-300'}`}></div>
              </div>
            </button>
          </div>

          {/* Action Buttons */}
          <div className="flex gap-3">
            <button
              onClick={onBack}
              className="flex-1 border border-slate-200 text-slate-700 font-bold px-6 py-3 rounded-xl hover:bg-slate-50 transition-colors text-base"
            >
              Back
            </button>
            <button
              onClick={() => {
                if (paymentMethod === 'free') {
                  handleFreConsultation();
                } else if (paymentMethod === 'now') {
                  handlePaymentNow();
                } else {
                  handlePayLater();
                }
              }}
              disabled={isProcessing}
              className="flex-1 bg-gradient-to-r from-teal-600 to-emerald-600 hover:from-teal-700 hover:to-emerald-700 text-white font-bold px-6 py-3 rounded-xl transition-colors disabled:opacity-70 text-base flex items-center justify-center gap-2"
            >
              {isProcessing ? (
                <>
                  <div className="animate-spin rounded-full h-5 w-5 border-2 border-white border-t-transparent"></div>
                  Processing...
                </>
              ) : paymentMethod === 'free' ? (
                '💬 Start Free Chat Now'
              ) : paymentMethod === 'now' ? (
                `💳 Pay ₹${doctor.price}`
              ) : (
                '➜ Proceed'
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

// ============================================================================
// PATIENT DETAILS PAGE
// ============================================================================
function PatientDetailsPage({ onContinue, onBack, initialData }) {
  const [step, setStep] = useState('phoneVerification'); // phoneVerification or fullForm
  const [formData, setFormData] = useState({
    phoneNumber: initialData?.phoneNumber || '',
    fullName: initialData?.fullName || '',
    email: initialData?.email || '',
    gender: initialData?.gender || '',
    age: initialData?.age || '',
    medicalConditions: initialData?.medicalConditions || [],
    currentMedications: initialData?.currentMedications || '',
    allergies: initialData?.allergies || ''
  });
  const [otp, setOtp] = useState('');
  const [isVerifying, setIsVerifying] = useState(false);
  const [error, setError] = useState('');
  const [resendTimer, setResendTimer] = useState(0);

  const medicalConditionsList = [
    'Skin Issues (Acne, Eczema, Fungus)',
    'Hair Loss',
    'Sexual Health Issues',
    'Fitness & Nutrition',
    'Mental Wellness',
    'Diabetes Management',
    'Blood Pressure',
    'Others'
  ];



  // Phone verification handlers
  const handlePhoneSubmit = () => {
    if (!formData.phoneNumber || formData.phoneNumber.length !== 10) {
      setError('Please enter a valid 10-digit phone number');
      return;
    }
    setError('');
    setResendTimer(30);
  };

  const handleOTPVerify = () => {
    if (otp.length !== 6) {
      setError('Please enter 6-digit OTP');
      return;
    }
    setIsVerifying(true);
    // Simulate OTP verification
    setTimeout(() => {
      setIsVerifying(false);
      setError('');
      setStep('fullForm');
    }, 2000);
  };

  const handleResendOTP = () => {
    setOtp('');
    setError('');
    setResendTimer(30);
  };

  useEffect(() => {
    let timer;
    if (resendTimer > 0) {
      timer = setInterval(() => {
        setResendTimer(prev => prev - 1);
      }, 1000);
    }
    return () => clearInterval(timer);
  }, [resendTimer]);

  const handleConditionToggle = (condition) => {
    setFormData(prev => ({
      ...prev,
      medicalConditions: prev.medicalConditions.includes(condition)
        ? prev.medicalConditions.filter(c => c !== condition)
        : [...prev.medicalConditions, condition]
    }));
  };

  const handleFormSubmit = () => {
    if (!formData.email || !formData.gender || !formData.age || formData.medicalConditions.length === 0) {
      alert('Please fill all required fields');
      return;
    }
    // Email validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(formData.email)) {
      alert('Please enter a valid email address');
      return;
    }
    onContinue(formData);
  };

  if (step === 'phoneVerification') {
    return (
      <div className="min-h-screen bg-slate-50 py-8 px-6">
        <div className="max-w-md mx-auto">
          <div className="bg-white rounded-2xl shadow-lg p-8">
            {/* Back Button */}
            <button
              onClick={onBack}
              className="mb-6 text-teal-600 hover:text-teal-700 font-semibold text-base flex items-center gap-2"
            >
              ← Back
            </button>

            {/* Phone Input */}
            <div className="mb-6">
              <label className="block text-base font-semibold text-slate-700 mb-3 text-left">Phone Number *</label>
              <div className="relative">
                <input
                  type="tel"
                  value={formData.phoneNumber}
                  onChange={(e) => {
                    const val = e.target.value.replace(/\D/g, '').slice(0, 10);
                    setFormData({...formData, phoneNumber: val});
                    setError('');
                  }}
                  disabled={resendTimer > 0}
                  placeholder="Enter 10-digit mobile"
                  maxLength="10"
                  className="w-full px-4 py-3 border border-slate-200 rounded-xl text-center text-xl font-semibold tracking-wider focus:outline-none focus:ring-2 focus:ring-teal-500 disabled:bg-gray-100 disabled:cursor-not-allowed"
                />
              </div>
              {resendTimer > 0 && (
                <div className="mt-2 flex items-center gap-2 text-green-600 font-semibold text-sm">
                  <CheckCircle className="w-4 h-4" />
                  <span>Mobile number verified</span>
                </div>
              )}
              {error && <p className="text-red-600 text-sm mt-2 font-semibold">{error}</p>}
            </div>

            {/* Get OTP Button */}
            {resendTimer === 0 && (
              <button
                onClick={handlePhoneSubmit}
                disabled={!formData.phoneNumber || formData.phoneNumber.length !== 10}
                className="w-full bg-teal-600 hover:bg-teal-700 text-white font-bold py-3 rounded-xl transition-colors disabled:opacity-50 text-base"
              >
                Send OTP
              </button>
            )}

            {resendTimer > 0 && (
              <>
                {/* OTP Input */}
                <div className="mt-6 pt-6 border-t border-slate-200">
                  <label className="block text-base font-semibold text-slate-700 mb-3 text-left">Enter 6-digit OTP</label>
                  <input
                    type="text"
                    value={otp}
                    onChange={(e) => {
                      const val = e.target.value.replace(/\D/g, '').slice(0, 6);
                      setOtp(val);
                      setError('');
                    }}
                    placeholder="000000"
                    maxLength="6"
                    className="w-full px-4 py-3 border border-slate-200 rounded-xl text-center text-2xl font-bold tracking-widest focus:outline-none focus:ring-2 focus:ring-teal-500 mb-4"
                  />
                  {error && <p className="text-red-600 text-sm mb-4 font-semibold">{error}</p>}

                  <button
                    onClick={handleOTPVerify}
                    disabled={isVerifying || otp.length !== 6}
                    className="w-full bg-green-600 hover:bg-green-700 text-white font-bold py-3 rounded-xl transition-colors disabled:opacity-50 text-base flex items-center justify-center gap-2"
                  >
                    {isVerifying ? (
                      <>
                        <div className="animate-spin rounded-full h-5 w-5 border-2 border-white border-t-transparent"></div>
                        Verifying...
                      </>
                    ) : (
                      'Verify OTP'
                    )}
                  </button>

                  <p className="text-slate-600 text-sm mt-3">OTP expires in {resendTimer}s</p>
                </div>
              </>
            )}

            {resendTimer === 0 && formData.phoneNumber && (
              <div className="mt-6 pt-6 border-t border-slate-200">
                <button
                  onClick={handleResendOTP}
                  className="text-teal-600 hover:text-teal-700 font-semibold text-base"
                >
                  Resend OTP
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  // Full Form - After OTP verification
  return (
    <div className="min-h-screen bg-slate-50 py-8 px-6 pb-20">
      <div className="max-w-2xl mx-auto">
        <div className="bg-white rounded-2xl shadow-lg p-8">
          <h3 className="text-2xl font-bold text-slate-900 mb-2">Your Health Information</h3>
          <p className="text-slate-600 text-base mb-6">Please provide your details so we can connect you with the right specialist</p>

          <div className="space-y-5">
            {/* Phone Number (Read-only after verification) */}
            <div>
              <label className="block text-base font-semibold text-slate-700 mb-2">Phone Number ✓</label>
              <div className="flex items-center gap-3">
                <input
                  type="tel"
                  value={formData.phoneNumber}
                  disabled
                  className="flex-1 px-4 py-2 border border-slate-200 rounded-xl bg-slate-50 text-slate-700 text-base"
                />
                <div className="flex items-center gap-2 text-green-600 font-semibold text-sm">
                  <CheckCircle className="w-5 h-5" />
                  <span>Verified</span>
                </div>
              </div>
            </div>

            {/* Full Name */}
            <div>
              <label className="block text-base font-semibold text-slate-700 mb-2">Full Name (Optional)</label>
              <input
                type="text"
                value={formData.fullName}
                onChange={(e) => setFormData({...formData, fullName: e.target.value})}
                placeholder="Enter your full name (or skip if you prefer)"
                className="w-full px-4 py-2 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-500 text-base"
              />
            </div>

            {/* Email */}
            <div>
              <label className="block text-base font-semibold text-slate-700 mb-2">Email *</label>
              <input
                type="email"
                value={formData.email}
                onChange={(e) => setFormData({...formData, email: e.target.value})}
                placeholder="Enter your email address"
                className="w-full px-4 py-2 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-500 text-base"
              />
            </div>

            {/* Gender */}
            <div>
              <label className="block text-base font-semibold text-slate-700 mb-2">Gender *</label>
              <div className="flex gap-3">
                {['Male', 'Other'].map(g => (
                  <button
                    key={g}
                    onClick={() => setFormData({...formData, gender: g})}
                    className={`flex-1 px-4 py-2 rounded-xl border-2 font-semibold transition-all ${
                      formData.gender === g
                        ? 'border-teal-600 bg-teal-50 text-teal-700'
                        : 'border-slate-200 text-slate-700 hover:border-teal-300'
                    }`}
                  >
                    {g}
                  </button>
                ))}
              </div>
            </div>

            {/* Age */}
            <div>
              <label className="block text-base font-semibold text-slate-700 mb-2">Age (Years) *</label>
              <input
                type="number"
                value={formData.age}
                onChange={(e) => {
                  const val = e.target.value;
                  if (val === '' || parseInt(val) >= 0) {
                    setFormData({...formData, age: val});
                  }
                }}
                placeholder="Enter your age"
                className="w-full px-4 py-2 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-500 text-base"
              />
            </div>

            {/* Medical Conditions */}
            <div>
              <label className="block text-base font-semibold text-slate-700 mb-3">Health Concerns *</label>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                {medicalConditionsList.map(condition => (
                  <button
                    key={condition}
                    onClick={() => handleConditionToggle(condition)}
                    className={`text-left px-4 py-2 rounded-lg border-2 font-semibold text-sm transition-all ${
                      formData.medicalConditions.includes(condition)
                        ? 'border-teal-600 bg-teal-50 text-teal-700'
                        : 'border-slate-200 text-slate-700 hover:border-teal-300'
                    }`}
                  >
                    {formData.medicalConditions.includes(condition) && '✓ '}{condition}
                  </button>
                ))}
              </div>
            </div>

            {/* Current Medications */}
            <div>
              <label className="block text-base font-semibold text-slate-700 mb-2">Current Medications (if any)</label>
              <textarea
                value={formData.currentMedications}
                onChange={(e) => setFormData({...formData, currentMedications: e.target.value})}
                placeholder="List any medicines you're currently taking"
                rows="3"
                className="w-full px-4 py-2 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-500 text-base"
              />
            </div>

            {/* Allergies */}
            <div>
              <label className="block text-base font-semibold text-slate-700 mb-2">Allergies (if any)</label>
              <textarea
                value={formData.allergies}
                onChange={(e) => setFormData({...formData, allergies: e.target.value})}
                placeholder="List any known allergies"
                rows="2"
                className="w-full px-4 py-2 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-500 text-base"
              />
            </div>

            {/* Action Buttons */}
            <div className="flex gap-3 mt-8 pt-6 border-t border-slate-200">
              <button
                onClick={() => setStep('phoneVerification')}
                className="flex-1 border border-slate-200 text-slate-700 font-bold px-6 py-3 rounded-xl hover:bg-slate-50 transition-colors text-base"
              >
                Change Phone
              </button>
              <button
                onClick={handleFormSubmit}
                className="flex-1 bg-teal-600 hover:bg-teal-700 text-white font-bold px-6 py-3 rounded-xl transition-colors text-base"
              >
                Continue to Booking
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

// ============================================================================
// OTP VERIFICATION PAGE
// ============================================================================
function OTPVerificationPage({ phoneNumber, onVerified, onBack }) {
  const [otp, setOtp] = useState('');
  const [isVerifying, setIsVerifying] = useState(false);
  const [error, setError] = useState('');
  const [resendTimer, setResendTimer] = useState(0);

  useEffect(() => {
    let timer;
    if (resendTimer > 0) {
      timer = setInterval(() => {
        setResendTimer(prev => prev - 1);
      }, 1000);
    }
    return () => clearInterval(timer);
  }, [resendTimer]);

  const handleVerify = () => {
    if (otp.length !== 6) {
      setError('Please enter 6-digit OTP');
      return;
    }
    setIsVerifying(true);
    // Simulate OTP verification
    setTimeout(() => {
      setIsVerifying(false);
      onVerified();
    }, 2000);
  };

  const handleResend = () => {
    setOtp('');
    setError('');
    setResendTimer(30);
  };

  return (
    <div className="min-h-screen bg-slate-50 py-8 px-6">
      <div className="max-w-md mx-auto">
        <button
          onClick={onBack}
          className="mb-6 text-slate-600 hover:text-slate-900 flex items-center gap-2 font-semibold text-base"
        >
          ← Back
        </button>

        <div className="bg-white rounded-2xl shadow-lg p-8 text-center">
          <div className="mb-6 flex justify-center">
            <div className="bg-teal-100 p-4 rounded-full">
              <CheckCircle className="w-10 h-10 text-teal-600" />
            </div>
          </div>

          <h2 className="text-2xl font-bold text-slate-900 mb-2">Verify Your Phone</h2>
          <p className="text-slate-600 text-base mb-6">We've sent a 6-digit OTP to</p>
          <p className="text-slate-900 font-semibold text-base mb-6">+91 {phoneNumber}</p>

          <div>
            <label className="block text-base font-semibold text-slate-700 mb-3">Enter OTP</label>
            <input
              type="text"
              value={otp}
              onChange={(e) => {
                const val = e.target.value.replace(/\D/g, '').slice(0, 6);
                setOtp(val);
                setError('');
              }}
              placeholder="000000"
              maxLength="6"
              className="w-full px-4 py-3 border border-slate-200 rounded-xl text-center text-2xl font-bold tracking-widest focus:outline-none focus:ring-2 focus:ring-teal-500"
            />
            {error && <p className="text-red-600 text-sm mt-2 font-semibold">{error}</p>}
          </div>

          <button
            onClick={handleVerify}
            disabled={isVerifying || otp.length !== 6}
            className="w-full mt-6 bg-teal-600 hover:bg-teal-700 text-white font-bold py-3 rounded-xl transition-colors disabled:opacity-50 text-base flex items-center justify-center gap-2"
          >
            {isVerifying ? (
              <>
                <div className="animate-spin rounded-full h-5 w-5 border-2 border-white border-t-transparent"></div>
                Verifying...
              </>
            ) : (
              'Verify OTP'
            )}
          </button>

          <div className="mt-6 pt-6 border-t border-slate-200">
            <p className="text-slate-600 text-base mb-3">Didn't receive OTP?</p>
            <button
              onClick={handleResend}
              disabled={resendTimer > 0}
              className="text-teal-600 hover:text-teal-700 font-semibold text-base disabled:opacity-50"
            >
              {resendTimer > 0 ? `Resend in ${resendTimer}s` : 'Resend OTP'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

// ============================================================================
// CHAT INTERFACE - WhatsApp Style Messages
// ============================================================================
const ChatInterface = ({ onEndCall, doctor, patientInfo }) => {
  const [messages, setMessages] = useState([
    {
      id: 1,
      sender: 'doctor',
      text: `Hello! I'm ${doctor.name}. Please describe your symptoms and health concerns so I can provide you with appropriate medical guidance.`,
      timestamp: new Date(),
    }
  ]);
  const [inputText, setInputText] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [currentTime, setCurrentTime] = useState(new Date());
  const messagesEndRef = useRef(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentTime(new Date());
    }, 1000);

    return () => clearInterval(timer);
  }, []);

  const handleSendMessage = () => {
    if (!inputText.trim()) return;

    // Add user message
    const userMessage = {
      id: messages.length + 1,
      sender: 'user',
      text: inputText,
      timestamp: new Date(),
    };

    setMessages(prev => [...prev, userMessage]);
    setInputText('');
    setIsTyping(true);

    // Simulate doctor response after 2-3 seconds
    setTimeout(() => {
      const doctorMessages = [
        'I understand. Let me analyze your symptoms and provide a professional assessment.',
        'Based on your description, here are my recommendations for treatment and next steps.',
        'Please follow these guidelines and schedule a follow-up consultation if symptoms persist.'
      ];
      
      const doctorMessage = {
        id: messages.length + 2,
        sender: 'doctor',
        text: doctorMessages[Math.floor(Math.random() * doctorMessages.length)],
        timestamp: new Date(),
      };
      setMessages(prev => [...prev, doctorMessage]);
      setIsTyping(false);
    }, 2000);
  };

  return (
    <div className="flex items-center justify-center h-screen bg-slate-100">
      <div className="flex flex-col h-screen max-w-4xl w-full bg-white">
        {/* Professional Header */}
        <div className="bg-white border-b border-slate-200 px-5 py-3 shadow-sm">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="w-12 h-12 rounded-full bg-gradient-to-br from-teal-500 to-emerald-600 flex items-center justify-center text-white border-2 border-teal-200">
                <span className="font-semibold text-base">{doctor?.initials}</span>
              </div>
              <div>
                <p className="font-semibold text-slate-900 text-sm">{doctor?.name}</p>
                <p className="text-slate-600 text-xs">{doctor?.specialty}</p>
              </div>
            </div>
            <div className="text-right mr-3">
              <p className="text-xs font-semibold text-slate-700">
                {currentTime.toLocaleTimeString([], {
                  hour: '2-digit',
                  minute: '2-digit',
                })}
              </p>
              <p className="text-[11px] text-slate-500">
                {currentTime.toLocaleDateString('en-IN', {
                  day: 'numeric',
                  month: 'short',
                })}
              </p>
            </div>
            <button
              onClick={onEndCall}
              className="bg-red-50 hover:bg-red-100 text-red-600 p-2 rounded-full transition-colors font-semibold"
              title="End Consultation"
            >
              <Phone className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Messages Container */}
        <div className="flex-1 overflow-y-auto px-4 py-3 space-y-3 bg-white">
          {messages.map((msg) => (
            <div
              key={msg.id}
              className={`flex ${msg.sender === 'user' ? 'justify-end' : 'justify-start'}`}
            >
              <div
                className={`max-w-xs px-3 py-2 rounded-2xl text-sm ${
                  msg.sender === 'user'
                    ? 'bg-teal-600 text-white'
                    : 'bg-slate-100 text-slate-900'
                }`}
              >
                <p className="leading-relaxed">{msg.text}</p>
                <p
                  className={`text-xs mt-1.5 font-medium ${
                    msg.sender === 'user' ? 'text-teal-100' : 'text-slate-500'
                  }`}
                >
                  {msg.timestamp.toLocaleTimeString([], {
                    hour: '2-digit',
                    minute: '2-digit',
                  })}
                </p>
              </div>
            </div>
          ))}

          {isTyping && (
            <div className="flex justify-start">
              <div className="bg-slate-100 text-slate-900 px-3 py-2 rounded-2xl flex items-center gap-1.5">
                <div className="flex gap-1">
                  <div className="w-2 h-2 bg-slate-400 rounded-full animate-bounce"></div>
                  <div className="w-2 h-2 bg-slate-400 rounded-full animate-bounce" style={{ animationDelay: '0.1s' }}></div>
                  <div className="w-2 h-2 bg-slate-400 rounded-full animate-bounce" style={{ animationDelay: '0.2s' }}></div>
                </div>
              </div>
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>

        {/* Input Area */}
        <div className="bg-white border-t border-slate-200 px-4 py-3">
          <div className="flex gap-2 items-end">
            <input
              type="text"
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              onKeyPress={(e) => e.key === 'Enter' && handleSendMessage()}
              placeholder="Type your message..."
              className="flex-1 px-3 py-2 border border-slate-200 rounded-full focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-transparent text-sm placeholder-slate-500 transition-all"
            />
            <button
              onClick={handleSendMessage}
              disabled={!inputText.trim()}
              className="bg-teal-600 hover:bg-teal-700 disabled:opacity-50 disabled:cursor-not-allowed text-white p-2 rounded-full transition-colors flex-shrink-0"
              title="Send"
            >
              <Send className="w-5 h-5" />
            </button>
          </div>
          <p className="text-xs text-slate-500 mt-2 px-3">Encrypted & confidential</p>
        </div>
      </div>
    </div>
  );
};

function ChatCompletionScreen({
  consultationId,
  consultationType,
  assignedDoctor,
  scheduleDetails,
  onViewDashboard,
  onBackHome
}) {
  return (
    <div className="min-h-screen bg-gradient-to-b from-teal-50 to-slate-50 flex items-center justify-center px-6 py-8">
      <div className="max-w-md w-full text-center">
        <div className="bg-white rounded-2xl shadow-lg p-8">
          <div className="mb-6 flex justify-center">
            <div className="bg-green-100 p-4 rounded-full">
              <CheckCircle className="w-12 h-12 text-green-600" />
            </div>
          </div>

          {consultationType === 'scheduled' ? (
            <>
              <h2 className="text-2xl font-bold text-slate-900 mb-2">Your appointment is booked</h2>
              <p className="text-slate-600 text-base mb-6">
                Your chat appointment has been booked successfully. You can also see these details on your dashboard.
              </p>

              <div className="bg-slate-50 rounded-xl p-4 mb-6 text-left text-base">
                <p className="text-slate-600 mb-3"><strong>Appointment Details:</strong></p>
                <div className="space-y-2 text-slate-700 text-sm">
                  <p><strong>Doctor:</strong> {assignedDoctor?.name}</p>
                  <p><strong>Specialty:</strong> {assignedDoctor?.specialty}</p>
                  {scheduleDetails?.date && (
                    <p>
                      <strong>Date:</strong> {new Date(scheduleDetails.date).toLocaleDateString('en-IN', {
                        weekday: 'short',
                        day: 'numeric',
                        month: 'long',
                        year: 'numeric',
                      })}
                    </p>
                  )}
                  {scheduleDetails?.time && <p><strong>Time:</strong> {scheduleDetails.time}</p>}
                </div>
              </div>
            </>
          ) : (
            <>
              <h2 className="text-2xl font-bold text-slate-900 mb-2">Your consultation is completed</h2>
              <p className="text-slate-600 text-base mb-6">
                Thank you for chatting with our specialist. Your consultation details are saved and you can also view them on your dashboard.
              </p>

              <div className="bg-slate-50 rounded-xl p-4 mb-6 text-left text-base">
                <p className="text-slate-600 mb-3"><strong>Your Next Steps:</strong></p>
                <ul className="space-y-2 text-slate-600 text-sm">
                  <li>Consultation summary saved to your account</li>
                  <li>Chat transcript and diagnosis available on your dashboard</li>
                  <li>Follow-up details can be checked anytime</li>
                </ul>
              </div>

              <div className="mb-6 flex justify-center">
                <ConsultationRatingAction
                  consultationId={consultationId}
                  autoOpen
                  buttonClassName="inline-flex items-center rounded-xl bg-teal-600 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-teal-700"
                  alreadyRatedClassName="inline-flex items-center rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700"
                />
              </div>
            </>
          )}

          <div className="flex gap-3">
            <button
              onClick={onViewDashboard}
              className="flex-1 border border-slate-200 text-slate-700 font-bold py-3 rounded-xl hover:bg-slate-50 transition-colors text-base"
            >
              View Dashboard
            </button>
            <button
              onClick={onBackHome}
              className="flex-1 border border-slate-200 text-slate-700 font-bold py-3 rounded-xl hover:bg-slate-50 transition-colors text-base"
            >
              Back Home
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

// ============================================================================
// MAIN CHAT PAGE - Simplified with Video.jsx Steps
// ============================================================================
export default function ChatPage() {
  const navigate = useNavigate();
  const { isAuthenticated, user } = useAuth();
  const { syncConsultation } = useConsultationRatings();
  
  // Simple step-based state: 'landing', 'intake', 'payment', 'chat'
  const [step, setStep] = useState('landing');
  const [assignedDoctor, setAssignedDoctor] = useState(null);
  const [intakeData, setIntakeData] = useState(null);
  const [paymentData, setPaymentData] = useState(null);
  const [consultationType, setConsultationType] = useState('instant');
  const [scheduleDetails, setScheduleDetails] = useState(null);
  const [consultationId, setConsultationId] = useState(null);

  // Handle "Consult Now" button click
  const handleStartConsultation = () => {
    if (!isAuthenticated) {
      // User not authenticated - could show login modal here
      alert('Please login to start consultation');
      return;
    }
    setStep('intake');
  };

  // Handle Step 1 (Intake) completion
  const handleIntakeComplete = (result) => {
    console.log('Intake completed:', result);
    setIntakeData(result.intakeData);
    setAssignedDoctor(result.assignedDoctor);
    setConsultationType(result.type || 'instant');
    setScheduleDetails(result.schedule || null);
    setStep('payment');
  };

  // Handle Step 2 (Payment) completion
  const handlePaymentComplete = (result) => {
    console.log('Payment completed:', result);
    const nextConsultationId = consultationId || `chat-${Date.now()}`;

    setPaymentData(result);
    setConsultationId(nextConsultationId);
    syncConsultation({
      id: nextConsultationId,
      type: 'chat',
      doctorId: assignedDoctor?.id,
      doctorName: assignedDoctor?.name,
      specialty: assignedDoctor?.specialty,
      title: intakeData?.concernCategory || 'Chat consultation',
      status: 'active',
      createdAt: new Date().toISOString(),
    });
    setStep(consultationType === 'scheduled' ? 'completed' : 'chat');
  };

  // Handle back from intake
  const handleBackFromIntake = () => {
    setStep('landing');
    setIntakeData(null);
    setAssignedDoctor(null);
    setPaymentData(null);
    setConsultationType('instant');
    setScheduleDetails(null);
    setConsultationId(null);
  };

  // Handle back from payment
  const handleBackFromPayment = () => {
    setStep('intake');
  };

  const resetConsultation = () => {
    setStep('landing');
    setIntakeData(null);
    setAssignedDoctor(null);
    setPaymentData(null);
    setConsultationType('instant');
    setScheduleDetails(null);
    setConsultationId(null);
  };

  // Handle end consultation
  const handleEndConsultation = () => {
    if (consultationId) {
      syncConsultation({
        id: consultationId,
        type: 'chat',
        doctorId: assignedDoctor?.id,
        doctorName: assignedDoctor?.name,
        specialty: assignedDoctor?.specialty,
        title: intakeData?.concernCategory || 'Chat consultation',
        status: 'completed',
        completedAt: new Date().toISOString(),
      });
    }

    setStep('completed');
  };

  if (step === 'completed') {
    return (
      <ChatCompletionScreen
        consultationId={consultationId}
        consultationType={consultationType}
        assignedDoctor={assignedDoctor}
        scheduleDetails={scheduleDetails}
        onViewDashboard={() => navigate('/patient')}
        onBackHome={resetConsultation}
      />
    );
  }

  return (
    <>
      {/* STEP 1: Landing Page with Consult Now button */}
      {step === 'landing' && (
        <>
          <ConsultationLandingPage onStartConsultation={handleStartConsultation} />
          <Footer />
        </>
      )}

      {/* STEP 2: Intake Form (from Video.jsx) */}
      {step === 'intake' && (
        <div className="min-h-screen max-w-full mx-auto bg-gray-50">
          {/* Header with Step Indicator */}
          <div className="bg-white border-b border-gray-200 sticky top-0 z-40">
            <div className="max-w-full mx-auto px-4 sm:px-6 lg:px-8 py-4">
              <div className="flex max-w-full mx-auto items-center gap-4 mb-4">
                <button
                  onClick={handleBackFromIntake}
                  className="text-teal-600 hover:text-teal-700 font-semibold flex items-center gap-1 text-sm transition-colors"
                >
                  <ChevronLeft className="w-4 h-4" />
                  Back
                </button>
                <span className="text-gray-300">|</span>
                <h1 className="text-lg font-semibold text-gray-900">Chat Consultation</h1>
              </div>
              <ProgressIndicator currentStep={1} />
            </div>
          </div>

          {/* Step Content */}
          <div className="max-w-full mx-auto px-4 py-8">
            <Step1_IntakeAuth
              onComplete={handleIntakeComplete}
              initialData={intakeData}
              onRequireAuth={() => alert('Please login to continue')}
            />
          </div>
        </div>
      )}

      {/* STEP 3: Doctor Selection + Payment (from Video.jsx) */}
      {step === 'payment' && assignedDoctor && intakeData && (
        <div className="min-h-screen bg-gray-50">
          {/* Header with Step Indicator */}
          <div className="bg-white border-b border-gray-200 sticky top-0 z-50">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
              <div className="flex items-center gap-4 mb-4">
                <button
                  onClick={handleBackFromPayment}
                  className="text-teal-600 hover:text-teal-700 font-semibold flex items-center gap-1 text-sm transition-colors"
                >
                  <ChevronLeft className="w-4 h-4" />
                  Back
                </button>
                <span className="text-gray-300">|</span>
                <h1 className="text-lg font-semibold text-gray-900">Chat Consultation</h1>
              </div>
              <ProgressIndicator currentStep={2} />
            </div>
          </div>

          {/* Step Content */}
          <div className="max-w-3xl mx-auto px-4 py-8">
            <Step2_DoctorPayment
              doctor={assignedDoctor}
              intakeData={intakeData}
              consultationType={consultationType}
              schedule={scheduleDetails}
              onComplete={handlePaymentComplete}
              onBack={handleBackFromPayment}
            />
          </div>
        </div>
      )}

      {/* STEP 4: Chat Interface (existing Chat UI) */}
      {step === 'chat' && assignedDoctor && intakeData && (
        <ChatInterface
          doctor={assignedDoctor}
          patientInfo={intakeData}
          onEndCall={handleEndConsultation}
        />
      )}

      {step === 'completed' && (
        <div className="min-h-screen bg-gradient-to-b from-teal-50 to-slate-50 flex items-center justify-center px-6 py-8">
          <div className="max-w-md w-full text-center">
            <div className="bg-white rounded-2xl shadow-lg p-8">
              <div className="mb-6 flex justify-center">
                <div className="bg-green-100 p-4 rounded-full">
                  <CheckCircle className="w-12 h-12 text-green-600" />
                </div>
              </div>
              
              <h2 className="text-2xl font-bold text-slate-900 mb-2">Chat Consultation Completed ✅</h2>
              <p className="text-slate-600 text-base mb-6">
                Thank you for chatting with our specialist. Your chat history, diagnosis, and digital prescription have been saved securely.
              </p>

              <div className="bg-slate-50 rounded-xl p-4 mb-6 text-left text-base">
                <p className="text-slate-600 mb-3"><strong>Your Next Steps:</strong></p>
                <ul className="space-y-2 text-slate-600 text-sm">
                  <li>✓ Download your digital prescription</li>
                  <li>✓ View full chat transcript and diagnosis</li>
                  <li>✓ Continue messaging doctor for follow-ups (free within 24h)</li>
                  <li>✓ Access your complete health records anytime</li>
                </ul>
              </div>

              <div className="flex gap-3">
                <button
                  onClick={handleEndConsultation}
                  className="flex-1 border border-slate-200 text-slate-700 font-bold py-3 rounded-xl hover:bg-slate-50 transition-colors text-base"
                >
                  Back Home
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
      {step === 'landing' && <Footer />}
    </>
  );
}
