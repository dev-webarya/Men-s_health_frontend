import React from 'react';
import MainLayout from '../components/layout/MainLayout';

export default function UserAgreement() {
  return (
    <MainLayout>
      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="mb-10">
          <p className="text-[#00b8a7] text-base font-bold uppercase tracking-widest mb-3">Legal</p>
          <h1 className="text-3xl font-extrabold text-slate-800 mb-2">User Agreement</h1>
          <p className="text-slate-400 text-base">Last updated: April 2026</p>
        </div>

        <div className="prose prose-slate max-w-none space-y-8 text-slate-600 text-base leading-relaxed">
          <section>
            <h2 className="text-base font-bold text-slate-800 mb-3">1. Acceptance of Terms</h2>
            <p>By creating an account or using any service on MensHealth.Care, you agree to this User Agreement and our Privacy Policy and Terms &amp; Conditions. If you do not agree, do not use the platform.</p>
          </section>

          <section>
            <h2 className="text-base font-bold text-slate-800 mb-3">2. Eligibility</h2>
            <p>You must be at least 18 years of age to use this platform. By registering, you confirm that the information you provide is accurate, complete, and up to date.</p>
          </section>

          <section>
            <h2 className="text-base font-bold text-slate-800 mb-3">3. Medical Disclaimer</h2>
            <p>Consultations on this platform are conducted by independent, licensed medical professionals. The platform itself does not provide medical advice. Content provided by doctors during consultations is for informational and advisory purposes. Always consult a doctor about your specific health situation. In a medical emergency, contact emergency services immediately.</p>
          </section>

          <section>
            <h2 className="text-base font-bold text-slate-800 mb-3">4. Account Responsibility</h2>
            <p>You are responsible for maintaining the confidentiality of your login credentials. All activity under your account is your responsibility. Notify us immediately if you suspect unauthorised access.</p>
          </section>

          <section>
            <h2 className="text-base font-bold text-slate-800 mb-3">5. Prohibited Use</h2>
            <p>You agree not to misuse the platform, impersonate others, share false medical information, or attempt to contact doctors outside the platform for purposes unrelated to your consultation.</p>
          </section>

          <section>
            <h2 className="text-base font-bold text-slate-800 mb-3">6. Privacy</h2>
            <p>Your use of the platform is governed by our Privacy Policy. We are committed to protecting your health data and personal information. We do not sell your data to third parties.</p>
          </section>

          <section>
            <h2 className="text-base font-bold text-slate-800 mb-3">7. Payments and Refunds</h2>
            <p>Payments for consultations are processed through a secure payment gateway. For refund eligibility and procedures, please refer to our Refund Policy.</p>
          </section>

          <section>
            <h2 className="text-base font-bold text-slate-800 mb-3">8. Modifications</h2>
            <p>MensHealth.Care reserves the right to modify this agreement at any time. Continued use of the platform after changes constitutes acceptance of the updated terms.</p>
          </section>

          <section>
            <h2 className="text-base font-bold text-slate-800 mb-3">9. Contact</h2>
            <p>For any questions regarding this agreement, contact us at <a href="mailto:support@menshealth.care" className="text-[#00b8a7] hover:underline">support@menshealth.care</a>.</p>
          </section>
        </div>
      </div>
    </MainLayout>
  );
}


