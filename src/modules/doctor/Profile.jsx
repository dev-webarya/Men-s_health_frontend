import React, { useEffect, useState } from 'react';
import { Lock, Eye, EyeOff, Star } from 'lucide-react';
import VerificationBadge from '../../components/privacy/VerificationBadge';
import { useAuth } from '../../context/AuthContext';
import { useConsultationRatings } from '../../context/ConsultationRatingContext';
import { doctorApi, uploadApi } from '../../apis/backendEndpoints';

const LANGUAGES = ['Hindi', 'English', 'Marathi', 'Tamil', 'Bengali', 'Gujarati'];
const MODES = ['Video', 'Audio', 'Chat', 'Message'];
const API_BASE_URL = (
  import.meta.env.VITE_API_URL ||
  import.meta.env.VITE_BACKEND_BASE_URL ||
  'http://127.0.0.1:8000'
).replace(/\/api\/v1\/?$/, '').replace(/\/$/, '');

const initialForm = {
  name:               'Dr. Anil Kumar',
  email:              'doctor@example.com',
  phone:              '9876500000',
  specialty:          'Sexual Health & Andrology',
  subspecialty:       'Sexual Medicine & Reproductive Health',
  exp:                '12',
  bio:                "MBBS, MD - Specialist in Men's Sexual and Reproductive Health with 12 years of clinical experience. I provide compassionate, evidence-based care for conditions including erectile dysfunction, premature ejaculation, low testosterone, and general sexual wellness.",
  languages:          ['Hindi', 'English'],
  qualification:      'MBBS, MD (Dermatology & Sexual Medicine)',
  registrationNumber: 'MH-12345-2012',
  city:               'Mumbai',
  state:              'Maharashtra',
  consultationModes:  ['Video', 'Audio', 'Chat', 'Message'],
  fees: { Video: 699, Audio: 499, Chat: 399, Message: 299 },
  verificationStatus: 'verified',
  rating:             4.9,
  totalConsults:      842,
  photo:              null,
  photoPreview:       null,
  degreeCertificate:  null,
  medicalLicense:     null,
  idProof:            null,
};

function normalizeProfile(profile = {}, authUser = {}) {
  const documents = profile.documents || {};
  const photoUrl = resolvePhotoUrl(profile);
  const verificationStatus = normalizeVerificationStatus(profile, authUser);
  return {
    ...initialForm,
    ...profile,
    name: profile.name || initialForm.name,
    email: profile.email || initialForm.email,
    phone: profile.phone || initialForm.phone,
    specialty: profile.specialty || profile.specialization || initialForm.specialty,
    subspecialty: profile.subspecialty || '',
    exp: String(profile.exp || profile.experience_years || profile.experience || initialForm.exp),
    bio: profile.bio || profile.about || '',
    languages: Array.isArray(profile.languages) && profile.languages.length ? profile.languages : initialForm.languages,
    qualification: profile.qualification || profile.degree || '',
    registrationNumber: profile.registrationNumber || profile.registration_number || profile.license_number || '',
    city: profile.city || '',
    state: profile.state || '',
    consultationModes: Array.isArray(profile.consultationModes) && profile.consultationModes.length ? profile.consultationModes : initialForm.consultationModes,
    fees: { ...initialForm.fees, ...(profile.fees || {}) },
    verificationStatus,
    rating: Number(profile.rating || 0),
    totalConsults: Number(profile.totalConsults || profile.total_consults || 0),
    photo: null,
    photoUrl,
    photoPreview: photoUrl,
    degreeCertificate: documents.degree_certificate || documents.degreeCertificate || documents.degree_certificate_url || null,
    medicalLicense: documents.medical_license || documents.medicalLicense || documents.registration_proof || documents.registration_proof_url || null,
    idProof: documents.id_proof || documents.idProof || documents.id_proof_url || null,
  };
}

function resolvePhotoUrl(profile = {}) {
  const raw = profile.photoUrl || profile.photo_url || profile.profilePhoto || profile.profile_photo || profile.profile_image || profile.image || profile.avatar || null;
  if (!raw) return null;
  if (typeof raw === 'object') {
    return raw.url || raw.file_url || raw.secure_url || raw.download_url || null;
  }
  if (typeof raw !== 'string') return null;
  if (/^(https?:|data:|blob:)/i.test(raw)) return raw;
  if (raw.startsWith('/')) return `${API_BASE_URL}${raw}`;
  return raw;
}

