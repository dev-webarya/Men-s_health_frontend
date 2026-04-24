import React, { useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { colorMap } from '../../utils/constants/mockDoctors';

export default function TimeSelection() {
  const navigate = useNavigate();
  const location = useLocation();
  const { doctor, consultationType } = location.state || {};
  
  const [timeMode, setTimeMode] = useState('now');
  const [selectedDay, setSelectedDay] = useState(null);
  const [selectedTime, setSelectedTime] = useState(null);

  if (!doctor || !consultationType) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center px-4">
        <div className="text-center">
          <p className="text-slate-500 text-base mb-4">No doctor or consultation selected</p>
          <button
            onClick={() => navigate('/consultation/selection')}
            className="bg-[#00b8a7] text-white font-bold py-2 px-6 rounded-xl hover:bg-[#009e8f]"
          >
            Go Back
          </button>
        </div>
      </div>
    );
  }

  const c = colorMap[doctor.color];
  const SLOTS = ['09:00 AM', '09:30 AM', '10:00 AM', '11:00 AM', '11:30 AM', '12:00 PM', '02:00 PM', '03:00 PM', '04:00 PM', '05:00 PM', '06:00 PM', '07:00 PM'];
  const UNAVAIL = new Set([2, 5, 9]);

  const handleProceedToPayment = () => {
    if (timeMode === 'now' || (selectedDay && selectedTime)) {
      navigate('/payment', {
        state: {
          doctor,
          consultationType,
          timeMode,
          selectedDay,
          selectedTime
        }
      });
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 py-12 px-4">
      <div className="max-w-2xl mx-auto">
        {/* Doctor Card */}
        <div className="bg-white border border-slate-200 rounded-2xl p-6 mb-8 shadow-sm">
          <div className="flex items-start gap-4 mb-6">
            {doctor.photo ? (
              <img src={doctor.photo} alt={doctor.name} className="w-16 h-16 rounded-2xl object-cover flex-shrink-0" />
            ) : (
              <div className={`w-16 h-16 rounded-2xl flex items-center justify-center text-2xl font-extrabold flex-shrink-0 ${c.bg} ${c.text}`}>
                {doctor.initials}
              </div>
            )}
            <div className="flex-1">
              <h2 className="font-extrabold text-slate-800 text-lg">{doctor.name}</h2>
              <p className="text-slate-500 text-base">{doctor.specialty} • {doctor.experience} yrs exp</p>
              <div className="flex items-center gap-2 mt-2">
                <span className="bg-emerald-50 text-emerald-700 px-3 py-1 rounded-full text-sm font-semibold">
                  {doctor.available ? 'Online Now' : 'Offline'}
                </span>
              </div>
            </div>
          </div>

          {/* Consultation Time Section */}
          <div className="border-t border-slate-100 pt-6">
            <p className="text-slate-400 text-sm font-bold uppercase tracking-widest mb-4">CONSULTATION TIME</p>
            <div className="grid sm:grid-cols-2 gap-3 mb-6">
              {[
                { 
                  mode: 'now', 
                  label: 'Consult Now', 
                  sub: doctor.available ? `Approx. wait: ${doctor.waitTime}` : 'Doctor currently offline',
                  disabled: !doctor.available
                },
                { 
                  mode: 'later', 
                  label: 'Schedule Consult', 
                  sub: 'Pick your preferred date & slot',
                  disabled: false
                }
              ].map(({ mode, label, sub, disabled }) => (
                <button
                  key={mode}
                  onClick={() => !disabled && setTimeMode(mode)}
                  disabled={disabled}
                  className={`relative p-4 rounded-xl border-2 text-left transition-all ${
                    timeMode === mode ? 'border-[#00b8a7] bg-teal-50' : 'border-slate-200 hover:border-slate-300'
                  } ${disabled ? 'opacity-40 cursor-not-allowed' : ''}`}
                >
                  {timeMode === mode && (
                    <span className="absolute top-3 right-3 w-5 h-5 bg-[#00b8a7] rounded-full flex items-center justify-center">
                      <svg className="w-3 h-3 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
                      </svg>
                    </span>
                  )}
                  <p className={`text-base font-bold mb-1 ${timeMode === mode ? 'text-[#00b8a7]' : 'text-slate-700'}`}>
                    {label}
                  </p>
                  <p className="text-slate-500 text-sm">{sub}</p>
                </button>
              ))}
            </div>

            {timeMode === 'later' && (
              <div className="space-y-4 bg-slate-50 p-4 rounded-xl">
                <div>
                  <p className="text-slate-600 font-semibold text-sm mb-2">Select Date</p>
                  <input
                    type="date"
                    value={selectedDay || ''}
                    onChange={(e) => {
                      setSelectedDay(e.target.value);
                      setSelectedTime(null);
                    }}
                    min={new Date().toISOString().split('T')[0]}
                    className="w-full border border-slate-200 rounded-xl px-4 py-2.5 text-base focus:outline-none focus:ring-2 focus:ring-teal-200"
                  />
                </div>
                {selectedDay && (
                  <div>
                    <p className="text-slate-600 font-semibold text-sm mb-2">Available Slots</p>
                    <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
                      {SLOTS.map((slot, i) => (
                        <button
                          key={slot}
                          onClick={() => !UNAVAIL.has(i) && setSelectedTime(slot)}
                          disabled={UNAVAIL.has(i)}
                          className={`py-2 rounded-xl border text-sm font-medium transition-all ${
                            UNAVAIL.has(i)
                              ? 'bg-slate-50 text-slate-300 border-slate-100 cursor-not-allowed'
                              : selectedTime === slot
                              ? 'bg-[#00b8a7] border-[#00b8a7] text-white'
                              : 'border-slate-200 text-slate-600 hover:border-[#00b8a7]'
                          }`}
                        >
                          {slot}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex gap-3">
          <button
            onClick={() => navigate(-1)}
            className="px-6 py-3 border border-slate-300 text-slate-600 font-semibold rounded-xl hover:bg-slate-50 transition-colors text-base"
          >
            Back
          </button>
          <button
            onClick={handleProceedToPayment}
            disabled={timeMode === 'later' && (!selectedDay || !selectedTime)}
            className="flex-1 bg-[#00b8a7] hover:bg-[#009e8f] text-white font-bold py-3 rounded-xl text-base transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            Proceed to Payment →
          </button>
        </div>
      </div>
    </div>
  );
}
