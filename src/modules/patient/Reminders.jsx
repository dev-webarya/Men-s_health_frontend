import React, { useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { patientApi } from '../../apis/backendEndpoints';
import { PATIENT_DOCTOR_DIRECTORY, PROFILE_DEFAULTS, getConsultationMeta } from './patientPanelData';
import SimplePagination from './components/SimplePagination';

const PAGE_SIZE = 5;
export default function PatientReminders() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [reminders, setReminders] = React.useState([]);
  const [selectedReminderId, setSelectedReminderId] = React.useState(null);
  const [currentPage, setCurrentPage] = React.useState(1);
  const [notice, setNotice] = React.useState('');
  const [loading, setLoading] = React.useState(true);
  const [showCreate, setShowCreate] = React.useState(false);
  const [creating, setCreating] = React.useState(false);
  const [reminderForm, setReminderForm] = React.useState({
    reminder_type: 'follow_up',
    reminder_date: '',
    reminder_time: '',
    notes: '',
  });
  const patientName = user?.name || PROFILE_DEFAULTS.name;

  const selectedReminder = useMemo(
    () => reminders.find((item) => String(item.id) === String(selectedReminderId)) || null,
    [reminders, selectedReminderId]
  );

  const getReminderDoctor = (reminder) => {
    if (!reminder || reminder.doctor === 'System') return null;
    return Object.values(PATIENT_DOCTOR_DIRECTORY).find(
      (doctor) => doctor.name === reminder.doctor || String(doctor.id) === String(reminder.doctorId)
    ) || null;
  };

  const handleConnectSameDoctor = (reminder) => {
    const doctor = getReminderDoctor(reminder);
    if (!doctor) return;

    navigate('/patient', {
      state: {
        followDoctorId: doctor.id,
        followDoctor: {
          id: String(doctor.id),
          name: doctor.name,
          specialty: doctor.specialty,
          lastConsultationModeValue: String(reminder.type || 'video').toLowerCase(),
          lastConsultationMode: reminder.type || 'Video',
          lastConcern: reminder.title,
          lastConsultationDate: reminder.dueDate,
          available: doctor.available,
          availabilityLabel: doctor.availabilityLabel,
          nextAvailable: doctor.nextAvailable,
        },
      },
    });
  };

  const handleConnectOtherDoctor = (reminder) => {
    navigate(getConsultationMeta(reminder.type).path, {
      state: {
        fromReminder: true,
        reminderTitle: reminder.title,
        preferredMode: reminder.type,
      },
    });
  };

  const paginatedReminders = useMemo(() => {
    const start = (currentPage - 1) * PAGE_SIZE;
    return reminders.slice(start, start + PAGE_SIZE);
  }, [currentPage, reminders]);

  useEffect(() => {
    let mounted = true;
    patientApi.getReminders()
      .then((items) => {
        if (!mounted) return;
        setReminders(Array.isArray(items) ? items : []);
      })
      .catch((error) => setNotice(error.message || 'Unable to load reminders.'))
      .finally(() => {
        if (mounted) setLoading(false);
      });
    return () => {
      mounted = false;
    };
  }, []);

  const handleCreateReminder = async () => {
    if (!reminderForm.reminder_date) {
      setNotice('Please select a reminder date.');
      return;
    }
    setCreating(true);
    setNotice('');
    try {
      const reminder = await patientApi.createReminder(reminderForm);
      setReminders((prev) => [reminder, ...prev]);
      setSelectedReminderId(reminder.id);
      setShowCreate(false);
      setReminderForm({
        reminder_type: 'follow_up',
        reminder_date: '',
        reminder_time: '',
        notes: '',
      });
      setNotice('Reminder created.');
    } catch (err) {
      setNotice(err.message || 'Unable to create reminder.');
    } finally {
      setCreating(false);
    }
  };

  const handleMarkCompleted = async (reminder) => {
    try {
      await patientApi.updateReminder(reminder.id, {
        reminder_date: reminder.reminder_date || reminder.dueDate,
        reminder_time: reminder.reminder_time || '',
        notes: reminder.note || reminder.notes || '',
      });
      setReminders((prev) => prev.map((item) => (
        String(item.id) === String(reminder.id) ? { ...item, status: 'completed' } : item
      )));
      setNotice('Reminder updated.');
    } catch (err) {
      setNotice(err.message || 'Unable to update reminder.');
    }
  };

  const handleDeleteReminder = async (reminder) => {
    try {
      await patientApi.deleteReminder(reminder.id);
      setReminders((prev) => prev.filter((item) => String(item.id) !== String(reminder.id)));
      setSelectedReminderId(null);
      setNotice('Reminder deleted.');
    } catch (err) {
      setNotice(err.message || 'Unable to delete reminder.');
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Reminders</h1>
          <p className="text-sm text-slate-500">Simple row and column view with details on View click.</p>
        </div>
        <button
          onClick={() => setShowCreate(true)}
          className="rounded-md border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
        >
          Add Reminder
        </button>
      </div>

      <div className="overflow-x-auto rounded-md border border-slate-200 bg-white">
        {notice && <div className="border-b border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-700">{notice}</div>}
        {loading && <div className="border-b border-slate-200 px-4 py-3 text-sm text-slate-500">Loading reminders...</div>}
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
            {!loading && paginatedReminders.length === 0 && (
              <tr>
                <td colSpan={8} className="px-3 py-6 text-center text-sm text-slate-500">
                  No reminders found.
                </td>
              </tr>
            )}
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
        totalItems={reminders.length}
        pageSize={PAGE_SIZE}
        onPageChange={setCurrentPage}
      />

      {showCreate && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-md rounded-md bg-white p-4">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold text-slate-900">Create Reminder</h2>
              <button
                type="button"
                onClick={() => setShowCreate(false)}
                className="rounded-md border border-slate-300 px-3 py-1 text-xs font-medium text-slate-700"
              >
                Close
              </button>
            </div>
            <div className="mt-4 space-y-3">
              <select
                value={reminderForm.reminder_type}
                onChange={(event) => setReminderForm((prev) => ({ ...prev, reminder_type: event.target.value }))}
                className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
              >
                <option value="follow_up">Follow-up</option>
                <option value="medication">Medication</option>
                <option value="appointment">Appointment</option>
              </select>
              <input
                type="date"
                value={reminderForm.reminder_date}
                onChange={(event) => setReminderForm((prev) => ({ ...prev, reminder_date: event.target.value }))}
                className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
              />
              <input
                type="time"
                value={reminderForm.reminder_time}
                onChange={(event) => setReminderForm((prev) => ({ ...prev, reminder_time: event.target.value }))}
                className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
              />
              <textarea
                value={reminderForm.notes}
                onChange={(event) => setReminderForm((prev) => ({ ...prev, notes: event.target.value }))}
                rows={4}
                placeholder="Reminder note"
                className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <button
              type="button"
              onClick={handleCreateReminder}
              disabled={creating}
              className="mt-4 w-full rounded-md bg-teal-600 px-4 py-2 text-sm font-medium text-white hover:bg-teal-700 disabled:opacity-60"
            >
              {creating ? 'Creating...' : 'Create Reminder'}
            </button>
          </div>
        </div>
      )}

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
            <div className="mt-4 flex flex-col gap-2 sm:flex-row">
              <button
                onClick={() => handleConnectSameDoctor(selectedReminder)}
                disabled={!getReminderDoctor(selectedReminder)}
                className="rounded-md bg-teal-600 px-4 py-2 text-sm font-medium text-white hover:bg-teal-700 disabled:cursor-not-allowed disabled:bg-slate-300 disabled:text-slate-500"
              >
                Connect with same doctor
              </button>
              <button
                onClick={() => handleConnectOtherDoctor(selectedReminder)}
                className="rounded-md border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                Connect with other doctor
              </button>
              <button
                onClick={() => navigate('/patient/appointments')}
                className="rounded-md border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                Appointments
              </button>
              <button
                onClick={() => handleMarkCompleted(selectedReminder)}
                className="rounded-md border border-emerald-300 px-4 py-2 text-sm font-medium text-emerald-700 hover:bg-emerald-50"
              >
                Mark completed
              </button>
              <button
                onClick={() => handleDeleteReminder(selectedReminder)}
                className="rounded-md border border-red-300 px-4 py-2 text-sm font-medium text-red-700 hover:bg-red-50"
              >
                Delete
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
