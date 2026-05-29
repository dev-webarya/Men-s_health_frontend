import React, { useState, useEffect, useRef } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Clock, MapPin, Star, Users, CheckCircle, Mic, MicOff, Video, VideoOff, Phone, Settings, MessageSquare, ChevronRight, FileText, Upload, AlertCircle } from 'lucide-react';
import { useConsultationStep } from '../components/layout/ConsultationLayout';
import { useAuth } from '../context/AuthContext';
import BackButton from '../components/common/BackButton';
import Footer from '../components/layout/Footer';
import LoginModal from '../components/common/LoginModal';
import MensHealthIssuesSection from '../components/common/MensHealthIssuesSection';
import SecureMessageConsult from '../components/consultation/SecureMessageConsult';
import { messageConsultationApi, patientApi, uploadApi } from '../apis/backendEndpoints';
import { useConsultationRatings } from '../context/ConsultationRatingContext';

const RAZORPAY_KEY_ID = 'rzp_test_RlZy2hUEUVQyxy';
const RAZORPAY_SCRIPT_URL = 'https://checkout.razorpay.com/v1/checkout.js';
const DOCTORS = [
  {
    id: 'msg-doc-1',
    name: 'Dr. Pradeep Gupta',
    specialty: "Urology & Men's Reconstructive Surgery",
    available: true,
    price: 499,
  },
  {
    id: 'msg-doc-2',
    name: 'Dr. Vikram Singh',
    specialty: "Men's Health Specialist",
    available: true,
    price: 499,
  },
];

function loadRazorpayCheckout() {
  return new Promise((resolve, reject) => {
    if (window.Razorpay) {
      resolve(true);
      return;
    }
    const existingScript = document.querySelector(`script[src="${RAZORPAY_SCRIPT_URL}"]`);
    if (existingScript) {
      existingScript.addEventListener('load', () => resolve(Boolean(window.Razorpay)), { once: true });
      existingScript.addEventListener('error', () => reject(new Error('Payment gateway failed to load. Please refresh the page.')), { once: true });
      return;
    }
    const script = document.createElement('script');
    script.src = RAZORPAY_SCRIPT_URL;
    script.async = true;
    script.onload = () => resolve(Boolean(window.Razorpay));
    script.onerror = () => reject(new Error('Payment gateway failed to load. Please refresh the page.'));
    document.body.appendChild(script);
  });
}

async function openConsultationRazorpay({ amount, doctorName, consultType, customerName, customerEmail, customerPhone, orderId, keyId, onSuccess, onDismiss, onError }) {
  try {
    const amountInRupees = Number.parseInt(amount, 10);
    if (!Number.isFinite(amountInRupees) || amountInRupees < 1) throw new Error('Payment amount is not valid.');
    const loaded = await loadRazorpayCheckout();
    if (!loaded || typeof window.Razorpay === 'undefined') throw new Error('Payment gateway not loaded. Please refresh the page.');
    const options = {
      key: keyId || RAZORPAY_KEY_ID,
      amount: amountInRupees * 100,
      currency: 'INR',
      ...(orderId ? { order_id: orderId } : {}),
      name: 'MensHealth',
      description: `${consultType} Consultation - ${doctorName || 'Doctor'}`,
      prefill: { name: customerName || 'Patient', email: customerEmail || 'patient@demo.com', contact: customerPhone || '8382998889' },
      notes: { consultationType: consultType, doctorName: doctorName || '' },
      theme: { color: '#00b8a7' },
      handler: (response) => onSuccess?.({ paymentId: response.razorpay_payment_id, orderId: response.razorpay_order_id || '', signature: response.razorpay_signature || '' }),
      modal: { ondismiss: () => onDismiss?.() },
    };
    const razorpayInstance = new window.Razorpay(options);
    razorpayInstance.on('payment.failed', (response) => onError?.(new Error(response?.error?.description || 'Payment failed. Please try again.')));
    razorpayInstance.open();
  } catch (error) {
    onError?.(error);
  }
}

const MESSAGE_FLOW_STORAGE_KEY = 'message_consultation_flow';

function serializableIntake(intakeData) {
  return {
    ...intakeData,
    files: (intakeData.files || []).map((file) => ({
      name: file.name,
      size: file.size,
      type: file.type,
      url: file.url || file.file_url || '',
      file_url: file.file_url || file.url || '',
      download_url: file.download_url || file.downloadUrl || file.url || file.file_url || '',
      public_id: file.public_id,
    })),
  };
}

async function uploadMessageDocuments(files = [], threadId = 'message') {
  const uploads = [];
  for (const file of files || []) {
    if (file?.url || file?.file_url) {
      uploads.push(file);
      continue;
    }
    if (!(file instanceof File)) {
      uploads.push({
        name: file?.name || file?.filename || 'Document',
        size: file?.size || 0,
        type: file?.type || '',
        url: file?.url || file?.file_url || '',
        file_url: file?.file_url || file?.url || '',
        download_url: file?.download_url || file?.url || file?.file_url || '',
        public_id: file?.public_id,
      });
      continue;
    }
    const formData = new FormData();
    formData.append('file', file);
    formData.append('folder', `mens-health/appointments/${threadId}`);
    formData.append('doc_type', 'message_appointment_document');
    const uploaded = await uploadApi.uploadSingleFile(formData);
    uploads.push({
      name: uploaded.filename || file.name,
      size: uploaded.size || file.size || 0,
      type: file.type || uploaded.format || '',
      url: uploaded.url,
      file_url: uploaded.url,
      download_url: uploaded.download_url || uploaded.url,
      public_id: uploaded.public_id,
    });
  }
  return uploads.filter((item) => item.name || item.url || item.file_url);
}

async function createMessageAppointment({ threadId, doctor, intakeData, paymentStatus }) {
  if (!doctor?.id) return null;
  const now = new Date();
  const documents = await uploadMessageDocuments(intakeData?.files || intakeData?.uploadedReports || [], threadId || 'message');
  const savedIntakeData = serializableIntake({
    ...(intakeData || {}),
    files: documents,
    uploadedReports: documents,
    uploadedFiles: documents,
  });
  return patientApi.createAppointment({
    doctor_id: String(doctor.id),
    doctor_name: doctor.name,
    concern: intakeData?.concernCategory || intakeData?.issueTitle || 'Message consultation',
    appointment_type: 'message',
    date: now.toISOString().slice(0, 10),
    time: 'Async',
    notes: intakeData?.description || '',
    summary: intakeData?.description || intakeData?.issueTitle || 'Secure message consultation',
    specialty: doctor.specialty,
    scheduleType: 'Async',
    paymentStatus: paymentStatus?.payment_status || paymentStatus?.status || 'pending',
    messageThreadId: threadId,
    intakeData: savedIntakeData,
    patientDetails: {
      fullName: intakeData?.fullName || '',
      phoneNumber: intakeData?.phoneNumber || '',
      email: intakeData?.email || '',
      age: intakeData?.age || '',
      dob: intakeData?.dob || '',
      gender: intakeData?.gender || '',
      language: intakeData?.language || '',
      useAlias: Boolean(intakeData?.useAlias),
      aliasName: intakeData?.aliasName || '',
    },
    files: documents,
    uploadedReports: documents,
    attachments: documents,
  });
}