function normalizeVerificationStatus(profile = {}, authUser = {}) {
  const status = String(profile.verificationStatus || profile.verification_status || profile.status || '').toLowerCase();
  const authStatus = String(authUser.verification_status || authUser.verificationStatus || '').toLowerCase();
  if (['approved', 'verified', 'active'].includes(status) || profile.verified === true || profile.is_verified === true || profile.isVerified === true) {
    return 'approved';
  }
  if (['approved', 'verified', 'active'].includes(authStatus) || authUser.verified === true || authUser.is_verified === true || authUser.isVerified === true) {
    return 'approved';
  }
  if (status === 'rejected') return 'rejected';
  if (authStatus === 'rejected') return 'rejected';
  return 'pending';
}

function buildProfilePayload(form) {
  return {
    name: form.name,
    email: form.email,
    phone: form.phone,
    specialty: form.specialty,
    subspecialty: form.subspecialty,
    exp: String(form.exp || ''),
    bio: form.bio,
    languages: form.languages,
    qualification: form.qualification,
    registrationNumber: form.registrationNumber,
    city: form.city,
    state: form.state,
    consultationModes: form.consultationModes,
    fees: form.fees,
    photoUrl: form.photoUrl || form.photoPreview || null,
  };
}

function hasPendingDocumentUploads(form) {
  return form.degreeCertificate instanceof File || form.medicalLicense instanceof File || form.idProof instanceof File;
}

function documentName(document) {
  if (!document) return '';
  if (document instanceof File) return document.name;
  if (typeof document === 'string') return document.split('/').pop() || document;
  return document.name || document.filename || document.file_name || document.url?.split('/').pop() || 'Uploaded document';
}

