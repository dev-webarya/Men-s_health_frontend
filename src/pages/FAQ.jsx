import React, { useState } from 'react';
import MainLayout from '../components/layout/MainLayout';

function FaqItem({ q, a }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="border border-slate-200 rounded-2xl overflow-hidden">
      <button
        onClick={() => setOpen(o => !o)}
        className="w-full flex items-center justify-between px-6 py-4 text-left hover:bg-slate-50 transition-colors"
      >
        <span className="font-semibold text-slate-800 text-base pr-4">{q}</span>
        <svg
          className={`w-5 h-5 text-slate-400 flex-shrink-0 transition-transform ${open ? 'rotate-180' : ''}`}
          fill="none" viewBox="0 0 24 24" stroke="currentColor"
        >
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
        </svg>
      </button>
      {open && (
        <div className="px-6 pb-5 text-slate-500 text-base leading-relaxed border-t border-slate-100 pt-4">
          {a}
        </div>
      )}
    </div>
  );
}

const FAQS = [
  { q: "Is my consultation private?", a: "Yes. All consultations are end-to-end encrypted. Your concern, chat history, prescriptions, and uploaded documents are stored securely and never shared without your consent." },
  { q: "Is my face visible during a video consultation?", a: "No. Your face is hidden by default in all video consultations. You may choose to reveal it, but this requires your explicit confirmation before it happens." },
  { q: "Can I book a video consultation?", a: "Yes. Use the Video Consultation option to book a session with a verified doctor. You pick the date and time that works best for you." },
  { q: "Can I send a message before booking a full consultation?", a: "Yes. Your first secure message to a doctor is completely free. You can describe your concern and attach documents before deciding on a live session." },
  { q: "Can I see doctor ratings before choosing?", a: "Yes. Ratings and review counts are displayed on every doctor card and profile so you can make an informed, confident choice." },
  { q: "Do I need to sign up before I can consult?", a: "Yes. You need to sign up or log in before starting any consultation. Registration takes less than two minutes and keeps your records secure." },
  { q: "What types of conditions do your doctors treat?", a: "Our doctors specialise in men's sexual health, premature ejaculation, erectile dysfunction, hair loss, testosterone concerns, STIs, urology, and men's mental wellness." },
  { q: "How are doctors verified?", a: "Every doctor is required to submit MCI registration documents, specialisation certificates, and identification. Admin staff review and approve each application before the doctor goes live on the platform." },
  { q: "Can I use anonymous mode?", a: "Yes. You can enable anonymous mode during consultation. The doctor will see only a pseudonym, not your real name or identifying information." },
  { q: "What payment methods are accepted?", a: "We accept UPI, credit cards, debit cards, and net banking through our secure payment gateway. All transactions are encrypted and payment details are never stored." },
  { q: "What is the refund policy?", a: "If a doctor does not respond within the stated response time, or if the consultation was not completed due to a platform issue, you are eligible for a full refund. Please see our Refund Policy for full details." },
  { q: "How does the free first message work?", a: "When you use the secure message consultation mode, your first message to any doctor is completely free of charge. You pay only if you choose to continue the conversation." },
];

export default function FAQ() {
  return (
    <MainLayout>
      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="text-center mb-12">
          <p className="text-[#00b8a7] text-base font-bold uppercase tracking-widest mb-3">Help Centre</p>
          <h1 className="text-3xl font-extrabold text-slate-800 mb-3">Frequently Asked Questions</h1>
          <p className="text-slate-500 text-base">Answers to the questions men ask most before starting a consultation.</p>
        </div>
        <div className="space-y-3">
          {FAQS.map((item, i) => (
            <FaqItem key={i} q={item.q} a={item.a} />
          ))}
        </div>
        <div className="mt-12 text-center bg-[#f0fdfa] border border-[#99f6e4] rounded-2xl p-8">
          <p className="text-slate-700 font-semibold mb-1">Still have questions?</p>
          <p className="text-slate-500 text-base mb-4">Our support team is here to help you, privately and promptly.</p>
          <a href="/support" className="inline-block bg-[#00b8a7] hover:bg-[#00897b] text-white font-bold px-6 py-3 rounded-xl text-base transition-colors">
            Contact Support
          </a>
        </div>
      </div>
    </MainLayout>
  );
}


