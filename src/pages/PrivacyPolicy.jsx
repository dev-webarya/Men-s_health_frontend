import React from 'react';
import MainLayout from '../components/layout/MainLayout';

const sections = [
  {
    title: '1. Information We Collect',
    content: `We collect various types of information to provide you with our services:

� Personal Information: Name, email address, phone number, age, and gender provided during registration or consultation.
� Health Information: Health concerns, symptoms, medical history, and consultation notes that you share with our platform.
� Device Information: IP address, browser type, device identifiers, and usage data.
� Communication Data: Messages, chat logs, and call records (encrypted) from consultations.

All health data is treated with the highest level of confidentiality under HIPAA and GDPR guidelines.`,
  },
  {
    title: '2. How We Use Your Information',
    content: `We use your information solely to provide and improve our healthcare services:

� To match you with appropriate healthcare professionals.
� To facilitate consultations via message, chat, audio, or video.
� To send appointment reminders and consultation summaries.
� To improve our platform features and user experience.
� To comply with legal and regulatory requirements.

We never use your health information for advertising purposes.`,
  },
  {
    title: '3. Anonymous Consultation',
    content: `Our platform provides an anonymous consultation option where:

� Your real name is replaced with a pseudonym (e.g., "User1234").
� Your phone number is masked (e.g., "****3456").
� Your email address is hidden from healthcare providers.
� The doctor can only see your health concern, age, and gender.

Anonymous mode does not affect the quality of medical advice you receive.`,
  },
  {
    title: '4. Data Security',
    content: `We implement industry-leading security measures:

� All data is encrypted using AES-256 encryption at rest.
� All communications are secured with TLS 1.3 encryption in transit.
� We maintain ISO 27001 certification for information security.
� Regular security audits and penetration testing are conducted.
� Access to your data is strictly limited on a need-to-know basis.`,
  },
  {
    title: '5. Data Sharing',
    content: `We do not sell, rent, or share your personal or health data with third parties, except:

� With your explicit consent for specific purposes.
� With the healthcare professional handling your consultation.
� When required by law, court order, or regulatory authority.
� With trusted service providers who assist in platform operations (under strict confidentiality agreements).`,
  },
  {
    title: '6. Your Rights',
    content: `You have the following rights regarding your data:

� Right to Access: Request a copy of all data we hold about you.
� Right to Correction: Rectify inaccurate personal information.
� Right to Deletion: Request deletion of your account and all associated data.
� Right to Portability: Export your health data in a standard format.
� Right to Restrict Processing: Limit how we use your information.
� Right to Withdraw Consent: Revoke any previously given consent.

To exercise these rights, contact us at privacy@menshealth.care.`,
  },
  {
    title: '7. Cookies',
    content: `We use essential cookies to operate the platform. We do not use advertising cookies or sell cookie data. You may disable non-essential cookies in your browser settings without affecting core functionality.`,
  },
  {
    title: '8. Contact Us',
    content: `For privacy-related queries or to exercise your rights:

Email: privacy@menshealth.care
Address: MensHealth.Care, Privacy Team, India
Phone: 1800-XXX-XXXX (Toll Free)

We respond to all privacy requests within 72 hours.`,
  },
];

export default function PrivacyPolicyPage() {
  return (
    <MainLayout>
      <div className="max-w-4xl mx-auto px-4 sm:px-6 py-12">
        <div className="mb-10">
          <div className="flex items-center gap-2 mb-3">
            <span className="text-xl">??</span>
            <h1 className="text-2xl font-bold text-slate-800">Privacy Policy</h1>
          </div>
          <p className="text-slate-500">Last updated: April 6, 2026</p>
          <div className="mt-4 bg-blue-50 border border-blue-100 rounded-xl p-4">
            <p className="text-base text-blue-800 leading-relaxed">
              At MensHealth.Care, your privacy is our highest priority. We understand the sensitive nature of men's health issues and are committed to protecting your personal and health information with the utmost care and confidentiality.
            </p>
          </div>
        </div>

        <div className="space-y-8">
          {sections.map((section, i) => (
            <div key={i} className="bg-white rounded-2xl border border-slate-100 p-6">
              <h2 className="text-base font-bold text-slate-800 mb-4">{section.title}</h2>
              <div className="text-base text-slate-600 leading-relaxed whitespace-pre-line">{section.content}</div>
            </div>
          ))}
        </div>
      </div>
    </MainLayout>
  );
}


