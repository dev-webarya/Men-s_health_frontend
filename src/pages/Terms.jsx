import React from 'react';
import MainLayout from '../components/layout/MainLayout';

const sections = [
  {
    title: '1. Acceptance of Terms',
    content: `By accessing or using the MensHealth.Care platform ("Service"), you agree to be bound by these Terms and Conditions. If you do not agree with any part of these terms, you must not use our Service.

These terms apply to all users including patients, healthcare providers, and visitors.`,
  },
  {
    title: '2. Platform Overview',
    content: `MensHealth.Care is an online healthcare platform that connects patients with licensed medical professionals for:

� Asynchronous message consultations
� Real-time chat consultations  
� Audio and video calls
� Clinic visit bookings

We are a platform facilitating consultations � we are not a medical organization ourselves. All medical advice is provided by licensed, independently practicing doctors.`,
  },
  {
    title: '3. Medical Disclaimer',
    content: `IMPORTANT: The information and consultations provided through this platform are for informational purposes only and do not constitute a formal doctor-patient relationship unless explicitly established during a paid consultation.

� Do not use this platform for medical emergencies. Call your local emergency services (112 in India).
� Information provided should not replace professional in-person medical evaluation.
� Diagnoses provided through our platform are based on information you provide; physical examination may be required.`,
  },
  {
    title: '4. User Accounts',
    content: `To access certain features, you must create an account. You agree to:

� Provide accurate, current, and complete information.
� Maintain the security of your password.
� Notify us immediately of unauthorized account access.
� Be responsible for all activities under your account.

We reserve the right to suspend accounts that violate these terms.`,
  },
  {
    title: '5. Consultation Services',
    content: `When booking a consultation:

� Payments are collected in advance through secure payment gateways.
� Refunds are available if a doctor is unavailable within the stipulated timeframe.
� Clinic visit cancellations made 24 hours in advance are eligible for full refund.
� Misuse of the platform, including submitting false health information, may result in account suspension.`,
  },
  {
    title: '6. Prohibited Activities',
    content: `You may not use our platform to:

� Provide false medical information to obtain controlled substances.
� Harass, abuse, or threaten healthcare professionals.
� Reverse engineer, copy, or distribute platform features.
� Share your account credentials with others.
� Attempt to circumvent privacy or security measures.`,
  },
  {
    title: '7. Intellectual Property',
    content: `All content, features, and functionality of MensHealth.Care are owned by us and are protected by applicable intellectual property laws. You may not reproduce, distribute, or create derivative works without written permission.`,
  },
  {
    title: '8. Limitation of Liability',
    content: `To the maximum extent permitted by law, MensHealth.Care is not liable for:

� Medical outcomes resulting from consultations.
� Errors or omissions in information provided by healthcare professionals.
� Technical interruptions to the Service.
� Loss of data resulting from platform outages.

Our liability in any case is limited to the amount paid for the specific consultation in question.`,
  },
  {
    title: '9. Governing Law',
    content: `These terms are governed by the laws of India. Any disputes shall be subject to the exclusive jurisdiction of courts in Mumbai, Maharashtra.`,
  },
  {
    title: '10. Changes to Terms',
    content: `We reserve the right to modify these terms at any time. We will provide notice of significant changes via email or platform notification. Continued use of the platform after changes constitutes acceptance of the new terms.`,
  },
  {
    title: '11. Contact',
    content: `For questions regarding these Terms: legal@menshealth.care`,
  },
];

export default function TermsPage() {
  return (
    <MainLayout>
      <div className="max-w-4xl mx-auto px-4 sm:px-6 py-12">
        <div className="mb-10">
          <div className="flex items-center gap-2 mb-3">
            <span className="text-xl">??</span>
            <h1 className="text-2xl font-bold text-slate-800">Terms & Conditions</h1>
          </div>
          <p className="text-slate-500">Last updated: April 6, 2026</p>
          <div className="mt-4 bg-amber-50 border border-amber-100 rounded-xl p-4">
            <p className="text-base text-amber-800">
              ?? Please read these terms carefully before using our platform. By using MensHealth.Care, you agree to all the terms listed below.
            </p>
          </div>
        </div>

        <div className="space-y-6">
          {sections.map((section, i) => (
            <div key={i} className="bg-white rounded-2xl border border-slate-100 p-6">
              <h2 className="text-base font-bold text-slate-800 mb-3">{section.title}</h2>
              <p className="text-base text-slate-600 leading-relaxed whitespace-pre-line">{section.content}</p>
            </div>
          ))}
        </div>
      </div>
    </MainLayout>
  );
}


