import React from "react";
import { useNavigate } from "react-router-dom";

/* ─── DATA ──────────────────────────────────────────────────────────── */

const CONSULT_MODES = [
  {
    id: "video", path: "/video",
    title: "Video Consult", sub: "Speak to a verified doctor through a private video session. Your face stays hidden by default unless you choose to reveal it.",
    price: "Rs. 699", tag: "Camera Optional",
    tagColor: "bg-purple-50 text-purple-700",
    iconBg: "bg-purple-50",
    iconColor: "text-purple-600",
    actions: [{ label: "Instant", path: "/video" }, { label: "Schedule Later", path: "/consultation/selection" }],
    icon: (
      <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M15 10l4.553-2.069A1 1 0 0121 8.82v6.36a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" />
      </svg>
    ),
  },
  {
    id: "audio", path: "/audio",
    title: "Audio Consult", sub: "Talk privately with a doctor through voice only. A simple and discreet option for men who prefer not to be on camera.",
    price: "Rs. 499", tag: "Voice Only",
    tagColor: "bg-orange-50 text-orange-700",
    iconBg: "bg-orange-50",
    iconColor: "text-orange-500",
    actions: [{ label: "Instant", path: "/audio" }, { label: "Schedule Later", path: "/consultation/selection" }],
    icon: (
      <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" />
      </svg>
    ),
  },
  {
    id: "chat", path: "/chat",
    title: "Chat Consult", sub: "Discuss your concern through live text chat with a doctor. Ideal when you want privacy, convenience, and time to explain clearly.",
    price: "Rs. 399", tag: "Popular",
    tagColor: "bg-emerald-50 text-emerald-700",
    iconBg: "bg-emerald-50",
    iconColor: "text-emerald-600",
    actions: [{ label: "Instant", path: "/chat" }, { label: "Schedule Later", path: "/consultation/selection" }],
    icon: (
      <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
      </svg>
    ),
  },
  {
    id: "message", path: "/message",
    title: "Message", sub: "Send your concern securely and get a doctor's reply. Your first message is free.",
    price: "Rs. 299", tag: "Most Private",
    tagColor: "bg-teal-50 text-[#00897b]",
    iconBg: "bg-teal-50",
    iconColor: "text-[#00b8a7]",
    actions: [{ label: "Send Free Message", path: "/message" }, { label: "Continue Conversation", path: "/message" }],
    icon: (
      <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
      </svg>
    ),
  },
];

const DOCTORS = [
  {
    name: "Dr. Rajiv Sharma", spec: "Men's Health & Sexual Wellness",
    exp: "14 yrs", rating: 4.9, reviews: 1240, avail: true,
    photo: "https://images.unsplash.com/photo-1612349317150-e413f6a5b16d?w=400&q=80",
    tags: ["Erectile Health", "Testosterone"],
  },
  {
    name: "Dr. Anil Mehta", spec: "Urology",
    exp: "11 yrs", rating: 4.8, reviews: 974, avail: true,
    photo: "https://images.unsplash.com/photo-1622253692010-333f2da6031d?w=400&q=80",
    tags: ["Kidney Stones", "Prostate"],
  },
  {
    name: "Dr. Priya Joshi", spec: "Psychiatry & Men's Mental Health",
    exp: "9 yrs", rating: 4.9, reviews: 812, avail: false,
    photo: "https://images.unsplash.com/photo-1594824476967-48c8b964273f?w=400&q=80",
    tags: ["Anxiety", "Performance Stress"],
  },
  {
    name: "Dr. Suresh Patel", spec: "Andrology & Fertility",
    exp: "16 yrs", rating: 4.7, reviews: 1560, avail: true,
    photo: "https://images.unsplash.com/photo-1582750433449-648ed127bb54?w=400&q=80",
    tags: ["Fertility", "Hormonal Health"],
  },
];

