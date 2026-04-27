import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { PATIENT_APPOINTMENTS, PROFILE_DEFAULTS, getConsultationMeta } from './patientPanelData';
import SimplePagination from './components/SimplePagination';

const FILTERS = ['All', 'Upcoming', 'Completed', 'Cancelled'];
const PAGE_SIZE = 5;

function parseAppointmentDateTime(appointment) {
  if (!appointment?.date || !appointment?.time || appointment.time === 'Async') return null;
  const parsed = new Date(`${appointment.date} ${appointment.time}`);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

function canJoinAppointment(appointment) {
  if (!appointment || appointment.status !== 'upcoming' || appointment.scheduleType !== 'Scheduled') return false;
  const slotDate = parseAppointmentDateTime(appointment);
  if (!slotDate) return false;
  const now = new Date();
  return now >= slotDate;
}

export default function PatientAppointments() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [filter, setFilter] = useState('All');
  const [selectedAppointmentId, setSelectedAppointmentId] = useState(null);
  const [currentPage, setCurrentPage] = useState(1);
  const patientName = user?.name || PROFILE_DEFAULTS.name;

  const filteredAppointments = useMemo(() => {
    if (filter === 'All') return PATIENT_APPOINTMENTS;
    return PATIENT_APPOINTMENTS.filter((item) => item.status.toLowerCase() === filter.toLowerCase());
  }, [filter]);

  const selectedAppointment = useMemo(
    () => filteredAppointments.find((item) => item.id === selectedAppointmentId) || null,
    [filteredAppointments, selectedAppointmentId]
  );
  const paginatedAppointments = useMemo(() => {
    const start = (currentPage - 1) * PAGE_SIZE;
    return filteredAppointments.slice(start, start + PAGE_SIZE);
  }, [currentPage, filteredAppointments]);

  const handleViewToggle = (id) => {
    setSelectedAppointmentId(id);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900">Appointments</h1>
          <p className="text-xs sm:text-sm text-slate-500">Simple row and column view with full details on View click.</p>
        </div>
        <button
          onClick={() => navigate('/consultation/selection')}
          className="rounded-md bg-teal-600 px-4 py-2 text-sm font-medium text-white hover:bg-teal-700"
        >
          Book Consultation
        </button>
      </div>

      <div className="flex flex-wrap gap-2">
        {FILTERS.map((item) => (
          <button
            key={item}
            onClick={() => {
              setFilter(item);
              setCurrentPage(1);
              setSelectedAppointmentId(null);
            }}
            className={`rounded-md border px-3 py-1.5 text-sm ${
              filter === item ? 'border-teal-600 text-teal-700' : 'border-slate-300 text-slate-600'
            }`}
          >
            {item}
          </button>
        ))}
      </div>

      <div className="overflow-x-auto rounded-md border border-slate-200 bg-white -mx-2 sm:mx-0">
        <table className="min-w-full text-xs sm:text-sm">
          <thead className="bg-slate-50">
            <tr>
              <th className="px-3 py-2 text-left font-semibold text-slate-700">Concern</th>
              <th className="px-3 py-2 text-left font-semibold text-slate-700">Patient</th>
              <th className="px-3 py-2 text-left font-semibold text-slate-700">Doctor</th>
              <th className="px-3 py-2 text-left font-semibold text-slate-700">Type</th>
              <th className="px-3 py-2 text-left font-semibold text-slate-700">Date</th>
              <th className="px-3 py-2 text-left font-semibold text-slate-700">Time</th>
              <th className="px-3 py-2 text-left font-semibold text-slate-700">Access</th>
              <th className="px-3 py-2 text-left font-semibold text-slate-700">Status</th>
              <th className="px-3 py-2 text-left font-semibold text-slate-700">Action</th>
            </tr>
          </thead>
          <tbody>
            {paginatedAppointments.map((appointment) => (
              <tr key={appointment.id} className="border-t border-slate-200">
                <td className="px-3 py-2 text-slate-800">{appointment.concern}</td>
                <td className="px-3 py-2 text-slate-700">{patientName}</td>
                <td className="px-3 py-2 text-slate-700">{appointment.doctor}</td>
                <td className="px-3 py-2 text-slate-700">{appointment.type}</td>
                <td className="px-3 py-2 text-slate-700">{appointment.date}</td>
                <td className="px-3 py-2 text-slate-700">{appointment.time}</td>
                <td className="px-3 py-2 text-slate-700">Free</td>
                <td className="px-3 py-2 capitalize text-slate-700">{appointment.status}</td>
                <td className="px-3 py-2">
                  <button
                    onClick={() => handleViewToggle(appointment.id)}
                    className="rounded-md border border-slate-300 px-3 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
                  >
                    View
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <SimplePagination
        currentPage={currentPage}
        totalItems={filteredAppointments.length}
        pageSize={PAGE_SIZE}
        onPageChange={setCurrentPage}
      />

      {filteredAppointments.length === 0 && (
        <div className="rounded-md border border-dashed border-slate-300 bg-white p-4 text-sm text-slate-500">
          No appointments found.
        </div>
      )}

      {selectedAppointment && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-md bg-white p-4">
            <div className="flex items-center justify-between">
              <h2 className="text-sm sm:text-base font-semibold text-slate-900">Appointment Details</h2>
              <button
                type="button"
                onClick={() => setSelectedAppointmentId(null)}
                className="rounded-md border border-slate-300 px-3 py-1 text-xs font-medium text-slate-700"
              >
                Close
              </button>
            </div>
            <div className="mt-3 grid gap-2 text-xs sm:text-sm sm:grid-cols-2">
              <DetailRow label="Patient" value={patientName} />
              <DetailRow label="Concern" value={selectedAppointment.concern} />
              <DetailRow label="Summary" value={selectedAppointment.summary} />
              <DetailRow label="Doctor" value={selectedAppointment.doctor} />
              <DetailRow label="Specialty" value={selectedAppointment.specialty} />
              <DetailRow label="Type" value={selectedAppointment.type} />
              <DetailRow label="Schedule Type" value={selectedAppointment.scheduleType} />
              <DetailRow label="Status" value={selectedAppointment.status} />
              <DetailRow label="Date" value={selectedAppointment.date} />
              <DetailRow label="Time" value={selectedAppointment.time} />
              <DetailRow label="Access" value="Free" />
              <DetailRow label="Privacy" value={selectedAppointment.privacyMode} />
              <DetailRow label="Notification" value={selectedAppointment.notificationLabel} />
              <DetailRow label="Preparation Note" value={selectedAppointment.prepNote} />
              <DetailRow label="Next Step" value={selectedAppointment.nextStep} />
              <DetailRow
                label="Uploaded Documents"
                value={
                  selectedAppointment.type === 'Message'
                    ? 'blood-panel-apr.pdf'
                    : 'No document uploaded for this appointment'
                }
              />
            </div>
            <div className="mt-4 flex flex-wrap gap-2">
              {canJoinAppointment(selectedAppointment) ? (
                <button
                  onClick={() => navigate(getConsultationMeta(selectedAppointment.type).path)}
                  className="rounded-md bg-emerald-600 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-700"
                >
                  Join Now
                </button>
              ) : (
                <button
                  type="button"
                  disabled
                  className="rounded-md bg-slate-300 px-4 py-2 text-sm font-medium text-white"
                >
                  Join on Scheduled Time
                </button>
              )}
              <button
                onClick={() => navigate(getConsultationMeta(selectedAppointment.type).path)}
                className="rounded-md bg-teal-600 px-4 py-2 text-sm font-medium text-white hover:bg-teal-700"
              >
                Open Consultation Flow
              </button>
              <button
                onClick={() => navigate('/patient', { state: { followDoctorId: selectedAppointment.doctorId } })}
                className="rounded-md border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                Follow Same Doctor
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function DetailRow({ label, value }) {
  return (
    <div className="rounded-md border border-slate-200 p-2">
      <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">{label}</p>
      <p className="mt-1 text-sm text-slate-800">{value || '-'}</p>
    </div>
  );
}
