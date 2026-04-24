import React, { useState } from 'react';

const initialBanners = [
  { id: 1, title: 'Summer Health Campaign', subtitle: 'Get 20% off on all video consultations this summer.', active: true, cta: 'Book Now', ctaLink: '/consultation/selection' },
  { id: 2, title: "Men's Mental Health Week", subtitle: "This week we're offering free first chats.", active: false, cta: 'Learn More', ctaLink: '/consultation/selection' },
];

const initialFaqs = [
  { id: 1, q: 'Is my consultation completely anonymous?', a: "Yes. You can enable anonymous mode before your consultation. Doctors will only see a pseudonym, not your real name or contact details." },
  { id: 2, q: 'How do I start a consultation?', a: 'Go to our home page and select your preferred consultation type — Message, Chat, Audio, or Video.' },
  { id: 3, q: 'Are my medical records stored securely?', a: 'All records are encrypted at rest and in transit. We comply with HIPAA and GDPR standards.' },
];

const initialTemplates = [
  { id: 1, event: 'Consultation Booked', channel: 'SMS + Email', message: 'Your {type} consultation with {doctor} is confirmed for {date}. ID: {id}.' },
  { id: 2, event: 'Doctor Assigned', channel: 'Push + Email', message: 'Dr. {doctor} has been assigned to your consultation. They will connect shortly.' },
  { id: 3, event: 'Consultation Completed', channel: 'Email', message: 'Your consultation is complete. View your report in the dashboard.' },
];

export default function AdminContentManagement() {
  const [tab, setTab] = useState('banners');
  const [banners, setBanners] = useState(initialBanners);
  const [faqs, setFaqs] = useState(initialFaqs);
  const [saved, setSaved] = useState(false);

  const toggleBanner = id => setBanners(prev => prev.map(b => b.id === id ? { ...b, active: !b.active } : b));

  const handleSave = () => {
    setSaved(true);
    setTimeout(() => setSaved(false), 2500);
  };

  const tabs = ['banners', 'faqs', 'templates'];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-slate-800">Content Management</h1>
          <p className="text-slate-500 text-base">Manage homepage banners, FAQs, and notification templates</p>
        </div>
        {saved && <span className="text-base text-emerald-600 bg-emerald-50 px-4 py-2 rounded-xl">✓ Saved successfully</span>}
      </div>

      {/* Tab nav */}
      <div className="flex gap-2 border-b border-slate-100 pb-0">
        {tabs.map(t => (
          <button key={t} onClick={() => setTab(t)} className={`px-4 py-2.5 text-base font-medium capitalize -mb-px border-b-2 ${tab === t ? 'border-purple-600 text-purple-600' : 'border-transparent text-slate-500 hover:text-slate-700'}`}>{t}</button>
        ))}
      </div>

      {/* Banners */}
      {tab === 'banners' && (
        <div className="space-y-4">
          {banners.map(b => (
            <div key={b.id} className="bg-white rounded-2xl border border-slate-100 p-5">
              <div className="flex items-start justify-between gap-4">
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-1">
                    <p className="font-semibold text-slate-800">{b.title}</p>
                    <span className={`text-base px-2.5 py-0.5 rounded-full font-medium ${b.active ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-100 text-slate-500'}`}>{b.active ? 'Live' : 'Draft'}</span>
                  </div>
                  <p className="text-base text-slate-500 mb-3">{b.subtitle}</p>
                  <p className="text-base text-slate-400">CTA: <span className="font-medium text-slate-600">{b.cta}</span> → {b.ctaLink}</p>
                </div>
                <div className="flex gap-2">
                  <button onClick={() => toggleBanner(b.id)} className={`text-base px-3 py-1.5 rounded-lg font-medium ${b.active ? 'bg-orange-50 text-orange-600 hover:bg-orange-100' : 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100'}`}>{b.active ? 'Deactivate' : 'Activate'}</button>
                  <button className="text-base px-3 py-1.5 bg-blue-50 text-blue-600 rounded-lg hover:bg-blue-100">Edit</button>
                </div>
              </div>
            </div>
          ))}
          <button className="w-full py-3 border-2 border-dashed border-slate-200 text-slate-500 rounded-2xl text-base hover:border-purple-300 hover:text-purple-600">+ Add New Banner</button>
        </div>
      )}

      {/* FAQs */}
      {tab === 'faqs' && (
        <div className="space-y-4">
          {faqs.map((f, i) => (
            <div key={f.id} className="bg-white rounded-2xl border border-slate-100 p-5">
              <div className="flex items-start justify-between gap-4">
                <div className="flex-1">
                  <p className="font-semibold text-slate-800 mb-2">Q: {f.q}</p>
                  <p className="text-base text-slate-500">A: {f.a}</p>
                </div>
                <div className="flex gap-2 flex-shrink-0">
                  <button className="text-base px-3 py-1.5 bg-blue-50 text-blue-600 rounded-lg hover:bg-blue-100">Edit</button>
                  <button onClick={() => setFaqs(prev => prev.filter(x => x.id !== f.id))} className="text-base px-3 py-1.5 bg-red-50 text-red-500 rounded-lg hover:bg-red-100">Remove</button>
                </div>
              </div>
            </div>
          ))}
          <button className="w-full py-3 border-2 border-dashed border-slate-200 text-slate-500 rounded-2xl text-base hover:border-purple-300 hover:text-purple-600">+ Add New FAQ</button>
          <button onClick={handleSave} className="bg-purple-600 text-white px-6 py-2.5 rounded-xl text-base font-medium hover:bg-purple-700">Save FAQ Order</button>
        </div>
      )}

      {/* Notification templates */}
      {tab === 'templates' && (
        <div className="space-y-4">
          {initialTemplates.map(t => (
            <div key={t.id} className="bg-white rounded-2xl border border-slate-100 p-5">
              <div className="flex items-start justify-between gap-4">
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-1">
                    <p className="font-semibold text-slate-800">{t.event}</p>
                    <span className="text-base bg-blue-50 text-blue-600 px-2 py-0.5 rounded-full">{t.channel}</span>
                  </div>
                  <p className="text-base text-slate-500 font-mono bg-slate-50 px-3 py-2 rounded-lg mt-2">{t.message}</p>
                </div>
                <button className="text-base px-3 py-1.5 bg-blue-50 text-blue-600 rounded-lg hover:bg-blue-100 flex-shrink-0">Edit</button>
              </div>
            </div>
          ))}
          <p className="text-base text-slate-400">Variables: {'{type}'}, {'{doctor}'}, {'{date}'}, {'{id}'} are replaced automatically.</p>
        </div>
      )}
    </div>
  );
}


