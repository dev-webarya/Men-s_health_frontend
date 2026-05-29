import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  CheckCircle, Users, Phone, Lock, DollarSign, Zap, Clock, FileText, Mic, MicOff,
  ChevronRight, Calendar, Star, Shield, Upload, Globe, ArrowLeft, User
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { openRazorpay } from '../utils/razorpay';
import BackButton from '../components/common/BackButton';
import Footer from '../components/layout/Footer';
import LoginModal from '../components/common/LoginModal';
import MensHealthIssuesSection from '../components/common/MensHealthIssuesSection';
import ConsultationTimingSelector from '../components/common/ConsultationTimingSelector';
import ConsultationRatingAction from '../components/common/ConsultationRatingAction';
import AudioConsultRoom from '../components/consultation/AudioConsultRoom';
import { useConsultationRatings } from '../context/ConsultationRatingContext';
import { buildLatestAppointmentData, saveLatestAppointment } from '../utils/latestAppointment';
import { buildConsultationRequestPayload } from '../utils/consultationTiming';
import { createDoctorConsultationRequest, updateDoctorConsultationRequest, updateDoctorRequestPayment } from '../services/doctorConsultationStore';
import { isFirstConsultationOfferAvailable, markFirstConsultationBooked } from '../utils/firstConsultationOffer';
import { audioConsultationApi, uploadApi } from '../apis/backendEndpoints';

function normalizeDoctor(doctor) {
  if (!doctor) return null;
  return {
    ...doctor,
    id: String(doctor.id || doctor.user_id || ''),
    name: doctor.name,
    initials: doctor.initials,
    specialty: doctor.specialty || doctor.specialization,
    experience: doctor.experience || doctor.experience_years,
    rating: doctor.rating,
    reviews: doctor.reviews,
    price: doctor.price ? Number(doctor.price) : doctor.audio_fee ? Number(doctor.audio_fee) : undefined,
    waitTime: doctor.waitTime || doctor.wait_time,
    available: doctor.available,
    color: doctor.color,
    image: doctor.image,
    tags: doctor.tags,
  };
}

async function uploadIntakeFiles(files = [], consultationId = 'audio-draft') {
  const uploads = [];
  for (const file of Array.from(files || [])) {
    if (file?.url || file?.file_url) {
      uploads.push(file);
      continue;
    }
    if (typeof File !== 'undefined' && file instanceof File) {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('folder', `mens-health/appointments/${consultationId}`);
      formData.append('doc_type', 'appointment_document');
      const uploaded = await uploadApi.uploadSingleFile(formData);
      uploads.push({
        name: uploaded.filename || file.name,
        file_name: uploaded.filename || file.name,
        url: uploaded.url,
        file_url: uploaded.url,
        download_url: uploaded.download_url || uploaded.url,
        type: file.type || uploaded.format,
        file_type: file.type || uploaded.format,
        size: uploaded.size || file.size,
        file_size: uploaded.size || file.size,
      });
      continue;
    }
    uploads.push(file);
  }
  return uploads;
}

async function fetchAutoAssignedAudioDoctor({ recommendedDoctor, concernCategory, language, city, instantEnabled }) {
  const recommended = normalizeDoctor(recommendedDoctor);
  if (recommended) return recommended;

  try {
    const response = await audioConsultationApi.getAvailableDoctors({
      concern_category_id: concernCategory,
      preferred_language: language,
      city,
      instant_enabled: instantEnabled,
    });
    const doctor = normalizeDoctor(response?.doctors?.[0]);
    if (doctor) return doctor;
  } catch (error) {
    console.error('Audio doctor lookup failed:', error);
  }

  return null;
}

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
                <div className={`w-8 h-8 sm:w-10 sm:h-10 rounded-full flex items-center justify-center font-bold text-xs sm:text-sm transition-all ${
                  currentStep === step.num
                    ? 'bg-[#00b8a7] text-white ring-2 sm:ring-4 ring-[#00b8a7]/20'
                    : currentStep > step.num
                    ? 'bg-green-500 text-white'
                    : 'bg-gray-200 text-gray-500'
                }`}>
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
                <div className={`flex-1 h-0.5 sm:h-1 mx-2 sm:mx-4 rounded-full transition-all ${
                  currentStep > step.num ? 'bg-green-500' : 'bg-gray-200'
                }`} />
              )}
            </React.Fragment>
          ))}
        </div>
      </div>
    </div>
  );
}

