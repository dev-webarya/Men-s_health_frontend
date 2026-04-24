import React, { useState } from 'react';
import { Link } from 'react-router-dom';

export default function Contact() {
  const [sent, setSent] = useState(false);
  const [form, setForm] = useState({ name: '', email: '', subject: '', message: '' });
  const whatsappNumber = '919876543210'; // Replace with actual business WhatsApp number (country code + number without +)

  const handleSubmit = (e) => {
    e.preventDefault();
    
    // Validate form
    if (!form.name || !form.email || !form.subject || !form.message) {
      alert('Please fill in all fields');
      return;
    }

    // Create formatted message for WhatsApp
    const whatsappMessage = `*New Contact Form Submission*\n\n*Name:* ${form.name}\n*Email:* ${form.email}\n*Subject:* ${form.subject}\n*Message:* ${form.message}`;
    
    // Encode message for URL
    const encodedMessage = encodeURIComponent(whatsappMessage);
    
    // WhatsApp Web/App link
    const whatsappUrl = `https://wa.me/${whatsappNumber}?text=${encodedMessage}`;
    
    // Show success message
    setSent(true);
    
    // Open WhatsApp in new window after a short delay
    setTimeout(() => {
      window.open(whatsappUrl, '_blank');
      // Reset form after a bit
      setTimeout(() => {
        setForm({ name: '', email: '', subject: '', message: '' });
        setSent(false);
      }, 1000);
    }, 500);
  };

  const contactMethods = [
    {
      icon: "📧",
      label: "Email Support",
      value: "support@menshealth.care",
      description: "For general queries and support requests"
    },
    {
      icon: "📞",
      label: "Customer Support",
      value: "+91 XXXX-XXX-XXXX",
      description: "Mon–Sat, 9 AM – 6 PM IST"
    },
    {
      icon: "🔒",
      label: "Privacy Concerns",
      value: "privacy@menshealth.care",
      description: "For all privacy and data-related queries"
    },
    {
      icon: "🏥",
      label: "Doctor Registration",
      value: "doctors@menshealth.care",
      description: "For healthcare professionals wanting to join"
    },
  ];

  const faqItems = [
    {
      q: "What are your business hours?",
      a: "Our support team is available Monday to Saturday, 9 AM to 6 PM IST. For urgent queries, you can email us anytime."
    },
    {
      q: "How long does it take to get a response?",
      a: "We respond to all emails within 24 hours. For urgent matters, we prioritize responses by subject line."
    },
    {
      q: "Is my information kept confidential?",
      a: "Yes. All communications with our support team are kept strictly confidential and are handled only by authorized staff."
    },
    {
      q: "Can I contact you anonymously?",
      a: "You can use an alias to reach out to us via email. However, providing a valid contact method helps us respond to you."
    },
  ];

  return (
      <div className="bg-white">
        {/* Hero Section */}
        <section className="relative overflow-hidden">
          <img
            src="https://images.unsplash.com/photo-1423666639041-f56000c27a9a?w=1600&q=85"
            alt=""
            className="absolute inset-0 w-full h-full object-cover object-center"
          />
          <div className="absolute inset-0 bg-gradient-to-b from-[#003d38]/90 via-[#004d47]/85 to-[#00897b]/80" />
          <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-0">
              <div className="flex-1">
                <h1 className="text-2xl sm:text-3xl font-extrabold text-white mb-1">Contact Us</h1>
                <p className="text-white/90 text-base">Have a question or need help? We're here for you — all queries handled privately.</p>
              </div>
              <div className="flex flex-row gap-2 sm:gap-3">
                {[
                  { label: '24 hrs', sub: 'Response time' },
                  { label: 'Private', sub: 'Confidential support' },
                  { label: 'Free', sub: 'No charges to contact' }
                ].map((badge) => (
                  <div key={badge.label} className="bg-white/15 border border-white/30 rounded-2xl px-4 py-2 backdrop-blur-sm text-center">
                    <p className="text-white font-semibold text-base">{badge.label}</p>
                    <p className="text-white/70 text-base">{badge.sub}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* Main Contact Section */}
        <section className="py-10">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="grid lg:grid-cols-2 gap-12">
              {/* Contact Form */}
              <div className="bg-white border border-slate-200 rounded-2xl p-8 shadow-sm h-fit">
                <h2 className="text-2xl font-bold text-slate-800 mb-6">Send us a Message</h2>
                
                {sent ? (
                  <div className="text-center py-12">
                    <div className="w-16 h-16 bg-emerald-100 rounded-full flex items-center justify-center mx-auto mb-4">
                      <svg className="w-8 h-8 text-emerald-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                      </svg>
                    </div>
                    <h3 className="font-bold text-slate-800 mb-2">Message Sent!</h3>
                    <p className="text-slate-600 text-base">Opening WhatsApp with your message. Please confirm and send on WhatsApp to complete your message.</p>
                  </div>
                ) : (
                  <form onSubmit={handleSubmit} className="space-y-5">
                    <div>
                      <label className="block text-base font-semibold text-slate-700 mb-2">Full Name</label>
                      <input
                        type="text"
                        required
                        value={form.name}
                        onChange={e => setForm(f => ({ ...f, name: e.target.value }))}
                        className="w-full border border-slate-200 rounded-xl px-4 py-3 text-base focus:outline-none focus:ring-2 focus:ring-[#00b8a7]/30 focus:border-transparent transition"
                        placeholder="Your name"
                      />
                    </div>
                    <div>
                      <label className="block text-base font-semibold text-slate-700 mb-2">Email Address</label>
                      <input
                        type="email"
                        required
                        value={form.email}
                        onChange={e => setForm(f => ({ ...f, email: e.target.value }))}
                        className="w-full border border-slate-200 rounded-xl px-4 py-3 text-base focus:outline-none focus:ring-2 focus:ring-[#00b8a7]/30 focus:border-transparent transition"
                        placeholder="your@email.com"
                      />
                    </div>
                    <div>
                      <label className="block text-base font-semibold text-slate-700 mb-2">Subject</label>
                      <select
                        value={form.subject}
                        onChange={e => setForm(f => ({ ...f, subject: e.target.value }))}
                        className="w-full border border-slate-200 rounded-xl px-4 py-3 text-base focus:outline-none focus:ring-2 focus:ring-[#00b8a7]/30 focus:border-transparent transition bg-white"
                        required
                      >
                        <option value="">Select a subject</option>
                        <option>General Inquiry</option>
                        <option>Technical Support</option>
                        <option>Refund Request</option>
                        <option>Privacy Concern</option>
                        <option>Feedback</option>
                        <option>Other</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-base font-semibold text-slate-700 mb-2">Message</label>
                      <textarea
                        required
                        rows={5}
                        value={form.message}
                        onChange={e => setForm(f => ({ ...f, message: e.target.value }))}
                        className="w-full border border-slate-200 rounded-xl px-4 py-3 text-base focus:outline-none focus:ring-2 focus:ring-[#00b8a7]/30 focus:border-transparent transition resize-none"
                        placeholder="Tell us how we can help..."
                      />
                    </div>
                    <button
                      type="submit"
                      className="w-full bg-[#00b8a7] hover:bg-[#00897b] text-white font-bold py-3 rounded-xl text-base transition-colors shadow-md hover:shadow-lg"
                    >
                      Send Message
                    </button>
                  </form>
                )}
              </div>

              {/* Contact Methods */}
              <div>
                <h2 className="text-2xl font-bold text-slate-800 mb-6">Other Ways to Reach Us</h2>
                <div className="space-y-4">
                  {contactMethods.map((method, idx) => (
                    <div key={idx} className="bg-slate-50 border border-slate-200 rounded-2xl p-6 hover:border-[#00b8a7]/30 hover:shadow-md transition">
                      <div className="flex items-start gap-4">
                        <div className="text-3xl mt-1">{method.icon}</div>
                        <div className="flex-1">
                          <h3 className="font-bold text-slate-800 text-base mb-1">{method.label}</h3>
                          <p className="text-[#00b8a7] font-semibold text-base mb-1">{method.value}</p>
                          <p className="text-slate-500 text-base">{method.description}</p>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Trust Badge */}
                <div className="mt-8 bg-[#f0fdfa] border border-[#99f6e4] rounded-2xl p-6">
                  <div className="flex items-start gap-3">
                    <svg className="w-6 h-6 text-teal-600 flex-shrink-0 mt-0.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m7 0a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                    <div>
                      <p className="font-bold text-teal-900 text-base mb-1">Your Privacy is Protected</p>
                      <p className="text-teal-800 text-base leading-relaxed">
                        All communications with us are handled privately and securely. Your health and personal information are never shared with third parties.
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* FAQ Section */}
        <section id="faq" className="py-10 bg-slate-50">
          <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="text-center mb-12">
              <p className="text-[#00b8a7] text-base font-bold uppercase tracking-widest mb-3">Common Questions</p>
              <h2 className="text-3xl font-bold text-slate-800">Frequently Asked Questions</h2>
            </div>
            <div className="space-y-3">
              {faqItems.map((item, idx) => (
                <FAQItem key={idx} q={item.q} a={item.a} />
              ))}
            </div>
          </div>
        </section>

        {/* CTA Section */}
        <section className="py-8 bg-gradient-to-r from-[#00b8a7] to-[#00897b]">
          <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
            <h2 className="text-3xl font-bold text-white mb-3">Ready to Get Started?</h2>
            <p className="text-white/80 mb-8 text-base">
              Have any other questions? Check out our other resources or start a consultation today.
            </p>
            <div className="flex flex-wrap gap-3 justify-center">
              <button onClick={() => document.getElementById('faq').scrollIntoView({ behavior: 'smooth' })} className="bg-white text-[#00b8a7] hover:bg-slate-100 font-bold px-8 py-3 rounded-2xl text-base transition-colors">
                View FAQ
              </button>
              <Link to="/about" className="bg-[#00897b] hover:bg-[#006b62] text-white font-bold px-8 py-3 rounded-2xl text-base transition-colors border-2 border-white/30">
                About Us
              </Link>
              <Link to="/consultation/selection" className="bg-white/10 hover:bg-white/20 text-white font-bold px-8 py-3 rounded-2xl text-base transition-colors border-2 border-white/30">
                Start Consultation
              </Link>
            </div>
          </div>
        </section>
      </div>
  );
}
function FAQItem({ q, a }) {
  const [open, setOpen] = React.useState(false);
  return (
    <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-sm hover:shadow-md transition">
      <button
        className="w-full flex items-center justify-between px-6 py-4 text-left gap-4 hover:bg-slate-50 transition-colors"
        onClick={() => setOpen(o => !o)}
      >
        <span className="font-semibold text-slate-800 text-base">{q}</span>
        <svg className={`w-5 h-5 text-slate-400 flex-shrink-0 transition-transform duration-300 ${open ? 'rotate-180' : ''}`} fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
        </svg>
      </button>
      {open && (
        <div className="px-6 pb-5 border-t border-slate-100">
          <p className="text-slate-600 text-base leading-relaxed pt-4">{a}</p>
        </div>
      )}
    </div>
  );
}
