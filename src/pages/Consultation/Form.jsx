import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
const MASK_ID = 'User' + Math.floor(1000 + Math.random() * 9000);
export default function ConsultationForm() {
  const navigate = useNavigate();
  const [anon, setAnon] = useState(false);
  const [sent, setSent] = useState(false);
  const [form, setForm] = useState({ age:'', gender:'male', phone:'', otp:'', email:'', problem:'' });
  const [otpSent, setOtpSent] = useState(false);
  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));
  if (sent) return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center px-4">
      <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-10 max-w-md w-full text-center">
        <div className="w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center mx-auto mb-4">
          <svg className="w-8 h-8 text-blue-600" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" /></svg>
        </div>
        <h2 className="text-base font-extrabold text-slate-800 mb-2">Request Submitted</h2>
        <p className="text-slate-500 text-base mb-6">Your consultation details have been sent. Proceed to choose a consultation type.</p>
        <button onClick={() => navigate('/consultation/selection')} className="w-full bg-blue-600 text-white font-bold py-3 rounded-xl hover:bg-blue-700 transition-colors">
          Choose Consultation Type →
        </button>
        <button onClick={() => navigate('/')} className="w-full mt-3 text-slate-500 text-base hover:underline">Back to Home</button>
      </div>
    </div>
  );
  return (
    <div className="min-h-screen bg-slate-50 py-12 px-4">
      <div className="max-w-xl mx-auto">
        <div className="text-center mb-8">
          <p className="text-blue-600 text-base font-bold uppercase tracking-widest mb-2">Step 2 of 3</p>
          <h1 className="text-2xl font-extrabold text-slate-800 mb-3">Tell Us Your Concern</h1>
          <p className="text-slate-500 text-base">All information is encrypted and kept strictly confidential.</p>
        </div>
        {/* Anonymous toggle */}
        <div className={`rounded-2xl border-2 p-4 mb-6 transition-all ${anon ? 'border-emerald-400 bg-emerald-50' : 'border-slate-200 bg-white'}`}>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className={`w-9 h-9 rounded-xl flex items-center justify-center ${anon ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-100 text-slate-500'}`}>
                <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24"><path d="M12 1L3 5v6c0 5.55 3.84 10.74 9 12 5.16-1.26 9-6.45 9-12V5l-9-4z" /></svg>
              </div>
              <div>
                <p className={`font-semibold text-base ${anon ? 'text-emerald-800' : 'text-slate-700'}`}>Anonymous Mode</p>
                <p className="text-base text-slate-500">Doctor sees pseudonym instead of your name</p>
              </div>
            </div>
            <button type="button" onClick={() => setAnon(a => !a)} className={`relative w-12 h-6 rounded-full transition-colors ${anon ? 'bg-emerald-500' : 'bg-slate-300'}`}>
              <span className={`absolute top-0.5 left-0.5 w-5 h-5 bg-white rounded-full shadow transition-transform ${anon ? 'translate-x-6' : 'translate-x-0'}`} />
            </button>
          </div>
          {anon && (
            <div className="mt-3 flex items-center justify-between bg-white border border-emerald-200 rounded-xl px-4 py-2">
              <span className="text-slate-400 text-base">Your identity</span>
              <span className="font-mono text-emerald-700 font-bold text-base">{MASK_ID}</span>
            </div>
          )}
        </div>
        <form onSubmit={e => { e.preventDefault(); setSent(true); }} className="space-y-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-base font-medium text-slate-700 mb-1.5">Age</label>
                <input required type="number" min={10} max={100} value={form.age} onChange={e => set('age', e.target.value)}
                  placeholder="e.g. 32" className="w-full border border-slate-200 rounded-xl px-4 py-2.5 text-base focus:outline-none focus:ring-2 focus:ring-blue-200" />
              </div>
              <div>
                <label className="block text-base font-medium text-slate-700 mb-1.5">Gender</label>
                <select value={form.gender} onChange={e => set('gender', e.target.value)} className="w-full border border-slate-200 rounded-xl px-4 py-2.5 text-base focus:outline-none focus:ring-2 focus:ring-blue-200 text-slate-700">
                  <option value="male">Male</option>
                  <option value="female">Female</option>
                  <option value="other">Other</option>
                  <option value="prefer_not">Prefer not to say</option>
                </select>
              </div>
            </div>
            <div>
              <label className="block text-base font-medium text-slate-700 mb-1.5">Mobile Number</label>
              <div className="flex gap-2">
                <div className="flex items-center border border-slate-200 rounded-xl px-3 bg-slate-50 text-base text-slate-500 whitespace-nowrap">+91</div>
                <input required type="tel" pattern="[6-9][0-9]{9}" maxLength={10} value={form.phone} onChange={e => set('phone', e.target.value)}
                  placeholder="10-digit mobile" className="flex-1 border border-slate-200 rounded-xl px-4 py-2.5 text-base focus:outline-none focus:ring-2 focus:ring-blue-200" />
                <button type="button" onClick={() => { if (form.phone.length === 10) setOtpSent(true); }}
                  className={`px-4 py-2.5 rounded-xl text-base font-semibold transition-colors whitespace-nowrap ${otpSent ? 'bg-emerald-50 text-emerald-600 border border-emerald-200' : 'bg-blue-600 text-white hover:bg-blue-700'}`}>
                  {otpSent ? '✓ Sent' : 'Send OTP'}
                </button>
              </div>
            </div>

            {otpSent && (
              <div>
                <label className="block text-base font-medium text-slate-700 mb-1.5">Enter OTP</label>
                <input required type="tel" pattern="[0-9]{6}" maxLength={6} value={form.otp} onChange={e => set('otp', e.target.value)}
                  placeholder="6-digit OTP" className="w-full border border-slate-200 rounded-xl px-4 py-2.5 text-base focus:outline-none focus:ring-2 focus:ring-blue-200" />
              </div>
            )}
            {!anon && (
              <div>
                <label className="block text-base font-medium text-slate-700 mb-1.5">Email <span className="text-slate-400 text-base">(optional)</span></label>
                <input type="email" value={form.email} onChange={e => set('email', e.target.value)}
                  placeholder="you@email.com" className="w-full border border-slate-200 rounded-xl px-4 py-2.5 text-base focus:outline-none focus:ring-2 focus:ring-blue-200" />
              </div>
            )}
            <div>
              <label className="block text-base font-medium text-slate-700 mb-1.5">Describe Your Concern</label>
              <textarea required rows={4} maxLength={1000} value={form.problem} onChange={e => set('problem', e.target.value)}
                placeholder="Briefly describe your health concern. Be as specific as you're comfortable with..."
                className="w-full border border-slate-200 rounded-xl px-4 py-3 text-base focus:outline-none focus:ring-2 focus:ring-blue-200 resize-none" />
              <p className="text-base text-slate-400 mt-1 text-right">{form.problem.length}/1000</p>
            </div>
          </div>
          <div className="flex items-center gap-2 bg-slate-100 rounded-xl p-3">
            <svg className="w-4 h-4 text-slate-400 flex-shrink-0" fill="currentColor" viewBox="0 0 24 24"><path d="M12 1L3 5v6c0 5.55 3.84 10.74 9 12 5.16-1.26 9-6.45 9-12V5l-9-4z" /></svg>
            <p className="text-base text-slate-500">Your data is encrypted and never sold to third parties.</p>
          </div>
          <button type="submit" className="w-full bg-blue-600 text-white font-bold py-3.5 rounded-xl hover:bg-blue-700 transition-colors shadow-lg shadow-blue-200">
            Proceed to Consultation →
          </button>
        </form>
      </div>
    </div>
  );
}

