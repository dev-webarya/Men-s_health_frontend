import React, { useEffect, useState } from 'react';
import { 
  Clock, Video, Phone, MessageSquare, Mail, 
  Zap, CheckCircle, Save, Sun, AlertCircle
} from 'lucide-react';
import { doctorApi } from '../../apis/backendEndpoints';

const DAYS = [
  { key: 'Monday', label: 'Mon', full: 'Monday' },
  { key: 'Tuesday', label: 'Tue', full: 'Tuesday' },
  { key: 'Wednesday', label: 'Wed', full: 'Wednesday' },
  { key: 'Thursday', label: 'Thu', full: 'Thursday' },
  { key: 'Friday', label: 'Fri', full: 'Friday' },
  { key: 'Saturday', label: 'Sat', full: 'Saturday' },
  { key: 'Sunday', label: 'Sun', full: 'Sunday' },
];

const TIME_SLOTS = [
  '09:00 AM', '09:30 AM', '10:00 AM', '10:30 AM', '11:00 AM', '11:30 AM',
  '12:00 PM', '12:30 PM', '01:00 PM', '01:30 PM', '02:00 PM', '02:30 PM',
  '03:00 PM', '03:30 PM', '04:00 PM', '04:30 PM', '05:00 PM', '05:30 PM', '06:00 PM', '06:30 PM', '07:00 PM', '07:30 PM', '08:00 PM'
];

const MODES = [
  { key: 'Video', icon: Video, label: 'Video', color: 'bg-blue-500', lightColor: 'bg-blue-50 text-blue-700 border-blue-200' },
  { key: 'Audio', icon: Phone, label: 'Audio', color: 'bg-purple-500', lightColor: 'bg-purple-50 text-purple-700 border-purple-200' },
  { key: 'Chat', icon: MessageSquare, label: 'Live Chat', color: 'bg-teal-500', lightColor: 'bg-teal-50 text-teal-700 border-teal-200' },
  { key: 'Message', icon: Mail, label: 'Messaging', color: 'bg-orange-500', lightColor: 'bg-orange-50 text-orange-700 border-orange-200' },
];

const QUICK_TEMPLATES = [];

const initialSchedule = {
  Monday:    { active: false, instantEnabled: false, modes: [], slots: [] },
  Tuesday:   { active: false, instantEnabled: false, modes: [], slots: [] },
  Wednesday: { active: false, instantEnabled: false, modes: [], slots: [] },
  Thursday:  { active: false, instantEnabled: false, modes: [], slots: [] },
  Friday:    { active: false, instantEnabled: false, modes: [], slots: [] },
  Saturday:  { active: false, instantEnabled: false, modes: [], slots: [] },
  Sunday:    { active: false, instantEnabled: false, modes: [], slots: [] },
};

function Toggle({ checked, onChange, size = 'md' }) {
  const sizes = { sm: 'w-8 h-4', md: 'w-11 h-6', lg: 'w-14 h-7' };
  const thumbSizes = { sm: 'w-3 h-3', md: 'w-5 h-5', lg: 'w-6 h-6' };
  const translate = { sm: 'translate-x-4', md: 'translate-x-5', lg: 'translate-x-7' };
  
  return (
    <button onClick={onChange}
      className={`relative ${sizes[size]} rounded-full transition-all duration-300 ${checked ? 'bg-emerald-500 shadow-emerald-200' : 'bg-slate-300'} shadow-inner`}>
      <span className={`absolute top-0.5 left-0.5 ${thumbSizes[size]} bg-white rounded-full shadow-md transition-all duration-300 ${checked ? translate[size] : ''}`} />
    </button>
  );
}