const SPECIALTIES = [
  { name: "Sexual Health", icon: "❤️" },
  { name: "Urology", icon: "🔬" },
  { name: "Andrology", icon: "🧬" },
  { name: "Mental Health", icon: "🧠" },
  { name: "Dermatology", icon: "✨" },
  { name: "Hair & Scalp", icon: "💆" },
  { name: "Nutrition", icon: "🥗" },
  { name: "Fitness & Hormones", icon: "💪" },
  { name: "Cardiology", icon: "❤️‍🩺" },
  { name: "Diabetes", icon: "🩸" },
  { name: "Sleep Disorders", icon: "😴" },
  { name: "General Medicine", icon: "🏥" },
];

const TESTIMONIALS = [
  {
    name: "Arjun K.", city: "Mumbai", mode: "Message Consultation", rating: 5,
    photo: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=80&q=80",
    text: "Used anonymous mode for the first time and felt completely safe. The doctor was professional and non-judgmental. Got a detailed response within 3 hours.",
  },
  {
    name: "Vikram S.", city: "Delhi", mode: "Video Consultation", rating: 5,
    photo: "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=80&q=80",
    text: "Camera-off option gave me the confidence to open up. Got my full treatment plan in 20 minutes. Best healthcare experience I have had.",
  },
  {
    name: "Rahul M.", city: "Bangalore", mode: "Audio Call", rating: 5,
    photo: "https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?w=80&q=80",
    text: "Incredibly fast response. Dr. Sharma was thorough and explained everything clearly. Highly recommended for anyone hesitant about these topics.",
  },
];

/* ─── HELPERS ────────────────────────────────────────────────────────── */

function StarRow({ n = 5 }) {
  return (
    <span className="flex gap-0.5">
      {Array.from({ length: n }).map((_, i) => (
        <svg key={i} className="w-3.5 h-3.5 text-amber-400" fill="currentColor" viewBox="0 0 20 20">
          <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
        </svg>
      ))}
    </span>
  );
}

function CheckIcon() {
  return (
    <div className="w-5 h-5 bg-[#00b8a7]/20 border border-[#00b8a7]/40 rounded-full flex items-center justify-center flex-shrink-0">
      <svg className="w-3 h-3 text-[#00b8a7]" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" />
      </svg>
    </div>
  );
}

function FaqItem({ q, a }) {
  const [open, setOpen] = React.useState(false);
  return (
    <div className="bg-white border border-slate-100 rounded-2xl overflow-hidden shadow-sm">
      <button
        className="w-full flex items-center justify-between px-6 py-4 text-left gap-4 hover:bg-slate-50 transition-colors"
        onClick={() => setOpen(o => !o)}
      >
        <span className="font-semibold text-slate-800 text-base">{q}</span>
        <svg className={`w-5 h-5 text-slate-400 flex-shrink-0 transition-transform duration-200 ${open ? 'rotate-180' : ''}`} fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
        </svg>
      </button>
      {open && (
        <div className="px-6 pb-5 border-t border-slate-50">
          <p className="text-slate-500 text-base leading-relaxed pt-3">{a}</p>
        </div>
      )}
    </div>
  );
}

/* ─── COMPONENT ──────────────────────────────────────────────────────── */

