import React, { useState } from 'react';
import MainLayout from '../components/layout/MainLayout';

export default function Support() {
  const [sent, setSent] = useState(false);
  const [form, setForm] = useState({ name: '', email: '', subject: '', message: '' });

  const handleSubmit = (e) => {
    e.preventDefault();
    setSent(true);
  };

  return (
    <MainLayout>
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="text-center mb-12">
          <p className="text-[#00b8a7] text-base font-bold uppercase tracking-widest mb-3">We are here for you</p>
          <h1 className="text-3xl font-extrabold text-slate-800 mb-3">Support</h1>
          <p className="text-slate-500 text-base max-w-lg mx-auto">All queries are handled privately. We never share your information outside our support team.</p>
        </div>

        <div className="grid md:grid-cols-2 gap-10">
          {/* Contact form */}
          <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm">
            {sent ? (
              <div className="text-center py-8">
                <div className="w-14 h-14 bg-emerald-100 rounded-full flex items-center justify-center mx-auto mb-4">
                  <svg className="w-7 h-7 text-emerald-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                  </svg>
                </div>
                <h3 className="font-bold text-slate-800 text-base mb-2">Message Sent</h3>
                <p className="text-slate-500 text-base">Our team will get back to you within 24 hours.</p>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-4">
                <h2 className="font-bold text-slate-800 text-base mb-4">Send us a message</h2>
                <div>
                  <label className="block text-base font-medium text-slate-700 mb-1">Name</label>
                  <input
                    type="text"
                    required
                    value={form.name}
                    onChange={e => setForm(f => ({ ...f, name: e.target.value }))}
                    className="w-full border border-slate-200 rounded-xl px-4 py-2.5 text-base focus:outline-none focus:ring-2 focus:ring-[#00b8a7]/30"
                    placeholder="Your name"
                  />
                </div>
                <div>
                  <label className="block text-base font-medium text-slate-700 mb-1">Email</label>
                  <input
                    type="email"
                    required
                    value={form.email}
                    onChange={e => setForm(f => ({ ...f, email: e.target.value }))}
                    className="w-full border border-slate-200 rounded-xl px-4 py-2.5 text-base focus:outline-none focus:ring-2 focus:ring-[#00b8a7]/30"
                    placeholder="your@email.com"
                  />
                </div>
                <div>
                  <label className="block text-base font-medium text-slate-700 mb-1">Subject</label>
                  <select
                    value={form.subject}
                    onChange={e => setForm(f => ({ ...f, subject: e.target.value }))}
                    className="w-full border border-slate-200 rounded-xl px-4 py-2.5 text-base focus:outline-none focus:ring-2 focus:ring-[#00b8a7]/30 bg-white"
                    required
                  >
                    <option value="">Select a topic</option>
                    <option>Refund request</option>
                    <option>Consultation issue</option>
                    <option>Account problem</option>
                    <option>Privacy concern</option>
                    <option>Doctor registration</option>
                    <option>Clinic registration</option>
                    <option>Other</option>
                  </select>
                </div>
                <div>
                  <label className="block text-base font-medium text-slate-700 mb-1">Message</label>
                  <textarea
                    required
                    rows={4}
                    value={form.message}
                    onChange={e => setForm(f => ({ ...f, message: e.target.value }))}
                    className="w-full border border-slate-200 rounded-xl px-4 py-2.5 text-base focus:outline-none focus:ring-2 focus:ring-[#00b8a7]/30 resize-none"
                    placeholder="Describe your issue..."
                  />
                </div>
                <button
                  type="submit"
                  className="w-full bg-[#00b8a7] hover:bg-[#00897b] text-white font-bold py-3 rounded-xl text-base transition-colors"
                >
                  Send Message
                </button>
              </form>
            )}
          </div>

          {/* Contact info */}
          <div className="space-y-5">
            {[
              { icon: "📧", label: "Email Support", value: "support@menshealth.care", note: "Replies within 24 hours" },
              { icon: "📞", label: "Toll-Free Helpline", value: "1800-XXX-XXXX", note: "Mon–Sat, 9 AM – 6 PM IST" },
              { icon: "🔒", label: "Privacy Queries", value: "privacy@menshealth.care", note: "All privacy concerns handled with priority" },
            ].map(item => (
              <div key={item.label} className="bg-slate-50 border border-slate-100 rounded-2xl p-5 flex items-start gap-4">
                <div className="text-xl">{item.icon}</div>
                <div>
                  <p className="font-semibold text-slate-800 text-base">{item.label}</p>
                  <p className="text-[#00897b] font-medium text-base">{item.value}</p>
                  <p className="text-slate-400 text-base mt-0.5">{item.note}</p>
                </div>
              </div>
            ))}
            <div className="bg-[#f0fdfa] border border-[#99f6e4] rounded-2xl p-5">
              <p className="text-emerald-800 font-semibold text-base mb-1">Your privacy is protected</p>
              <p className="text-emerald-700 text-base leading-relaxed">Support conversations are handled privately by our trained team. We never disclose your health information to third parties.</p>
            </div>
          </div>
        </div>
      </div>
    </MainLayout>
  );
}


