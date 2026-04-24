import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';

const types = [
  { id:'message', path:'/message', label:'Message', tag:'Async', tagColor:'bg-blue-50 text-blue-600', color:'blue',
    icon:<svg className="w-8 h-8" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" /></svg>,
    desc:'Write your concern. Doctor responds within a few hours.', features:['Doctor replies within 2–4 hrs','Written record of advice','No scheduling needed'] },
  { id:'chat', path:'/chat', label:'Live Chat', tag:'Real-time', tagColor:'bg-emerald-50 text-emerald-600', color:'emerald',
    icon:<svg className="w-8 h-8" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" /></svg>,
    desc:'Instant back-and-forth with a doctor in real time.', features:['Live session, no wait','Instant follow-up questions','Fully anonymous option'] },
  { id:'audio', path:'/audio', label:'Audio Call', tag:'Voice only', tagColor:'bg-orange-50 text-orange-600', color:'orange',
    icon:<svg className="w-8 h-8" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" /></svg>,
    desc:'Speak directly with a specialist. No video required.', features:['Secure encrypted call','No camera needed','Voice-masked option'] },
  { id:'video', path:'/video', label:'Video Call', tag:'Camera optional', tagColor:'bg-purple-50 text-purple-600', color:'purple',
    icon:<svg className="w-8 h-8" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M15 10l4.553-2.069A1 1 0 0121 8.82v6.36a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" /></svg>,
    desc:'Face-to-face consultation. Hide your camera anytime.', features:['HD video session','Camera is optional','Background blur available'] },
];

const ring = { blue:'ring-blue-500 bg-blue-50', emerald:'ring-emerald-500 bg-emerald-50', orange:'ring-orange-500 bg-orange-50', purple:'ring-purple-500 bg-purple-50', red:'ring-red-500 bg-red-50' };
const iconFg = { blue:'text-blue-600', emerald:'text-emerald-600', orange:'text-orange-500', purple:'text-purple-600', red:'text-red-500' };
const btnCls = { blue:'bg-blue-600 hover:bg-blue-700', emerald:'bg-emerald-600 hover:bg-emerald-700', orange:'bg-orange-500 hover:bg-orange-600', purple:'bg-purple-600 hover:bg-purple-700', red:'bg-red-500 hover:bg-red-600' };
const chkCls = { blue:'text-blue-600', emerald:'text-emerald-600', orange:'text-orange-500', purple:'text-purple-600', red:'text-red-500' };

export default function Selection() {
  const navigate = useNavigate();
  const [selected, setSelected] = useState('message');
  const active = types.find(t => t.id === selected);

  const handleNext = () => {
    navigate(`${active.path}?step=hero`);
  };

  return (
    <div className="min-h-screen bg-white">
      {/* Header Section */}
      <section className="relative py-10 bg-gradient-to-b from-slate-50 to-white px-4 sm:px-6 lg:px-8 border-b border-slate-100">
        <div className="max-w-7xl mx-auto text-center ">
          <p className="text-[#00b8a7] text-base font-bold uppercase tracking-widest mb-3">Choose Your Mode</p>
          <h1 className="text-3xl sm:text-4xl font-extrabold text-slate-800 mb-3">Select Your Consultation Type</h1>
          <p className="text-slate-600 text-base max-w-2xl mx-auto">Every mode is private, secure and available around the clock. Pick whatever feels right for you.</p>
        </div>
      </section>

      <div className="max-w-7xl mx-auto py-8 px-4 sm:px-6 lg:px-8">
        {/* Type cards */}
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 mb-12">
          {types.map(t => (
            <button key={t.id} onClick={() => setSelected(t.id)} className={`text-left rounded-2xl border-2 p-5 transition-all bg-white shadow-sm hover:shadow-lg ${selected === t.id ? `ring-2 ring-[#00b8a7] border-[#00b8a7]/30` : 'border-slate-100 hover:border-[#00b8a7]/50'}`}>
              <div className={`w-12 h-12 rounded-xl flex items-center justify-center mb-4 ${selected===t.id ? 'bg-[#00b8a7]/10 text-[#00b8a7]' : 'bg-slate-100 text-slate-500'}`}>
                {t.icon}
              </div>
              <p className="font-bold text-slate-800 text-base mb-2">{t.label}</p>
              <span className={`text-sm px-2.5 py-1 rounded-full font-medium inline-block mb-3 ${t.tagColor}`}>{t.tag}</span>
              <p className="text-sm text-slate-600 leading-relaxed">{t.desc}</p>
            </button>
          ))}
        </div>

        {/* Selected Type Info & Next Button */}
        <div className="bg-white border border-slate-100 rounded-3xl p-8 shadow-sm">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6 mb-8">
            <div className="flex-1">
              <h2 className="text-2xl font-bold text-slate-800 mb-2">You selected: <span className="text-[#00b8a7]">{active.label}</span></h2>
              <p className="text-slate-600 text-base">{active.desc}</p>
            </div>
          </div>
         
          {/* Action Buttons */}
          <div className="flex flex-col sm:flex-row gap-4">
            <button onClick={handleNext} className="flex-1 text-white font-bold py-3 px-6 rounded-xl transition-all text-base bg-[#00b8a7] hover:bg-[#00897b] shadow-md hover:shadow-lg">
              Next Step →
            </button>
            <button onClick={() => {
              const otherType = types.find(t => t.id !== selected);
              if (otherType) setSelected(otherType.id);
            }} className="sm:flex-1 px-6 py-3 border-2 border-[#00b8a7]/20 text-[#00b8a7] font-semibold rounded-xl hover:bg-[#00b8a7]/5 transition-colors text-base">
              View Others
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}