export default function Home() {
  const navigate = useNavigate();

  return (
    <div className="bg-white">

      {/* ═══ HERO ══════════════════════════════════════════════════════ */}
      <section className="relative py-15 overflow-hidden">
        {/* Background image */}
        <img
          src="https://images.unsplash.com/photo-1579684385127-1ef15d508118?w=1600&q=85"
          alt=""
          className="absolute inset-0 w-full h-full object-cover object-center"
        />
        {/* Dark teal overlay */}
        <div className="absolute inset-0 bg-gradient-to-b from-[#003d38]/90 via-[#004d47]/85 to-[#00897b]/80" />
        <div className="relative z-10 max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-6 text-center">
          {/* Heading */}
          <h1 className="text-3xl sm:text-5xl md:text-6xl lg:text-7xl font-extrabold text-white leading-tight mb-4">
            Private Men&apos;s Health
            <span className="block text-[#5eead4]">Consultation, Your Way</span>
          </h1>
          <p className="text-white/80 text-base sm:text-base leading-relaxed mb-3 max-w-2xl mx-auto">
            Get discreet support through video, audio, chat, or secure message with verified doctors.
          </p>
          <p className="text-[#5eead4]/90 text-base font-medium mb-8 max-w-xl mx-auto">
            Built for privacy. Designed for comfort. Focused on men&apos;s health.
          </p>
          {/* CTAs */}
          <div className="flex flex-wrap gap-3 justify-center mb-4">
            <button
              onClick={() => navigate("/consultation/selection")}
              className="bg-[#00b8a7] hover:bg-[#00897b] text-white font-bold px-10 py-4 rounded-2xl text-base transition-colors shadow-2xl shadow-black/30"
            >
              Start Consultation
            </button>
            <button
              onClick={() => navigate("/video")}
              className="bg-white/10 hover:bg-white/20 border-2 border-white/30 text-white font-semibold px-9 py-4 rounded-2xl text-base transition-colors backdrop-blur-sm"
            >
              Book Video Consultation
            </button>
          </div>
        </div>
      </section>


      {/* ═══ CONSULT MODES ═════════════════════════════════════════════ */}
      <section className="py-12 bg-slate-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <p className="text-[#00b8a7] text-sm sm:text-base font-bold uppercase tracking-widest mb-2 sm:mb-3">Choose Your Mode</p>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-800 mb-2 sm:mb-3">4 Ways to Consult</h2>
            <p className="text-slate-500 text-sm sm:text-base max-w-lg mx-auto px-2 sm:px-0">Every mode is private, secure and available around the clock. Pick whatever feels right.</p>
          </div>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {CONSULT_MODES.map((m) => (
              <div
                key={m.id}
                onClick={() => navigate(m.path)}
                className="bg-white rounded-2xl border border-slate-100 p-3 sm:p-5 shadow-sm hover:shadow-lg hover:border-[#00b8a7]/30 transition-all cursor-pointer group flex flex-col"
              >
                <div className={`w-10 h-10 sm:w-14 sm:h-14 rounded-xl sm:rounded-2xl ${m.iconBg} ${m.iconColor} flex items-center justify-center mb-3 sm:mb-4 group-hover:scale-110 transition-transform`}>
                  <span className="scale-75 sm:scale-100">{m.icon}</span>
                </div>
                <span className={`text-xs sm:text-base px-2 py-0.5 sm:px-2.5 sm:py-1 rounded-full font-semibold w-fit mb-2 sm:mb-3 ${m.tagColor}`}>{m.tag}</span>
                <h3 className="font-bold text-slate-800 text-sm sm:text-base mb-1 sm:mb-2">{m.title}</h3>
                <p className="text-slate-600 text-xs sm:text-base leading-relaxed flex-1 mb-3 sm:mb-4 line-clamp-2 sm:line-clamp-none">{m.sub}</p>
                <div className="pt-2 sm:pt-3 border-t border-slate-100 mt-auto">
                  <div className="flex flex-col sm:flex-row gap-1.5 sm:gap-2">
                    <button
                      onClick={(e) => { e.stopPropagation(); navigate(m.actions[0].path); }}
                      className="flex-1 bg-[#00b8a7] hover:bg-[#00897b] text-white text-xs sm:text-base font-bold py-1.5 sm:py-2 rounded-lg sm:rounded-xl transition-colors"
                    >
                      {m.actions[0].label}
                    </button>
                    <button
                      onClick={(e) => { e.stopPropagation(); navigate(m.actions[1].path); }}
                      className="flex-1 bg-slate-50 hover:bg-slate-100 text-slate-600 text-xs sm:text-base font-semibold py-1.5 sm:py-2 rounded-lg sm:rounded-xl border border-slate-200 transition-colors"
                    >
                      {m.actions[1].label}
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ═══ SPECIALTIES ═══════════════════════════════════════════════ */}
      <section className="py-12 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-10">
            <p className="text-[#00b8a7] text-base font-bold uppercase tracking-widest mb-3">What We Treat</p>
            <h2 className="text-3xl font-extrabold text-slate-800 mb-3">12 Specialties, One Platform</h2>
            <p className="text-slate-500 text-base max-w-lg mx-auto">
              From sexual health and urology to mental wellness — all under one confidential roof.
            </p>
          </div>

          {/* Topic image cards */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-10">
            {[
              { title: "Sexual & Reproductive Health", img: "https://images.unsplash.com/photo-1516549655169-df83a0774514?w=500&q=80", tag: "Most Consulted" },
              { title: "Fitness & Hormonal Health", img: "https://images.unsplash.com/photo-1583454110551-21f2fa2afe61?w=500&q=80", tag: "Popular" },
              { title: "Mental Health & Wellness", img: "https://images.unsplash.com/photo-1506126613408-eca07ce68773?w=500&q=80", tag: "Private" },
            ].map(({ title, img, tag }) => (
              <div
                key={title}
                onClick={() => navigate("/consultation/selection")}
                className="relative rounded-2xl overflow-hidden aspect-video cursor-pointer group shadow-md hover:shadow-xl transition-all"
              >
                <img src={img} alt={title} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
                <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-transparent" />
                <span className="absolute top-3 right-3 bg-[#00b8a7] text-white text-xs md:text-base font-semibold px-2 py-0.5 md:px-2.5 md:py-1 rounded-full">{tag}</span>
                <p className="absolute bottom-4 left-4 right-4 text-white font-bold text-sm md:text-base leading-snug">{title}</p>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 gap-4">
            {SPECIALTIES.map((s) => (
              <button
                key={s.name}
                onClick={() => navigate("/consultation/selection")}
                className="flex flex-col items-center gap-3 bg-slate-50 hover:bg-[#f0fdfa] border border-slate-100 hover:border-[#99f6e4] rounded-2xl py-6 px-3 transition-all group shadow-sm hover:shadow-md"
              >
                <span className="text-2xl group-hover:scale-110 transition-transform">{s.icon}</span>
                <span className="text-base font-semibold text-slate-600 group-hover:text-[#00897b] text-center leading-tight">{s.name}</span>
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* ═══ FEATURED DOCTORS ══════════════════════════════════════════ */}
      <section className="py-12 bg-slate-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 mb-10">
            <div>
              <p className="text-[#00b8a7] text-base font-bold uppercase tracking-widest mb-2">Top Rated</p>
              <h2 className="text-3xl font-extrabold text-slate-800">Meet Our Specialists</h2>
              <p className="text-slate-500 text-base mt-2">186 verified doctors across 12 specialties — all MCI registered.</p>
            </div>
            <button
              onClick={() => navigate("/message")}
              className="text-base text-[#00b8a7] font-semibold hover:underline whitespace-nowrap"
            >
              View All 186 Doctors &rarr;
            </button>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {DOCTORS.map((d) => (
              <div
                key={d.name}
                onClick={() => navigate("/message")}
                className="bg-white rounded-2xl overflow-hidden shadow-sm hover:shadow-md transition-all cursor-pointer group"
              >
                <div className="relative aspect-[4/3] overflow-hidden">
                  <img
                    src={d.photo}
                    alt={d.name}
                    className="w-full h-full object-cover object-top group-hover:scale-105 transition-transform duration-500"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/10 to-transparent" />
                  {d.avail && (
                    <span className="absolute top-3 right-3 bg-green-400 text-white text-xs md:text-base font-bold px-2 py-1 md:px-2.5 md:py-1.5 rounded-full flex items-center gap-1">
                      <span className="w-1.5 h-1.5 md:w-2 md:h-2 bg-white rounded-full animate-pulse" />
                      Online
                    </span>
                  )}
                  <div className="absolute bottom-4 left-4 right-4">
                    <p className="text-white font-bold text-sm md:text-base leading-tight">{d.name}</p>
                    <p className="text-white/75 text-xs md:text-base mt-0.5">{d.spec}</p>
                  </div>
                </div>
                <div className="p-5">
                  <div className="flex items-center gap-2 mb-3">
                    <StarRow />
                    <span className="text-slate-700 text-base font-bold">{d.rating}</span>
                    <span className="text-slate-400 text-base">({d.reviews.toLocaleString()})</span>
                    <span className="ml-auto text-slate-400 text-base">{d.exp}</span>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {d.tags.map((t) => (
                      <span key={t} className="text-base bg-[#f0fdfa] text-[#00897b] px-3 py-0.5 rounded-full font-medium border border-[#99f6e4]">
                        {t}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Doctors stats bar */}
          <div className="mt-10 grid grid-cols-2 md:grid-cols-4 gap-5">
            {[
              ["186", "Verified Doctors"],
              ["12", "Specialties Covered"],
              ["8.2 yrs", "Average Experience"],
              ["98%", "Satisfaction Rate"],
            ].map(([v, l]) => (
              <div key={l} className="bg-white border border-slate-100 rounded-2xl p-6 text-center shadow-sm hover:shadow-md transition-all">
                <p className="text-2xl font-extrabold text-[#00b8a7]">{v}</p>
                <p className="text-slate-500 text-base font-medium mt-1.5">{l}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ═══ PRIVACY SECTION ═══════════════════════════════════════════ */}
      <section className="py-12 bg-slate-900 overflow-hidden">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid lg:grid-cols-2 gap-16 items-center">
            {/* Left text */}
            <div>
              <span className="inline-flex items-center gap-1.5 text-base font-semibold px-4 py-2 rounded-full bg-emerald-900/50 border border-emerald-700/50 text-emerald-400 mb-6">
                <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24">
                  <path d="M12 1L3 5v6c0 5.55 3.84 10.74 9 12 5.16-1.26 9-6.45 9-12V5l-9-4z" />
                </svg>
                Privacy First
              </span>
              <h2 className="text-3xl sm:text-4xl font-extrabold text-white mb-5 leading-tight">
                Your identity stays{" "}
                <span className="text-[#00b8a7]">protected</span>
                {" "}at every step
              </h2>
              <p className="text-slate-400 text-base leading-relaxed mb-8">
                Enable anonymous mode before starting any consultation. Your real name, phone and
                photo are never shared with the doctor — replaced with a random pseudonym.
              </p>
              <div className="space-y-4 mb-10">
                {[
                  "Real name replaced with a random pseudonym",
                  "Phone number never visible to the doctor",
                  "All data encrypted end-to-end (AES-256)",
                  "HIPAA and GDPR compliant infrastructure",
                  "No consultation history stored on your device",
                ].map((t) => (
                  <div key={t} className="flex items-center gap-3 text-slate-300 text-base">
                    <CheckIcon />
                    {t}
                  </div>
                ))}
              </div>
              <button
                onClick={() => navigate("/privacy-policy")}
                className="inline-flex items-center gap-2 text-[#00b8a7] text-base font-semibold hover:underline"
              >
                Read our Privacy Policy &rarr;
              </button>
            </div>

            {/* Right — image + mock overlay */}
            <div className="relative">
              <div className="rounded-2xl overflow-hidden shadow-2xl aspect-[4/3]">
                <img
                  src="https://images.unsplash.com/photo-1563986768609-322da13575f3?w=700&q=85"
                  alt="Data privacy"
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-slate-900/70" />
              </div>
              {/* Anon mode card overlay */}
              <div className="absolute inset-0 flex flex-col justify-center px-8">
                <div className="bg-white/5 border border-white/10 rounded-2xl p-6 backdrop-blur-sm">
                  <div className="flex items-center gap-2 mb-5">
                    <div className="w-2.5 h-2.5 bg-green-400 rounded-full animate-pulse" />
                    <p className="text-green-400 text-base font-bold uppercase tracking-wider">Anonymous Mode Active</p>
                  </div>
                  <div className="space-y-2.5">
                    {[
                      ["Name", "User#4829"],
                      ["Phone", "+91 xxxxx x0000"],
                      ["Email", "u***@anon.local"],
                      ["Location", "Region hidden"],
                    ].map(([label, val]) => (
                      <div key={label} className="flex items-center justify-between bg-white/5 border border-white/10 rounded-xl px-4 py-3">
                        <span className="text-slate-400 text-base">{label}</span>
                        <span className="text-[#00b8a7] font-mono text-base font-bold">{val}</span>
                      </div>
                    ))}
                  </div>
                  <p className="text-slate-400 text-base mt-5 flex items-center gap-2">
                    <svg className="w-4 h-4 text-[#00b8a7] flex-shrink-0" fill="currentColor" viewBox="0 0 24 24">
                      <path d="M12 1L3 5v6c0 5.55 3.84 10.74 9 12 5.16-1.26 9-6.45 9-12V5l-9-4z" />
                    </svg>
                    Doctor cannot see your real identity
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ═══ TESTIMONIALS ══════════════════════════════════════════════ */}
      <section className="py-12 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <p className="text-[#00b8a7] text-base font-bold uppercase tracking-widest mb-3">Patient Stories</p>
            <h2 className="text-3xl font-extrabold text-slate-800 mb-3">Trusted by Thousands</h2>
            <p className="text-slate-500 text-base">52,000+ men have consulted with us. Here&apos;s what they say.</p>
          </div>
          <div className="grid md:grid-cols-3 gap-6">
            {TESTIMONIALS.map((t) => (
              <div key={t.name} className="bg-slate-50 border border-slate-100 rounded-2xl p-7 hover:shadow-lg transition-all flex flex-col">
                <div className="flex items-center justify-between mb-5">
                  <StarRow n={t.rating} />
                  <span className="text-xs md:text-base text-slate-400 bg-white border border-slate-100 px-2 py-0.5 md:px-3 md:py-1 rounded-full font-medium">{t.mode}</span>
                </div>
                <p className="text-slate-600 text-base leading-relaxed flex-1 mb-6">
                  &ldquo;{t.text}&rdquo;
                </p>
                <div className="flex items-center gap-4 pt-5 border-t border-slate-100">
                  <img src={t.photo} alt={t.name} className="w-12 h-12 rounded-full object-cover ring-2 ring-[#99f6e4]" />
                  <div>
                    <p className="font-bold text-slate-800 text-base">{t.name}</p>
                    <p className="text-base text-slate-400">{t.city}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ═══ HOW IT WORKS ══════════════════════════════════════════════ */}
      <section className="py-12 bg-slate-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <p className="text-[#00b8a7] text-base font-bold uppercase tracking-widest mb-3">Simple Process</p>
            <h2 className="text-3xl font-extrabold text-slate-800 mb-3">How It Works</h2>
            <p className="text-slate-500 text-base">Start a consultation in under 2 minutes.</p>
          </div>
          <div className="grid sm:grid-cols-5 gap-4 mb-12">
            {[
              { n: "01", title: "Choose Your Mode", desc: "Choose how you want to consult — video, audio, chat, or secure message." },
              { n: "02", title: "Sign Up Securely", desc: "Sign up or log in securely to continue. Your data stays private and protected." },
              { n: "03", title: "Select a Doctor", desc: "Select a doctor yourself or let the platform match or assign one for you." },
              { n: "04", title: "Consult Privately", desc: "Consult privately through your chosen channel. Face hidden by default in video." },
              { n: "05", title: "Get Follow-Up", desc: "Receive prescription, reminders, and follow-up support in your personal dashboard." },
            ].map((s, idx) => (
              <div key={s.n} className="relative bg-white rounded-2xl border border-slate-100 p-6 shadow-sm hover:shadow-md transition-all text-center flex flex-col items-center">
                {idx < 4 && (
                  <div className="hidden sm:block absolute top-10 -right-2 w-4 h-0.5 bg-[#00b8a7]/30 z-10" />
                )}
                <div className="w-12 h-12 bg-[#00b8a7] text-white rounded-2xl flex items-center justify-center text-base font-extrabold mb-4 shadow-lg shadow-[#00b8a7]/30">
                  {s.n}
                </div>
                <h3 className="font-bold text-slate-800 mb-2 text-base">{s.title}</h3>
                <p className="text-slate-500 text-base leading-relaxed">{s.desc}</p>
              </div>
            ))}
          </div>
          <div className="text-center">
            <button
              onClick={() => navigate("/consultation/selection")}
              className="bg-[#00b8a7] hover:bg-[#00897b] text-white font-bold px-10 py-4 rounded-2xl text-base transition-colors shadow-xl shadow-[#00b8a7]/30"
            >
              Get Started Now
            </button>
          </div>
        </div>
      </section>

      {/* ═══ WHY CHOOSE US ═════════════════════════════════════════════ */}
      <section className="py-12 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-10">
            <p className="text-[#00b8a7] text-base font-bold uppercase tracking-widest mb-3">Our Strengths</p>
            <h2 className="text-3xl font-extrabold text-slate-800 mb-3">Why Choose Us</h2>
            <p className="text-slate-500 text-base max-w-lg mx-auto">A platform built around what men actually need — privacy, trust, and access to real care.</p>
          </div>

          {/* Visual banner */}
          <div className="grid md:grid-cols-2 gap-8 mb-10 items-center">
            <div className="rounded-2xl overflow-hidden shadow-lg aspect-video relative">
              <img
                src="https://images.unsplash.com/photo-1581056771107-24ca5f033842?w=700&q=85"
                alt="Men's health consultation"
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/30 to-transparent" />
              <span className="absolute bottom-4 left-4 bg-[#00b8a7] text-white text-base font-semibold px-3 py-1.5 rounded-full">Expert Care, Guaranteed</span>
            </div>
            <div>
              <h3 className="text-xl font-extrabold text-slate-800 mb-3">Your health, your terms</h3>
              <p className="text-slate-500 text-base leading-relaxed mb-4">
                Whether you need to talk about erectile dysfunction, hair loss, mental stress, or anything in between — our platform is designed to make you comfortable. No judgment. Just expert care.
              </p>
              <div className="space-y-3">
                {["Speak to a real verified specialist", "Face hidden by default on video calls", "Anonymous mode keeps your identity safe", "Treatment plans & prescriptions in your dashboard"].map(t => (
                  <div key={t} className="flex items-center gap-2.5 text-base text-slate-600">
                    <CheckIcon />
                    {t}
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {[
              { icon: "🎯", title: "Designed for Men's Health", desc: "Specialised in men's sexual health, urology, andrology, mental wellness, and related concerns." },
              { icon: "🔄", title: "Multiple Ways to Consult", desc: "Video, audio, chat, and secure message — choose whatever feels right for you." },
              { icon: "✅", title: "Verified Doctors", desc: "Every doctor is background-checked, MCI-registered, and admin-approved before going live." },
              { icon: "🔒", title: "Privacy-First Experience", desc: "Face hidden by default, anonymous mode, neutral notifications, and encrypted records at every step." },
              { icon: "📅", title: "Follow-Up Support", desc: "Configurable reminders, prescriptions, and ongoing care support through your personal dashboard." },
              { icon: "⭐", title: "Transparent Ratings", desc: "Read verified patient ratings for every doctor before you choose. No hidden reviews." },
            ].map((item) => (
              <div key={item.title} className="bg-slate-50 border border-slate-100 rounded-2xl p-6 hover:shadow-md hover:border-[#99f6e4] transition-all group">
                <div className="text-2xl mb-4">{item.icon}</div>
                <h3 className="font-bold text-slate-800 text-base mb-2 group-hover:text-[#00897b] transition-colors">{item.title}</h3>
                <p className="text-slate-500 text-base leading-relaxed">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ═══ FAQ PREVIEW ═══════════════════════════════════════════════ */}
      <section className="py-12 bg-slate-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <p className="text-[#00b8a7] text-base font-bold uppercase tracking-widest mb-3">Common Questions</p>
            <h2 className="text-3xl font-extrabold text-slate-800 mb-3">Frequently Asked Questions</h2>
            <p className="text-slate-500 text-base">Answers to the questions men ask most before starting a consultation.</p>
          </div>
          <div className="grid md:grid-cols-2 gap-3">
            {[
              { q: "Is my consultation private?", a: "Yes. All consultations are end-to-end encrypted. Your concern, chat history, prescriptions, and uploaded documents are stored securely and never shared without your consent." },
              { q: "Is my face visible during a video consultation?", a: "No. Your face is hidden by default in all video consultations. You may choose to reveal it, but this requires your explicit confirmation before it happens." },
              { q: "Can I book a video consultation?", a: "Yes. Use the Video Consultation option to book a session with a verified doctor. You pick the date and time that works best for you." },
              { q: "Can I send a message before booking a full consultation?", a: "Yes. Your first secure message to a doctor is completely free. You can describe your concern and attach documents before deciding on a live session." },
              { q: "Can I see doctor ratings before choosing?", a: "Yes. Ratings and review counts are displayed on every doctor card and profile so you can make an informed, confident choice." },
              { q: "Do I need to sign up before I can consult?", a: "Yes. You need to sign up or log in before starting any consultation. Registration takes less than two minutes and keeps your records secure." },
            ].map((item, i) => (
              <FaqItem key={i} q={item.q} a={item.a} />
            ))}
          </div>
          <div className="text-center mt-10">
            <button
              onClick={() => navigate("/faq")}
              className="text-[#00b8a7] text-base font-semibold hover:underline"
            >
              View All FAQs →
            </button>
          </div>
        </div>
      </section>

      {/* ═══ JOIN AS DOCTOR ════════════════════════════════════════════ */}
      <section className="relative py-12 bg-[#004d47] overflow-hidden">
        {/* BG image */}
        <img
          src="https://images.unsplash.com/photo-1551601651-2a8555f1a136?w=1400&q=80"
          alt=""
          className="absolute inset-0 w-full h-full object-cover opacity-10"
        />
        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid lg:grid-cols-2 gap-16 items-center">
            <div>
              <p className="text-[#5eead4] text-base font-bold uppercase tracking-widest mb-4">For Doctors</p>
              <h2 className="text-3xl sm:text-4xl font-extrabold text-white mb-5 leading-tight">
                Join a Network of<br />186 Verified Specialists
              </h2>
              <p className="text-white/70 text-base leading-relaxed mb-8">
                Set your own hours, earn per consultation, and help men access care they have
                been too embarrassed to seek. We handle everything else.
              </p>
              <div className="space-y-4 mb-10">
                {[
                  "Flexible schedule — consult from anywhere",
                  "Transparent earnings, paid weekly",
                  "Secure dashboard for patient management",
                  "Full onboarding training provided",
                  "Join 4,200+ consultations handled monthly",
                ].map((t) => (
                  <div key={t} className="flex items-center gap-3 text-white/80 text-base">
                    <CheckIcon />
                    {t}
                  </div>
                ))}
              </div>
              <button
                onClick={() => navigate("/register")}
                className="bg-[#00b8a7] hover:bg-[#009e8f] text-white font-bold px-9 py-4 rounded-2xl text-base transition-colors shadow-xl"
              >
                Apply as a Doctor
              </button>
            </div>

            {/* Right image */}
            <div className="relative hidden lg:block">
              <div className="rounded-2xl overflow-hidden shadow-2xl aspect-[4/3]">
                <img
                  src="https://images.unsplash.com/photo-1576091160399-112ba8d25d1d?w=700&q=85"
                  alt="Medical team"
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-r from-[#004d47]/60 to-transparent" />
              </div>
              {/* Floating stats */}
              <div className="absolute -bottom-5 -left-5 bg-white rounded-2xl shadow-2xl p-5">
                <p className="text-2xl font-extrabold text-[#00b8a7]">186</p>
                <p className="text-slate-700 text-base font-bold">Verified Doctors</p>
                <p className="text-slate-400 text-base">across 12 specialties</p>
              </div>
              <div className="absolute -top-5 -right-5 bg-white rounded-2xl shadow-2xl p-5">
                <p className="text-2xl font-extrabold text-[#00b8a7]">4,200+</p>
                <p className="text-slate-700 text-base font-bold">Monthly Consultations</p>
                <p className="text-slate-400 text-base">and growing fast</p>
              </div>
            </div>
          </div>
        </div>
      </section>

    </div>
  );
}



