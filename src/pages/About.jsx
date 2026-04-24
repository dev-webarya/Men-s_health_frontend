import React from 'react';
import { Link } from 'react-router-dom';

export default function About() {
  const values = [
    {
      icon: "🔒",
      title: "Privacy First",
      description: "Your health data and identity are protected at every step. We never share information unless you authorize it."
    },
    {
      icon: "✔️",
      title: "Verified Doctors",
      description: "Every doctor is MCI-registered, background-verified, and approved before providing consultations."
    },
    {
      icon: "💬",
      title: "Multiple Modes",
      description: "Choose how you want to consult: video, audio, chat, or secure message."
    },
    {
      icon: "🏥",
      title: "Complete Care",
      description: "From initial consultation through prescription and follow-up reminders."
    },
  ];

  const stats = [
    { number: "50K+", label: "Consultations Completed" },
    { number: "500+", label: "Verified Doctors" },
    { number: "100K+", label: "Patients Served" },
    { number: "24/7", label: "Available" },
  ];

  return (
      <div className="bg-white">
        {/* Hero Section */}
        <section className="relative overflow-hidden">
          <img
            src="https://images.unsplash.com/photo-1576091160399-112ba8d25d1d?w=1600&q=85"
            alt=""
            className="absolute inset-0 w-full h-full object-cover object-center"
          />
          <div className="absolute inset-0 bg-gradient-to-b from-[#003d38]/90 via-[#004d47]/85 to-[#00897b]/80" />
          <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-0">
              <div className="flex-1">
                <h1 className="text-2xl sm:text-3xl font-extrabold text-white mb-1">About MensHealth.Care</h1>
                <p className="text-white/90 text-base">A privacy-first platform connecting men with verified doctors — discreetly, securely, and professionally.</p>
              </div>
              <div className="flex flex-row gap-2 sm:gap-3">
                {[
                  { label: '100K+', sub: 'Patients Served' },
                  { label: '500+', sub: 'Verified Doctors' },
                  { label: '24/7', sub: 'Available' }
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

        {/* Mission Section */}
        <section className="py-16">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="grid md:grid-cols-2 gap-12 items-center">
              <div>
                <p className="text-[#00b8a7] text-base font-bold uppercase tracking-widest mb-3">Our Mission</p>
                <h2 className="text-3xl font-bold text-slate-800 mb-4">Making Men's Health Accessible</h2>
                <p className="text-slate-600 text-base leading-relaxed mb-4">
                  Medical stigma, embarrassment, and privacy concerns stop millions of men from seeking necessary healthcare. At MensHealth.Care, we believe every man deserves access to judgment-free, confidential medical support for conditions that are completely treatable.
                </p>
                <p className="text-slate-600 text-base leading-relaxed">
                  We built this platform to remove every barrier we can: language, format, geography, social anxiety, and cost. Whether you need advice, a diagnosis, or ongoing care, we're here to help.
                </p>
              </div>
              <div className="relative h-80 rounded-2xl overflow-hidden shadow-lg">
                <img
                  src="https://plus.unsplash.com/premium_photo-1769857353473-fab6c15159e0?q=80&w=1954&auto=format&fit=crop&ixlib=rb-4.1.0&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D"
                  alt="Men's Health"
                  className="w-full h-full object-cover object-center"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#003d38]/60 via-transparent to-transparent" />
                <div className="absolute bottom-4 left-4 right-4">
                  <p className="text-white font-bold text-base leading-tight">Confidential. Professional. Available 24/7.</p>
                  <p className="text-white/75 text-base mt-1">Verified doctors for every men's health concern.</p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Values Section */}
        <section className="py-16 bg-slate-50">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="text-center mb-12">
              <p className="text-[#00b8a7] text-base font-bold uppercase tracking-widest mb-3">Core Values</p>
              <h2 className="text-3xl font-bold text-slate-800 mb-3">What We Stand For</h2>
              <p className="text-slate-600 text-base max-w-lg mx-auto">
                These principles guide every decision we make and every feature we build.
              </p>
            </div>
            <div className="grid sm:grid-cols-2 gap-6">
              {values.map((value, idx) => (
                <div key={idx} className="bg-white border border-slate-200 rounded-2xl p-6 hover:shadow-md transition">
                  <div className="text-3xl mb-3">{value.icon}</div>
                  <h3 className="font-bold text-slate-800 mb-2">{value.title}</h3>
                  <p className="text-slate-600 text-base leading-relaxed">{value.description}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Stats Section */}
        <section className="py-8 bg-gradient-to-r from-[#00b8a7] to-[#00897b]">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-8 text-center">
              {stats.map((stat, idx) => (
                <div key={idx}>
                  <div className="text-4xl font-bold text-white mb-2">{stat.number}</div>
                  <p className="text-white/80 text-base">{stat.label}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Why Choose Us */}
        <section className="py-16">
          <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="text-center mb-12">
              <p className="text-[#00b8a7] text-base font-bold uppercase tracking-widest mb-3">Why MensHealth.Care</p>
              <h2 className="text-3xl font-bold text-slate-800">Why Choose Us?</h2>
            </div>
            <div className="space-y-4">
              {[
                { title: "Privacy-First Design", desc: "Every feature is designed with privacy in mind — from hidden faces in video to discreet notifications." },
                { title: "Verified Medical Professionals", desc: "All doctors are licensed, background-checked, and approved before they can consult." },
                { title: "Multiple Consultation Modes", desc: "Chat, video, audio, or secure message — you choose what feels comfortable." },
                { title: "Transparent Pricing", desc: "No hidden costs. All pricing is clear upfront. Compare doctors and choose the one that works for you." },
                { title: "Real Patient Ratings", desc: "See verified ratings from real consultations to make an informed choice." },
                { title: "Secure Records", desc: "All your consultations, prescriptions, and documents are stored securely and encrypted." },
              ].map((item, idx) => (
                <div key={idx} className="flex gap-4 p-4 bg-slate-50 rounded-2xl border border-slate-100 hover:border-[#00b8a7]/30 transition">
                  <div className="w-5 h-5 rounded-full bg-[#00b8a7]/20 text-[#00b8a7] flex items-center justify-center flex-shrink-0 font-bold text-base mt-0.5">
                    ✓
                  </div>
                  <div>
                    <h3 className="font-semibold text-slate-800 text-base mb-1">{item.title}</h3>
                    <p className="text-slate-600 text-base">{item.desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* CTA Section */}
        <section className="py-8 bg-gradient-to-b from-[#f0fdfa] to-white">
          <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
            <h2 className="text-3xl font-bold text-slate-800 mb-3">Ready to Get Started?</h2>
            <p className="text-slate-600 text-base mb-8 max-w-lg mx-auto">
              Take the first step towards private, professional men's healthcare. Choose your consultation mode and get connected with a verified doctor today.
            </p>
            <div className="flex flex-wrap gap-3 justify-center">
              <Link to="/consultation/selection" className="bg-[#00b8a7] hover:bg-[#00897b] text-white font-bold px-8 py-3 rounded-2xl text-base transition-colors shadow-md">
                Start Consultation
              </Link>
              <Link to="/contact" className="border-2 border-slate-200 text-slate-700 hover:bg-slate-50 font-semibold px-8 py-3 rounded-2xl text-base transition-colors">
                Contact Us
              </Link>
            </div>
          </div>
        </section>
      </div>
  );
}


