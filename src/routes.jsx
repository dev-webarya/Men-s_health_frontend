import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';

// Layout
import MainLayout from './components/layout/MainLayout';
import ConsultationLayout from './components/layout/ConsultationLayout';
import ConsultationFullLayout from './components/layout/ConsultationFullLayout';

// Public pages
import Home from './pages/Home';
import ConsultationForm from './pages/Consultation/Form';
import ConsultationSelection from './pages/Consultation/Selection';
import ConsultationTimeSelection from './pages/Consultation/TimeSelection';
import MessagePage from './pages/Message';
import ChatPage from './pages/Chat';
import AudioPage from './pages/Audio';
import VideoPage from './pages/Video';
import PrivacyPolicy from './pages/PrivacyPolicy';
import Terms from './pages/Terms';
import FAQ from './pages/FAQ';
import About from './pages/About';
import Contact from './pages/Contact';
import UserAgreement from './pages/UserAgreement';
import RefundPolicy from './pages/RefundPolicy';
import Support from './pages/Support';

// Auth pages
import PatientLogin from './pages/auth/PatientLogin';
import DoctorLogin from './pages/auth/DoctorLogin';
import AdminLogin from './pages/auth/AdminLogin';

// Patient panel
import PatientLayout from './modules/patient/PatientLayout';
import PatientDashboard from './modules/patient/Dashboard';
import PatientAppointments from './modules/patient/Appointments';
import PatientMessages from './modules/patient/Messages';
import PatientChatHistory from './modules/patient/ChatHistory';
import PatientReports from './modules/patient/Reports';
import PatientProfile from './modules/patient/Profile';
import PatientSettings from './modules/patient/Settings';
import PatientPrescriptions from './modules/patient/Prescriptions';
import PatientReminders from './modules/patient/Reminders';

// Doctor panel
import DoctorLayout from './modules/doctor/DoctorLayout';
import DoctorDashboard from './modules/doctor/Dashboard';
import DoctorRequests from './modules/doctor/Requests';
import DoctorConsultations from './modules/doctor/Consultations';
import DoctorSchedule from './modules/doctor/Schedule';
import DoctorProfile from './modules/doctor/Profile';
import DoctorMessages from './modules/doctor/Messages';
import DoctorMessageReply from './modules/doctor/DoctorMessageReply';
import DoctorChat from './modules/doctor/Chat';
import DoctorPatients from './modules/doctor/Patients';
import DoctorPrescriptions from './modules/doctor/Prescriptions';
import DoctorEarnings from './modules/doctor/Earnings';

// Admin panel
import AdminLayout from './modules/admin/AdminLayout';
import AdminDashboard from './modules/admin/Dashboard';
import AdminUsers from './modules/admin/Users';
import AdminDoctors from './modules/admin/Doctors';
import AdminDoctorsVerification from './modules/admin/DoctorsVerification';
import AdminPatientsVerification from './modules/admin/PatientsVerification';
import AdminConsultations from './modules/admin/Consultations';
import AdminReports from './modules/admin/Reports';
import AdminContentManagement from './modules/admin/ContentManagement';
import AdminProfile from './modules/admin/AdminProfile';

// Admin panel - new modules
import AdminMessages from './modules/admin/Messages';
import AdminAppointments from './modules/admin/Appointments';
import AdminPayments from './modules/admin/Payments';
import AdminRatings from './modules/admin/Ratings';
import AdminNotifications from './modules/admin/Notifications';
import AdminSettings from './modules/admin/AdminSettings';

import DoctorFollowups from './modules/doctor/Followups';
import DoctorNotifications from './modules/doctor/Notifications';