export default function DoctorProfile() {
  const { user, updateUser } = useAuth();
  const { getDoctorRatingSummary } = useConsultationRatings();
  const [editing, setEditing] = useState(false);
  const [form,    setForm]    = useState(initialForm);
  const [originalForm, setOriginalForm] = useState(initialForm);
  const [saved,   setSaved]   = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showPasswordModal, setShowPasswordModal] = useState(false);
  const [passwords, setPasswords] = useState({ current: '', new: '', confirm: '' });
  const [showPasswords, setShowPasswords] = useState({ current: false, new: false, confirm: false });

  const update         = (field, value) => setForm(p => ({ ...p, [field]: value }));
  const toggleLanguage = lang => update('languages', form.languages.includes(lang) ? form.languages.filter(l => l !== lang) : [...form.languages, lang]);
  const toggleMode     = mode => update('consultationModes', form.consultationModes.includes(mode) ? form.consultationModes.filter(m => m !== mode) : [...form.consultationModes, mode]);
  const updateFee      = (mode, val) => update('fees', { ...form.fees, [mode]: Number(val) });
  useEffect(() => {
    let mounted = true;
    setLoading(true);
    setError('');
    doctorApi.getProfile()
      .then((profile) => {
        if (!mounted) return;
        const next = normalizeProfile(profile, user);
        setForm(next);
        setOriginalForm(next);
      })
      .catch((err) => {
        if (mounted) setError(err.message || 'Unable to load profile.');
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });
    return () => {
      mounted = false;
    };
  }, []);

  const handleSave = async () => {
    setError('');
    try {
      let nextForm = form;
      if (form.photo instanceof File) {
        const formData = new FormData();
        formData.append('file', form.photo);
        formData.append('folder', `mens-health/doctors/${user?.id || 'profile'}/profile`);
        formData.append('doc_type', 'doctor_profile_photo');
        const uploaded = await uploadApi.uploadSingleFile(formData);
        nextForm = {
          ...form,
          photo: null,
          photoUrl: uploaded.url,
          photoPreview: uploaded.url,
        };
        setForm(nextForm);
      }

      const updated = await doctorApi.updateProfile(buildProfilePayload(nextForm));
      if (hasPendingDocumentUploads(form)) {
        const formData = new FormData();
        if (nextForm.degreeCertificate instanceof File) formData.append('degreeCertificate', nextForm.degreeCertificate);
        if (nextForm.medicalLicense instanceof File) formData.append('medicalLicense', nextForm.medicalLicense);
        if (nextForm.idProof instanceof File) formData.append('idProof', nextForm.idProof);
        const withDocuments = await doctorApi.uploadProfileDocuments(formData);
        const next = normalizeProfile(withDocuments, user);
        setForm(next);
        setOriginalForm(next);
        updateUser?.({
          name: next.name,
          image: next.photoUrl,
          photoUrl: next.photoUrl,
          verified: next.verificationStatus === 'approved',
          is_verified: next.verificationStatus === 'approved',
          verification_status: next.verificationStatus,
        });
      } else {
        const next = normalizeProfile(updated, user);
        setForm(next);
        setOriginalForm(next);
        updateUser?.({
          name: next.name,
          image: next.photoUrl,
          photoUrl: next.photoUrl,
          verified: next.verificationStatus === 'approved',
          is_verified: next.verificationStatus === 'approved',
          verification_status: next.verificationStatus,
        });
      }
      setEditing(false);
      setSaved(true);
      setTimeout(() => setSaved(false), 2500);
    } catch (err) {
      setError(err.message || 'Unable to save profile.');
    }
  };
  const ratingSummary  = getDoctorRatingSummary(null, form.name);
  
  const handlePhotoUpload = (e) => {
    const file = e.target.files[0];
    if (file && file.type.startsWith('image/')) {
      const reader = new FileReader();
      reader.onload = (event) => {
        update('photo', file);
        update('photoPreview', event.target.result);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleDocumentUpload = (e, docType) => {
    const file = e.target.files[0];
    if (file && ['application/pdf', 'image/jpeg', 'image/png', 'image/jpg'].includes(file.type)) {
      update(docType, file);
    }
  };

  const effectiveVerificationStatus = normalizeVerificationStatus(form, user);

  return (
    <div className="space-y-5">
      {loading && <div className="rounded-lg border border-slate-200 bg-white px-4 py-3 text-sm text-slate-500">Loading profile...</div>}
      {error && <div className="rounded-lg border border-red-100 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>}
      <div className="flex items-center justify-between">
        <h1 className="text-lg sm:text-xl font-bold text-slate-800">Profile</h1>
        {saved && <span className="text-sm text-emerald-600 font-semibold bg-emerald-50 border border-emerald-100 px-3 py-1.5 rounded-lg">Profile saved</span>}
      </div>

      <div className="bg-white rounded-lg border border-slate-200 p-5">
        <div className="flex items-center gap-4 mb-5 pb-5 border-b border-slate-100">
          <div className="relative">
            {form.photoPreview ? (
              <img src={form.photoPreview} alt={form.name} className="w-12 h-12 sm:w-16 sm:h-16 bg-emerald-100 rounded-full object-cover shrink-0" />
            ) : (
              <div className="w-16 h-16 bg-emerald-100 rounded-full flex items-center justify-center shrink-0">
                <span className="text-lg sm:text-xl font-bold text-emerald-700">{form.name.split(' ').map(n => n[0]).join('').slice(0, 2)}</span>
              </div>
            )}
            {editing && (
              <label className="absolute bottom-0 right-0 w-5 h-5 bg-emerald-600 rounded-full flex items-center justify-center cursor-pointer hover:bg-emerald-700 transition-colors">
                <svg className="w-3 h-3 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z" />
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 13a3 3 0 11-6 0 3 3 0 016 0z" />
                </svg>
                <input type="file" accept="image/*" onChange={handlePhotoUpload} className="hidden" />
              </label>
            )}
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="text-sm sm:text-base font-bold text-slate-800">{form.name}</h2>
              {effectiveVerificationStatus !== 'pending' && (
                <VerificationBadge
                  verified={effectiveVerificationStatus === 'approved'}
                  status={effectiveVerificationStatus}
                  size="sm"
                />
              )}
            </div>
            <p className="text-slate-500 text-xs sm:text-sm mt-0.5">{form.specialty} - {form.exp} yrs experience</p>
            {ratingSummary.totalReviews > 0 ? (
              <div className="mt-2 inline-flex items-center gap-2 rounded-full bg-amber-50 px-3 py-1 text-sm font-semibold text-amber-700">
                <Star className="w-4 h-4" fill="currentColor" />
                <span>{ratingSummary.averageRating} ({ratingSummary.totalReviews} reviews)</span>
              </div>
            ) : (
              <p className="mt-2 text-sm text-slate-400">No ratings yet</p>
            )}
           
          </div>
          <button onClick={() => editing ? handleSave() : setEditing(true)}
            className={`px-3 sm:px-4 py-1.5 sm:py-2 rounded-lg text-xs sm:text-sm font-semibold transition-colors shrink-0 ${editing ? 'bg-emerald-600 hover:bg-emerald-700 text-white' : 'border border-slate-200 text-slate-600 hover:bg-slate-50'}`}>
            {editing ? 'Save Changes' : 'Edit Profile'}
          </button>
        </div>

        {editing ? (
          <div className="space-y-4">
            <div className="grid sm:grid-cols-2 gap-4">
              {[
                { label: 'Full Name',           field: 'name' },
                { label: 'Specialty',           field: 'specialty' },
                { label: 'Subspecialty',        field: 'subspecialty' },
                { label: 'Email',               field: 'email', type: 'email' },
                { label: 'Phone',               field: 'phone' },
                { label: 'Years Experience',    field: 'exp',  type: 'number' },
                { label: 'Qualification',       field: 'qualification' },
                { label: 'Registration Number', field: 'registrationNumber' },
                { label: 'City',                field: 'city' },
                { label: 'State',               field: 'state' },
              ].map(({ label, field, type = 'text' }) => (
                <div key={field}>
                  <label className="block text-xs sm:text-sm font-semibold text-slate-600 mb-1">{label}</label>
                  <input type={type} value={form[field]} onChange={e => update(field, e.target.value)}
                    className="w-full text-sm sm:text-base border border-slate-200 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-emerald-400" />
                </div>
              ))}
            </div>
            <div>
              <label className="block text-sm font-semibold text-slate-600 mb-1">Professional Bio</label>
              <textarea rows={4} value={form.bio} onChange={e => update('bio', e.target.value)}
                className="w-full text-base border border-slate-200 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-emerald-400 resize-none" />
            </div>
            <div>
              <p className="text-sm font-semibold text-slate-600 mb-2">Languages</p>
              <div className="flex flex-wrap gap-2">
                {LANGUAGES.map(lang => (
                  <button key={lang} type="button" onClick={() => toggleLanguage(lang)}
                    className={`px-3 py-1 rounded-full text-sm font-medium border transition-colors ${form.languages.includes(lang) ? 'bg-emerald-600 text-white border-emerald-600' : 'bg-white text-slate-500 border-slate-200'}`}>
                    {lang}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <p className="text-sm font-semibold text-slate-600 mb-2">Available Consultation Modes</p>
              <div className="flex flex-wrap gap-2">
                {MODES.map(mode => (
                  <button key={mode} type="button" onClick={() => toggleMode(mode)}
                    className={`px-3 py-1 rounded-full text-sm font-medium border transition-colors ${form.consultationModes.includes(mode) ? 'bg-emerald-600 text-white border-emerald-600' : 'bg-white text-slate-500 border-slate-200'}`}>
                    {mode}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <p className="text-sm font-semibold text-slate-600 mb-2">Consultation Fees (Rs.)</p>
              <div className="grid sm:grid-cols-5 gap-3">
                {MODES.map(mode => (
                  <div key={mode}>
                    <label className="block text-sm text-slate-500 mb-1">{mode}</label>
                    <input type="number" value={form.fees[mode]} onChange={e => updateFee(mode, e.target.value)}
                      disabled={!form.consultationModes.includes(mode)}
                      className="w-full px-2 py-2 text-base border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-400 disabled:bg-slate-50 disabled:text-slate-400" />
                  </div>
                ))}
              </div>
            </div>
            <div>
              <p className="text-sm font-semibold text-slate-600 mb-3">📄 Documents</p>
              <div className="space-y-3">
                {[
                  { label: 'Degree Certificate', field: 'degreeCertificate', id: 'degCert' },
                  { label: 'Medical License',    field: 'medicalLicense',    id: 'medLic' },
                  { label: 'ID Proof',           field: 'idProof',           id: 'idPrf' },
                ].map(({ label, field, id }) => (
                  <div key={field}>
                    <label className="block text-sm font-semibold text-slate-600 mb-2">{label}</label>
                    <div className="border-2 border-dashed border-slate-300 rounded-lg p-3 cursor-pointer hover:bg-slate-50 transition bg-white">
                      <input type="file" id={id} onChange={e => handleDocumentUpload(e, field)} accept=".pdf,.jpg,.jpeg,.png" className="hidden" />
                      <label htmlFor={id} className="cursor-pointer block text-center">
                        <p className="text-slate-700 font-medium text-sm">Click to upload</p>
                        <p className="text-xs text-slate-500 mt-0.5">PDF, JPG, PNG (Max 5MB)</p>
                      </label>
                    </div>
                    {form[field] && (
                      <p className="text-emerald-600 text-xs mt-2 flex items-center gap-1 font-semibold">
                        OK {documentName(form[field])}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="grid sm:grid-cols-2 gap-y-3 gap-x-8">
              {[
                { label: 'Email',               value: form.email },
                { label: 'Phone',               value: form.phone },
                { label: 'Specialty',           value: form.specialty },
                { label: 'Subspecialty',        value: form.subspecialty },
                { label: 'Experience',          value: form.exp + ' years' },
                { label: 'Qualification',       value: form.qualification },
                { label: 'Registration Number', value: form.registrationNumber },
                { label: 'Location',            value: form.city + ', ' + form.state },
                { label: 'Languages',           value: form.languages.join(', ') },
              ].map(({ label, value }) => (
                <div key={label}>
                  <p className="text-sm text-slate-400 font-semibold uppercase tracking-wide">{label}</p>
                  <p className="text-base text-slate-800 font-medium mt-0.5">{value}</p>
                </div>
              ))}
            </div>
            <div className="pt-3 border-t border-slate-100">
              <p className="text-sm text-slate-400 font-semibold uppercase tracking-wide mb-1">Bio</p>
              <p className="text-base text-slate-700 leading-relaxed">{form.bio}</p>
            </div>
            <div className="pt-3 border-t border-slate-100">
              <p className="text-sm text-slate-400 font-semibold uppercase tracking-wide mb-3">📄 Documents</p>
              <div className="grid sm:grid-cols-3 gap-4">
                {[
                  { label: 'Degree Certificate', field: 'degreeCertificate' },
                  { label: 'Medical License',    field: 'medicalLicense' },
                  { label: 'ID Proof',           field: 'idProof' },
                ].map(({ label, field }) => (
                  <div key={field} className="bg-slate-50 border border-slate-200 rounded-lg p-3">
                    <p className="text-sm text-slate-600 font-semibold mb-2">{label}</p>
                    {form[field] ? (
                      <div className="flex items-center gap-2">
                        <span className="text-emerald-600 text-lg">✓</span>
                        <span className="text-sm text-slate-700 font-medium truncate">{documentName(form[field])}</span>
                      </div>
                    ) : (
                      <p className="text-sm text-slate-400 italic">Not uploaded</p>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>

      <div className="bg-white rounded-lg border border-slate-200 p-5">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-base font-semibold text-slate-800">Consultation Fees</h3>
          <span className="text-sm bg-emerald-100 text-emerald-700 px-3 py-1 rounded-full font-medium">You receive 100% - No platform fee</span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-base">
            <thead className="bg-slate-50 border-b border-slate-200">
              <tr>
                {['Mode', 'Your Fee', 'You Receive', 'Status'].map(h => (
                  <th key={h} className="text-left px-4 py-2.5 text-sm font-semibold text-slate-500 uppercase tracking-wider whitespace-nowrap">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {MODES.map(mode => {
                const fee      = form.fees[mode] || 0;
                const active   = form.consultationModes.includes(mode);
                return (
                  <tr key={mode} className={active ? '' : 'opacity-50'}>
                    <td className="px-4 py-3 text-base font-medium text-slate-800">{mode}</td>
                    <td className="px-4 py-3 text-base font-semibold text-slate-800">₹{fee}</td>
                    <td className="px-4 py-3 text-base font-bold text-emerald-600">₹{fee} (100%)</td>
                    <td className="px-4 py-3">
                      {active
                        ? <span className="text-sm bg-emerald-100 text-emerald-700 px-2 py-0.5 rounded-full font-medium">Active</span>
                        : <span className="text-sm bg-slate-100 text-slate-500 px-2 py-0.5 rounded-full font-medium">Disabled</span>}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <div className="mt-4 p-3 bg-emerald-50 border border-emerald-100 rounded-lg">
          <p className="text-sm text-emerald-800">
            <span className="font-semibold">💡 Important:</span> You set your own fees and receive the full amount. No platform commission is deducted.
          </p>
        </div>
      </div>

      {editing && (
        <div className="flex gap-3 pb-4">
          <button onClick={handleSave} className="px-5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-base font-semibold rounded-lg transition-colors">Save Changes</button>
          <button onClick={() => { setEditing(false); setForm(originalForm); }} className="px-5 py-2 border border-slate-200 text-slate-600 hover:bg-slate-50 text-base font-medium rounded-lg transition-colors">Discard</button>
        </div>
      )}

      {/* Change Password Section */}
      <div className="bg-white rounded-lg border border-slate-200 p-5 mt-5">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <Lock className="w-5 h-5 text-orange-600" />
            <h3 className="text-base font-bold text-slate-800">Security</h3>
          </div>
          <button onClick={() => setShowPasswordModal(true)} className="px-4 py-1.5 bg-orange-100 hover:bg-orange-200 text-orange-700 text-sm font-semibold rounded-lg transition-colors">Change Password</button>
        </div>
      </div>

      {/* Password Change Modal */}
      {showPasswordModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg p-6 max-w-md w-full shadow-xl">
            <h2 className="text-xl font-bold text-slate-800 mb-4">Change Password</h2>
            
            <div className="space-y-4 mb-6">
              {[
                { key: 'current', label: 'Current Password' },
                { key: 'new', label: 'New Password' },
                { key: 'confirm', label: 'Confirm Password' }
              ].map(({ key, label }) => (
                <div key={key}>
                  <label className="block text-sm font-semibold text-slate-700 mb-2">{label}</label>
                  <div className="relative">
                    <input
                      type={showPasswords[key] ? 'text' : 'password'}
                      value={passwords[key]}
                      onChange={(e) => setPasswords(p => ({ ...p, [key]: e.target.value }))}
                      className="w-full border border-slate-200 rounded-lg px-3 py-2 pr-10 focus:outline-none focus:ring-2 focus:ring-orange-400"
                      placeholder={key === 'current' ? '••••••••' : ''}
                    />
                    <button
                      onClick={() => setShowPasswords(p => ({ ...p, [key]: !p[key] }))}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                    >
                      {showPasswords[key] ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>
              ))}
            </div>

            {passwords.new && passwords.confirm && passwords.new !== passwords.confirm && (
              <p className="text-red-600 text-sm mb-4">Passwords don't match</p>
            )}

            <div className="flex gap-3">
              <button
                onClick={() => {
                  setShowPasswordModal(false);
                  setPasswords({ current: '', new: '', confirm: '' });
                  setShowPasswords({ current: false, new: false, confirm: false });
                }}
                className="flex-1 border border-slate-200 text-slate-600 py-2 rounded-lg font-medium hover:bg-slate-50 transition"
              >
                Cancel
              </button>
              <button
                disabled={!passwords.current || !passwords.new || passwords.new !== passwords.confirm}
                onClick={async () => {
                  try {
                    await doctorApi.changePassword({
                      currentPassword: passwords.current,
                      newPassword: passwords.new,
                      confirmPassword: passwords.confirm,
                    });
                    setShowPasswordModal(false);
                    setPasswords({ current: '', new: '', confirm: '' });
                    setSaved(true);
                    setTimeout(() => setSaved(false), 2500);
                  } catch (err) {
                    setError(err.message || 'Unable to change password.');
                  }
                }}
                className="flex-1 bg-orange-600 hover:bg-orange-700 disabled:bg-slate-300 text-white py-2 rounded-lg font-medium transition"
              >
                Update Password
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
