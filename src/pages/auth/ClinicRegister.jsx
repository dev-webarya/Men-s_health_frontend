import React, { useState } from 'react';
import MainLayout from '../../components/layout/MainLayout';
import { useNavigate } from 'react-router-dom';

const SPECIALTIES = [
  "General Practice", "Urology", "Andrology", "Sexual Health", "Dermatology",
  "Psychiatry / Mental Health", "Endocrinology", "Other",
];

export default function ClinicRegister() {
  const navigate = useNavigate();
  const [step, setStep] = useState(1);
  const [form, setForm] = useState({
    clinicName: '', ownerName: '', email: '', phone: '', city: '',
    address: '', pincode: '', specialties: [], regNumber: '',
    description: '', website: '', agreed: false,
  });
  const [submitted, setSubmitted] = useState(false);

  const set = (key, val) => setForm(f => ({ ...f, [key]: val }));
  const toggleSpec = (s) => set('specialties', form.specialties.includes(s) ? form.specialties.filter(x => x !== s) : [...form.specialties, s]);

  const handleSubmit = (e) => {
    e.preventDefault();
    setSubmitted(true);
  };

  if (submitted) {
    return (
      <MainLayout>
        <div className="min-h-[60vh] flex items-center justify-center px-4">
          <div className="bg-white border border-slate-200 rounded-2xl shadow-sm p-10 max-w-md w-full text-center">
            <div className="w-16 h-16 bg-emerald-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <svg className="w-8 h-8 text-emerald-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
              </svg>
            </div>
            <h2 className="text-xl font-extrabold text-slate-800 mb-2">Application Submitted</h2>
            <p className="text-slate-500 text-base mb-6">Thank you, <span className="font-semibold text-slate-700">{form.clinicName}</span>. Our team will review your application and contact you at <span className="text-[#00897b] font-medium">{form.email}</span> within 3–5 business days.</p>
            <button onClick={() => navigate('/')} className="bg-[#00b8a7] hover:bg-[#00897b] text-white font-bold px-6 py-3 rounded-xl text-base transition-colors">
              Back to Home
            </button>
          </div>
        </div>
      </MainLayout>
    );
  }

  return (
    <MainLayout>
      <div className="max-w-2xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="text-center mb-10">
          <p className="text-[#00b8a7] text-base font-bold uppercase tracking-widest mb-3">Join the Platform</p>
          <h1 className="text-2xl font-extrabold text-slate-800 mb-2">Clinic / Hospital Registration</h1>
          <p className="text-slate-500 text-base max-w-md mx-auto">Register your clinic to receive verified patient appointments through MensHealth.Care. Applications are reviewed by our admin team.</p>
        </div>

        {/* Progress */}
        <div className="flex items-center gap-2 mb-8">
          {[1, 2, 3].map((s) => (
            <React.Fragment key={s}>
              <div className={`w-8 h-8 rounded-full flex items-center justify-center text-base font-bold transition-colors ${step >= s ? 'bg-[#00b8a7] text-white' : 'bg-slate-100 text-slate-400'}`}>{s}</div>
              {s < 3 && <div className={`flex-1 h-0.5 transition-colors ${step > s ? 'bg-[#00b8a7]' : 'bg-slate-200'}`} />}
            </React.Fragment>
          ))}
        </div>

        <form onSubmit={handleSubmit} className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm space-y-5">
          {step === 1 && (
            <>
              <h2 className="font-bold text-slate-800 text-base">Clinic Information</h2>
              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-base font-medium text-slate-700 mb-1">Clinic / Hospital Name *</label>
                  <input required value={form.clinicName} onChange={e => set('clinicName', e.target.value)} className="w-full border border-slate-200 rounded-xl px-4 py-2.5 text-base focus:outline-none focus:ring-2 focus:ring-[#00b8a7]/30" placeholder="e.g. Men's Wellness Clinic" />
                </div>
                <div>
                  <label className="block text-base font-medium text-slate-700 mb-1">Owner / Contact Name *</label>
                  <input required value={form.ownerName} onChange={e => set('ownerName', e.target.value)} className="w-full border border-slate-200 rounded-xl px-4 py-2.5 text-base focus:outline-none focus:ring-2 focus:ring-[#00b8a7]/30" placeholder="Full name" />
                </div>
                <div>
                  <label className="block text-base font-medium text-slate-700 mb-1">Email *</label>
                  <input required type="email" value={form.email} onChange={e => set('email', e.target.value)} className="w-full border border-slate-200 rounded-xl px-4 py-2.5 text-base focus:outline-none focus:ring-2 focus:ring-[#00b8a7]/30" placeholder="clinic@email.com" />
                </div>
                <div>
                  <label className="block text-base font-medium text-slate-700 mb-1">Phone *</label>
                  <input required type="tel" value={form.phone} onChange={e => set('phone', e.target.value)} className="w-full border border-slate-200 rounded-xl px-4 py-2.5 text-base focus:outline-none focus:ring-2 focus:ring-[#00b8a7]/30" placeholder="+91 XXXXX XXXXX" />
                </div>
              </div>
              <div className="grid sm:grid-cols-3 gap-4">
                <div className="sm:col-span-2">
                  <label className="block text-base font-medium text-slate-700 mb-1">Full Address *</label>
                  <input required value={form.address} onChange={e => set('address', e.target.value)} className="w-full border border-slate-200 rounded-xl px-4 py-2.5 text-base focus:outline-none focus:ring-2 focus:ring-[#00b8a7]/30" placeholder="Street, Area" />
                </div>
                <div>
                  <label className="block text-base font-medium text-slate-700 mb-1">Pincode *</label>
                  <input required value={form.pincode} onChange={e => set('pincode', e.target.value)} className="w-full border border-slate-200 rounded-xl px-4 py-2.5 text-base focus:outline-none focus:ring-2 focus:ring-[#00b8a7]/30" placeholder="XXXXXX" />
                </div>
              </div>
              <div>
                <label className="block text-base font-medium text-slate-700 mb-1">City *</label>
                <input required value={form.city} onChange={e => set('city', e.target.value)} className="w-full border border-slate-200 rounded-xl px-4 py-2.5 text-base focus:outline-none focus:ring-2 focus:ring-[#00b8a7]/30" placeholder="City name" />
              </div>
              <button type="button" onClick={() => setStep(2)} className="w-full bg-[#00b8a7] hover:bg-[#00897b] text-white font-bold py-3 rounded-xl text-base transition-colors">
                Next: Specialties
              </button>
            </>
          )}

          {step === 2 && (
            <>
              <h2 className="font-bold text-slate-800 text-base">Specialties & Services</h2>
              <div>
                <label className="block text-base font-medium text-slate-700 mb-2">Select all that apply *</label>
                <div className="flex flex-wrap gap-2">
                  {SPECIALTIES.map(s => (
                    <button type="button" key={s} onClick={() => toggleSpec(s)} className={`text-base px-3 py-1.5 rounded-full border font-medium transition-all ${form.specialties.includes(s) ? 'bg-[#00b8a7] border-[#00b8a7] text-white' : 'border-slate-200 text-slate-600 hover:border-[#00b8a7]'}`}>{s}</button>
                  ))}
                </div>
              </div>
              <div>
                <label className="block text-base font-medium text-slate-700 mb-1">Registration Number (if applicable)</label>
                <input value={form.regNumber} onChange={e => set('regNumber', e.target.value)} className="w-full border border-slate-200 rounded-xl px-4 py-2.5 text-base focus:outline-none focus:ring-2 focus:ring-[#00b8a7]/30" placeholder="State council / NABH / other" />
              </div>
              <div>
                <label className="block text-base font-medium text-slate-700 mb-1">Website (optional)</label>
                <input type="url" value={form.website} onChange={e => set('website', e.target.value)} className="w-full border border-slate-200 rounded-xl px-4 py-2.5 text-base focus:outline-none focus:ring-2 focus:ring-[#00b8a7]/30" placeholder="https://yourclinic.com" />
              </div>
              <div>
                <label className="block text-base font-medium text-slate-700 mb-1">Brief Description</label>
                <textarea rows={3} value={form.description} onChange={e => set('description', e.target.value)} className="w-full border border-slate-200 rounded-xl px-4 py-2.5 text-base focus:outline-none focus:ring-2 focus:ring-[#00b8a7]/30 resize-none" placeholder="Tell patients about your clinic..." />
              </div>
              <div className="flex gap-3">
                <button type="button" onClick={() => setStep(1)} className="flex-1 border border-slate-200 text-slate-600 font-semibold py-3 rounded-xl text-base hover:bg-slate-50 transition-colors">Back</button>
                <button type="button" onClick={() => setStep(3)} className="flex-1 bg-[#00b8a7] hover:bg-[#00897b] text-white font-bold py-3 rounded-xl text-base transition-colors">Next: Review</button>
              </div>
            </>
          )}

          {step === 3 && (
            <>
              <h2 className="font-bold text-slate-800 text-base">Review & Submit</h2>
              <div className="bg-slate-50 rounded-xl p-4 space-y-2 text-base">
                <div className="flex justify-between"><span className="text-slate-400">Clinic</span><span className="font-semibold text-slate-700">{form.clinicName}</span></div>
                <div className="flex justify-between"><span className="text-slate-400">Contact</span><span className="font-semibold text-slate-700">{form.ownerName}</span></div>
                <div className="flex justify-between"><span className="text-slate-400">Email</span><span className="font-semibold text-slate-700">{form.email}</span></div>
                <div className="flex justify-between"><span className="text-slate-400">City</span><span className="font-semibold text-slate-700">{form.city}</span></div>
                <div className="flex justify-between"><span className="text-slate-400">Specialties</span><span className="font-semibold text-slate-700 text-right max-w-[55%]">{form.specialties.join(', ') || '—'}</span></div>
              </div>
              <label className="flex items-start gap-3 cursor-pointer">
                <input type="checkbox" required checked={form.agreed} onChange={e => set('agreed', e.target.checked)} className="mt-1" />
                <span className="text-base text-slate-500">I confirm that all information provided is accurate and that I agree to the <a href="/terms" className="text-[#00b8a7] hover:underline">Terms & Conditions</a> and <a href="/privacy-policy" className="text-[#00b8a7] hover:underline">Privacy Policy</a>.</span>
              </label>
              <div className="flex gap-3">
                <button type="button" onClick={() => setStep(2)} className="flex-1 border border-slate-200 text-slate-600 font-semibold py-3 rounded-xl text-base hover:bg-slate-50 transition-colors">Back</button>
                <button type="submit" className="flex-1 bg-[#00b8a7] hover:bg-[#00897b] text-white font-bold py-3 rounded-xl text-base transition-colors">Submit Application</button>
              </div>
            </>
          )}
        </form>
      </div>
    </MainLayout>
  );
}