export default function AppRoutes() {
  return (
    <Routes>
      {/* Main public routes wrapped in MainLayout */}
      <Route element={<MainLayout />}>
        <Route path="/" element={<Home />} />
        <Route path="/consultation/form" element={<ConsultationForm />} />
        <Route path="/consultation/selection" element={<ConsultationSelection />} />
        <Route path="/consultation/time-selection" element={<ConsultationTimeSelection />} />
        <Route path="/privacy-policy" element={<PrivacyPolicy />} />
        <Route path="/terms" element={<Terms />} />
        <Route path="/faq" element={<FAQ />} />
        <Route path="/about" element={<About />} />
        <Route path="/contact" element={<Contact />} />
        <Route path="/user-agreement" element={<UserAgreement />} />
        <Route path="/refund-policy" element={<RefundPolicy />} />
        <Route path="/support" element={<Support />} />

      </Route>

      {/* Consultation pages with ConsultationLayout (navbar only, no footer) */}
      <Route element={<ConsultationLayout />}>
        <Route path="/message" element={<MessagePage />} />
        <Route path="/chat" element={<ChatPage />} />
        <Route path="/audio" element={<AudioPage />} />
        <Route path="/video" element={<VideoPage />} />

      </Route>

      {/* Auth pages — standalone (no main layout) */}
      <Route path="/admin-login" element={<AdminLogin />} />
      <Route path="/admin/login" element={<AdminLogin />} />
      <Route path="/patient/login" element={<PatientLogin />} />
      <Route path="/doctor/login" element={<DoctorLogin />} />
      <Route path="/register" element={<Navigate to="/" replace />} />

      {/* Patient panel */}
      <Route path="/patient" element={<PatientLayout />}>
        <Route index element={<PatientDashboard />} />
        <Route path="appointments" element={<PatientAppointments />} />
        <Route path="messages" element={<PatientMessages />} />
        <Route path="chat-history" element={<PatientChatHistory />} />
        <Route path="prescriptions" element={<PatientPrescriptions />} />
        <Route path="reports" element={<PatientReports />} />
        <Route path="reminders" element={<PatientReminders />} />
        <Route path="profile" element={<PatientProfile />} />
        <Route path="settings" element={<PatientSettings />} />
      </Route>

      {/* Doctor panel */}
      <Route path="/doctor" element={<DoctorLayout />}>
        <Route index element={<Navigate to="/doctor/dashboard" replace />} />
        <Route path="dashboard" element={<DoctorDashboard />} />
        <Route path="instant-requests" element={<DoctorRequests />} />
        <Route path="consultations" element={<DoctorConsultations />} />
        <Route path="prescriptions" element={<DoctorPrescriptions />} />
        <Route path="messages"      element={<DoctorMessages />} />
        <Route path="messages/:threadId" element={<DoctorMessageReply />} />
        <Route path="chat"          element={<DoctorChat />} />
        <Route path="patients"      element={<DoctorPatients />} />
        <Route path="availability"  element={<DoctorSchedule />} />
        <Route path="earnings"      element={<DoctorEarnings />} />
        <Route path="follow-ups"    element={<DoctorFollowups />} />
        <Route path="notifications" element={<DoctorNotifications />} />
        <Route path="profile-verification" element={<DoctorProfile />} />
      </Route>

      {/* Admin panel */}
      <Route path="/admin" element={<AdminLayout />}>
        <Route index element={<AdminDashboard />} />
        <Route path="users" element={<AdminUsers />} />
        <Route path="patients" element={<AdminPatientsVerification />} />
        <Route path="doctors" element={<AdminDoctorsVerification />} />
        <Route path="consultations" element={<AdminConsultations />} />
        <Route path="messages" element={<AdminMessages />} />
        <Route path="appointments" element={<AdminAppointments />} />
        <Route path="payments" element={<AdminPayments />} />
        <Route path="ratings" element={<AdminRatings />} />
        <Route path="notifications" element={<AdminNotifications />} />
        <Route path="settings" element={<AdminSettings />} />
        <Route path="reports" element={<AdminReports />} />
        <Route path="profile" element={<AdminProfile />} />
      </Route>
      {/* Catch-all */}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}