// ============================================================================
// LANDING PAGE (Audio Version)
// ============================================================================
function ConsultationLandingPage({ onStartConsultation }) {
  return (
    <div className="min-h-screen bg-white">
      {/* Hero Section */}
      <div className="relative text-white px-3 sm:px-6 overflow-hidden min-h-[200px] sm:min-h-[260px] md:min-h-[320px] flex items-center" style={{ backgroundImage: 'url(https://images.unsplash.com/photo-1576091160399-112ba8d25d1d?w=1600)', backgroundSize: 'cover', backgroundPosition: 'center' }}>
        <div className="absolute inset-0 bg-gradient-to-r from-teal-600/75 via-teal-500/72 to-emerald-600/70"></div>
        <div className="absolute top-3 sm:top-4 left-3 sm:left-6 z-20">
          <BackButton show={true} className="bg-white/10 text-white hover:bg-white/20 text-xs sm:text-sm px-2 py-1 sm:px-3 sm:py-2" />
        </div>
        <div className="max-w-7xl mx-auto w-full relative z-10 px-1 sm:px-0">
          <div className="space-y-2 sm:space-y-4">
            <div className="inline-block bg-white/20 backdrop-blur-sm px-2 sm:px-3 py-0.5 sm:py-1 rounded-full border border-white/30">
              <p className="text-[10px] sm:text-xs font-semibold text-white">🏥 Trusted Men's Health Platform</p>
            </div>
            <h1 className="text-xl sm:text-4xl md:text-5xl font-bold leading-tight tracking-tight">Men's Health Audio Consultations</h1>
            <p className="text-xs sm:text-base text-teal-50 leading-relaxed max-w-4xl">Expert medical advice via audio call for men's health issues - skin, hair loss, sexual health & fitness. Connect with specialists in minutes. 24/7 available.</p>
            <button onClick={onStartConsultation} className="bg-white text-teal-600 px-4 sm:px-8 py-1.5 sm:py-3 rounded-lg font-bold text-xs sm:text-base hover:bg-emerald-50 transition-all transform hover:scale-105 shadow-2xl flex items-center justify-center gap-2 w-fit mt-1 sm:mt-0">
              <Phone className="w-4 h-4 sm:w-5 sm:h-5" />
              Start Consultation
            </button>
          </div>
        </div>
      </div>
      {/* Benefits Section */}
      <div className="py-10 px-6 bg-white">
        <div className="max-w-7xl mx-auto">
          <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 mb-3 text-center">Why Choose Audio Consultations?</h2>
          <p className="text-center text-slate-700 text-sm sm:text-base mb-8 sm:mb-12 max-w-3xl mx-auto font-medium px-2">Experience healthcare reimagined with our convenient, secure, and affordable audio consultation platform. No waiting, no appointments, just instant access to qualified specialists.</p>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[
              { title: "Maximum Privacy", desc: "Voice-only means zero camera anxiety. Discuss sensitive issues without embarrassment.", subdesc: "100% Anonymous Option", image: "https://plus.unsplash.com/premium_photo-1661670286182-594fc380db0e?w=600&auto=format&fit=crop" },
              { title: "Instantly Connected", desc: "Average wait time: Less than 5 minutes. Doctor calls you directly on your phone.", subdesc: "Anytime, Anywhere", image: "https://images.unsplash.com/photo-1758691463333-c79215e8bc3b?w=600&auto=format&fit=crop" },
              { title: "Super Affordable", desc: "Starting from just ₹449. Save 40-50% compared to clinic visits.", subdesc: "Save up to 50% vs clinic visits", image: "https://plus.unsplash.com/premium_photo-1661720744861-caa87c576e2f?w=600&auto=format&fit=crop" }
            ].map((item, idx) => (
              <div key={idx} className="bg-gradient-to-br from-slate-50 to-slate-100 rounded-2xl overflow-hidden shadow-md hover:shadow-xl transition-all border border-slate-200">
                <img src={item.image} alt={item.title} className="w-full h-40 object-cover" />
                <div className="p-5">
                  <h3 className="font-bold text-slate-900 mb-2 text-lg sm:text-xl">{item.title}</h3>
                  <p className="text-slate-700 text-sm sm:text-base mb-2">{item.desc}</p>
                  <p className="text-teal-600 font-semibold text-xs sm:text-sm">{item.subdesc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* How It Works */}
      <div className="py-16 px-6 bg-white">
        <div className="max-w-6xl mx-auto">
          <h2 className="text-2xl sm:text-3xl md:text-4xl font-bold text-slate-900 mb-4 text-center">How Audio Consultations Work</h2>
          <p className="text-center text-slate-700 text-base sm:text-lg mb-8 sm:mb-12 max-w-3xl mx-auto font-medium px-2">A simple 4-step process to get expert medical advice.</p>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
            {[
              { step: "1", title: "Book & Verify", desc: "Enter your phone number and verify with OTP. Takes less than 2 minutes." },
              { step: "2", title: "Share Health Info", desc: "Fill a quick health form. Tell us about your symptoms and concerns." },
              { step: "3", title: "Connect & Consult", desc: "Doctor calls you at your preferred time. Discuss your concerns in detail." },
              { step: "4", title: "Get Prescription", desc: "Receive digital prescription and medical notes directly to your email." }
            ].map((item, idx) => (
              <div key={idx} className="relative">
                <div className="bg-gradient-to-br from-teal-50 to-emerald-50 rounded-2xl p-6 border-2 border-teal-200 h-full">
                  <div className="w-10 h-10 sm:w-12 sm:h-12 bg-gradient-to-r from-teal-600 to-emerald-600 text-white rounded-full flex items-center justify-center font-bold text-lg sm:text-xl mb-3 sm:mb-4">{item.step}</div>
                  <h3 className="font-bold text-slate-900 mb-2 text-lg sm:text-xl">{item.title}</h3>
                  <p className="text-slate-700 text-sm sm:text-base">{item.desc}</p>
                </div>
                {idx < 3 && <div className="hidden md:block absolute top-1/2 -right-3 w-6 h-1 bg-teal-600 z-10 transform -translate-y-1/2"></div>}
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* What Happens During Consultation */}
      <div className="py-10 px-6 bg-gradient-to-b from-slate-50 to-white">
        <div className="max-w-6xl mx-auto">
          <h2 className="text-2xl sm:text-3xl md:text-4xl font-bold text-slate-900 mb-4 text-center">What Happens During Your Audio Consultation?</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {[
              { icon: "📞", title: "Doctor Calls You", desc: "Your assigned doctor calls you directly on your registered phone number." },
              { icon: "👂", title: "Listen Carefully", desc: "Doctor will patiently listen to your symptoms, concerns, and medical history." },
              { icon: "💭", title: "Ask Questions", desc: "Feel free to ask any medical questions. Doctor will explain clearly." },
              { icon: "💊", title: "Get Prescription", desc: "Receive a digital prescription valid at any pharmacy across India." }
            ].map((item, idx) => (
              <div key={idx} className="bg-white rounded-2xl p-6 border-2 border-slate-200 hover:border-teal-500 hover:shadow-2xl transition-all duration-300 transform hover:scale-105 cursor-pointer group">
                <div className="text-4xl sm:text-5xl mb-3 sm:mb-4 group-hover:scale-110 transition-transform duration-300">{item.icon}</div>
                <h3 className="font-bold text-slate-900 mb-2 sm:mb-3 text-base sm:text-lg group-hover:text-teal-600 transition-colors">{item.title}</h3>
                <p className="text-slate-700 text-xs sm:text-sm leading-relaxed">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      <MensHealthIssuesSection className="bg-white" />

      {/* Previous compact health issue cards hidden; shared full issue list is shown above. */}
      <div className="hidden">
        <div className="max-w-6xl mx-auto">
          <h2 className="text-2xl sm:text-3xl md:text-4xl font-bold text-slate-900 mb-4 text-center">Common Health Issues We Treat</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[
              { issue: "Sexual Health", icon: "❤️", concerns: ["Erectile Dysfunction", "Premature Ejaculation", "Low Libido", "Performance Anxiety"], why: "Audio is perfect for intimate discussions." },
              { issue: "Hair & Scalp", icon: "💇", concerns: ["Hair Loss", "Pattern Baldness", "Scalp Infections", "Hair Thinning"], why: "Doctor diagnoses through description." },
              { issue: "Skin Problems", icon: "🩹", concerns: ["Acne & Pimples", "Eczema", "Fungal Infections", "Psoriasis"], why: "Describe your skin condition clearly." },
              { issue: "Mental Health", icon: "🧠", concerns: ["Stress & Anxiety", "Depression", "Sleep Issues", "Relationship Concerns"], why: "Talk openly about psychological issues." },
              { issue: "Fitness & Nutrition", icon: "💪", concerns: ["Weight Management", "Muscle Building", "Diet Plans", "Wellness Coaching"], why: "Get personalized fitness advice." },
              { issue: "General Men's Health", icon: "🏥", concerns: ["Prostate Health", "Testosterone Issues", "General Check-ups", "Preventive Care"], why: "Comprehensive health consultation." }
            ].map((item, idx) => (
              <div key={idx} className="bg-gradient-to-br from-slate-50 to-slate-100 rounded-2xl p-6 border-2 border-slate-200 hover:shadow-xl transition-all">
                <div className="text-4xl sm:text-5xl mb-2 sm:mb-3">{item.icon}</div>
                <h3 className="font-bold text-slate-900 mb-2 sm:mb-3 text-lg sm:text-xl">{item.issue}</h3>
                <div className="space-y-2 mb-4">
                  {item.concerns.map((concern, cidx) => (
                    <p key={cidx} className="text-slate-700 text-sm flex items-center gap-2"><span className="w-1.5 h-1.5 bg-teal-600 rounded-full"></span>{concern}</p>
                  ))}
                </div>
                <p className="text-teal-700 font-semibold text-sm bg-teal-50 p-3 rounded-lg">{item.why}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Prepare Section */}
      <div className="py-10 px-6 bg-gradient-to-r from-teal-50 to-emerald-50">
        <div className="max-w-6xl mx-auto">
          <h2 className="text-2xl sm:text-3xl md:text-4xl font-bold text-slate-900 mb-4 text-center">Prepare for Your Audio Consultation</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            <div className="bg-white rounded-2xl p-8 border-2 border-teal-200">
              <h3 className="text-xl sm:text-2xl font-bold text-slate-900 mb-4 sm:mb-6 flex items-center gap-2 sm:gap-3"><span className="w-8 h-10 sm:w-10 sm:h-10 bg-teal-600 text-white rounded-full flex items-center justify-center font-bold text-sm sm:text-base">✓</span>Have Ready</h3>
              <ul className="space-y-4">
                {["Your phone fully charged", "Quiet, private place", "Medical reports if any", "List of current medicines", "Pen and paper", "Camera to share photos if needed"].map((item, idx) => (
                  <li key={idx} className="flex items-start gap-3 text-slate-700"><span className="text-teal-600 font-bold mt-1">→</span><span className="text-base">{item}</span></li>
                ))}
              </ul>
            </div>
            <div className="bg-white rounded-2xl p-8 border-2 border-emerald-200">
              <h3 className="text-xl sm:text-2xl font-bold text-slate-900 mb-4 sm:mb-6 flex items-center gap-2 sm:gap-3"><span className="w-8 h-10 sm:w-10 sm:h-10 bg-emerald-600 text-white rounded-full flex items-center justify-center font-bold text-sm sm:text-base">?</span>Ready to Discuss</h3>
              <ul className="space-y-4">
                {["When your health issue started", "What makes it better or worse", "Previous treatments tried", "Family history", "Your lifestyle", "Any allergies"].map((item, idx) => (
                  <li key={idx} className="flex items-start gap-3 text-slate-700"><span className="text-emerald-600 font-bold mt-1">→</span><span className="text-base">{item}</span></li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </div>

      {/* Why Audio Better */}
      <div className="py-10 px-6 bg-white">
        <div className="max-w-6xl mx-auto">
          <h2 className="text-2xl sm:text-3xl md:text-4xl font-bold text-slate-900 mb-4 text-center">Why Audio Consultations Work Best</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {[
              { title: "Better Description", desc: "Describe symptoms more accurately without visual distractions.", icon: "📝" },
              { title: "Honest Discussions", desc: "Open up more easily about intimate issues when no camera.", icon: "🤝" },
              { title: "No Embarrassment", desc: "Zero embarrassment for sensitive health concerns.", icon: "😌" },
              { title: "Full Attention", desc: "Doctor focuses 100% on listening and understanding.", icon: "👂" }
            ].map((item, idx) => (
              <div key={idx} className="bg-gradient-to-br from-teal-50 via-slate-50 to-emerald-50 rounded-2xl p-6 border-2 border-slate-200 hover:border-teal-500 hover:shadow-2xl transition-all duration-300 transform hover:scale-105 cursor-pointer group">
                <div className="text-4xl sm:text-5xl mb-3 sm:mb-4 group-hover:scale-125 transition-transform duration-300 inline-block">{item.icon}</div>
                <h3 className="font-bold text-slate-900 mb-2 text-base sm:text-lg group-hover:text-teal-600 transition-colors">{item.title}</h3>
                <p className="text-slate-700 text-xs sm:text-sm leading-relaxed">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* FAQ Section */}
      <div className="py-10 px-6 bg-gradient-to-b from-white via-slate-50 to-white">
        <div className="max-w-4xl mx-auto">
          <h2 className="text-2xl sm:text-3xl md:text-4xl font-bold text-slate-900 mb-4 text-center">Frequently Asked Questions</h2>
          <div className="space-y-4">
            {[
              { q: "How is audio consultation different from video?", a: "Audio consultations are voice-only calls. There's no camera, no visual expectations, and complete anonymity." },
              { q: "Is my privacy really guaranteed?", a: "100% Yes. We use military-grade encryption. Your data is protected by HIPAA-compliant systems." },
              { q: "Can I get prescription from audio consultation?", a: "Absolutely. You get a digital prescription valid at any pharmacy in India." },
              { q: "What if doctor needs physical examination?", a: "Audio consultations are for conditions that don't need physical exam. If needed, doctor will recommend in-person visit." }
            ].map((item, idx) => (
              <details key={idx} className="group bg-white border-2 border-slate-200 rounded-2xl p-6 cursor-pointer hover:border-teal-600 transition-all">
                <summary className="flex items-center justify-between font-bold text-slate-900 text-base sm:text-lg">{item.q}<span className="text-xl sm:text-2xl group-open:rotate-180 transition-transform text-teal-600">+</span></summary>
                <p className="text-slate-700 text-sm sm:text-base mt-3 sm:mt-4 leading-relaxed">{item.a}</p>
              </details>
            ))}
          </div>
        </div>
      </div>

      {/* Stats */}
      <div className="py-10 px-4 sm:px-6 bg-gradient-to-r from-slate-900 to-slate-800 text-white">
        <div className="max-w-6xl mx-auto">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 sm:gap-6 text-center">
            <div><div className="text-2xl sm:text-4xl font-bold text-teal-400 mb-1">50K+</div><p className="text-slate-300 text-xs sm:text-base">Men Treated</p></div>
            <div><div className="text-2xl sm:text-4xl font-bold text-teal-400 mb-1">200+</div><p className="text-slate-300 text-xs sm:text-base">Audio Specialists</p></div>
            <div><div className="text-2xl sm:text-4xl font-bold text-teal-400 mb-1">4.9★</div><p className="text-slate-300 text-xs sm:text-base">Rating</p></div>
            <div><div className="text-2xl sm:text-4xl font-bold text-teal-400 mb-1">24/7</div><p className="text-slate-300 text-xs sm:text-base">Available</p></div>
          </div>
        </div>
      </div>

      {/* Final CTA */}
      <div className="py-10 px-4 sm:px-6 bg-white border-t-4 border-teal-600">
        <div className="max-w-4xl mx-auto text-center">
          <h2 className="text-3xl sm:text-4xl md:text-5xl font-bold text-slate-900 mb-4">Ready to Consult?</h2>
          <p className="text-base sm:text-xl text-slate-800 mb-6 sm:mb-8 font-semibold px-2">Get expert medical advice from specialized men's health doctors. 100% voice-only.</p>
          <button onClick={onStartConsultation} className="bg-gradient-to-r from-teal-600 to-emerald-600 text-white px-8 sm:px-12 py-3 sm:py-4 rounded-xl font-bold text-sm sm:text-lg hover:from-teal-700 hover:to-emerald-700 transition-all transform hover:scale-105 shadow-lg flex items-center justify-center gap-2 mx-auto">
            <Phone className="w-6 h-6" />
            Start Audio Consultation
          </button>
        </div>
      </div>
      <Footer />
    </div>
  );
}

// ============================================================================
// STEP 1: AUTH + INTAKE FORM (Copied from Video.jsx)
// ============================================================================
function Step1_IntakeAuth({ onComplete, initialData, onRequireAuth }) {
  const { isAuthenticated, user } = useAuth();

  const [consultationMode, setConsultationMode] = useState(initialData?.consultationType || 'instant');
  const [selectedDate, setSelectedDate] = useState(initialData?.scheduleDate || '');
  const [selectedTime, setSelectedTime] = useState(initialData?.scheduleTime || '');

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

  const handleSubmit = async () => {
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
      const consultationId = `audio-${Date.now()}`;
      const uploadedFiles = await uploadIntakeFiles(intakeData.files, consultationId);
      const submissionIntakeData = {
        ...intakeData,
        files: uploadedFiles,
        uploadedReports: uploadedFiles,
        consultationType: requestPayload.type,
        scheduleDate: requestPayload.date || '',
        scheduleTime: requestPayload.time || '',
      };
      let intakeResponse = null;
      try {
        intakeResponse = await audioConsultationApi.submitIntake({
          ...submissionIntakeData,
          consultation_id: consultationId,
        });
      } catch (error) {
        console.error('Audio intake API failed, using local fallback flow:', error);
      }
      const doctor = await fetchAutoAssignedAudioDoctor({
        recommendedDoctor: intakeResponse?.recommended_doctor,
        concernCategory: submissionIntakeData.concernCategory,
        language: submissionIntakeData.language,
        city: submissionIntakeData.city,
        instantEnabled: requestPayload.type !== 'scheduled',
      });
      if (!doctor) {
        setErrors({
          submit: 'No approved audio doctor is available in database right now. Please add/approve a real doctor and try again.',
        });
        return;
      }

      const isBackendConsultation = Boolean(intakeResponse?.consultation_id);
      const nextConsultationId = intakeResponse?.consultation_id || consultationId;
      const doctorRequest = createDoctorConsultationRequest({
        id: nextConsultationId,
        consultationId: nextConsultationId,
        type: 'Audio',
        doctor,
        intakeData: submissionIntakeData,
        schedule: requestPayload.type === 'scheduled'
          ? { date: requestPayload.date, time: requestPayload.time }
          : null,
        status: requestPayload.type === 'scheduled' ? 'scheduled' : 'awaiting_payment',
        paymentStatus: 'pending',
      });
      const appointmentData = await buildLatestAppointmentData(submissionIntakeData, 'Audio');
      saveLatestAppointment(appointmentData);
      onComplete({
        consultationId: nextConsultationId,
        isBackendConsultation,
        backendIntake: intakeResponse,
        doctorRequestId: doctorRequest.id,
        type: requestPayload.type,
        intakeData: submissionIntakeData,
        requestPayload,
        assignedDoctor: doctor,
        schedule: requestPayload.type === 'scheduled'
          ? { date: requestPayload.date, time: requestPayload.time }
          : null,
      });
    } catch (error) {
      console.error('Error assigning doctor:', error);
      setErrors({ submit: 'Something went wrong. Please try again.' });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto px-3 sm:px-4 py-4 sm:py-6">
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
            {errors.language && <p className="text-red-500 text-sm mt-2">{errors.language}</p>}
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
function Step2_DoctorPayment({ consultationId, doctor, intakeData = {}, onComplete, onBack }) {
  const [isFreeOfferAvailable, setIsFreeOfferAvailable] = useState(() => isFirstConsultationOfferAvailable());
  const [paymentMethod, setPaymentMethod] = useState('now');
  const [isProcessing, setIsProcessing] = useState(false);

  const handlePayment = (selectedMethod = paymentMethod) => {
    if (isProcessing) return;

    if (selectedMethod === 'free') {
      if (!isFreeOfferAvailable) {
        setPaymentMethod('now');
        return;
      }

      markFirstConsultationBooked('audio-free');
      setIsFreeOfferAvailable(false);
      onComplete({ paymentId: 'free-consultation', status: 'success', amount: 0, payment_method: 'free' });
      return;
    }

    setIsProcessing(true);
    openRazorpay({
      amount: doctor.price,
      doctorName: doctor.name,
      consultType: 'Audio',
      consultationId,
      doctorId: doctor.id,
      customerName: intakeData?.fullName || intakeData?.aliasName || 'Patient',
      customerEmail: intakeData?.email || 'patient@demo.com',
      customerPhone: intakeData?.phoneNumber || '8382998889',
      onSuccess: ({ paymentId, orderId, signature }) => {
        markFirstConsultationBooked('audio-paid');
        setIsFreeOfferAvailable(false);
        setIsProcessing(false);
        onComplete({ paymentId, orderId, signature, status: 'success', amount: doctor.price, payment_method: 'razorpay' });
      },
      onDismiss: () => {
        setIsProcessing(false);
      },
      onError: (error) => {
        console.error('Razorpay error:', error);
        alert(error?.message || 'Payment failed. Please try again.');
        setIsProcessing(false);
      },
    });
  };

  return (
    <div className="max-w-2xl mx-auto px-4 py-6">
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
              <p className="font-medium text-gray-900">{intakeData?.concernCategory || '—'}</p>
            </div>
            <div>
              <p className="text-gray-500">Language</p>
              <p className="font-medium text-gray-900">{intakeData?.language || '—'}</p>
            </div>
            <div>
              <p className="text-gray-500">Privacy</p>
              <p className="font-medium text-gray-900">{intakeData?.useAlias ? 'Alias' : 'Standard'}</p>
            </div>
          </div>
        </div>

        {/* Payment Options */}
        <div className="mb-6">
          <h4 className="font-semibold text-gray-900 mb-3">Choose Payment</h4>
          <div className="space-y-2">
            <button
              onClick={() => isFreeOfferAvailable && setPaymentMethod('free')}
              disabled={!isFreeOfferAvailable || isProcessing}
              className={`w-full p-3 rounded-lg border text-left flex items-center justify-between transition-all ${
                paymentMethod === 'free'
                  ? 'border-[#00b8a7] bg-[#00b8a7]/5'
                  : isFreeOfferAvailable
                    ? 'border-gray-200 hover:border-gray-300'
                    : 'border-gray-200 bg-gray-50 opacity-60 cursor-not-allowed'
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
                  <p className="text-xs text-gray-500">{isFreeOfferAvailable ? 'Start at no cost' : 'Available only on first booking'}</p>
                </div>
              </div>
              <span className="font-bold text-green-600">₹0</span>
            </button>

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
                  <p className="text-xs text-gray-500">Demo payment only</p>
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
            onClick={() => handlePayment()}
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
// STEP 3: AUDIO CALL INTERFACE (Existing - UNCHANGED)
// ============================================================================
function Step3_AudioCall({ doctor, onComplete }) {
  const [callDuration, setCallDuration] = useState(0);
  const [isMuted, setIsMuted] = useState(false);
  const [isCallConnected, setIsCallConnected] = useState(false);

  // Call duration timer
  useEffect(() => {
    let timer;
    if (isCallConnected) {
      timer = setInterval(() => setCallDuration(prev => prev + 1), 1000);
    }
    return () => clearInterval(timer);
  }, [isCallConnected]);

  // Simulate call connection
  useEffect(() => {
    const connectTimer = setTimeout(() => setIsCallConnected(true), 2000);
    return () => clearTimeout(connectTimer);
  }, []);

  const formatDuration = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  };

  const handleEndCall = () => {
    onComplete(callDuration);
  };

  return (
    <div className="fixed inset-0 bg-slate-900 flex flex-col items-center justify-center px-4 py-4">
      <div className="text-white text-center mb-4">
        <h2 className="text-2xl font-bold mb-1">{doctor.name}</h2>
        <p className="text-slate-300 text-sm">{doctor.specialty}</p>
      </div>

      {isCallConnected && (
        <div className="bg-slate-800 px-4 py-2 rounded-lg mb-6 border border-slate-700">
          <p className="text-white font-bold text-xl">{formatDuration(callDuration)}</p>
        </div>
      )}

      <p className="text-slate-300 mb-8 text-sm">{isCallConnected ? 'Call Connected' : 'Connecting...'}</p>

      <div className="flex flex-col gap-3 w-full max-w-xs">
        <button
          onClick={() => setIsMuted(!isMuted)}
          className={`w-14 h-14 rounded-full mx-auto flex items-center justify-center transition-all ${
            isMuted ? 'bg-red-600 hover:bg-red-700 text-white' : 'bg-teal-600 hover:bg-teal-700 text-white'
          }`}
        >
          {isMuted ? <MicOff className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
        </button>

        <button
          onClick={handleEndCall}
          className="w-full bg-red-600 hover:bg-red-700 text-white font-bold py-2 rounded-lg transition-all flex items-center justify-center gap-2 text-sm"
        >
          <Phone className="w-4 h-4" /> End Call
        </button>
      </div>
    </div>
  );
} // Added missing closing brace here

// SUCCESS SCREEN (For Completed Consultations)
// ============================================================================
function SuccessScreen({ consultationId, doctor, onReset, isScheduled, schedule }) {
  const navigate = useNavigate();

  if (isScheduled) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-teal-50 via-emerald-50 to-cyan-50 flex items-center justify-center px-6 py-8">
        <div className="bg-white rounded-2xl shadow-2xl p-8 max-w-lg w-full">
          <div className="text-center">
            <div className="w-20 h-20 bg-[#00b8a7]/10 rounded-full flex items-center justify-center mx-auto mb-4">
              <CheckCircle className="w-10 h-10 text-[#00b8a7]" />
            </div>
            <h2 className="text-3xl font-bold text-gray-900 mb-2">Appointment Booked!</h2>
            <p className="text-gray-500 mb-6">Your audio consultation has been scheduled.</p>

            <div className="bg-gray-50 rounded-xl p-5 mb-6 text-left space-y-3">
              <div className="flex items-center gap-3">
                <img src={doctor?.image} alt={doctor?.name} className="w-12 h-12 rounded-full object-cover" />
                <div>
                  <p className="font-semibold text-gray-900">{doctor?.name}</p>
                  <p className="text-sm text-gray-500">{doctor?.specialty}</p>
                </div>
              </div>
              {schedule && (
                <div className="border-t border-gray-200 pt-3 space-y-2">
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-500">Date</span>
                    <span className="font-medium text-gray-900">{new Date(schedule.date).toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'long', year: 'numeric' })}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-500">Time</span>
                    <span className="font-medium text-gray-900">{schedule.time}</span>
                  </div>
                </div>
              )}
            </div>

            <div className="flex gap-3">
              <button
                onClick={() => navigate('/patient')}
                className="flex-1 bg-[#00b8a7] text-white py-3 rounded-xl font-bold hover:bg-[#00897b] transition-colors"
              >
                Go to Dashboard
              </button>
              <button
                onClick={onReset}
                className="flex-1 border border-gray-300 text-gray-700 py-3 rounded-xl font-medium hover:bg-gray-50 transition-colors"
              >
                Back to Home
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-emerald-50 via-teal-50 to-cyan-50 flex items-center justify-center px-6 py-8">
      <div className="bg-white rounded-2xl shadow-2xl p-8 max-w-2xl w-full">
        <div className="text-center">
          <h2 className="text-4xl font-bold text-slate-900 mb-3">Consultation Completed!</h2>
          <p className="text-teal-600 font-semibold text-xl mb-8">Your consultation with {doctor?.name} has been completed successfully.</p>

          <div className="bg-gradient-to-r from-green-50 to-emerald-50 rounded-xl p-6 mb-8 border-2 border-green-200">
            <div className="space-y-4">
              <div className="flex items-center gap-3 text-left">
                <div className="w-8 h-8 rounded-full bg-green-600 flex items-center justify-center text-white font-bold">✓</div>
                <span className="text-slate-700 text-lg">Consultation completed</span>
              </div>
              <div className="flex items-center gap-3 text-left">
                <div className="w-8 h-8 rounded-full bg-green-600 flex items-center justify-center text-white font-bold">✓</div>
                <span className="text-slate-700 text-lg">Digital prescription sent to your email</span>
              </div>
              <div className="flex items-center gap-3 text-left">
                <div className="w-8 h-8 rounded-full bg-green-600 flex items-center justify-center text-white font-bold">✓</div>
                <span className="text-slate-700 text-lg">Medical notes saved to your account</span>
              </div>
            </div>
          </div>

          <div className="mb-6 flex justify-center">
            <ConsultationRatingAction
              consultationId={consultationId}
              autoOpen
              buttonClassName="inline-flex items-center rounded-xl bg-teal-600 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-teal-700"
              alreadyRatedClassName="inline-flex items-center rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700"
            />
          </div>

          <button onClick={onReset} className="w-full bg-gradient-to-r from-teal-600 to-emerald-600 hover:from-teal-700 hover:to-emerald-700 text-white font-bold py-3 rounded-xl transition-colors text-lg">
            Back to Home
          </button>
        </div>
      </div>
    </div>
  );
}

// ============================================================================
// MAIN AUDIO PAGE - 3 Step Flow (Like Video.jsx)
// ============================================================================
const AUDIO_FLOW_STORAGE_KEY = 'audio_consultation_flow';

export default function AudioPage() {
  const { isAuthenticated } = useAuth();
  const { syncConsultation } = useConsultationRatings();

  const [persistedFlow] = useState(() => {
    try {
      const saved = localStorage.getItem(AUDIO_FLOW_STORAGE_KEY);
      return saved ? JSON.parse(saved) : null;
    } catch (error) {
      console.error('Error loading saved consultation:', error);
      return null;
    }
  });

  const [currentStep, setCurrentStep] = useState(() => persistedFlow?.currentStep === 'waiting' ? 3 : persistedFlow?.currentStep ?? 0);
  const [flowType, setFlowType] = useState(() => persistedFlow?.flowType || null);
  const [flowData, setFlowData] = useState(() => persistedFlow?.flowData || {
    consultationId: null,
    doctorRequestId: null,
    intakeData: null,
    assignedDoctor: null,
    paymentStatus: null,
    consultationStatus: 'pending',
    schedule: null,
  });

  const [showLoginModal, setShowLoginModal] = useState(false);
  const [pendingAction, setPendingAction] = useState(null);

  useEffect(() => {
    if (currentStep === 0) {
      localStorage.removeItem(AUDIO_FLOW_STORAGE_KEY);
      return;
    }

    localStorage.setItem(AUDIO_FLOW_STORAGE_KEY, JSON.stringify({ currentStep, flowType, flowData }));
  }, [currentStep, flowType, flowData]);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [currentStep]);

  const handleStartConsultation = () => {
    if (!isAuthenticated) {
      setPendingAction('startConsultation');
      setShowLoginModal(true);
      return;
    }
    setFlowType(null);
    setCurrentStep(1);
    setFlowData({
      consultationId: null,
      doctorRequestId: null,
      intakeData: null,
      assignedDoctor: null,
      paymentStatus: null,
      consultationStatus: 'pending',
      schedule: null,
    });
  };

  const handleRequireAuth = () => {
    setPendingAction('submitIntake');
    setShowLoginModal(true);
  };

  const handleLoginSuccess = () => {
    setShowLoginModal(false);
    if (pendingAction === 'startConsultation') {
      setFlowType(null);
      setCurrentStep(1);
      setFlowData({
        consultationId: null,
        doctorRequestId: null,
        intakeData: null,
        assignedDoctor: null,
        paymentStatus: null,
        consultationStatus: 'pending',
        schedule: null,
      });
    }
    setPendingAction(null);
  };

  const handleStep1Complete = (data) => {
    if (data.type === 'scheduled') {
      setFlowType('scheduled');
      setFlowData(prev => ({
        ...prev,
        consultationId: data.consultationId,
        doctorRequestId: data.doctorRequestId,
        intakeData: data.intakeData,
        assignedDoctor: data.assignedDoctor,
        schedule: data.schedule,
      }));
      setCurrentStep(2);
    } else {
      setFlowType('instant');
      setFlowData(prev => ({
        ...prev,
        consultationId: data.consultationId,
        doctorRequestId: data.doctorRequestId,
        intakeData: data.intakeData,
        assignedDoctor: data.assignedDoctor
      }));
      setCurrentStep(2);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleStep2Complete = async (paymentData) => {
    const nextConsultationId = flowData.consultationId || `audio-${Date.now()}`;
    const nextDoctorRequestId = flowData.doctorRequestId || nextConsultationId;
    let assignedDoctor = flowData.assignedDoctor;
    let paymentResponse = null;
    let assignmentResponse = null;
    let sessionResponse = null;
    let joinResponse = null;
    let startResponse = null;
    let isBackendSessionReady = false;
    const preferredDoctorId = assignedDoctor?.id || assignedDoctor?.user_id || flowData.assignedDoctor?.id || '';
    const paymentPayload = {
      ...paymentData,
      amount: paymentData.amount ?? flowData.assignedDoctor?.price ?? 599,
      currency: 'INR',
      preferred_doctor_id: preferredDoctorId,
    };

    try {
      paymentResponse = await audioConsultationApi.savePayment(nextConsultationId, paymentPayload);
      assignedDoctor = normalizeDoctor(paymentResponse?.assigned_doctor) || assignedDoctor;
    } catch (error) {
      console.error('Unable to save audio payment, trying backend auto-assign fallback:', error);
    }

    if (!paymentResponse?.assigned_doctor && paymentPayload.status === 'success') {
      try {
        assignmentResponse = await audioConsultationApi.autoAssignDoctor(nextConsultationId, {
          payment_status: 'success',
          preferred_doctor_id: preferredDoctorId,
          concern_category_id: flowData.intakeData?.concernCategory,
          preferred_language: flowData.intakeData?.language,
          city: flowData.intakeData?.city,
          intake_data: flowData.intakeData || {},
          payment_data: paymentPayload,
        });
        assignedDoctor = normalizeDoctor(assignmentResponse?.doctor) || assignedDoctor;
      } catch (error) {
        console.error('Unable to auto-assign audio doctor, continuing with local audio room:', error);
      }
    }

    const hasBackendDoctor = Boolean(paymentResponse?.assigned_doctor || assignmentResponse?.assigned);
    if (hasBackendDoctor) {
      try {
        sessionResponse = await audioConsultationApi.createSession(nextConsultationId, {});
        joinResponse = await audioConsultationApi.joinSession(nextConsultationId, {});
        startResponse = await audioConsultationApi.startSession(nextConsultationId, {});
        isBackendSessionReady = true;
      } catch (error) {
        console.error('Unable to open backend audio session, using local audio room:', error);
      }
    }

    const nextPaymentStatus = {
      ...paymentData,
      backendPayment: paymentResponse,
      backendAssignment: assignmentResponse,
      backendSession: sessionResponse,
      backendJoin: joinResponse,
      backendStart: startResponse,
      isBackendSessionReady,
    };

    updateDoctorRequestPayment(
      nextDoctorRequestId,
      nextPaymentStatus,
      flowType === 'scheduled' ? 'scheduled' : 'active'
    );

    setFlowData(prev => ({
      ...prev,
      consultationId: nextConsultationId,
      assignedDoctor,
      paymentStatus: nextPaymentStatus,
      consultationStatus: 'active',
    }));

    syncConsultation({
      id: nextConsultationId,
      type: 'audio',
      doctorId: assignedDoctor?.id,
      doctorName: assignedDoctor?.name,
      specialty: assignedDoctor?.specialty,
      title: flowData.intakeData?.concernCategory || 'Audio consultation',
      status: 'active',
      createdAt: new Date().toISOString(),
    });

    if (flowType === 'scheduled') {
      setCurrentStep('success');
    } else {
      setCurrentStep(3);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleAudioRoomComplete = (finalDuration) => {
    setFlowData(prev => ({
      ...prev,
      callDuration: finalDuration,
      consultationStatus: 'completed',
    }));

    if (flowData.consultationId) {
      updateDoctorConsultationRequest(flowData.doctorRequestId || flowData.consultationId, {
        status: 'completed',
        notificationRead: true,
      });
      syncConsultation({
        id: flowData.consultationId,
        type: 'audio',
        doctorId: flowData.assignedDoctor?.id,
        doctorName: flowData.assignedDoctor?.name,
        specialty: flowData.assignedDoctor?.specialty,
        title: flowData.intakeData?.concernCategory || 'Audio consultation',
        status: 'completed',
        completedAt: new Date().toISOString(),
      });
    }
  };

  const handleBackToStep1 = () => {
    setCurrentStep(1);
  };

  const handleBackOneStep = () => {
    if (currentStep === 1) {
      setFlowType(null);
      setCurrentStep(0);
      setFlowData({
        consultationId: null,
        doctorRequestId: null,
        intakeData: null,
        assignedDoctor: null,
        paymentStatus: null,
        consultationStatus: 'pending',
        schedule: null,
      });
      localStorage.removeItem(AUDIO_FLOW_STORAGE_KEY);
      return;
    }

    if (currentStep === 2) {
      setCurrentStep(1);
      return;
    }

    if (currentStep === 3) {
      if (flowData.consultationStatus === 'completed') {
        setFlowType(null);
        setCurrentStep(0);
        setFlowData({
          consultationId: null,
          doctorRequestId: null,
          intakeData: null,
          assignedDoctor: null,
          paymentStatus: null,
          consultationStatus: 'pending',
          schedule: null,
        });
        localStorage.removeItem(AUDIO_FLOW_STORAGE_KEY);
        return;
      }

      setCurrentStep(2);
      return;
    }

    if (currentStep === 'success') {
      setCurrentStep(flowType === 'scheduled' ? 2 : 3);
    }
  };

  const handleReset = () => {
    setFlowType(null);
    setCurrentStep(0);
    setFlowData({
      consultationId: null,
      doctorRequestId: null,
      intakeData: null,
      assignedDoctor: null,
      paymentStatus: null,
      consultationStatus: 'pending',
      schedule: null,
    });
    localStorage.removeItem(AUDIO_FLOW_STORAGE_KEY);
  };

  // Landing page view
  if (currentStep === 0) {
    return (
      <>
        <ConsultationLandingPage onStartConsultation={handleStartConsultation} />
        <LoginModal
          isOpen={showLoginModal}
          onClose={() => setShowLoginModal(false)}
          onSuccess={handleLoginSuccess}
        />
      </>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <LoginModal
        isOpen={showLoginModal}
        onClose={() => setShowLoginModal(false)}
        onSuccess={handleLoginSuccess}
      />

      {/* Header */}
      <div className="bg-white border-b border-gray-200">
        <div className="max-w-6xl mx-auto px-3 sm:px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-2 sm:gap-4">
            <button
              onClick={handleBackOneStep}
              className="text-gray-600 hover:text-gray-900 flex items-center gap-1 text-sm font-medium"
            >
              ← <span className="hidden sm:inline">Back</span>
            </button>
            <span className="text-gray-300 hidden sm:inline">|</span>
            <h1 className="font-semibold text-gray-900 text-sm sm:text-base">Audio Consultation</h1>
          </div>
          {flowData.assignedDoctor && (
            <div className="flex items-center gap-2 text-xs sm:text-sm">
              <span className="text-gray-500 hidden sm:inline">Doctor:</span>
              <span className="font-medium text-[#00b8a7] truncate max-w-[120px] sm:max-w-none">{flowData.assignedDoctor.name}</span>
            </div>
          )}
        </div>
      </div>

      {/* Progress Indicator */}
      {currentStep < 3 && <ProgressIndicator currentStep={currentStep} />}

      {/* Step Content */}
      <div className="overflow-x-hidden pb-20">
        {currentStep === 1 && (
          <Step1_IntakeAuth
            onComplete={handleStep1Complete}
            initialData={flowData.intakeData}
            onRequireAuth={handleRequireAuth}
          />
        )}

        {currentStep === 2 && (
          <Step2_DoctorPayment
            consultationId={flowData.consultationId}
            doctor={flowData.assignedDoctor}
            intakeData={flowData.intakeData}
            onComplete={handleStep2Complete}
            onBack={handleBackToStep1}
          />
        )}

        {currentStep === 3 && flowType === 'instant' && flowData.assignedDoctor && (
          <AudioConsultRoom
            consultationId={flowData.consultationId}
            doctor={flowData.assignedDoctor}
            intakeData={flowData.intakeData}
            paymentStatus={flowData.paymentStatus}
            apiEnabled={Boolean(flowData.paymentStatus?.isBackendSessionReady)}
            onBack={() => setCurrentStep(2)}
            onConsultationComplete={handleAudioRoomComplete}
          />
        )}

        {currentStep === 'success' && flowData.assignedDoctor && (
          <SuccessScreen
            consultationId={flowData.consultationId}
            doctor={flowData.assignedDoctor}
            onReset={handleReset}
            isScheduled={flowType === 'scheduled'}
            schedule={flowData.schedule}
          />
        )}
      </div>
    </div>
  );
}
