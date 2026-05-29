  import React, { useState, useEffect, useRef, useCallback } from 'react';
  import { useNavigate } from 'react-router-dom';
  import { Clock, MapPin, Star, Users, CheckCircle, Mic, MicOff, Video, VideoOff, Phone, MessageSquare, ChevronRight, Shield, FileText, Calendar, CreditCard, User, Lock, Eye, EyeOff, Upload, Globe, AlertCircle } from 'lucide-react';
  import BackButton from '../components/common/BackButton';
  import Footer from '../components/layout/Footer';
  import LoginModal from '../components/common/LoginModal';
  import MensHealthIssuesSection from '../components/common/MensHealthIssuesSection';
  import ConsultationTimingSelector from '../components/common/ConsultationTimingSelector';
  import ConsultationRatingAction from '../components/common/ConsultationRatingAction';
  import VideoConsultRoom from '../components/consultation/VideoConsultRoom';
  import { useConsultationRatings } from '../context/ConsultationRatingContext';
  import { buildLatestAppointmentData, saveLatestAppointment } from '../utils/latestAppointment';
  import { buildConsultationRequestPayload } from '../utils/consultationTiming';
  import { createDoctorConsultationRequest, updateDoctorConsultationRequest, updateDoctorRequestPayment } from '../services/doctorConsultationStore';
  import { useAuth } from '../context/AuthContext';
  import { openRazorpay } from '../utils/razorpay';
  import { isFirstConsultationOfferAvailable, markFirstConsultationBooked } from '../utils/firstConsultationOffer';
  import { uploadApi, videoConsultationApi } from '../apis/backendEndpoints';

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
      price: doctor.price ? Number(doctor.price) : doctor.video_fee ? Number(doctor.video_fee) : undefined,
      waitTime: doctor.waitTime || doctor.wait_time,
      available: doctor.available,
      color: doctor.color,
      image: doctor.image,
      tags: doctor.tags,
    };
  }

  async function uploadIntakeFiles(files = [], consultationId = 'video-draft') {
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

  async function fetchAutoAssignedDoctor({ recommendedDoctor, concernCategory, language, city, instantEnabled }) {
    const recommended = normalizeDoctor(recommendedDoctor);
    if (recommended) return recommended;

    try {
      const response = await videoConsultationApi.getAvailableDoctors({
        concern_category_id: concernCategory,
        preferred_language: language,
        city,
        instant_enabled: instantEnabled,
      });
      const doctor = normalizeDoctor(response?.doctors?.[0]);
      if (doctor) return doctor;
    } catch (error) {
      console.error('Video doctor lookup failed:', error);
    }

    return null;
  }

  // ============================================================================
  // PROGRESS INDICATOR
  // ============================================================================
  function ProgressIndicator({ currentStep }) {
    const steps = [
      { num: 1, label: 'Intake' },
      { num: 2, label: 'Payment' },
      { num: 3, label: 'Consult' }
    ];

    return (
      <div className="bg-white border-b border-gray-200 shadow-sm">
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
  // LANDING PAGE
  // ============================================================================
  function ConsultationLandingPage({ onStartConsultation }) {
    const [activeFAQ, setActiveFAQ] = useState(null);

    const faqs = [
      {
        id: 1,
        question: "How does the video consultation work?",
        answer: "Our system automatically connects you with an available specialist. Once payment is confirmed, you'll be connected through secure video. No need to wait or search for doctors."
      },
      {
        id: 2,
        question: "What happens if I need a prescription?",
        answer: "After your consultation, the specialist will provide a digital prescription that you can download, share, or use at any pharmacy. Everything is documented in your account."
      },
      {
        id: 3,
        question: "How is my privacy protected?",
        answer: "All consultations are encrypted end-to-end. Only verified specialists can access your health records. You remain anonymous throughout the process if you choose."
      },
      {
        id: 4,
        question: "Can I get follow-up consultations?",
        answer: "Yes! After your consultation, you can schedule follow-ups, message your specialist, and access your complete medical history from your dashboard."
      },
      {
        id: 5,
        question: "What if the specialist is not available?",
        answer: "We maintain 24/7 availability of verified specialists. If one is unavailable, another equally qualified specialist will be assigned to you automatically."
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
        text: "Best video consultation service I've used. The specialist was thorough and helpful. Great experience!",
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
        {/* Hero Section */}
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
                <h1 className="text-xl sm:text-4xl md:text-5xl font-bold leading-tight tracking-tight">Men's Health Video Consultations</h1>
                <p className="text-xs sm:text-base text-teal-50 leading-relaxed max-w-2xl">Expert medical advice via video call for men's health issues - skin, hair loss, sexual health & fitness. Connect with specialists in minutes. 24/7 available.</p>
                <button onClick={onStartConsultation} className="bg-white text-teal-600 px-4 sm:px-8 py-1.5 sm:py-3 rounded-lg font-bold text-xs sm:text-base hover:bg-emerald-50 transition-all transform hover:scale-105 shadow-2xl flex items-center justify-center gap-2 w-fit mt-1 sm:mt-0">
                  Start Consultation
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Benefits Section */}
        <div className="py-10 px-6 bg-white">
          <div className="max-w-7xl mx-auto">
            <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 mb-3 text-center">Why Choose Video Consultations?</h2>
            <p className="text-center text-slate-700 text-sm sm:text-base mb-8 sm:mb-12 max-w-3xl mx-auto font-medium px-2">Experience healthcare reimagined with our convenient, secure, and affordable video consultation platform. No waiting, no appointments, just instant access to qualified specialists.</p>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {[
                { title: "Instant Access", desc: "Connect within minutes, not days. Skip long waits and get expert advice when you need it most.", subdesc: "Average wait time: < 5 minutes", image: "https://plus.unsplash.com/premium_photo-1661670286182-594fc380db0e?w=600&auto=format&fit=crop&q=60&ixlib=rb-4.1.0&ixid=M3wxMjA3fDB8MHxzZWFyY2h8NXx8b25saW5lJTIwY29uc3VsdGF0aW9uJTIwd2l0aCUyMGRvY3RvciUyMEluc3RhbnQlMjBBY2Nlc3N8ZW58MHx8MHx8fDA%3D" },
                { title: "100% Private", desc: "Your conversations are encrypted end-to-end. Your health data remains confidential and secure.", subdesc: "Military-grade encryption", image: "https://images.unsplash.com/photo-1758691463333-c79215e8bc3b?w=600&auto=format&fit=crop&q=60&ixlib=rb-4.1.0&ixid=M3wxMjA3fDB8MHxzZWFyY2h8NHx8b25saW5lJTIwY29uc3VsdGF0aW9uJTIwd2l0aCUyMGRvY3RvciUyMDEwMCUyNSUyMFByaXZhdGV8ZW58MHx8MHx8fDA%3D" },
                { title: "Affordable", desc: "Quality healthcare at transparent pricing. No hidden charges, no surprise fees.", subdesc: "Save up to 50% vs clinic visits", image: "https://plus.unsplash.com/premium_photo-1661720744861-caa87c576e2f?w=600&auto=format&fit=crop&q=60&ixlib=rb-4.1.0&ixid=M3wxMjA3fDB8MHxzZWFyY2h8MTd8fG9ubGluZSUyMGNvbnN1bHRhdGlvbiUyMHdpdGglMjBkb2N0b3IlMjBBZmZvcmRhYmxlfGVufDB8fDB8fHww" }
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

        {/* Why Choose Section */}
        <div className="py-10 px-6 bg-gradient-to-b from-white via-teal-50 to-white">
          <div className="max-w-6xl mx-auto">
            <h2 className="text-2xl sm:text-3xl md:text-5xl font-bold text-slate-900 mb-4 text-center">Why Men Choose Our Platform</h2>
            <p className="text-center text-slate-700 text-base sm:text-lg mb-8 sm:mb-16 max-w-3xl mx-auto font-medium px-2">For men concerned about intimate health issues, skin problems, hair loss, or fitness - getting professional help shouldn't be embarrassing or time-consuming.</p>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {[
                { icon: "⚡", title: "Lightning Fast", description: "Get connected with a specialist in under 5 minutes. No long waiting times at clinics. Perfect for busy professionals." },
                { icon: "🔒", title: "100% Secure & Private", description: "Military-grade encryption protects your personal health information. Your concerns remain between you and your doctor." },
                { icon: "💰", title: "Affordable Pricing", description: "Quality men's healthcare at transparent, competitive pricing with no hidden fees. Save 40-50% compared to clinic visits." },
                { icon: "👨‍⚕️", title: "Specialized Doctors", description: "All doctors are verified specialists experienced in men's health issues - dermatology, andrology, sexual health, and more." },
                { icon: "🌍", title: "Anytime, Anywhere", description: "Consult from home, office, or anywhere with internet. No need to take time off work or travel to clinics." },
                { icon: "📋", title: "Complete Medical Records", description: "All prescriptions, consultation notes, and medical history stored securely. Track your health progress over time." }
              ].map((item, idx) => (
                <div key={idx} className="bg-white rounded-2xl p-7 border-2 border-teal-200 hover:bg-[#00b8a7] hover:border-[#00b8a7] hover:shadow-2xl transition-all duration-300 transform hover:-translate-y-1 group">
                  <h3 className="text-lg sm:text-2xl font-bold text-slate-900 mb-2 sm:mb-3 group-hover:text-white">{item.title}</h3>
                  <p className="text-slate-700 leading-relaxed text-sm sm:text-base group-hover:text-white">{item.description}</p>
                </div>
              ))}
            </div>
          </div>
        </div>

        <MensHealthIssuesSection className="bg-white" />

        {/* Stats Section */}
        <div className="py-12 sm:py-16 px-4 sm:px-6 bg-linear-to-r from-slate-900 to-slate-800 text-white">
          <div className="max-w-6xl mx-auto">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 sm:gap-6 text-center">
              <div><div className="text-2xl sm:text-4xl font-bold text-teal-400 mb-1">50K+</div><p className="text-slate-300 text-xs sm:text-base">Healthy Men</p></div>
              <div><div className="text-2xl sm:text-4xl font-bold text-teal-400 mb-1">200+</div><p className="text-slate-300 text-xs sm:text-base">Men's Specialists</p></div>
              <div><div className="text-2xl sm:text-4xl font-bold text-teal-400 mb-1">4.9★</div><p className="text-slate-300 text-xs sm:text-base">Rating</p></div>
              <div><div className="text-2xl sm:text-4xl font-bold text-teal-400 mb-1">24/7</div><p className="text-slate-300 text-xs sm:text-base">Available</p></div>
            </div>
          </div>
        </div>

        {/* Final CTA */}
        <div className="py-12 sm:py-20 px-4 sm:px-6 bg-white border-t-4 border-teal-600">
          <div className="max-w-4xl mx-auto text-center">
            <h2 className="text-2xl sm:text-3xl md:text-5xl font-bold text-slate-900 mb-4">Ready to Get Professional Help?</h2>
            <div className="h-1 w-20 sm:w-24 bg-gradient-to-r from-teal-600 to-emerald-600 rounded-full mx-auto mb-4 sm:mb-6"></div>
            <p className="text-base sm:text-xl text-slate-800 mb-6 sm:mb-8 font-semibold px-2">Stop delaying. Get expert medical advice from specialized men's health doctors in minutes. Completely confidential.</p>
            <button onClick={onStartConsultation} className="bg-linear-to-r from-teal-600 to-emerald-600 text-white px-8 sm:px-12 py-3 sm:py-4 rounded-xl font-bold text-sm sm:text-lg hover:from-teal-700 hover:to-emerald-700 transition-all transform hover:scale-105 shadow-lg flex items-center justify-center gap-2 mx-auto">
              <Video className="w-6 h-6" />
              Start Consultation
            </button>
          </div>
        </div>
        <Footer />
      </div>
    );
  }

  // ============================================================================
  // STEP 1: AUTH + INTAKE FORM
  // ============================================================================
  function Step1_IntakeAuth({ onComplete, initialData }) {
    // Consultation mode: 'instant' or 'scheduled'
    const [consultationMode, setConsultationMode] = useState(initialData?.consultationType || 'instant');
    const [selectedDate, setSelectedDate] = useState(initialData?.scheduleDate || '');
    const [selectedTime, setSelectedTime] = useState(initialData?.scheduleTime || '');

    // Intake form state
    const [intakeData, setIntakeData] = useState({
      phoneNumber: initialData?.phoneNumber || '',
      fullName: initialData?.fullName || '',
      email: initialData?.email || '',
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
        const consultationId = `video-${Date.now()}`;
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
          intakeResponse = await videoConsultationApi.submitIntake({
            ...submissionIntakeData,
            consultation_id: consultationId,
          });
        } catch (error) {
          console.error('Video intake API failed, using local fallback flow:', error);
        }
        const doctor = await fetchAutoAssignedDoctor({
          recommendedDoctor: intakeResponse?.recommended_doctor,
          concernCategory: submissionIntakeData.concernCategory,
          language: submissionIntakeData.language,
          city: submissionIntakeData.city,
          instantEnabled: requestPayload.type !== 'scheduled',
        });

        if (doctor) {
          const isBackendConsultation = Boolean(intakeResponse?.consultation_id);
          const nextConsultationId = intakeResponse?.consultation_id || consultationId;
          const doctorRequest = createDoctorConsultationRequest({
            id: nextConsultationId,
            consultationId: nextConsultationId,
            type: 'Video',
            doctor,
            intakeData: submissionIntakeData,
            schedule: requestPayload.type === 'scheduled'
              ? { date: requestPayload.date, time: requestPayload.time }
              : null,
            status: requestPayload.type === 'scheduled' ? 'scheduled' : 'awaiting_payment',
            paymentStatus: 'pending',
          });
          const appointmentData = await buildLatestAppointmentData(submissionIntakeData, 'Video');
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
        } else {
          setErrors({
            submit: 'No approved video doctor is available in database right now. Please add/approve a real doctor and try again.',
          });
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
  // STEP 2: DOCTOR PREVIEW + PAYMENT
  // ============================================================================
  function Step2_DoctorPayment({ consultationId, doctor, intakeData, onComplete, onBack }) {
    const [isFreeOfferAvailable, setIsFreeOfferAvailable] = useState(() => isFirstConsultationOfferAvailable());
    const [paymentMethod, setPaymentMethod] = useState('now');
    const [isProcessing, setIsProcessing] = useState(false);

    const handlePayment = (selectedMethod = paymentMethod) => {
      if (isProcessing) return;
      setIsProcessing(true);

      if (selectedMethod === 'free') {
        if (!isFreeOfferAvailable) {
          setPaymentMethod('now');
          setIsProcessing(false);
          return;
        }

        markFirstConsultationBooked('video-free');
        setIsFreeOfferAvailable(false);
        setIsProcessing(false);
        onComplete({ paymentId: 'free-consultation', status: 'success', amount: 0, payment_method: 'free' });
        return;
      }

      openRazorpay({
        amount: doctor.price,
        doctorName: doctor.name,
        consultType: 'Video',
        consultationId,
        doctorId: doctor.id,
        customerName: intakeData?.fullName || intakeData?.aliasName || 'Patient',
        customerEmail: intakeData?.email || 'patient@demo.com',
        customerPhone: intakeData?.phoneNumber || '8382998889',
        onSuccess: ({ paymentId, orderId, signature }) => {
          markFirstConsultationBooked('video-paid');
          setIsFreeOfferAvailable(false);
          setIsProcessing(false);
          onComplete({
            paymentId,
            orderId,
            signature,
            status: 'success',
            amount: doctor.price,
            payment_method: 'razorpay',
          });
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
          </div>

          {/* Payment Options */}
          <div className="mb-6">
            <h4 className="font-semibold text-gray-900 mb-3">Choose Payment</h4>
            <div className="space-y-2">
              {/* Free */}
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
            Demo payment only. Razorpay opens in test mode.
          </p>
        </div>
      </div>
    );
  }

  // ============================================================================
  // SCHEDULED PAYMENT COMPONENT (Step 2 for scheduled flow)
  // ============================================================================
  function ScheduledPayment({ data, onComplete, onBack }) {
    const [isFreeOfferAvailable, setIsFreeOfferAvailable] = useState(() => isFirstConsultationOfferAvailable());
    const [paymentMethod, setPaymentMethod] = useState('now');
    const [isProcessing, setIsProcessing] = useState(false);
    const scheduledAmount = Number(data?.assignedDoctor?.price || 799);

    const handlePayment = (selectedMethod = paymentMethod) => {
      if (isProcessing) return;
      setIsProcessing(true);

      if (selectedMethod === 'free') {
        if (!isFreeOfferAvailable) {
          setPaymentMethod('now');
          setIsProcessing(false);
          return;
        }

        markFirstConsultationBooked('video-scheduled-free');
        setIsFreeOfferAvailable(false);
        setIsProcessing(false);
        onComplete({ paymentId: 'free-consultation', status: 'success', amount: 0, payment_method: 'free' });
        return;
      }

      const amount = scheduledAmount;
      openRazorpay({
        amount,
        doctorName: data?.assignedDoctor?.name || 'Assigned Doctor',
        consultType: 'Video',
        consultationId: data?.consultationId || `video-${Date.now()}`,
        doctorId: data?.assignedDoctor?.id,
        customerName: data?.intakeData?.fullName || data?.intakeData?.aliasName || 'Patient',
        customerEmail: data?.intakeData?.email || 'patient@demo.com',
        customerPhone: data?.intakeData?.phoneNumber || '8382998889',
        onSuccess: ({ paymentId, orderId, signature }) => {
          markFirstConsultationBooked('video-scheduled-paid');
          setIsFreeOfferAvailable(false);
          setIsProcessing(false);
          onComplete({
            paymentId,
            orderId,
            signature,
            status: 'success',
            amount,
            payment_method: 'razorpay',
          });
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
            <Calendar className="w-5 h-5" />
            <span className="font-semibold">Schedule Payment</span>
          </div>

          {/* Doctor Info */}
          {data.assignedDoctor && (
            <div className="bg-gray-50 rounded-lg p-4 mb-4">
              <p className="text-sm text-gray-600 mb-2">Doctor Assigned:</p>
              <div className="flex items-center gap-3">
                <img
                  src={data.assignedDoctor.image}
                  alt={data.assignedDoctor.name}
                  className="w-12 h-12 rounded-full object-cover"
                />
                <div>
                  <p className="font-semibold text-gray-900">{data.assignedDoctor.name}</p>
                  <p className="text-sm text-gray-600">{data.assignedDoctor.specialty}</p>
                  <p className="text-xs text-gray-500">⭐ {data.assignedDoctor.rating} ({data.assignedDoctor.reviews} reviews)</p>
                </div>
              </div>
            </div>
          )}

          {/* Schedule Info */}
          <div className="bg-gray-50 rounded-lg p-4 mb-6">
            <p className="text-sm text-gray-600 mb-2">Your appointment is scheduled for:</p>
            <p className="font-semibold text-gray-900">{data.schedule.date} at {data.schedule.time}</p>
          </div>

          {/* Payment Options */}
          <div className="mb-6">
            <h4 className="font-semibold text-gray-900 mb-3">Choose Payment</h4>
            <div className="space-y-2">
              {/* Free */}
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
                    <p className="text-xs text-gray-500">Demo payment only</p>
                  </div>
                </div>
                <span className="font-bold text-gray-900">₹{scheduledAmount}</span>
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
              {isProcessing ? 'Processing...' : paymentMethod === 'free' ? 'Confirm Free Booking' : `Pay ₹${scheduledAmount}`}
            </button>
          </div>

          <p className="text-center text-xs text-gray-400 mt-4">
            Demo payment only. Razorpay opens in test mode.
          </p>
        </div>
      </div>
    );
  }

  // ============================================================================
  // SCHEDULED SUCCESS COMPONENT
  // ============================================================================
  function ScheduledSuccess({ data }) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-12 text-center">
        <div className="bg-white rounded-2xl shadow-lg p-8">
          <div className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <CheckCircle className="w-10 h-10 text-green-600" />
          </div>

          <h2 className="text-2xl font-bold text-gray-900 mb-2">
            Appointment Booked Successfully
          </h2>

          <p className="text-gray-600 mb-4">
            Your consultation has been scheduled.
          </p>

          <div className="bg-gray-50 rounded-lg p-4 text-left max-w-sm mx-auto">
            {data.assignedDoctor && (
              <p className="mb-2"><strong>Doctor:</strong> {data.assignedDoctor.name}</p>
            )}
            <p className="mb-2"><strong>Date:</strong> {data.schedule.date}</p>
            <p><strong>Time:</strong> {data.schedule.time}</p>
          </div>

          <p className="text-sm text-gray-500 mt-4">
            You can connect with the doctor at the scheduled time.
          </p>
        </div>
      </div>
    );
  }

  // ============================================================================
  // STEP 3: WAITING + VIDEO + SUMMARY
  // ============================================================================
  function Step3_WaitingVideoSummary({
    consultationId,
    doctor,
    intakeData,
    paymentStatus,
    onComplete,
    onBack,
    onConsultationComplete,
  }) {
    const [subStep, setSubStep] = useState('waiting'); // waiting, video, summary
    const [callDuration, setCallDuration] = useState(0);
    const [prescription, setPrescription] = useState(null);
    const [showFaceConsentModal, setShowFaceConsentModal] = useState(false);

    // Auto-advance from waiting to video after 3 seconds
    useEffect(() => {
      if (subStep === 'waiting') {
        const timer = setTimeout(() => {
          setSubStep('video');
        }, 3000);
        return () => clearTimeout(timer);
      }
    }, [subStep]);

    // Auto-generate prescription when video ends
    const handleEndCall = (finalDuration) => {
      setSubStep('summary');
      // Set the actual call duration from video call
      if (finalDuration) {
        setCallDuration(finalDuration);
      }
      onConsultationComplete?.(finalDuration);
      // Mock prescription data
      setPrescription({
        medications: [
          { name: 'Consultation Notes', dosage: 'As discussed during consultation', duration: 'Follow-up recommended in 2 weeks' }
        ],
        notes: `Patient consulted for: ${intakeData.concernCategory}. Symptoms: ${intakeData.description.substring(0, 100)}...`,
        followUp: 'Recommended after 2 weeks if symptoms persist',
        doctor: doctor.name,
        date: new Date().toLocaleDateString(),
        consultationId: 'VC-' + Date.now()
      });
    };

    // Waiting Room
    if (subStep === 'waiting') {
      return (
        <div className="min-h-[60vh] flex items-center justify-center px-4">
          <div className="text-center max-w-md">
            <div className="relative w-24 h-24 mx-auto mb-6">
              <div className="absolute inset-0 bg-[#00b8a7]/20 rounded-full animate-ping"></div>
              <div className="absolute inset-2 bg-[#00b8a7]/40 rounded-full animate-pulse"></div>
              <div className="absolute inset-4 bg-[#00b8a7] rounded-full flex items-center justify-center">
                <Users className="w-10 h-10 text-white" />
              </div>
            </div>
            <h3 className="text-2xl font-bold text-gray-900 mb-2">Connecting to Doctor...</h3>
            <p className="text-gray-600 mb-4">{doctor.name} will join shortly</p>
            <div className="bg-gray-50 rounded-xl p-4 text-sm">
              <p className="text-gray-600">Estimated wait time: <span className="font-semibold text-[#00b8a7]">{doctor.waitTime}</span></p>
            </div>
            <div className="mt-6 flex justify-center gap-2">
              <div className="w-2 h-2 bg-[#00b8a7] rounded-full animate-bounce"></div>
              <div className="w-2 h-2 bg-[#00b8a7] rounded-full animate-bounce" style={{ animationDelay: '0.1s' }}></div>
              <div className="w-2 h-2 bg-[#00b8a7] rounded-full animate-bounce" style={{ animationDelay: '0.2s' }}></div>
            </div>
          </div>
        </div>
      );
    }

    // Video Consultation
    if (subStep === 'video') {
      return (
        <VideoCallInterface
          doctor={doctor}
          patientInfo={intakeData}
          onEndCall={handleEndCall}
          showFaceConsentModal={showFaceConsentModal}
          setShowFaceConsentModal={setShowFaceConsentModal}
        />
      );
    }

    // Post-Consultation Summary
    if (subStep === 'summary') {
      return (
        <div className="max-w-3xl mx-auto px-4 py-6">
          <div className="bg-white rounded-2xl shadow-lg overflow-hidden border border-gray-200">
            {/* Success Header */}
            <div className="bg-gradient-to-r from-green-500 to-emerald-600 p-6 text-white text-center">
              <div className="w-16 h-16 bg-white/20 rounded-full flex items-center justify-center mx-auto mb-3">
                <CheckCircle className="w-8 h-8" />
              </div>
              <h3 className="text-2xl font-bold">Consultation Completed!</h3>
              <p className="text-white/90">Thank you for consulting with {doctor.name}</p>
            </div>

            <div className="p-6 space-y-6">
              {/* Simple Summary */}
              <div className="bg-gray-50 rounded-xl p-5">
                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div>
                    <p className="text-gray-500">Doctor</p>
                    <p className="font-medium">{doctor.name}</p>
                  </div>
                  <div>
                    <p className="text-gray-500">Duration</p>
                    <p className="font-medium">{Math.floor(callDuration / 60)}m {callDuration % 60}s</p>
                  </div>
                </div>
              </div>

              {/* Note */}
              <p className="text-sm text-gray-600 text-center">
                Your prescription and consultation details are available in your dashboard.
              </p>

              <div className="flex justify-center">
                <ConsultationRatingAction
                  consultationId={consultationId}
                  autoOpen
                  buttonClassName="inline-flex items-center rounded-xl bg-teal-600 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-teal-700"
                  alreadyRatedClassName="inline-flex items-center rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700"
                />
              </div>

              {/* Action Buttons */}
              <div className="flex gap-3">
                <button
                  onClick={onBack}
                  className="flex-1 bg-gray-100 text-gray-700 py-3 rounded-xl font-semibold hover:bg-gray-200 transition-colors"
                >
                  Back
                </button>
                <button
                  onClick={() => onComplete('dashboard')}
                  className="flex-1 bg-[#00b8a7] text-white py-3 rounded-xl font-bold hover:bg-[#00897b] transition-colors"
                >
                  View Dashboard
                </button>
              </div>
            </div>
          </div>
        </div>
      );
    }
  }

  // ============================================================================
  // VIDEO CALL INTERFACE (Updated with Face Reveal Consent)
  // ============================================================================
  function VideoCallInterface({ doctor, patientInfo, onEndCall }) {
    const [isMuted, setIsMuted] = useState(false);
    const [isVideoOn, setIsVideoOn] = useState(false); // OFF by default for privacy
    const [showFaceConsentModal, setShowFaceConsentModal] = useState(false);
    const [callDuration, setCallDuration] = useState(0);
    const [localStream, setLocalStream] = useState(null);

    const localVideoRef = useRef(null);
    const remoteVideoRef = useRef(null);

    // Start call timer
    useEffect(() => {
      const timer = setInterval(() => {
        setCallDuration(prev => prev + 1);
      }, 1000);
      return () => clearInterval(timer);
    }, []);

    const formatDuration = (seconds) => {
      const mins = Math.floor(seconds / 60);
      const secs = seconds % 60;
      return `${mins}:${String(secs).padStart(2, '0')}`;
    };

    // Handle reveal face button
    const handleRevealFaceRequest = () => {
      setShowFaceConsentModal(true);
    };

    const handleConsentAndEnableVideo = async () => {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
        setLocalStream(stream);
        if (localVideoRef.current) {
          localVideoRef.current.srcObject = stream;
        }
        setIsVideoOn(true);
        setShowFaceConsentModal(false);
        // Demo-only consent log for this local flow.
        console.log('Face reveal consent logged at:', new Date().toISOString());
      } catch (err) {
        console.error('Error accessing camera:', err);
        alert('Unable to access camera. Please check permissions.');
      }
    };

    const handleToggleMute = () => {
      if (localStream) {
        const audioTracks = localStream.getAudioTracks();
        audioTracks.forEach(track => {
          track.enabled = !track.enabled;
        });
        setIsMuted(!isMuted);
      }
    };

    const handleToggleVideo = () => {
      if (!isVideoOn) {
        handleRevealFaceRequest();
      } else {
        if (localStream) {
          const videoTracks = localStream.getVideoTracks();
          videoTracks.forEach(track => {
            track.stop();
          });
        }
        setLocalStream(null);
        setIsVideoOn(false);
      }
    };

    const handleEndCall = () => {
      if (localStream) {
        localStream.getTracks().forEach(track => track.stop());
      }
      // Pass final call duration to parent
      onEndCall(callDuration);
    };

    return (
      <div className="fixed inset-0 bg-black flex flex-col">
        {/* Face Reveal Consent Modal */}
        {showFaceConsentModal && (
          <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-2xl p-6 max-w-md w-full">
              <div className="w-16 h-16 bg-yellow-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <Eye className="w-8 h-8 text-yellow-600" />
              </div>
              <h3 className="text-xl font-bold text-gray-900 text-center mb-2">Reveal Your Face?</h3>
              <p className="text-gray-600 text-center mb-4">
                Enabling your camera will allow the doctor to see you. This helps with better diagnosis but is completely optional.
              </p>
              <div className="bg-yellow-50 rounded-lg p-3 mb-4">
                <p className="text-sm text-yellow-800 flex items-start gap-2">
                  <Shield className="w-4 h-4 mt-0.5 flex-shrink-0" />
                  Your video is encrypted and only visible to your assigned doctor.
                </p>
              </div>
              <div className="flex gap-3">
                <button
                  onClick={() => setShowFaceConsentModal(false)}
                  className="flex-1 px-4 py-3 border border-gray-300 rounded-xl font-semibold text-gray-700 hover:bg-gray-50"
                >
                  Keep Hidden
                </button>
                <button
                  onClick={handleConsentAndEnableVideo}
                  className="flex-1 px-4 py-3 bg-[#00b8a7] text-white rounded-xl font-bold hover:bg-[#00897b]"
                >
                  Enable Camera
                </button>
              </div>
            </div>
          </div>
        )}


        {/* Video Container */}
        <div className="flex-1 relative bg-black">
          {/* Doctor Video (Remote) - Full Screen */}
          <video
            ref={remoteVideoRef}
            autoPlay
            playsInline
            className="w-full h-full object-cover"
          />

          {/* Doctor Placeholder */}
          <div className="absolute inset-0 flex items-center justify-center bg-gradient-to-br from-slate-800 to-slate-900">
            <div className="text-center">
              <img
                src={doctor.image}
                alt={doctor.name}
                className="w-32 h-32 rounded-full object-cover border-4 border-[#00b8a7]/30 mx-auto mb-4"
              />
              <p className="text-white text-lg font-semibold">{doctor.name}</p>
              <p className="text-teal-400 text-sm">{doctor.specialty}</p>
              <div className="mt-4 flex items-center justify-center gap-2 text-white/60 text-sm">
                <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
                Connected
              </div>
            </div>
          </div>

          {/* Self Video (Local) - Picture in Picture */}
          {isVideoOn ? (
            <video
              ref={localVideoRef}
              autoPlay
              playsInline
              muted
              className="absolute bottom-24 right-4 w-32 h-40 rounded-xl object-cover border-2 border-white/30 shadow-lg"
            />
          ) : (
            <div className="absolute bottom-24 right-4 w-32 h-40 bg-slate-800 rounded-xl border-2 border-white/30 flex flex-col items-center justify-center shadow-lg">
              <div className="w-12 h-12 bg-slate-700 rounded-full flex items-center justify-center mb-2">
                <User className="w-6 h-6 text-slate-400" />
              </div>
              <p className="text-xs text-slate-400 text-center px-2">Face Hidden</p>
              <button
                onClick={handleRevealFaceRequest}
                className="mt-2 px-3 py-1 bg-[#00b8a7]/20 text-[#00b8a7] rounded-full text-xs font-medium hover:bg-[#00b8a7]/30 transition-colors"
              >
                Reveal Face
              </button>
            </div>
          )}

          {/* Duration Timer */}
          <div className="absolute top-4 right-4 bg-black/50 text-white px-3 py-1 rounded-full text-sm font-mono">
            {formatDuration(callDuration)}
          </div>
        </div>

        {/* Controls */}
        <div className="bg-gradient-to-t from-black/80 to-transparent p-4 pb-8 flex items-center justify-center gap-6">
          {/* Mute */}
          <button
            onClick={handleToggleMute}
            className={`w-14 h-14 rounded-full flex items-center justify-center transition-all ${
              isMuted ? 'bg-red-500 text-white' : 'bg-white/20 text-white hover:bg-white/30'
            }`}
          >
            {isMuted ? <MicOff className="w-6 h-6" /> : <Mic className="w-6 h-6" />}
          </button>

          {/* Video Toggle */}
          <button
            onClick={handleToggleVideo}
            className={`w-14 h-14 rounded-full flex items-center justify-center transition-all ${
              isVideoOn ? 'bg-white/20 text-white hover:bg-white/30' : 'bg-slate-600 text-white'
            }`}
          >
            {isVideoOn ? <Video className="w-6 h-6" /> : <VideoOff className="w-6 h-6" />}
          </button>

          {/* End Call */}
          <button
            onClick={handleEndCall}
            className="w-14 h-14 rounded-full bg-red-500 hover:bg-red-600 text-white flex items-center justify-center transition-all"
          >
            <Phone className="w-6 h-6 rotate-135" />
          </button>
        </div>
      </div>
    );
  }

  // ============================================================================
  // MAIN VIDEO PAGE - 3 Step Flow
  // ============================================================================
  const VIDEO_FLOW_STORAGE_KEY = 'consultation_flow';

  export default function VideoPage() {
    const navigate = useNavigate();
    const { isAuthenticated } = useAuth();
    const { syncConsultation } = useConsultationRatings();

    const [persistedFlow] = useState(() => {
      try {
        const saved = localStorage.getItem(VIDEO_FLOW_STORAGE_KEY);
        return saved ? JSON.parse(saved) : null;
      } catch (error) {
        console.error('Error loading saved consultation:', error);
        return null;
      }
    });

    // Unified state for 3-step flow - start from landing page (0)
    const [currentStep, setCurrentStep] = useState(() => persistedFlow?.currentStep === 'waiting' ? 3 : persistedFlow?.currentStep ?? 0);
    const [flowType, setFlowType] = useState(() => {
      if (persistedFlow?.currentStep === 'waiting' || persistedFlow?.currentStep === 3) return persistedFlow?.flowType || 'instant';
      return persistedFlow?.flowType || null;
    }); // 'instant' or 'scheduled'
    const [flowData, setFlowData] = useState(() => persistedFlow?.flowData || {
      consultationId: null,
      doctorRequestId: null,
      intakeData: null,
      assignedDoctor: null,
      paymentStatus: null,
      consultationStatus: 'pending', // pending, active, completed
    });
    const [showLoginModal, setShowLoginModal] = useState(false);
    const [pendingAction, setPendingAction] = useState(null);

    // Save to localStorage whenever state changes
    useEffect(() => {
      if (currentStep === 0) {
        localStorage.removeItem(VIDEO_FLOW_STORAGE_KEY);
        return;
      }

      localStorage.setItem(VIDEO_FLOW_STORAGE_KEY, JSON.stringify({ currentStep, flowType, flowData }));
    }, [currentStep, flowType, flowData]);

    // Scroll to top on step change
    useEffect(() => {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }, [currentStep]);

    const startVideoIntakeFlow = () => {
      setFlowType(null);
      setCurrentStep(1);
      setFlowData({
        consultationId: null,
        doctorRequestId: null,
        intakeData: null,
        assignedDoctor: null,
        paymentStatus: null,
        consultationStatus: 'pending',
      });
    };

    // Handle start consultation
    const handleStartConsultation = () => {
      if (!isAuthenticated) {
        setPendingAction('startConsultation');
        setShowLoginModal(true);
        return;
      }

      startVideoIntakeFlow();
    };

    const handleLoginSuccess = () => {
      setShowLoginModal(false);
      if (pendingAction === 'startConsultation') {
        startVideoIntakeFlow();
      }
      setPendingAction(null);
    };

    // Step 1 completion
    const handleStep1Complete = (data) => {
      if (data.type === 'scheduled') {
        // Scheduled flow - go to payment first, then success
        setFlowType('scheduled');
        setFlowData({ ...data });
        setCurrentStep(2); // Go to payment step
      } else {
        // Instant flow - go to Step 2 (Doctor + Payment)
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
      // Scroll to top
      window.scrollTo({ top: 0, behavior: 'smooth' });
    };

    // Step 2 completion
    const handleStep2Complete = async (paymentData) => {
      const nextConsultationId = flowData.consultationId || `video-${Date.now()}`;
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
        amount: paymentData.amount ?? flowData.assignedDoctor?.price ?? 799,
        currency: 'INR',
        preferred_doctor_id: preferredDoctorId,
      };

      try {
        paymentResponse = await videoConsultationApi.savePayment(nextConsultationId, paymentPayload);
        assignedDoctor = normalizeDoctor(paymentResponse?.assigned_doctor) || assignedDoctor;
      } catch (error) {
        console.error('Unable to save video payment, trying backend auto-assign fallback:', error);
      }

      if (!paymentResponse?.assigned_doctor && paymentPayload.status === 'success') {
        try {
          assignmentResponse = await videoConsultationApi.autoAssignDoctor(nextConsultationId, {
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
          console.error('Unable to auto-assign video doctor, continuing with local video room:', error);
        }
      }

      const hasBackendDoctor = Boolean(
        assignedDoctor ||
        paymentResponse?.assigned_doctor ||
        assignmentResponse?.assigned ||
        assignmentResponse?.doctor
      );
      if (hasBackendDoctor) {
        try {
          sessionResponse = await videoConsultationApi.createSession(nextConsultationId, {});
          isBackendSessionReady = true;
        } catch (error) {
          console.error('Unable to open backend video session, using local video room:', error);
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
        flowType === 'scheduled' ? 'scheduled' : 'in_waiting_room'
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
        type: 'video',
        doctorId: assignedDoctor?.id,
        doctorName: assignedDoctor?.name,
        specialty: assignedDoctor?.specialty,
        title: flowData.intakeData?.concernCategory || 'Video consultation',
        status: 'active',
        createdAt: new Date().toISOString(),
      });
      
      if (flowType === 'scheduled') {
        // Scheduled flow - show success after payment
        setCurrentStep('success');
      } else {
        // Instant flow - go to video call
        setCurrentStep(3);
      }
      window.scrollTo({ top: 0, behavior: 'smooth' });
    };

    const handleConsultationFinished = (finalDuration) => {
      setFlowData(prev => ({
        ...prev,
        callDuration: finalDuration,
        consultationStatus: 'completed',
      }));

      if (!flowData.consultationId) return;
      updateDoctorConsultationRequest(flowData.doctorRequestId || flowData.consultationId, {
        status: 'completed',
        notificationRead: true,
      });

      syncConsultation({
        id: flowData.consultationId,
        type: 'video',
        doctorId: flowData.assignedDoctor?.id,
        doctorName: flowData.assignedDoctor?.name,
        specialty: flowData.assignedDoctor?.specialty,
        title: flowData.intakeData?.concernCategory || 'Video consultation',
        status: 'completed',
        completedAt: new Date().toISOString(),
      });
    };

    // Step 3 completion
    const handleStep3Complete = (action) => {
      if (action === 'home') {
        navigate('/');
      } else if (action === 'dashboard') {
        navigate('/patient');
      }
      // Clear flow data
      localStorage.removeItem(VIDEO_FLOW_STORAGE_KEY);
    };

    // Go back from step 2 to step 1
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
        });
        localStorage.removeItem(VIDEO_FLOW_STORAGE_KEY);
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
          });
          localStorage.removeItem(VIDEO_FLOW_STORAGE_KEY);
          navigate('/video', { replace: true });
          return;
        }

        setCurrentStep(2);
        return;
      }

      if (currentStep === 'success') {
        setCurrentStep(flowType === 'scheduled' ? 2 : 3);
      }
    };

    // Reset flow (for testing or new consultation)
    const handleReset = () => {
      setFlowType(null);
      setCurrentStep(0); // 0 = landing page
      setFlowData({
        consultationId: null,
        doctorRequestId: null,
        intakeData: null,
        assignedDoctor: null,
        paymentStatus: null,
        consultationStatus: 'pending',
      });
      localStorage.removeItem(VIDEO_FLOW_STORAGE_KEY);
    };

    // Landing page view
    if (currentStep === 0) {
      return (
        <>
          <ConsultationLandingPage onStartConsultation={handleStartConsultation} />
          <LoginModal
            isOpen={showLoginModal}
            onClose={() => {
              setShowLoginModal(false);
              setPendingAction(null);
            }}
            onSuccess={handleLoginSuccess}
          />
        </>
      );
    }

    return (
      <div className="min-h-screen bg-gray-50">
        {/* Header with Back Button */}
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
              <h1 className="font-semibold text-gray-900 text-sm sm:text-base">Video Consultation</h1>
            </div>
            {flowData.assignedDoctor && (
              <div className="flex items-center gap-2 text-xs sm:text-sm">
                <span className="text-gray-500 hidden sm:inline">Doctor:</span>
                <span className="font-medium text-[#00b8a7] truncate max-w-[120px] sm:max-w-none">{flowData.assignedDoctor.name}</span>
              </div>
            )}
          </div>
        </div>

        {/* Progress Indicator (hidden during video call) */}
        {currentStep < 3 && <ProgressIndicator currentStep={currentStep} />}

        {/* Step Content - Scrollable area */}
        <div className="overflow-x-hidden pb-20">
          {currentStep === 1 && (
            <Step1_IntakeAuth
              onComplete={handleStep1Complete}
              initialData={flowData.intakeData}
            />
          )}

          {currentStep === 2 && flowType === 'instant' && (
            <Step2_DoctorPayment
              consultationId={flowData.consultationId}
              doctor={flowData.assignedDoctor}
              intakeData={flowData.intakeData}
              onComplete={handleStep2Complete}
              onBack={handleBackToStep1}
            />
          )}

          {currentStep === 2 && flowType === 'scheduled' && (
            <ScheduledPayment
              data={flowData}
              onComplete={handleStep2Complete}
              onBack={handleBackToStep1}
            />
          )}

          {currentStep === 3 && (flowType === 'instant' || !flowType) && (
            <VideoConsultRoom
              consultationId={flowData.consultationId}
              doctor={flowData.assignedDoctor}
              intakeData={flowData.intakeData}
              paymentStatus={flowData.paymentStatus}
              apiEnabled={Boolean(flowData.paymentStatus?.isBackendSessionReady)}
              onBack={() => setCurrentStep(2)}
              onConsultationComplete={handleConsultationFinished}
            />
          )}

          {currentStep === 'success' && flowType === 'scheduled' && (
            <ScheduledSuccess data={flowData} />
          )}
        </div>
      </div>
    );
  }