// ============================================================================
// CONSULTATION LANDING PAGE
// ============================================================================
function ConsultationLandingPage({ onStartConsultation }) {
  const navigate = useNavigate();

  const { isAuthenticated } = useAuth();
  const [persistedFlow] = useState(() => {
    try {
      const saved = localStorage.getItem(MESSAGE_FLOW_STORAGE_KEY);
      return saved ? JSON.parse(saved) : null;
    } catch (error) {
      console.error('Error loading saved message consultation:', error);
      return null;
    }
  });
  const [flowStep, setFlowStep] = useState(() => persistedFlow?.flowStep || 0);
  const [flowData, setFlowData] = useState(() => persistedFlow?.flowData || {
    consultationId: null,
    threadId: null,
    appointmentId: null,
    intakeData: null,
    assignedDoctor: null,
    paymentStatus: null,
    amount: 0,
    messageSubmitted: false,
  });

  const [showLoginModal, setShowLoginModal] = useState(false);
  const [pendingAction, setPendingAction] = useState(null);

  useEffect(() => {
    if (flowStep === 0) {
      localStorage.removeItem(MESSAGE_FLOW_STORAGE_KEY);
      return;
    }

    localStorage.setItem(MESSAGE_FLOW_STORAGE_KEY, JSON.stringify({ flowStep, flowData }));
  }, [flowStep, flowData]);

  const handleStartMessaging = () => {
    if (!isAuthenticated) {
      alert('Please login to book an appointment');
      setPendingAction('start');
      setShowLoginModal(true);
      return;
    }

    setFlowData({ consultationId: null, threadId: null, appointmentId: null, intakeData: null, assignedDoctor: null, paymentStatus: null, amount: 0, messageSubmitted: false });
    setFlowStep(1);
    onStartConsultation?.();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleRequireAuth = () => {
    setPendingAction('intake');
    setShowLoginModal(true);
  };

  const handleLoginSuccess = () => {
    setShowLoginModal(false);
    if (pendingAction === 'start') {
      setFlowData({ consultationId: null, threadId: null, appointmentId: null, intakeData: null, assignedDoctor: null, paymentStatus: null, amount: 0, messageSubmitted: false });
      setFlowStep(1);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
    setPendingAction(null);
  };

  const handleStep1Complete = (data) => {
      setFlowData(prev => ({
        ...prev,
        consultationId: data.consultationId,
        threadId: data.threadId,
        appointmentId: data.appointmentId,
        intakeData: data.intakeData,
        assignedDoctor: data.assignedDoctor,
        paymentStatus: data.paymentStatus,
        amount: data.amount || 0,
        messageSubmitted: false,
      }));
    setFlowStep(data.nextStep === 'consult' ? 3 : 2);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleStep2Complete = (paymentData) => {
    setFlowData(prev => ({ ...prev, paymentStatus: paymentData, messageSubmitted: false }));
    setFlowStep(3);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleBackToStep1 = () => {
    setFlowStep(1);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleBackToLanding = () => {
    setFlowStep(0);
    setFlowData({ consultationId: null, threadId: null, appointmentId: null, intakeData: null, assignedDoctor: null, paymentStatus: null, amount: 0, messageSubmitted: false });
    localStorage.removeItem(MESSAGE_FLOW_STORAGE_KEY);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleBackOneStep = () => {
    if (flowStep <= 1) {
      handleBackToLanding();
      return;
    }

    setFlowStep(prev => Math.max(1, prev - 1));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleGoMessages = (threadId) => {
    localStorage.removeItem(MESSAGE_FLOW_STORAGE_KEY);
    navigate(`/patient/messages${threadId ? `?thread=${threadId}` : ''}`);
  };

  const handleMessageSubmitted = (threadId) => {
    setFlowData(prev => ({ ...prev, threadId: threadId || prev.threadId, messageSubmitted: true }));
  };

  if (flowStep > 0) {
    return (
      <>
        <div className="bg-white border-b border-gray-200">
          <div className="max-w-full mx-auto   py-4">
            <div className="flex  max-w-7xl mx-auto items-center gap-4 mb-4">
              <button
                onClick={handleBackOneStep}
                className="text-teal-600 hover:text-teal-700 font-semibold flex items-center gap-1 text-sm transition-colors"
              >
                <ChevronRight className="w-4 h-4 rotate-180" />
                Back
              </button>
              <span className="text-gray-300">|</span>
              <h1 className="text-lg font-semibold text-gray-900">Message Consultation</h1>
            </div>
            <ProgressIndicator currentStep={flowStep} />
          </div>
        </div>
        {flowStep === 1 && (
          <Step1_IntakeAuth
            onComplete={handleStep1Complete}
            initialData={flowData.intakeData}
            onRequireAuth={handleRequireAuth}
          />
        )}
        {flowStep === 2 && flowData.assignedDoctor && flowData.intakeData && (
          <Step2_DoctorPayment
            threadId={flowData.threadId}
            doctor={flowData.assignedDoctor}
            intakeData={flowData.intakeData}
            amount={flowData.amount}
            onComplete={handleStep2Complete}
            onBack={handleBackToStep1}
          />
        )}
        {flowStep === 3 && flowData.assignedDoctor && flowData.intakeData && (
          <SecureMessageConsult
            threadId={flowData.threadId}
            doctor={flowData.assignedDoctor}
            intakeData={flowData.intakeData}
            paymentStatus={flowData.paymentStatus}
            showProgress={false}
            onGoMessages={handleGoMessages}
            onGoDashboard={() => navigate('/patient')}
            onMessageSubmitted={handleMessageSubmitted}
          />
        )}

        <LoginModal
          isOpen={showLoginModal}
          onClose={() => setShowLoginModal(false)}
          onSuccess={handleLoginSuccess}
        />
      </>
    );
  }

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

 function Step1_IntakeAuth({ onComplete, initialData, onRequireAuth }) {
   const { isAuthenticated, user } = useAuth();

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

     if (Object.keys(newErrors).length > 0) {
       setErrors(newErrors);
       return;
     }

     setIsSubmitting(true);

     try {
      const payload = {
        ...serializableIntake(intakeData),
        concern_category_id: intakeData.concernCategory,
        subject: intakeData.issueTitle || intakeData.concernCategory,
        initial_message: '',
        description: intakeData.description,
      };
      const thread = await messageConsultationApi.submitIntake(payload);
      const doctor = thread.assigned_doctor;

      if (thread?.thread_id && doctor) {
        let appointment = null;
        try {
          appointment = await createMessageAppointment({
            threadId: thread.thread_id,
            doctor,
            intakeData,
            paymentStatus: thread,
          });
        } catch {
          appointment = null;
        }
        onComplete({
          consultationId: thread.thread_id,
          threadId: thread.thread_id,
          appointmentId: appointment?.id || null,
          type: 'instant',
          intakeData,
          assignedDoctor: doctor,
          paymentStatus: {
            payment_status: thread.payment_status,
            isFirstMessageFree: thread.is_first_free_message,
            amount: thread.amount,
            status: thread.payment_status,
          },
          amount: thread.amount || doctor.price || doctor.fee || 0,
          nextStep: thread.next_step,
        });
       } else {
         setErrors({ submit: 'Unable to assign a doctor. Please try again.' });
       }
     } catch (error) {
       setErrors({ submit: error.message || 'Something went wrong. Please try again.' });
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
           <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
             <div>
               <label className="block text-sm font-semibold text-gray-700 mb-2">Phone Number *</label>
               <input
                 type="tel"
                 value={intakeData.phoneNumber}
                 onChange={(e) => setIntakeData({ ...intakeData, phoneNumber: e.target.value.replace(/\D/g, '').slice(0, 10) })}
                 placeholder="9876543210"
                 className={`w-full px-4 py-2.5 border rounded-lg focus:outline-none focus:ring-2 focus:ring-[#00b8a7] ${errors.phoneNumber ? 'border-red-300' : 'border-gray-200'}`}
               />
               {errors.phoneNumber && <p className="text-red-500 text-xs mt-1">{errors.phoneNumber}</p>}
             </div>

             <div>
               <label className="block text-sm font-semibold text-gray-700 mb-2">Email</label>
               <input
                 type="email"
                 value={intakeData.email}
                 onChange={(e) => setIntakeData({ ...intakeData, email: e.target.value })}
                 placeholder="rahul@example.com"
                 className="w-full px-4 py-2.5 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#00b8a7]"
               />
             </div>
           </div>

           <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
             <div>
               <label className="block text-sm font-semibold text-gray-700 mb-2">Full Name *</label>
               <input
                 type="text"
                 value={intakeData.fullName}
                 onChange={(e) => setIntakeData({ ...intakeData, fullName: e.target.value })}
                 placeholder="Rahul Sharma"
                 className="w-full px-4 py-2.5 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#00b8a7]"
               />
             </div>

             <div>
               <label className="block text-sm font-semibold text-gray-700 mb-2">Age *</label>
               <input
                 type="number"
                 value={intakeData.age}
                 onChange={(e) => setIntakeData({ ...intakeData, age: e.target.value })}
                 placeholder="Your age"
                 className={`w-full px-4 py-2.5 border rounded-lg focus:outline-none focus:ring-2 focus:ring-[#00b8a7] ${errors.age ? 'border-red-300' : 'border-gray-200'}`}
               />
               {errors.age && <p className="text-red-500 text-xs mt-1">{errors.age}</p>}
             </div>

             <div>
               <label className="block text-sm font-semibold text-gray-700 mb-2">DOB</label>
               <input
                 type="date"
                 value={intakeData.dob}
                 onChange={(e) => setIntakeData({ ...intakeData, dob: e.target.value })}
                 className="w-full px-4 py-2.5 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#00b8a7]"
               />
             </div>

             <div>
               <label className="block text-sm font-semibold text-gray-700 mb-2">Gender *</label>
               <div className="flex gap-2">
                 {['Male', 'Other'].map((gender) => (
                   <button
                     key={gender}
                     onClick={() => setIntakeData({ ...intakeData, gender })}
                     className={`flex-1 py-2.5 px-3 rounded-lg border text-sm font-semibold transition-all ${
                       intakeData.gender === gender
                         ? 'border-[#00b8a7] bg-[#00b8a7] text-white'
                         : 'border-gray-200 hover:border-[#00b8a7]/50'
                     }`}
                   >
                     {gender}
                   </button>
                 ))}
               </div>
               {errors.gender && <p className="text-red-500 text-xs mt-1">{errors.gender}</p>}
             </div>
           </div>

           <div>
             <label className="block text-sm font-semibold text-gray-700 mb-2">Primary Concern *</label>
             <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
               {concernCategories.map((category) => (
                 <button
                   key={category}
                   onClick={() => setIntakeData({ ...intakeData, concernCategory: category })}
                   className={`p-3 rounded-lg border text-left text-sm transition-all ${
                     intakeData.concernCategory === category
                       ? 'border-[#00b8a7] bg-[#00b8a7]/5'
                       : 'border-gray-200 hover:border-[#00b8a7]/50'
                   }`}
                 >
                   {category}
                 </button>
               ))}
             </div>
             {errors.concernCategory && <p className="text-red-500 text-xs mt-1">{errors.concernCategory}</p>}
           </div>

           <div>
             <label className="block text-sm font-semibold text-gray-700 mb-2">Issue Title</label>
             <input
               type="text"
               value={intakeData.issueTitle}
               onChange={(e) => setIntakeData({ ...intakeData, issueTitle: e.target.value })}
               placeholder="Short title for your concern"
               className="w-full px-4 py-2.5 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#00b8a7]"
             />
           </div>

           <div>
             <label className="block text-sm font-semibold text-gray-700 mb-2">Describe Your Concern *</label>
             <textarea
               value={intakeData.description}
               onChange={(e) => setIntakeData({ ...intakeData, description: e.target.value })}
               rows={4}
               placeholder="Please describe your symptoms, when they started, and any triggers you've noticed..."
               className={`w-full px-4 py-3 border rounded-lg focus:outline-none focus:ring-2 focus:ring-[#00b8a7] resize-none ${errors.description ? 'border-red-300' : 'border-gray-200'}`}
             />
             <div className="flex justify-between items-center mt-1">
               {errors.description ? (
                 <p className="text-red-500 text-xs">{errors.description}</p>
               ) : (
                 <p className="text-gray-400 text-xs">{intakeData.description.length}/500 characters</p>
               )}
             </div>
           </div>

           <div>
             <label className="block text-sm font-semibold text-gray-700 mb-2">How long have you had this concern?</label>
             <div className="flex flex-wrap gap-2">
               {durations.map((d) => (
                 <button
                   key={d}
                   onClick={() => setIntakeData({ ...intakeData, duration: d })}
                   className={`px-4 py-2 rounded-full border text-xs font-semibold transition-all ${
                     intakeData.duration === d
                       ? 'border-[#00b8a7] bg-[#00b8a7] text-white'
                       : 'border-gray-200 hover:border-[#00b8a7]/50'
                   }`}
                 >
                   {d}
                 </button>
               ))}
             </div>
           </div>

           <div>
             <label className="block text-sm font-semibold text-gray-700 mb-2">Severity</label>
             <div className="flex flex-wrap gap-2">
               {['Mild', 'Medium', 'High', 'Severe'].map((level) => (
                 <button
                   key={level}
                   onClick={() => setIntakeData({ ...intakeData, severity: level })}
                   className={`px-4 py-2 rounded-full border text-xs font-semibold transition-all ${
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

           <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
             <div>
               <label className="block text-sm font-semibold text-gray-700 mb-2">Current Medications</label>
               <input
                 type="text"
                 value={intakeData.medications}
                 onChange={(e) => setIntakeData({ ...intakeData, medications: e.target.value })}
                 placeholder="List any medicines you're taking..."
                 className="w-full px-4 py-2.5 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#00b8a7]"
               />
             </div>
             <div>
               <label className="block text-sm font-semibold text-gray-700 mb-2">Known Allergies</label>
               <input
                 type="text"
                 value={intakeData.allergies}
                 onChange={(e) => setIntakeData({ ...intakeData, allergies: e.target.value })}
                 placeholder="Any medication or food allergies..."
                 className="w-full px-4 py-2.5 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#00b8a7]"
               />
             </div>
           </div>

           <div>
             <label className="block text-sm font-semibold text-gray-700 mb-2">Previous Diagnosis (if any)</label>
             <input
               type="text"
               value={intakeData.previousDiagnosis}
               onChange={(e) => setIntakeData({ ...intakeData, previousDiagnosis: e.target.value })}
               placeholder="Any previous medical conditions or diagnosis related to this concern..."
               className="w-full px-4 py-2.5 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#00b8a7]"
             />
           </div>

           <div>
             <label className="block text-sm font-semibold text-gray-700 mb-2">Upload Files (Optional)</label>
             <label className="w-fit inline-flex items-center gap-2 px-4 py-2.5 border border-gray-200 rounded-lg cursor-pointer hover:bg-gray-50 text-sm font-semibold text-gray-700">
               <Upload className="w-4 h-4" />
               Choose Files
               <input type="file" multiple className="hidden" onChange={handleFileUpload} />
             </label>

             {intakeData.files.length > 0 && (
               <div className="mt-3 space-y-2">
                 {intakeData.files.map((file, index) => (
                   <div key={index} className="flex items-center justify-between bg-gray-50 px-3 py-2 rounded-lg border border-gray-200">
                     <span className="text-sm text-gray-700 truncate">{file.name}</span>
                     <button
                       onClick={() => removeFile(index)}
                       className="text-red-500 hover:text-red-600 text-sm font-bold"
                     >
                       ✕
                     </button>
                   </div>
                 ))}
               </div>
             )}
           </div>

           <div>
             <label className="block text-sm font-semibold text-gray-700 mb-2">Preferred Language *</label>
             <div className="flex flex-wrap gap-2">
               {languages.map((lang) => (
                 <button
                   key={lang}
                   onClick={() => setIntakeData({ ...intakeData, language: lang })}
                   className={`px-4 py-2 rounded-full border text-xs font-semibold transition-all ${
                     intakeData.language === lang
                       ? 'border-[#00b8a7] bg-[#00b8a7] text-white'
                       : 'border-gray-200 hover:border-[#00b8a7]/50'
                   }`}
                 >
                   {lang}
                 </button>
               ))}
             </div>
             {errors.language && <p className="text-red-500 text-xs mt-1">{errors.language}</p>}
           </div>

           <div className="bg-gray-50 rounded-xl p-4">
             <label className="flex items-start gap-3 cursor-pointer">
               <input
                 type="checkbox"
                 checked={intakeData.useAlias}
                 onChange={(e) => setIntakeData({ ...intakeData, useAlias: e.target.checked })}
                 className="mt-1"
               />
               <div>
                 <p className="font-semibold text-gray-900 text-sm">Use an alias for this consultation</p>
                 <p className="text-xs text-gray-500">Your real name won't be shared with the doctor</p>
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

           {errors.submit && (
             <div className="bg-red-50 border border-red-200 text-red-700 rounded-lg p-3 text-sm flex items-start gap-2">
               <AlertCircle className="w-4 h-4 mt-0.5" />
               <span>{errors.submit}</span>
             </div>
           )}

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

 function Step2_DoctorPayment({ threadId, doctor, intakeData, amount, onComplete, onBack }) {
   const [isProcessing, setIsProcessing] = useState(false);
  const fee = amount || doctor.price || doctor.fee || 0;

  const handlePayment = async () => {
    if (!threadId) {
      alert('Message thread is missing. Please restart booking.');
      return;
    }
    setIsProcessing(true);
    try {
      const order = await messageConsultationApi.createRazorpayOrder(threadId, {});
      openConsultationRazorpay({
        amount: order.amount_rupees || fee,
        orderId: order.order_id,
        keyId: order.key_id,
        doctorName: doctor.name,
        consultType: 'Message',
        customerName: intakeData?.fullName || intakeData?.aliasName || 'Patient',
        customerEmail: intakeData?.email || 'patient@demo.com',
        customerPhone: intakeData?.phoneNumber || '8382998889',
        onSuccess: async ({ paymentId, orderId, signature }) => {
          try {
            const payment = await messageConsultationApi.savePayment(threadId, {
              razorpay_payment_id: paymentId,
              razorpay_order_id: orderId || order.order_id,
              razorpay_signature: signature,
              amount: order.amount_rupees || fee,
              status: 'success',
            });
            onComplete({ ...payment, paymentId, orderId: orderId || order.order_id, signature, status: 'success' });
          } catch (error) {
            alert(error?.message || 'Payment verification failed. Please try again.');
          } finally {
            setIsProcessing(false);
          }
        },
        onDismiss: () => {
          setIsProcessing(false);
        },
        onError: (error) => {
          console.error('Razorpay error:', error);
          alert(error?.message || 'Payment failed. Please try again.');
          setIsProcessing(false);
        }
      });
    } catch (error) {
      if (String(error.message || '').toLowerCase().includes('free')) {
        try {
          const payment = await messageConsultationApi.savePayment(threadId, {
            paymentId: 'free-consultation',
            payment_method: 'free',
            status: 'success',
            amount: 0,
          });
          onComplete({ ...payment, paymentId: 'free-consultation', status: 'success' });
        } catch (saveError) {
          alert(saveError?.message || 'Unable to confirm free consultation.');
        } finally {
          setIsProcessing(false);
        }
        return;
      }
      alert(error?.message || 'Unable to start payment.');
      setIsProcessing(false);
    }
  };

   return (
     <div className="max-w-2xl mx-auto px-4 py-6">
       <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
         <div className="flex items-center gap-2 text-[#00b8a7] mb-6">
           <CheckCircle className="w-5 h-5" />
           <span className="font-semibold">Doctor Auto-Assigned</span>
         </div>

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
             <p className="text-xl font-bold text-gray-900">₹{fee}</p>
             <p className="text-xs text-gray-500">per consult</p>
           </div>
         </div>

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

         <div className="mb-6">
          <h4 className="font-semibold text-gray-900 mb-4 text-center text-lg">Consultation Summary</h4>
          <div className="bg-teal-50 border border-teal-100 rounded-lg p-3 flex items-center justify-between">
             <div className="flex items-center gap-3">
               <div className="w-4 h-4 rounded-full border-2 border-[#00b8a7] bg-[#00b8a7] flex items-center justify-center">
                 <div className="w-1.5 h-1.5 bg-white rounded-full" />
               </div>
                <p className="font-medium text-gray-900">Message Consultation</p>
             </div>
             <span className="font-bold text-gray-900">₹{fee}</span>
          </div>
        </div>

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
            className="flex-1 bg-[#00b8a7] text-white py-2.5 rounded-lg font-bold hover:bg-[#00897b] disabled:opacity-50 flex items-center justify-center"
          >
            {isProcessing ? (
              <div className="animate-spin rounded-full h-5 w-5 border-2 border-white border-t-transparent" />
            ) : (
              `Pay ₹${fee} with Razorpay`
            )}
          </button>
        </div>
       </div>
     </div>
   );
 }

function Step3_MessageComposer({ doctor, intakeData, onSend, onGoMessages }) {
  const { syncConsultation } = useConsultationRatings();
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [files, setFiles] = useState([]);
  const [isSending, setIsSending] = useState(false);

   const handleUpload = (e) => {
     const newFiles = Array.from(e.target.files || []);
     setFiles(prev => [...prev, ...newFiles]);
   };

   const removeFile = (index) => {
     setFiles(prev => prev.filter((_, i) => i !== index));
   };

  const handleSend = async () => {
    if (!subject.trim() || !message.trim()) return;
    setIsSending(true);
    try {
      const uploadedDocuments = await uploadMessageDocuments(files, `message-${Date.now()}`);
      const thread = await messageConsultationApi.createThread({
        concern_category_id: intakeData?.concernCategory || 'General Health Check',
        subject,
        initial_message: message,
        doctor_id: doctor?.id ? String(doctor.id) : undefined,
        doctor,
        uploadedFiles: uploadedDocuments,
      });
      await createMessageAppointment({
        threadId: thread.thread_id,
        doctor,
        intakeData: { ...intakeData, files: uploadedDocuments },
        paymentStatus: thread,
      });
      syncConsultation({
        id: thread.thread_id,
        type: 'message',
        doctorId: doctor?.id,
        doctorName: doctor?.name,
        specialty: doctor?.specialty,
        title: subject.trim(),
        status: 'active',
        createdAt: new Date().toISOString(),
      });
      onSend?.({ subject, message, files: uploadedDocuments, threadId: thread.thread_id });
      onGoMessages?.(thread.thread_id);
    } finally {
      setIsSending(false);
    }
  }

  return (
     <div className="max-w-2xl mx-auto px-4 py-6">
       <div className="bg-white rounded-2xl shadow-lg p-8 border border-gray-200">
         <h2 className="text-2xl font-bold text-slate-900 mb-2">Write Your Message to Doctor</h2>
         <p className="text-slate-600 text-sm mb-6">Describe your concern clearly. Include symptoms, duration, and any previous treatment.</p>

         <div className="bg-gray-50 rounded-lg p-4 mb-6">
           <p className="text-sm text-gray-600 mb-2">Assigned Doctor</p>
           <p className="font-semibold text-gray-900">{doctor.name}</p>
           <p className="text-sm text-gray-600">{doctor.specialty}</p>
           {intakeData?.concernCategory && (
             <p className="text-xs text-gray-500 mt-2">Concern category: {intakeData.concernCategory}</p>
           )}
         </div>

         <div className="space-y-4">
           <div>
             <label className="block text-sm font-semibold text-gray-700 mb-2">Subject / Title *</label>
             <input
             value={subject}
             onChange={(e) => setSubject(e.target.value)}
             placeholder="Optional subject"
             className="w-full px-4 py-2.5 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#00b8a7]"
           />
           </div>
           <div>
             <label className="block text-sm font-semibold text-gray-700 mb-2">Detailed message *</label>
             <textarea
               value={message}
               onChange={(e) => setMessage(e.target.value)}
               rows={6}
               placeholder="Write your detailed message here..."
               className="w-full px-4 py-3 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#00b8a7] resize-none"
             />
           </div>
           <div>
             <label className="block text-sm font-semibold text-gray-700 mb-2">Attachments (Optional)</label>
             <label className="w-fit inline-flex items-center gap-2 px-4 py-2.5 border border-gray-200 rounded-lg cursor-pointer hover:bg-gray-50 text-sm font-semibold text-gray-700">
               <Upload className="w-4 h-4" />
               Upload
               <input type="file" multiple className="hidden" onChange={handleUpload} />
             </label>
             {files.length > 0 && (
               <div className="mt-3 space-y-2">
                 {files.map((f, idx) => (
                   <div key={idx} className="flex items-center justify-between bg-gray-50 px-3 py-2 rounded-lg border border-gray-200">
                     <span className="text-sm text-gray-700 truncate">{f.name}</span>
                     <button
                       onClick={() => removeFile(idx)}
                       className="text-red-500 hover:text-red-600 text-sm font-bold"
                     >
                       ✕
                     </button>
                   </div>
                 ))}
               </div>
             )}
           </div>
           <button
             onClick={handleSend}
            disabled={!message.trim() || isSending}
            className="w-full bg-[#00b8a7] hover:bg-[#00897b] text-white font-bold py-3 rounded-xl transition-colors disabled:opacity-50 text-base"
          >
            {isSending ? 'Sending...' : 'Send Secure Message'}
          </button>
        </div>
      </div>
     </div>
   );
 }

  const testimonials = [
    {
      name: "Amit Kumar",
      location: "Mumbai",
      text: "Got response from doctor within 45 minutes. Very helpful advice through messages. Convenient and affordable!",
      rating: 5
    },
    {
      name: "Rajesh Singh",
      location: "Delhi",
      text: "Excellent! Could message the doctor about my concern without embarrassment. Got prescription same day.",
      rating: 5
    },
    {
      name: "Vikram Patel",
      location: "Bangalore",
      text: "Perfect for busy professionals. Consulted while at work, got expert opinion on my skin issue within hours!",
      rating: 5
    }
  ];

  return (
    <div className="min-h-screen bg-white">
      {/* Hero Section - Compact with Background Image */}
      <div className="relative text-white px-4 sm:px-6 overflow-hidden min-h-[240px] sm:min-h-[280px] md:min-h-[320px] flex items-center" style={{ backgroundImage: 'url(https://images.unsplash.com/photo-1758691462848-31a39258dbd8?q=80&w=1332&auto=format&fit=crop&ixlib=rb-4.1.0&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D)', backgroundSize: 'cover', backgroundPosition: 'center' }}>
        <div className="absolute inset-0 bg-linear-to-r from-teal-600/75 via-teal-500/72 to-emerald-600/70"></div>
        <div className="absolute top-4 left-4 sm:left-6 z-20">
          <BackButton show={true} className="bg-white/10 text-white hover:bg-white/20" />
        </div>
        <div className="max-w-7xl mx-auto w-full relative z-10 px-2 sm:px-0">
          <div className="grid grid-cols-1 gap-4 items-center">
            <div className="space-y-2 sm:space-y-3">
              <div className="inline-block bg-white/20 backdrop-blur-sm px-3 py-1 rounded-full border border-white/30">
                <p className="text-xs font-semibold text-white">Men's Health Messaging Consultations</p>
              </div>
              <h1 className="text-2xl sm:text-4xl md:text-5xl font-bold leading-tight tracking-tight">Text Chat with Doctors</h1>
              <p className="text-sm sm:text-base text-teal-50 leading-relaxed max-w-2xl">Get expert medical advice for men's health issues through secure messaging. Message anytime, respond within minutes. Private, affordable, convenient.</p>
              <button onClick={handleStartMessaging} className="bg-white text-teal-600 px-6 sm:px-8 py-2 rounded-lg font-bold text-sm sm:text-base hover:bg-emerald-50 transition-all transform hover:scale-105 shadow-2xl">Start Messaging</button>
            </div>
          </div>
        </div>
      </div>



      {/* Benefits Section - Simple and Direct */}
      <div className="py-8 sm:py-12 px-4 sm:px-6 bg-white">
        <div className="max-w-7xl mx-auto">
          <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 mb-3 text-center">How It Works: Simple & Direct</h2>
          <p className="text-center text-slate-700 text-sm sm:text-base mb-8 sm:mb-12 max-w-3xl mx-auto font-medium px-2">Write your health problem → Attach photos if needed → Get expert response within 1-2 hours. That's it!</p>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-6">
            {[
              { num: "1", title: "📝 Write Your Problem", desc: "Simply describe your health concern in detail. Explain symptoms, duration, and any other relevant info.", img: "https://plus.unsplash.com/premium_photo-1664391619876-92512fd9e60f?w=600&auto=format&fit=crop&q=60&ixlib=rb-4.1.0&ixid=M3wxMjA3fDB8MHxzZWFyY2h8MXx8V3JpdGUlMjBZb3VyJTIwUHJvYmxlbXxlbnwwfHwwfHx8MA%3D%3D" },
              { num: "2", title: "📸 Share Photos/Reports", desc: "Attach photos of skin issues or test reports. This helps doctors give accurate diagnosis.", img: "https://plus.unsplash.com/premium_photo-1726769176212-1ab1fd60f42a?w=600&auto=format&fit=crop&q=60&ixlib=rb-4.1.0&ixid=M3wxMjA3fDB8MHxzZWFyY2h8MXx8U2hhcmUlMjBQaG90b3MlMkZSZXBvcnRzJTIwaW4lMjBtZWRpY2FsfGVufDB8fDB8fHww" },
              { num: "3", title: "💊 Get Prescription", desc: "Receive expert response with treatment plan and digital prescription within 1-2 hours.", img: "https://media.istockphoto.com/id/1319031310/photo/doctor-writing-a-medical-prescription.webp?a=1&b=1&s=612x612&w=0&k=20&c=NjsxMl8GGuQhGh5Pf1DMndLw4UoS2-lTLJuLpEeZvK8=" }
            ].map((item, idx) => (
              <div key={idx} className="bg-gradient-to-br from-teal-50 to-emerald-50 rounded-2xl overflow-hidden border-2 border-teal-200 hover:shadow-lg transition-all">
                <img src={item.img} alt={item.title} className="w-full h-32 sm:h-40 object-cover" />
                <div className="p-4 sm:p-6">
                  <div className="text-3xl sm:text-4xl font-bold text-teal-600 mb-2 sm:mb-3">{item.num}</div>
                  <h3 className="font-bold text-slate-900 mb-2 sm:mb-3 text-base sm:text-lg">{item.title}</h3>
                  <p className="text-slate-700 text-sm sm:text-base leading-relaxed">{item.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Why Men Choose Text Consultations - Simplified */}
      <div className="py-8 sm:py-12 px-4 sm:px-6 bg-gradient-to-b from-white via-teal-50 to-white">
        <div className="max-w-6xl mx-auto">
          <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 mb-4 text-center">Why Choose Message Consultations?</h2>
          <p className="text-center text-slate-700 text-sm sm:text-base mb-8 sm:mb-12 max-w-3xl mx-auto font-medium px-2">Simple messaging consultation for men's health. Write your problem once → Doctor reads & understands → Get complete treatment plan via message. No video, no calls, no appointments.</p>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-4">
            {[
              { icon: "�", title: "No Video", desc: "Pure text. No camera needed." },
              { icon: "🔒", title: "Private", desc: "100% encrypted & anonymous." },
              { icon: "⚙️", title: "Hassle-Free", desc: "No appointments, no paperwork." },
              { icon: "⚡", title: "1-2 Hrs", desc: "Fast expert response." }
            ].map((item, idx) => (
              <div key={idx} className="bg-white rounded-lg p-3 sm:p-4 border-l-4 border-teal-600 hover:shadow-md transition-all text-center">
                <p className="text-2xl sm:text-3xl mb-1 sm:mb-2">{item.icon}</p>
                <h3 className="font-bold text-slate-900 mb-1 text-sm sm:text-base">{item.title}</h3>
                <p className="text-slate-700 text-xs sm:text-sm">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Stats Section - Simplified */}
      <div className="py-12 sm:py-16 px-4 sm:px-6 bg-linear-to-r from-slate-900 to-slate-800 text-white">
        <div className="max-w-6xl mx-auto">
          <p className="text-center text-teal-200 text-sm sm:text-base mb-4 max-w-3xl mx-auto font-medium px-2">Trusted by thousands of men for discreet messaging healthcare. Our doctors have provided expert advice via text for skin issues, hair loss, sexual health, and fitness.</p>
          <p className="text-center text-slate-300 text-sm sm:text-base mb-8 sm:mb-10 max-w-3xl mx-auto px-2">Zero judgment, complete privacy, no camera needed - text consultation for men's health has revolutionized access to expert medical advice.</p>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 sm:gap-6 text-center">
            <div><div className="text-2xl sm:text-4xl font-bold text-teal-400 mb-1">50K+</div><p className="text-slate-300 text-xs sm:text-base">Users Consulted</p></div>
            <div><div className="text-2xl sm:text-4xl font-bold text-teal-400 mb-1">200+</div><p className="text-slate-300 text-xs sm:text-base">Expert Doctors</p></div>
            <div><div className="text-2xl sm:text-4xl font-bold text-teal-400 mb-1">4.9★</div><p className="text-slate-300 text-xs sm:text-base">Rating</p></div>
            <div><div className="text-2xl sm:text-4xl font-bold text-teal-400 mb-1">&lt; 1 Hrs</div><p className="text-slate-300 text-xs sm:text-base">Avg Response</p></div>
          </div>
        </div>
      </div>

      {/* Final CTA - Men's Health with White Background */}
      <div className="py-8 sm:py-10 px-4 sm:px-6 bg-white border-t-4 border-teal-600">
        <div className="max-w-4xl mx-auto text-center">
          <h2 className="text-2xl sm:text-3xl md:text-4xl font-bold text-slate-900 mb-4">Start Messaging a Doctor Today</h2>
          <div className="h-1 w-20 sm:w-24 bg-gradient-to-r from-teal-600 to-emerald-600 rounded-full mx-auto mb-4 sm:mb-6"></div>
          <p className="text-lg sm:text-xl text-slate-800 mb-6 sm:mb-8 font-bold text-teal-700">Simple 3-Step Process</p>
          <div className="bg-white border-2 border-teal-300 rounded-xl p-4 sm:p-6 mb-6 sm:mb-8 shadow-md">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-6">
              <div className="flex flex-col items-center">
                <div className="text-3xl sm:text-4xl font-bold text-teal-600 mb-2">1️⃣</div>
                <p className="text-slate-700 font-bold text-base sm:text-lg mb-1">Write</p>
                <p className="text-slate-600 text-sm sm:text-base">Describe your health problem in detail</p>
              </div>
              <div className="flex flex-col items-center">
                <div className="text-3xl sm:text-4xl font-bold text-emerald-600 mb-2">2️⃣</div>
                <p className="text-slate-700 font-bold text-base sm:text-lg mb-1">Attach</p>
                <p className="text-slate-600 text-sm sm:text-base">Add photos or test reports if needed</p>
              </div>
              <div className="flex flex-col items-center">
                <div className="text-3xl sm:text-4xl font-bold text-teal-600 mb-2">3️⃣</div>
                <p className="text-slate-700 font-bold text-base sm:text-lg mb-1">Receive</p>
                <p className="text-slate-600 text-sm sm:text-base">Get complete treatment plan & prescription</p>
              </div>
            </div>
          </div>
        </div>
      </div>
      <MensHealthIssuesSection className="bg-white" />
      {/* Testimonials - Simple & Real */}
      <div className="py-8 sm:py-10 px-4 sm:px-6 bg-teal-50">
        <div className="max-w-7xl mx-auto">
          <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 mb-3 text-center">What Our Users Say</h2>
          <p className="text-center text-slate-700 text-sm sm:text-base mb-6 sm:mb-10 max-w-3xl mx-auto font-medium px-2">Real feedback from men who solved their health problems through simple messaging.</p>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-6">
            {testimonials.map((testimonial, idx) => (
              <div key={idx} className="bg-white rounded-xl p-4 sm:p-6 shadow-md border-l-4 border-amber-400 hover:shadow-lg transition-all">
                <div className="flex items-center gap-3 mb-3">
                  <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-full bg-linear-to-br from-teal-500 to-emerald-500 flex items-center justify-center text-white font-bold text-base sm:text-lg">{testimonial.name[0]}</div>
                  <div>
                    <p className="font-bold text-slate-900 text-sm sm:text-base">{testimonial.name}</p>
                    <p className="text-slate-500 text-xs sm:text-sm">�📍 {testimonial.location}</p>
                  </div>
                </div>
                <div className="flex mb-2 sm:mb-3">{[...Array(testimonial.rating)].map((_, i) => (<span key={i} className="text-yellow-400 text-base sm:text-lg">★</span>))}</div>
                <p className="text-slate-700 text-sm sm:text-base italic">"{testimonial.text}"</p>
              </div>
            ))}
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
  const [followupNote, setFollowupNote] = useState(null);
  const [searchParams] = useSearchParams();

  useEffect(() => {
    const followup = searchParams.get('followup');

    if (followup) {
      const requested = DOCTORS.find(d => d.name === followup || d.name === followup.replace(/^Dr\.\s*/i, ''));
      if (requested) {
        if (requested.available) {
          // assign requested doctor quickly
          const t = setTimeout(() => onDoctorAssigned(requested), 800);
          return () => clearTimeout(t);
        } else {
          // requested doctor not available — inform and fallback to auto-assign
          const fallback = setTimeout(() => {
            setFollowupNote(`Requested ${requested.name} is currently offline. Assigning another available doctor...`);
            const availableDoctors = DOCTORS.filter(doc => doc.available);
            if (availableDoctors.length > 0) {
              const randomDoctor = availableDoctors[Math.floor(Math.random() * availableDoctors.length)];
              onDoctorAssigned(randomDoctor);
            } else {
              setError('No doctors available right now. Please try again later.');
              setIsSearching(false);
            }
          }, 2000);
          return () => clearTimeout(fallback);
        }
      }
    }

    // Default auto-assign flow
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
  }, [onDoctorAssigned, searchParams]);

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
              {followupNote && (
                <div className="bg-yellow-50 rounded-lg p-3 flex items-center gap-3">
                  <div className="w-5 h-5 bg-yellow-100 rounded-full flex items-center justify-center text-yellow-700">!</div>
                  <span className="text-sm text-yellow-700">{followupNote}</span>
                </div>
              )}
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
  const [message, setMessage] = useState('');
  const [attachments, setAttachments] = useState([]);

  const handleAddAttachment = () => {
    // Simulate file selection
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'image/*,application/pdf';
    input.multiple = true;
    input.onchange = (e) => {
      const files = Array.from(e.target.files || []);
      setAttachments([...attachments, ...files.map(f => f.name)]);
    };
    input.click();
  };

  const handleRemoveAttachment = (index) => {
    setAttachments(attachments.filter((_, i) => i !== index));
  };

  return (
    <div className="min-h-screen bg-slate-50 py-8 px-6">
      <div className="max-w-2xl mx-auto">
        {/* Message Composition Card */}
        <div className="bg-white rounded-2xl shadow-lg p-8">
          <div className="mb-6 pb-6 border-b border-slate-200">
            <h3 className="text-2xl font-bold text-slate-900 mb-4">Book Your Consultation</h3>
            <div className="flex items-center gap-3">
              <div className="w-14 h-14 rounded-full bg-gradient-to-br from-teal-500 to-emerald-600 flex items-center justify-center text-white font-bold text-lg border-2 border-teal-200">
                {doctor?.initials}
              </div>
              <div>
                <p className="font-semibold text-slate-900 text-base">Dr. {doctor?.name}</p>
                <p className="text-slate-600 text-sm">{doctor?.specialty}</p>
              </div>
            </div>
          </div>

          <h3 className="text-2xl font-bold text-slate-900 mb-2">Describe Your Concern</h3>
          <p className="text-slate-600 text-base mb-6">Write a detailed message about your health concern. Include symptoms, duration, and any other relevant information. Attach photos if needed.</p>

          {/* Message Input */}
          <div className="mb-6">
            <label className="block text-base font-semibold text-slate-700 mb-3">Your Message *</label>
            <textarea
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Describe your health concern in detail... (e.g., 'I have been experiencing acne on my face for 3 months...')"
              rows="6"
              className="w-full px-4 py-3 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-500 text-base resize-none"
            />
            <p className="text-slate-500 text-sm mt-2">{message.length}/1000 characters</p>
          </div>

          {/* Attachments Section */}
          <div className="mb-6">
            <div className="flex items-center justify-between mb-3">
              <label className="block text-base font-semibold text-slate-700">Attachments (Optional)</label>
              <p className="text-slate-500 text-sm">Max 5 files</p>
            </div>

            {/* File Upload Button */}
            <button
              onClick={handleAddAttachment}
              disabled={attachments.length >= 5}
              className="w-full border-2 border-dashed border-teal-300 rounded-xl py-6 text-center hover:border-teal-500 hover:bg-teal-50 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <p className="text-teal-700 font-semibold text-base">📎 Click to add photos/documents</p>
              <p className="text-slate-500 text-sm">PNG, JPG, PDF (Max 5 files, 10MB each)</p>
            </button>

            {/* Attached Files List */}
            {attachments.length > 0 && (
              <div className="mt-4 space-y-2">
                <p className="text-slate-600 font-semibold text-sm">Attached files:</p>
                {attachments.map((file, idx) => (
                  <div key={idx} className="flex items-center justify-between bg-slate-50 p-3 rounded-lg border border-slate-200">
                    <div className="flex items-center gap-2">
                      <span className="text-lg">📄</span>
                      <p className="text-slate-700 text-sm font-medium truncate">{file}</p>
                    </div>
                    <button
                      onClick={() => handleRemoveAttachment(idx)}
                      className="text-red-600 hover:text-red-700 font-bold"
                    >
                      ✕
                    </button>
                  </div>
                ))}
              </div>
            )}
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
              onClick={() => onConfirm('message', message, attachments)}
              disabled={message.trim().length === 0}
              className="flex-1 bg-teal-600 hover:bg-teal-700 text-white font-bold px-6 py-3 rounded-xl transition-colors disabled:opacity-50 disabled:cursor-not-allowed text-base flex items-center justify-center gap-2"
            >
              <MessageSquare className="w-5 h-5" />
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
function PaymentPage({ doctor, onBack, onPaymentSuccess }) {
  const [isProcessing, setIsProcessing] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState('free');
  const [showSuccess, setShowSuccess] = useState(false);

  const handlePaymentNow = () => {
    setIsProcessing(true);
    openConsultationRazorpay({
      amount: doctor.price,
      doctorName: doctor.name,
      consultType: 'Message',
      customerName: 'Patient',
      customerEmail: 'patient@demo.com',
      customerPhone: '8382998889',
      onSuccess: ({ paymentId }) => {
        setIsProcessing(false);
        onPaymentSuccess(paymentId);
      },
      onDismiss: () => {
        setIsProcessing(false);
      },
      onError: (error) => {
        console.error('Razorpay error:', error);
        alert(error?.message || 'Payment failed. Please try again.');
        setIsProcessing(false);
      }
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
          <h2 className="text-3xl font-bold text-slate-900 mb-3">Appointment Confirmed! ✅</h2>
          <p className="text-slate-600 text-lg mb-6">Your appointment has been scheduled successfully.</p>
          <p className="text-slate-500 text-base">Connecting to specialist in a moment...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 py-8 px-6">
      <div className="max-w-2xl mx-auto">
        <div className="bg-white rounded-2xl shadow-lg p-8 mb-6">
          <h3 className="text-2xl font-bold text-slate-900 mb-2">Choose Message Option & Pay</h3>
          <p className="text-slate-600 text-base mb-6">Message consultations starting at just ₹199. Choose your preferred response time!</p>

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
                  <p className="font-bold text-slate-900 text-base">💳 Pay Now</p>
                  <p className="text-slate-600 text-sm mt-1">Get priority support & follow-ups (Optional)</p>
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
                  <p className="font-bold text-slate-900 text-base">⏰ Pay Later</p>
                  <p className="text-slate-600 text-sm mt-1">Decide after consultation</p>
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
                '🎬 Start Free Consultation'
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

// MESSAGE CHAT INTERFACE - WhatsApp Style Messaging
const MessageChatInterface = ({ onEndConsultation, doctor, patientInfo }) => {
  const [messages, setMessages] = useState(() => [
    {
      id: 1,
      type: 'doctor',
      text: `Hi ${patientInfo?.fullName || 'there'}! 👋 I'm Dr. ${doctor.name}. Thanks for sharing your concerns. I've read your message carefully. Let me help you with the best treatment options.`,
      timestamp: new Date(Date.now() - 120000),
      avatar: doctor.initials
    }
  ]);
  const [inputMessage, setInputMessage] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const messagesEndRef = useRef(null);
  const [showConsultationEnd, setShowConsultationEnd] = useState(false);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const handleSendMessage = () => {
    if (inputMessage.trim() === '') return;

    // Add user message
    const userMessage = {
      id: messages.length + 1,
      type: 'user',
      text: inputMessage,
      timestamp: new Date()
    };

    setMessages(prev => [...prev, userMessage]);
    setInputMessage('');

    // Simulate typing indicator
    setIsTyping(true);
    setTimeout(() => {
      const responses = [
        'That sounds concerning. Let me give you a detailed treatment plan.',
        'Based on what you mentioned, I recommend the following approach...',
        'I understand your concern. Here are the best treatment options available.',
        'Thanks for the details. I\'ll prescribe the most effective medication for your case.',
        'Let me send you a prescription with clear instructions for usage.'
      ];

      const doctorResponse = {
        id: messages.length + 2,
        type: 'doctor',
        text: responses[Math.floor(Math.random() * responses.length)],
        timestamp: new Date(),
        avatar: doctor.initials
      };

      setMessages(prev => [...prev, doctorResponse]);
      setIsTyping(false);
    }, 2000);
  };

  if (showConsultationEnd) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-teal-50 to-blue-50 flex items-center justify-center px-6">
        <div className="text-center max-w-md">
          <div className="mb-6 flex justify-center">
            <div className="bg-green-100 p-6 rounded-full animate-bounce">
              <CheckCircle className="w-16 h-16 text-green-600" />
            </div>
          </div>
          <h2 className="text-3xl font-bold text-slate-900 mb-3">Consultation Complete! ✅</h2>
          <p className="text-slate-600 text-lg mb-4">Your message consultation has been completed successfully.</p>
          <p className="text-slate-600 text-base mb-6">Your prescription and treatment plan have been sent to your email. You can message the doctor anytime within 24 hours if you have follow-up questions.</p>
          
          <div className="bg-white rounded-lg p-4 mb-6 border-l-4 border-teal-600">
            <p className="text-teal-700 font-semibold text-base">📋 Follow-up options available:</p>
            <p className="text-slate-600 text-sm mt-2">• Free follow-up messages for 24 hours</p>
            <p className="text-slate-600 text-sm">• Schedule another consultation</p>
          </div>

          <button
            onClick={onEndConsultation}
            className="w-full bg-teal-600 hover:bg-teal-700 text-white font-bold py-3 rounded-xl transition-colors text-base"
          >
            Back to Home
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full h-screen bg-white flex flex-col">
      {/* Chat Header */}
      <div className="bg-gradient-to-r from-teal-600 to-emerald-600 text-white px-6 py-4 shadow-lg sticky top-0 z-50">
        <div className="flex items-center justify-between max-w-4xl mx-auto">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-white/20 flex items-center justify-center font-bold text-base">
              {doctor.initials}
            </div>
            <div>
              <p className="font-bold text-base">Dr. {doctor.name}</p>
              <p className="text-teal-100 text-sm">Men's Health Specialist</p>
            </div>
          </div>
          <button
            onClick={() => setShowConsultationEnd(true)}
            className="bg-white/20 hover:bg-white/30 text-white px-4 py-2 rounded-lg font-semibold transition-all text-base flex items-center gap-2"
          >
            <MessageSquare className="w-5 h-5" />
            End Chat
          </button>
        </div>
      </div>

      {/* Messages Container */}
      <div className="flex-1 overflow-y-auto p-6 bg-gradient-to-b from-slate-50 to-white space-y-4 max-w-4xl mx-auto w-full">
        {messages.map((msg) => (
          <div
            key={msg.id}
            className={`flex ${msg.type === 'user' ? 'justify-end' : 'justify-start'}`}
          >
            <div
              className={`max-w-xs px-4 py-3 rounded-2xl ${
                msg.type === 'user'
                  ? 'bg-teal-600 text-white rounded-br-none'
                  : 'bg-slate-200 text-slate-900 rounded-bl-none border border-slate-300'
              }`}
            >
              <p className="text-base leading-relaxed">{msg.text}</p>
              <p className={`text-xs mt-2 ${msg.type === 'user' ? 'text-teal-100' : 'text-slate-500'}`}>
                {msg.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
              </p>
            </div>
          </div>
        ))}

        {isTyping && (
          <div className="flex justify-start">
            <div className="bg-slate-200 text-slate-600 px-4 py-3 rounded-2xl rounded-bl-none border border-slate-300">
              <div className="flex gap-1 items-center">
                <div className="w-2 h-2 bg-slate-500 rounded-full animate-bounce" style={{ animationDelay: '0s' }}></div>
                <div className="w-2 h-2 bg-slate-500 rounded-full animate-bounce" style={{ animationDelay: '0.2s' }}></div>
                <div className="w-2 h-2 bg-slate-500 rounded-full animate-bounce" style={{ animationDelay: '0.4s' }}></div>
              </div>
            </div>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Input Area */}
      <div className="border-t border-slate-200 bg-white p-4 sticky bottom-0">
        <div className="flex gap-2 items-end max-w-4xl mx-auto">
          <input
            type="text"
            value={inputMessage}
            onChange={(e) => setInputMessage(e.target.value)}
            onKeyPress={(e) => e.key === 'Enter' && handleSendMessage()}
            placeholder="Type your follow-up question..."
            className="flex-1 px-4 py-3 border border-slate-200 rounded-2xl focus:outline-none focus:ring-2 focus:ring-teal-500 text-base resize-none max-h-24"
          />
          <button
            onClick={handleSendMessage}
            disabled={inputMessage.trim() === '' || isTyping}
            className="bg-teal-600 hover:bg-teal-700 text-white p-3 rounded-full transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center"
          >
            <MessageSquare className="w-5 h-5" />
          </button>
        </div>
        <p className="text-slate-500 text-xs mt-2 text-center"> You can message the doctor for 24 hours after consultation</p>
      </div>
    </div>
  );
};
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
// MAIN MESSAGE PAGE
// ============================================================================
export default function MessagePage() {
  const { setCurrentStep } = useConsultationStep();

  useEffect(() => {
    setCurrentStep('landing');
  }, [setCurrentStep]);

  return (
    <>
      <ConsultationLandingPage />
      <Footer />
    </>
  );
}
