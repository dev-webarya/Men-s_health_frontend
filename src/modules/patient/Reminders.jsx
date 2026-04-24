import React, { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { FOLLOW_UP_REMINDERS, PROFILE_DEFAULTS, getConsultationMeta } from './patientPanelData';
import SimplePagination from './components/SimplePagination';

const PAGE_SIZE = 5;

export default function PatientReminders() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [selectedReminderId, setSelectedReminderId] = React.useState(null);
  const [currentPage, setCurrentPage] = React.useState(1);
  const patientName = user?.name || PROFILE_DEFAULTS.name;

  const selectedReminder = useMemo(
    () => FOLLOW_UP_REMINDERS.find((item) => item.id === selectedReminderId) || null,
    [selectedReminderId]
  );
  const paginatedReminders = useMemo(() => {
    const start = (currentPage - 1) * PAGE_SIZE;
    return FOLLOW_UP_REMINDERS.slice(start, start + PAGE_SIZE);
  }, [currentPage]);

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Reminders</h1>
          <p className="text-sm text-slate-500">Simple row and column view with details on View click.</p>
        </div>
        <button
          onClick={() => navigate('/patient/settings')}
          className="rounded-md border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
        >
          Settings
        </button>
      </div>

      <div className="overflow-x-auto rounded-md border border-slate-200 bg-white">
        <table className="min-w-full text-sm">
          <thead className="bg-slate-50">
            <tr>
              <th className="px-3 py-2 text-left font-semibold text-slate-700">Title</th>
              <th className="px-3 py-2 text-left font-semibold text-slate-700">Patient</th>
              <th className="px-3 py-2 text-left font-semibold text-slate-700">Doctor</th>
              <th className="px-3 py-2 text-left font-semibold text-slate-700">Type</th>
              <th className="px-3 py-2 text-left font-semibold text-slate-700">Due Date</th>
              <th className="px-3 py-2 text-left font-semibold text-slate-700">Priority</th>
              <th className="px-3 py-2 text-left font-semibold text-slate-700">Status</th>
              <th className="px-3 py-2 text-left font-semibold text-slate-700">Action</th>
            </tr>
          </thead>
          <tbody>
            {paginatedReminders.map((reminder) => (
              <tr key={reminder.id} className="border-t border-slate-200">
                <td className="px-3 py-2 text-slate-800">{reminder.title}</td>
                <td className="px-3 py-2 text-slate-700">{patientName}</td>
                <td className="px-3 py-2 text-slate-700">{reminder.doctor}</td>
                <td className="px-3 py-2 text-slate-700">{reminder.type}</td>
                <td className="px-3 py-2 text-slate-700">{reminder.dueDate}</td>
                <td className="px-3 py-2 text-slate-700">{reminder.priority}</td>
                <td className="px-3 py-2 text-slate-700">{reminder.status}</td>
                <td className="px-3 py-2">
                  <button
                    onClick={() => setSelectedReminderId(reminder.id)}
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
        totalItems={FOLLOW_UP_REMINDERS.length}
        pageSize={PAGE_SIZE}
        onPageChange={setCurrentPage}
      />

      {selectedReminder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-md bg-white p-4">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold text-slate-900">Reminder Details</h2>
              <button
                type="button"
                onClick={() => setSelectedReminderId(null)}
                className="rounded-md border border-slate-300 px-3 py-1 text-xs font-medium text-slate-700"
              >
                Close
              </button>
            </div>
            <div className="mt-3 grid gap-2 text-sm sm:grid-cols-2">
              <DetailRow label="Patient" value={patientName} />
              <DetailRow label="Title" value={selectedReminder.title} />
              <DetailRow label="Type" value={selectedReminder.type} />
              <DetailRow label="Doctor" value={selectedReminder.doctor} />
              <DetailRow label="Source" value={selectedReminder.source} />
              <DetailRow label="Due Date" value={selectedReminder.dueDate} />
              <DetailRow label="Priority" value={selectedReminder.priority} />
              <DetailRow label="Status" value={selectedReminder.status} />
              <DetailRow label="Note" value={selectedReminder.note} />
            </div>
            <div className="mt-4 flex gap-2">
              <button
                onClick={() => navigate(getConsultationMeta(selectedReminder.type).path)}
                className="rounded-md bg-teal-600 px-4 py-2 text-sm font-medium text-white hover:bg-teal-700"
              >
                Open Flow
              </button>
              <button
                onClick={() => navigate('/patient/appointments')}
                className="rounded-md border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                Appointments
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
