import React from 'react';
import MainLayout from '../components/layout/MainLayout';

export default function RefundPolicy() {
  return (
    <MainLayout>
      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="mb-10">
          <p className="text-[#00b8a7] text-base font-bold uppercase tracking-widest mb-3">Legal</p>
          <h1 className="text-3xl font-extrabold text-slate-800 mb-2">Refund Policy</h1>
          <p className="text-slate-400 text-base">Last updated: April 2026</p>
        </div>

        <div className="prose prose-slate max-w-none space-y-8 text-slate-600 text-base leading-relaxed">
          <section>
            <h2 className="text-base font-bold text-slate-800 mb-3">1. Eligibility for Refund</h2>
            <p>You are eligible for a full refund if any of the following occur:</p>
            <ul className="list-disc pl-5 space-y-2 mt-3">
              <li>The doctor does not respond to your message within the stated response time window.</li>
              <li>The live session (video, audio, or chat) fails to connect due to a platform issue.</li>
              <li>The consultation is cancelled by the doctor without a rescheduled appointment.</li>
              <li>A technical error results in a charge without a successful consultation being initiated.</li>
            </ul>
          </section>

          <section>
            <h2 className="text-base font-bold text-slate-800 mb-3">2. Non-Refundable Cases</h2>
            <p>Refunds will not be issued in the following situations:</p>
            <ul className="list-disc pl-5 space-y-2 mt-3">
              <li>The consultation was completed but you were not satisfied with the medical advice.</li>
              <li>The patient does not attend a scheduled appointment without cancellation.</li>
              <li>Connection issues caused by the patient's own device or internet connection.</li>
              <li>The patient changes their mind after the consultation has started.</li>
            </ul>
          </section>

          <section>
            <h2 className="text-base font-bold text-slate-800 mb-3">3. Free First Message</h2>
            <p>The first message sent through the secure message consultation channel is free. No payment is taken, so no refund applies to this interaction.</p>
          </section>

          <section>
            <h2 className="text-base font-bold text-slate-800 mb-3">4. How to Request a Refund</h2>
            <p>To request a refund, contact our support team at <a href="mailto:support@menshealth.care" className="text-[#00b8a7] hover:underline">support@menshealth.care</a> within 7 days of the consultation date. Include your consultation ID and a brief description of the issue. Approved refunds are processed within 5–7 business days to the original payment method.</p>
          </section>

          <section>
            <h2 className="text-base font-bold text-slate-800 mb-3">5. Disputes</h2>
            <p>If you believe a refund was incorrectly denied, you may escalate the request to our disputes team. All disputes are reviewed within 10 business days.</p>
          </section>

          <section>
            <h2 className="text-base font-bold text-slate-800 mb-3">6. Changes to This Policy</h2>
            <p>MensHealth.Care reserves the right to update this Refund Policy at any time. Any changes will be posted on this page with an updated date.</p>
          </section>
        </div>

        <div className="mt-10 bg-[#f0fdfa] border border-[#99f6e4] rounded-2xl p-6">
          <p className="font-semibold text-slate-700 mb-1">Need help with a refund?</p>
          <p className="text-slate-500 text-base mb-3">Contact our support team and we'll resolve it promptly and privately.</p>
          <a href="/support" className="inline-block bg-[#00b8a7] hover:bg-[#00897b] text-white font-bold px-5 py-2.5 rounded-xl text-base transition-colors">
            Contact Support
          </a>
        </div>
      </div>
    </MainLayout>
  );
}


