import React, { useState } from 'react';

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
const TIME_SLOTS = ['09:00 AM', '10:00 AM', '11:00 AM', '12:00 PM', '02:00 PM', '03:00 PM', '04:00 PM', '05:00 PM', '06:00 PM'];
const MODES = ['Video', 'Audio', 'Chat', 'Message', 'Clinic'];

const initialSchedule = {
  Monday:    { active: true,  instantEnabled: true,  modes: ['Video', 'Audio', 'Chat'], slots: ['09:00 AM', '10:00 AM', '04:00 PM'] },
  Tuesday:   { active: true,  instantEnabled: false, modes: ['Video', 'Chat'],          slots: ['09:00 AM', '11:00 AM'] },
  Wednesday: { active: false, instantEnabled: false, modes: [],                         slots: [] },
  Thursday:  { active: true,  instantEnabled: true,  modes: ['Video', 'Audio', 'Chat'], slots: ['10:00 AM', '02:00 PM', '05:00 PM'] },
  Friday:    { active: true,  instantEnabled: false, modes: ['Audio', 'Chat'],          slots: ['09:00 AM', '03:00 PM'] },
  Saturday:  { active: true,  instantEnabled: true,  modes: ['Chat', 'Message'],        slots: ['10:00 AM', '11:00 AM'] },
  Sunday:    { active: false, instantEnabled: false, modes: [],                         slots: [] },
};

function Toggle({ checked, onChange }) {
  return (
    <button onClick={onChange}
      className={`relative w-10 h-5 rounded-full transition-colors shrink-0 ${checked ? 'bg-emerald-500' : 'bg-slate-200'}`}>
      <span className={`absolute top-0.5 left-0.5 w-4 h-4 bg-white rounded-full shadow transition-transform ${checked ? 'translate-x-5' : ''}`} />
    </button>
  );
}

export default function DoctorSchedule() {
  const [schedule, setSchedule] = useState(initialSchedule);
  const [saved, setSaved] = useState(false);

  const toggleDay     = day => setSchedule(p => ({ ...p, [day]: { ...p[day], active: !p[day].active } }));
  const toggleInstant = day => setSchedule(p => ({ ...p, [day]: { ...p[day], instantEnabled: !p[day].instantEnabled } }));
  const toggleMode    = (day, mode) => setSchedule(p => ({
    ...p, [day]: { ...p[day], modes: p[day].modes.includes(mode) ? p[day].modes.filter(m => m !== mode) : [...p[day].modes, mode] }
  }));
  const toggleSlot    = (day, slot) => setSchedule(p => ({
    ...p, [day]: { ...p[day], slots: p[day].slots.includes(slot) ? p[day].slots.filter(s => s !== slot) : [...p[day].slots, slot] }
  }));

  const handleSave = () => { setSaved(true); setTimeout(() => setSaved(false), 2500); };

  const activeCount = Object.values(schedule).filter(d => d.active).length;

  return (
    <div className="space-y-5">

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-800">Availability</h1>
          <p className="text-slate-500 text-base">{activeCount} working day{activeCount !== 1 ? 's' : ''} configured. Patients can only book during your available slots.</p>
        </div>
        <button onClick={handleSave}
          className={`px-5 py-2 rounded-lg text-base font-semibold transition-colors shadow-sm ${saved ? 'bg-emerald-100 text-emerald-700' : 'bg-emerald-600 hover:bg-emerald-700 text-white'}`}>
          {saved ? '✓ Saved' : 'Save Schedule'}
        </button>
      </div>

      <div className="bg-blue-50 border border-blue-100 rounded-lg p-3.5 text-sm text-blue-700 font-medium">
        💡 Enable <strong>Accept Instant Requests</strong> on a day to allow patients to request immediate consultations outside scheduled slots.
      </div>

      <div className="space-y-3">
        {DAYS.map(day => {
          const d = schedule[day];
          return (
            <div key={day} className={`bg-white rounded-lg border transition-colors ${d.active ? 'border-slate-200' : 'border-slate-100'}`}>
              {/* Day header */}
              <div className="flex items-center gap-3 px-5 py-3.5">
                <Toggle checked={d.active} onChange={() => toggleDay(day)} />
                <h3 className={`text-base font-semibold ${d.active ? 'text-slate-800' : 'text-slate-400'}`}>{day}</h3>
                {!d.active && <span className="text-sm text-slate-400 ml-auto font-medium">Day off</span>}
                {d.active && (
                  <div className="ml-auto flex items-center gap-2">
                    <span className="text-sm text-slate-600 font-medium">Accept instant requests</span>
                    <Toggle checked={d.instantEnabled} onChange={() => toggleInstant(day)} />
                  </div>
                )}
              </div>

              {d.active && (
                <div className="px-5 pb-4 space-y-4 border-t border-slate-100 pt-4">
                  {/* Consultation modes */}
                  <div>
                    <p className="text-sm font-semibold text-slate-500 uppercase tracking-wider mb-2">Consultation Modes</p>
                    <div className="flex flex-wrap gap-2">
                      {MODES.map(mode => (
                        <button key={mode} onClick={() => toggleMode(day, mode)}
                          className={`px-3 py-1 rounded-full text-sm font-medium border transition-colors ${d.modes.includes(mode) ? 'bg-emerald-600 text-white border-emerald-600' : 'bg-white text-slate-500 border-slate-200 hover:border-slate-300'}`}>
                          {mode}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Time slots */}
                  <div>
                    <p className="text-sm font-semibold text-slate-500 uppercase tracking-wider mb-2">
                      Scheduled Slots ({d.slots.length} selected)
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {TIME_SLOTS.map(slot => (
                        <button key={slot} onClick={() => toggleSlot(day, slot)}
                          className={`px-3 py-1.5 rounded-lg text-sm font-medium border transition-colors ${d.slots.includes(slot) ? 'bg-emerald-50 text-emerald-700 border-emerald-300' : 'bg-white text-slate-500 border-slate-200 hover:border-slate-300'}`}>
                          {slot}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}



