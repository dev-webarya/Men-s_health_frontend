const LATEST_APPOINTMENT_KEY = 'latestAppointment';

const toDataUrl = (file) =>
  new Promise((resolve) => {
    if (!(file instanceof File)) {
      resolve(null);
      return;
    }

    const reader = new FileReader();
    reader.onload = () => resolve(typeof reader.result === 'string' ? reader.result : null);
    reader.onerror = () => resolve(null);
    reader.readAsDataURL(file);
  });

export async function serializeUploads(files = []) {
  const serialized = await Promise.all(
    files.map(async (file, index) => {
      const name = file?.name || `file-${index + 1}`;
      const type = file?.type || '';
      const size = typeof file?.size === 'number' ? file.size : 0;
      const dataUrl = await toDataUrl(file);

      return {
        id: `${Date.now()}-${index}`,
        name,
        type,
        size,
        dataUrl,
        isImage: type.startsWith('image/'),
        isPdf: type === 'application/pdf' || name.toLowerCase().endsWith('.pdf'),
      };
    })
  );

  return serialized;
}

export function getLatestAppointment() {
  try {
    const raw = localStorage.getItem(LATEST_APPOINTMENT_KEY);
    if (!raw) return null;
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

export function saveLatestAppointment(data) {
  localStorage.setItem(LATEST_APPOINTMENT_KEY, JSON.stringify(data));
}

export async function buildLatestAppointmentData(intakeData = {}, consultationType = 'Consultation') {
  const uploads = await serializeUploads(intakeData.files || []);
  const fallbackName = intakeData.fullName?.trim() || 'Patient';
  const fallbackAlias = intakeData.aliasName?.trim() || 'Anonymous Patient';

  return {
    patient: {
      name: fallbackName,
      alias: fallbackAlias,
      age: intakeData.age || '-',
      dob: intakeData.dob || '-',
      gender: intakeData.gender || '-',
      language: intakeData.language || '-',
      isAlias: Boolean(intakeData.useAlias),
    },
    consultation: {
      type: consultationType,
      category: intakeData.concernCategory || '-',
      title: intakeData.issueTitle?.trim() || intakeData.concernCategory || '-',
      description: intakeData.description?.trim() || '-',
      duration: intakeData.duration || '-',
      severity: intakeData.severity || '-',
      medications: intakeData.medications?.trim() || '-',
      previousDiagnosis: intakeData.previousDiagnosis?.trim() || '-',
    },
    timing: {
      type: intakeData.consultationType || 'instant',
      date: intakeData.scheduleDate || '',
      time: intakeData.scheduleTime || '',
    },
    uploads,
    createdAt: new Date().toISOString(),
  };
}
