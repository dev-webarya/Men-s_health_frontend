import React, { useState, useMemo } from 'react';
import { DOCTORS, SPECIALTIES, SORT_OPTIONS, colorMap } from '../../utils/constants/mockDoctors';

/* ── Stars component ───────────────────── */
function Stars({ rating }) {
  return (
    <span className="flex items-center gap-0.5">
      {[1,2,3,4,5].map(i => (
        <svg key={i} className={`w-3.5 h-3.5 ${i <= Math.round(rating) ? 'text-amber-400' : 'text-slate-200'}`} fill="currentColor" viewBox="0 0 24 24">
          <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
        </svg>
      ))}
    </span>
  );
}

/* ── Doctor Profile drawer ─────────────── */
function DoctorDrawer({ doc, mode, onClose, onSelect }) {
  const c = colorMap[doc.color];
  const price = doc.price[mode];
  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-4 bg-black/50 backdrop-blur-sm" onClick={onClose}>
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto" onClick={e => e.stopPropagation()}>
        {/* Header */}
        <div className="flex items-start gap-4 p-6 border-b border-slate-100">
          {doc.photo
            ? <img src={doc.photo} alt={doc.name} className="w-16 h-16 rounded-2xl object-cover flex-shrink-0" />
            : <div className={`w-16 h-16 rounded-2xl flex items-center justify-center text-xl font-extrabold flex-shrink-0 ${c.bg} ${c.text}`}>{doc.initials}</div>
          }
          <div className="flex-1 min-w-0">
            <h2 className="font-extrabold text-slate-800 text-base">{doc.name}</h2>
            <p className="text-slate-500 text-base">{doc.qualification}</p>
            <p className="text-slate-400 text-base mt-0.5">{doc.specialty}</p>
          </div>
          <button onClick={onClose} className="p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-xl flex-shrink-0">
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
          </button>
        </div>
        {/* Stats */}
        <div className="grid grid-cols-3 gap-0 border-b border-slate-100">
          {[
            ['Experience', `${doc.experience} yrs`],
            ['Rating', `${doc.rating} ★`],
            ['Patients', `${(doc.consultedPatients/1000).toFixed(1)}K+`],
          ].map(([l,v]) => (
            <div key={l} className="text-center py-4 border-r last:border-0 border-slate-100">
              <p className="font-extrabold text-slate-800">{v}</p>
              <p className="text-slate-400 text-base mt-0.5">{l}</p>
            </div>
          ))}
        </div>
        {/* Body */}
        <div className="p-6 space-y-4">
          <div>
            <p className="text-base font-semibold text-slate-700 mb-2">About</p>
            <p className="text-base text-slate-500 leading-relaxed">{doc.about}</p>
          </div>
          <div>
            <p className="text-base font-semibold text-slate-700 mb-2">Specializations</p>
            <div className="flex flex-wrap gap-2">
              {doc.tags.map(t => <span key={t} className={`text-base px-3 py-1 rounded-full border font-medium ${c.bg} ${c.text}`}>{t}</span>)}
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3 text-base">
            <div className="bg-slate-50 rounded-xl p-3">
              <p className="text-slate-400 text-base">Location</p>
              <p className="font-semibold text-slate-700 mt-0.5">{doc.location}</p>
            </div>
            <div className="bg-slate-50 rounded-xl p-3">
              <p className="text-slate-400 text-base">Clinic Timings</p>
              <p className="font-semibold text-slate-700 mt-0.5">{doc.timings}</p>
            </div>
            <div className="bg-slate-50 rounded-xl p-3">
              <p className="text-slate-400 text-base">Languages</p>
              <p className="font-semibold text-slate-700 mt-0.5">{doc.languages.join(', ')}</p>
            </div>
            <div className="bg-slate-50 rounded-xl p-3">
              <p className="text-slate-400 text-base">Wait Time</p>
              <p className="font-semibold text-slate-700 mt-0.5">{doc.waitTime}</p>
            </div>
          </div>
          <div className="bg-blue-50 border border-blue-100 rounded-xl p-4 flex items-center justify-between">
            <div>
              <p className="text-base text-blue-500 font-medium">Consultation Fee</p>
              <p className="text-xl font-extrabold text-slate-800 mt-0.5">₹{price}</p>
            </div>
            <button onClick={() => onSelect(doc)} className={`text-white font-bold px-6 py-2.5 rounded-xl text-base transition-colors ${c.btn}`}>
              Select Doctor →
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ── Main DoctorSelect component ───────── */
export default function DoctorSelect({ mode, modeLabel, modeColor = 'blue', onSelect }) {
  const [search, setSearch] = useState('');
  const [specialty, setSpecialty] = useState('All Specialties');
  const [sort, setSort] = useState('recommended');
  const [availOnly, setAvailOnly] = useState(false);
  const [drawerDoc, setDrawerDoc] = useState(null);

  const filtered = useMemo(() => {
    let list = [...DOCTORS];
    if (search.trim()) {
      const q = search.toLowerCase();
      list = list.filter(d => d.name.toLowerCase().includes(q) || d.specialty.toLowerCase().includes(q) || d.tags.some(t => t.toLowerCase().includes(q)));
    }
    if (specialty !== 'All Specialties') list = list.filter(d => d.specialtyShort === specialty || d.specialty.includes(specialty));
    if (availOnly) list = list.filter(d => d.available);
    if (sort === 'rating_desc') list.sort((a,b) => b.rating - a.rating);
    else if (sort === 'price_asc') list.sort((a,b) => a.price[mode] - b.price[mode]);
    else if (sort === 'price_desc') list.sort((a,b) => b.price[mode] - a.price[mode]);
    else if (sort === 'experience_desc') list.sort((a,b) => b.experience - a.experience);
    else if (sort === 'consultations_desc') list.sort((a,b) => b.consultedPatients - a.consultedPatients);
    return list;
  }, [search, specialty, sort, availOnly, mode]);

  const modeColorMap = { blue:'blue', emerald:'emerald', orange:'orange', purple:'purple' };

  return (
    <div>
      {/* Filter bar */}
      <div className="bg-white border border-slate-200 rounded-2xl p-4 mb-5 shadow-sm">
        <div className="flex flex-col sm:flex-row gap-3">
          {/* Search */}
          <div className="relative flex-1">
            <svg className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" /></svg>
            <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search by name, condition..." className="w-full border border-slate-200 rounded-xl pl-9 pr-4 py-2.5 text-base focus:outline-none focus:ring-2 focus:ring-blue-200" />
          </div>
          <select value={specialty} onChange={e => setSpecialty(e.target.value)} className="border border-slate-200 rounded-xl px-3 py-2.5 text-base focus:outline-none focus:ring-2 focus:ring-blue-200 text-slate-700 bg-white min-w-[160px]">
            {SPECIALTIES.map(s => <option key={s}>{s}</option>)}
          </select>
          <select value={sort} onChange={e => setSort(e.target.value)} className="border border-slate-200 rounded-xl px-3 py-2.5 text-base focus:outline-none focus:ring-2 focus:ring-blue-200 text-slate-700 bg-white min-w-[170px]">
            {SORT_OPTIONS.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
          </select>
        </div>
        <div className="flex items-center justify-between mt-3">
          <label className="flex items-center gap-2 cursor-pointer select-none">
            <button type="button" onClick={() => setAvailOnly(a => !a)} className={`relative w-10 h-5 rounded-full transition-colors ${availOnly ? 'bg-emerald-500' : 'bg-slate-300'}`}>
              <span className={`absolute top-0.5 left-0.5 w-4 h-4 bg-white rounded-full shadow transition-transform ${availOnly ? 'translate-x-5' : 'translate-x-0'}`} />
            </button>
            <span className="text-base text-slate-600 font-medium">Available Now Only</span>
          </label>
          <p className="text-base text-slate-400">{filtered.length} doctor{filtered.length !== 1 ? 's' : ''} found</p>
        </div>
      </div>

      {/* Cards */}
      {filtered.length === 0 ? (
        <div className="text-center py-16 text-slate-400">
          <svg className="w-10 h-10 mx-auto mb-3 opacity-40" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9.172 16.172a4 4 0 015.656 0M9 10h.01M15 10h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
          <p className="text-base">No doctors found matching your criteria.</p>
          <button onClick={() => { setSearch(''); setSpecialty('All Specialties'); setAvailOnly(false); }} className="text-blue-500 text-base mt-2 hover:underline">Clear filters</button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {filtered.map(doc => {
            const c = colorMap[doc.color];
            return (
              <div key={doc.id} className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-sm hover:shadow-xl hover:-translate-y-1 transition-all duration-200 flex flex-col">
                {/* Photo */}
                <div className="relative aspect-[4/3] overflow-hidden bg-slate-100">
                  {doc.photo
                    ? <img src={doc.photo} alt={doc.name} className="w-full h-full object-cover" />
                    : <div className="w-full h-full flex items-center justify-center text-3xl font-extrabold bg-slate-100 text-slate-400">{doc.initials}</div>
                  }
                  <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/10 to-transparent" />
                  {/* Available badge */}
                  <div className={`absolute top-2.5 right-2.5 flex items-center gap-1 text-base font-semibold px-2.5 py-1 rounded-full shadow-sm ${doc.available ? 'bg-white/90 text-slate-700' : 'bg-black/50 text-slate-300'}`}>
                    <span className={`w-1.5 h-1.5 rounded-full ${doc.available ? 'bg-slate-500' : 'bg-slate-500'}`} />
                    {doc.available ? 'Available' : 'Offline'}
                  </div>
                  {/* Rating overlay */}
                  <div className="absolute bottom-2.5 left-3 flex items-center gap-1">
                    <svg className="w-3.5 h-3.5 text-amber-400" fill="currentColor" viewBox="0 0 24 24"><path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" /></svg>
                    <span className="text-white text-base font-bold">{doc.rating}</span>
                    <span className="text-white/60 text-base">({doc.reviews.toLocaleString()})</span>
                  </div>
                </div>
                {/* Card body */}
                <div className="p-4 flex flex-col flex-1">
                  <h3 className="font-extrabold text-slate-800 text-base leading-tight">{doc.name}</h3>
                  <p className="text-base text-slate-500 mt-1">{doc.specialty}</p>
                  <div className="flex items-center gap-2 mt-2 text-base text-slate-500">
                    <span>{doc.experience} yrs exp</span>
                    <span>·</span>
                    <span>{(doc.consultedPatients/1000).toFixed(1)}K patients</span>
                  </div>
                  {/* Tags */}
                  <div className="flex flex-wrap gap-1.5 mt-3">
                    {doc.tags.slice(0,2).map(t => <span key={t} className="text-base px-2.5 py-1 rounded-full border border-slate-200 bg-slate-50 text-slate-500 font-medium">{t}</span>)}
                  </div>
                  {/* Location */}
                  <p className="text-base text-slate-400 mt-2 flex items-center gap-1">
                    <svg className="w-3.5 h-3.5 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" /></svg>
                    {doc.location}
                  </p>
                  {/* Price + buttons */}
                  <div className="flex items-center justify-between mt-auto pt-3 border-t border-slate-100">
                    <div>
                      <p className="font-extrabold text-slate-800 text-base">₹{doc.price[mode]}</p>
                      <p className="text-slate-400 text-base">per session</p>
                    </div>
                    <div className="flex gap-1.5">
                      <button onClick={() => setDrawerDoc(doc)} className="border border-slate-200 text-slate-500 text-base font-medium px-3 py-2 rounded-xl hover:bg-slate-50 transition-colors">Profile</button>
                      <button onClick={() => onSelect(doc)} className="bg-[#00b8a7] hover:bg-[#009e8f] text-white text-base font-bold px-3.5 py-2 rounded-xl transition-colors">{modeLabel} →</button>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {drawerDoc && <DoctorDrawer doc={drawerDoc} mode={mode} onClose={() => setDrawerDoc(null)} onSelect={(d) => { setDrawerDoc(null); onSelect(d); }} />}
    </div>
  );
}