export default function DoctorSchedule() {
  const [schedule, setSchedule] = useState(initialSchedule);
  const [timeSlots, setTimeSlots] = useState([]);
  const [quickTemplates, setQuickTemplates] = useState(QUICK_TEMPLATES);
  const [saved, setSaved] = useState(false);
  const [activeTemplate, setActiveTemplate] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState('');
  const [backendSynced, setBackendSynced] = useState(false);

  useEffect(() => {
    let mounted = true;

    async function loadSchedule() {
      try {
        const [options, savedSchedule] = await Promise.all([
          doctorApi.getScheduleOptions().catch(() => null),
          doctorApi.getSchedule(),
        ]);
        if (!mounted) return;
        if (options?.timeSlots?.length) setTimeSlots(options.timeSlots);
        if (options?.templates?.length) setQuickTemplates(options.templates);
        setSchedule(savedSchedule?.schedule || initialSchedule);
        setActiveTemplate(savedSchedule?.templateName || null);
        setNotice('');
        setBackendSynced(true);
      } catch (error) {
        if (!mounted) return;
        setNotice(error.message || 'Unable to load schedule from backend.');
        setBackendSynced(false);
      } finally {
        if (mounted) setLoading(false);
      }
    }

    loadSchedule();
    return () => {
      mounted = false;
    };
  }, []);

  const markDraftChanged = (updater) => {
    setSaved(false);
    setSchedule((previous) => (typeof updater === 'function' ? updater(previous) : updater));
  };

  const showSavedState = () => {
    setSaved(true);
    setTimeout(() => setSaved(false), 3000);
  };

  const toggleDay = day => markDraftChanged(p => ({ 
    ...p, 
    [day]: { ...p[day], active: !p[day].active, modes: !p[day].active ? ['Video', 'Chat'] : [], slots: !p[day].active ? ['09:00 AM', '10:00 AM', '02:00 PM'] : [] } 
  }));
  
  const toggleInstant = day => markDraftChanged(p => ({ ...p, [day]: { ...p[day], instantEnabled: !p[day].instantEnabled } }));
  
  const toggleMode = (day, mode) => markDraftChanged(p => ({
    ...p, [day]: { ...p[day], modes: p[day].modes.includes(mode) ? p[day].modes.filter(m => m !== mode) : [...p[day].modes, mode] }
  }));
  
  const toggleSlot = (day, slot) => markDraftChanged(p => ({
    ...p, [day]: { ...p[day], slots: p[day].slots.includes(slot) ? p[day].slots.filter(s => s !== slot) : [...p[day].slots, slot] }
  }));

  const applyTemplate = async (template) => {
    setSaving(true);
    setActiveTemplate(template.name);

    try {
      const response = await doctorApi.applyScheduleTemplate({ templateName: template.name, timezone: 'Asia/Kolkata' });
      setSchedule(response.schedule || template.schedule);
      setActiveTemplate(response.templateName || template.name);
      setNotice(response.message || 'Template applied.');
      setBackendSynced(true);
      showSavedState();
    } catch (error) {
      setNotice(error.message || 'Unable to apply template on backend.');
      setBackendSynced(false);
    } finally {
      setSaving(false);
    }
  };

  const handleSave = async () => { 
    setSaving(true);

    try {
      const response = await doctorApi.updateSchedule({ schedule, templateName: activeTemplate, timezone: 'Asia/Kolkata' });
      setSchedule(response.schedule || schedule);
      setActiveTemplate(response.templateName || activeTemplate);
      setNotice(response.message || 'Schedule saved successfully.');
      setBackendSynced(true);
      showSavedState();
    } catch (error) {
      setNotice(error.message || 'Unable to save schedule on backend.');
      setBackendSynced(false);
    } finally {
      setSaving(false);
    }
  };

  const resetSchedule = async () => {
    if (window.confirm('Reset to default schedule?')) {
      setSaving(true);
      try {
        const response = await doctorApi.resetSchedule();
        setSchedule(response.schedule || initialSchedule);
        setActiveTemplate(null);
        setNotice(response.message || 'Schedule reset.');
        setBackendSynced(true);
        showSavedState();
      } catch (error) {
        setNotice(error.message || 'Unable to reset schedule on backend.');
        setBackendSynced(false);
      } finally {
        setSaving(false);
      }
    }
  };

  const activeCount = Object.values(schedule).filter(d => d.active).length;
  const totalSlots = Object.values(schedule).reduce((acc, d) => acc + (d.active ? d.slots.length : 0), 0);

  return (
    <div className="space-y-6">
      {(loading || notice) && (
        <div className={`flex items-center gap-2 rounded-xl border px-4 py-3 text-sm ${
          backendSynced
            ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
            : 'border-amber-200 bg-amber-50 text-amber-700'
        }`}>
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{loading ? 'Loading schedule...' : notice}</span>
        </div>
      )}
      
      {/* Quick Templates */}
      <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
        <h3 className="text-xs sm:text-sm font-semibold text-slate-500 uppercase tracking-wider mb-3">Quick Templates</h3>
        <div className="flex flex-wrap gap-2">
          {quickTemplates.map(template => (
            <button
              key={template.name}
              onClick={() => applyTemplate(template)}
              disabled={saving || loading}
              className={`px-3 sm:px-4 py-1.5 sm:py-2 rounded-lg text-xs sm:text-sm font-medium border transition-all ${
                activeTemplate === template.name
                  ? 'bg-emerald-600 text-white border-emerald-600 shadow-md'
                  : 'bg-white text-slate-700 border-slate-200 hover:border-emerald-300 hover:bg-emerald-50'
              } disabled:cursor-not-allowed disabled:opacity-60`}
            >
              {template.name}
            </button>
          ))}
        </div>
      </div>

      {/* Tips Banner */}
     

      {/* Weekly Schedule */}
      <div className="space-y-4">
        <h2 className="text-base sm:text-lg font-bold text-slate-800 flex items-center gap-2">
          <Sun className="w-5 h-5 text-amber-500" />
          Weekly Schedule
        </h2>

        {DAYS.map(({ key, label, full }) => {
          const d = schedule[key];
          
          return (
            <div key={key} 
              className={`bg-white rounded-xl border-2 transition-all duration-300 overflow-hidden ${
                d.active ? 'border-emerald-200 shadow-md' : 'border-slate-200 opacity-75'
              }`}>
              {/* Day Header */}
              <div className={`flex items-center gap-2 sm:gap-4 px-3 sm:px-5 py-3 sm:py-4 ${d.active ? 'bg-gradient-to-r from-emerald-50 to-white' : 'bg-slate-50'}`}>
                {/* Day Toggle */}
                <div className="flex items-center gap-3">
                  <div className={`w-10 h-10 sm:w-12 sm:h-12 rounded-xl flex items-center justify-center font-bold text-base sm:text-lg ${
                    d.active ? 'bg-emerald-500 text-white shadow-lg' : 'bg-slate-200 text-slate-400'
                  }`}>
                    {label}
                  </div>
                  <div>
                    <h3 className={`text-sm sm:text-base font-semibold ${d.active ? 'text-slate-800' : 'text-slate-400'}`}>{full}</h3>
                    <p className="text-xs sm:text-sm text-slate-500">
                      {d.active ? `${d.slots.length} slots / ${d.modes.length} modes` : 'Day off'}
                    </p>
                  </div>
                </div>

                <div className="ml-auto flex items-center gap-4">
                  {d.active && (
                    <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 bg-white rounded-lg border border-slate-200">
                      <Zap className={`w-4 h-4 ${d.instantEnabled ? 'text-amber-500' : 'text-slate-400'}`} />
                      <span className="text-sm text-slate-600">Instant</span>
                      <Toggle checked={d.instantEnabled} onChange={() => toggleInstant(key)} size="sm" />
                    </div>
                  )}
                  <Toggle checked={d.active} onChange={() => toggleDay(key)} size="md" />
                </div>
              </div>

              {/* Expanded Content */}
              {d.active && (
                <div className="px-3 sm:px-5 pb-3 sm:pb-5 space-y-3 sm:space-y-5 border-t border-slate-100">
                  {/* Mobile Instant Toggle */}
                  <div className="sm:hidden flex items-center justify-between py-3 border-b border-slate-100">
                    <span className="text-sm font-medium text-slate-600 flex items-center gap-2">
                      <Zap className="w-4 h-4 text-amber-500" />
                      Accept Instant Requests
                    </span>
                    <Toggle checked={d.instantEnabled} onChange={() => toggleInstant(key)} size="sm" />
                  </div>

                  {/* Consultation Modes */}
                  <div>
                    <h4 className="text-sm font-semibold text-slate-700 mb-3 flex items-center gap-2">
                      <Video className="w-4 h-4 text-slate-400" />
                      Available Consultation Modes
                    </h4>
                    <div className="flex flex-wrap gap-2">
                      {MODES.map((mode) => {
                        const ModeIcon = mode.icon;
                        return (
                          <button
                            key={mode.key}
                            onClick={() => toggleMode(key, mode.key)}
                            className={`flex items-center gap-2 px-4 py-2.5 rounded-xl border-2 font-medium transition-all ${
                              d.modes.includes(mode.key)
                                ? `${mode.lightColor} border-current shadow-sm`
                                : 'bg-white text-slate-500 border-slate-200 hover:border-slate-300'
                            }`}
                          >
                            <ModeIcon className="w-4 h-4" />
                            {mode.label}
                            {d.modes.includes(mode.key) && <CheckCircle className="w-4 h-4 ml-1" />}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Time Slots */}
                  <div>
                    <h4 className="text-sm font-semibold text-slate-700 mb-3 flex items-center gap-2">
                      <Clock className="w-4 h-4 text-slate-400" />
                      Time Slots 
                      <span className="text-xs font-normal text-slate-500 bg-slate-100 px-2 py-0.5 rounded-full">
                        {d.slots.length} selected
                      </span>
                    </h4>
                    <div className="flex flex-wrap gap-2">
                      {timeSlots.map(slot => {
                        const isSelected = d.slots.includes(slot);
                        return (
                          <button
                            key={slot}
                            onClick={() => toggleSlot(key, slot)}
                            className={`px-3 py-2 rounded-lg text-sm font-medium border transition-all ${
                              isSelected
                                ? 'bg-emerald-600 text-white border-emerald-600 shadow-md'
                                : 'bg-white text-slate-500 border-slate-200 hover:border-emerald-300 hover:bg-emerald-50'
                            }`}
                          >
                            {slot}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Save Footer */}
      <div className="sticky bottom-0 bg-white/90 backdrop-blur-sm border-t border-slate-200 p-4 -mx-4 px-4 lg:mx-0 lg:px-0 lg:rounded-xl lg:border lg:shadow-lg">
        <div className="flex items-center justify-between">
          <div className="text-sm text-slate-600">
            <span className="font-medium text-slate-800">{activeCount} days</span> active with 
            <span className="font-medium text-slate-800"> {totalSlots} slots</span> total
          </div>
          <div className="flex items-center gap-3">
            <button onClick={resetSchedule}
              disabled={saving || loading}
              className="px-4 py-2 text-slate-600 hover:bg-slate-100 rounded-lg font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-60">
              Reset
            </button>
            <button onClick={handleSave}
              disabled={saving || loading}
              className={`px-6 py-2.5 rounded-xl font-semibold transition-all flex items-center gap-2 ${
                saved ? 'bg-emerald-100 text-emerald-700' : 'bg-emerald-600 hover:bg-emerald-700 text-white shadow-lg'
              } disabled:cursor-not-allowed disabled:opacity-60`}>
              {saved ? <CheckCircle className="w-5 h-5" /> : <Save className="w-5 h-5" />}
              {saving ? 'Saving...' : saved ? 'Changes Saved!' : 'Save Schedule'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}




