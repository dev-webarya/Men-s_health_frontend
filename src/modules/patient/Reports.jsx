import React, { useEffect, useState } from 'react';
import { Eye, Trash2, Upload } from 'lucide-react';
import { patientApi } from '../../apis/backendEndpoints';
import { useAuth } from '../../context/AuthContext';

const TYPE_STYLES = {
  'Lab Report': 'bg-blue-100 text-blue-700',
  Consultation: 'bg-emerald-100 text-emerald-700',
  Prescription: 'bg-purple-100 text-purple-700',
};

function reportTypeToApi(type) {
  return String(type || 'Lab Report').toLowerCase().replace(/\s+/g, '_');
}

function getReportUrl(report) {
  return report?.file_url || report?.url || report?.download_url || '';
}

function getFileName(report) {
  const value = report?.file_name || report?.filename || report?.name;
  return value && String(value).toLowerCase() !== 'string' ? value : '';
}

function displayText(value, fallback = '') {
  const blocked = ['string', 'uploaded document', 'document', 'self uploaded'];
  if (!value || blocked.includes(String(value).trim().toLowerCase())) return fallback;
  return value;
}

export default function PatientReports() {
  const { user } = useAuth();
  const [reports, setReports] = useState([]);
  const [showUpload, setShowUpload] = useState(false);
  const [notice, setNotice] = useState('');
  const [loading, setLoading] = useState(true);
  const [uploadForm, setUploadForm] = useState({
    name: '',
    type: 'Lab Report',
    sensitive: true,
    fileName: '',
    file: null,
  });
  const patientName = displayText(user?.name || user?.full_name, '-');

  useEffect(() => {
    let mounted = true;
    patientApi.getReports()
      .then((items) => {
        if (!mounted) return;
        const nextItems = Array.isArray(items) ? items : [];
        setReports(nextItems);
      })
      .catch((error) => setNotice(error.message || 'Unable to load reports.'))
      .finally(() => {
        if (mounted) setLoading(false);
      });
    return () => {
      mounted = false;
    };
  }, []);

  const handleUpload = async () => {
    if (uploadForm.file) {
      const formData = new FormData();
      formData.append('name', uploadForm.name || uploadForm.fileName || uploadForm.file.name);
      formData.append('report_type', reportTypeToApi(uploadForm.type));
      formData.append('sensitive', String(uploadForm.sensitive));
      formData.append('file', uploadForm.file);
      try {
        const data = await patientApi.uploadReport(formData);
        const nextReports = [data, ...reports];
        setReports(nextReports);
        setShowUpload(false);
        setUploadForm({ name: '', type: 'Lab Report', sensitive: true, fileName: '', file: null });
      } catch (err) {
        setNotice(err.message || 'Upload failed.');
      }
      return;
    }

    setNotice('Please choose a file to upload.');
  };

  const handleDelete = async (reportId) => {
    try {
      await patientApi.deleteReport(reportId);
      const nextReports = reports.filter((report) => String(report.id) !== String(reportId));
      setReports(nextReports);
      setNotice('Report deleted successfully.');
    } catch (err) {
      setNotice(err.message || 'Unable to delete report.');
    }
  };

  const handleView = (report) => {
    const fileUrl = getReportUrl(report);
    if (!fileUrl) {
      setNotice('File URL is not available.');
      return;
    }
    window.open(fileUrl, '_blank', 'noopener,noreferrer');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900">Reports & Documents</h1>
          <p className="mt-1 text-xs sm:text-sm text-slate-500">
            Store private lab reports, consultation summaries, prescriptions, and self-uploaded files in one place.
          </p>
        </div>
        <button
          onClick={() => setShowUpload(true)}
          className="inline-flex items-center gap-2 rounded-2xl border border-teal-200 px-4 py-3 text-sm font-semibold text-teal-700 transition-colors hover:bg-teal-50"
        >
          <Upload className="h-4 w-4" />
          Upload document
        </button>
      </div>

      <div className="grid gap-4 sm:gap-5 lg:grid-cols-3">
        {notice && <div className="lg:col-span-3 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-700">{notice}</div>}
        {loading && <p className="lg:col-span-3 text-sm text-slate-500">Loading reports...</p>}
        <div className="lg:col-span-3 overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm">
          <table className="min-w-full text-sm">
            <thead className="bg-slate-50">
              <tr>
                <th className="px-4 py-3 text-left font-semibold text-slate-700">User Name</th>
                <th className="px-4 py-3 text-left font-semibold text-slate-700">Consult Type</th>
                <th className="px-4 py-3 text-left font-semibold text-slate-700">File</th>
                <th className="px-4 py-3 text-left font-semibold text-slate-700">Date</th>
                <th className="px-4 py-3 text-left font-semibold text-slate-700">Status</th>
                <th className="px-4 py-3 text-left font-semibold text-slate-700">Action</th>
              </tr>
            </thead>
            <tbody>
              {!loading && reports.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-slate-500">
                    No reports found.
                  </td>
                </tr>
              )}
              {reports.map((report) => {
                const rowUserName = displayText(report.user_name, patientName);
                const consultType = displayText(report.consult_type || report.type || report.report_type, '-');
                const status = displayText(report.status || report.sensitivity, '-');
                const fileName = getFileName(report) || '-';

                return (
                  <tr key={report.id} className="border-t border-slate-200">
                    <td className="px-4 py-3 font-medium text-slate-900">{rowUserName}</td>
                    <td className="px-4 py-3">
                      <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${TYPE_STYLES[consultType] || 'bg-slate-100 text-slate-600'}`}>
                        {consultType}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-slate-700">{fileName}</td>
                    <td className="px-4 py-3 text-slate-600">{displayText(report.date, '-')}</td>
                    <td className="px-4 py-3 text-slate-600">{status}</td>
                    <td className="px-4 py-3">
                      <div className="flex flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={() => handleView(report)}
                          className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                        >
                          <Eye className="h-3.5 w-3.5" />
                          View
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(report.id)}
                          className="inline-flex items-center gap-1.5 rounded-md border border-red-200 px-3 py-1.5 text-xs font-medium text-red-600 hover:bg-red-50"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {showUpload && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-md rounded-[28px] bg-white p-6 shadow-xl">
            <div>
              <h2 className="text-lg sm:text-xl font-bold text-slate-900">Upload Document</h2>
              <p className="mt-1 text-xs sm:text-sm text-slate-500">
                Tag sensitive files clearly so they remain protected and easy to identify in your records.
              </p>
            </div>
            <div className="mt-5 space-y-4">
              <input
                value={uploadForm.name}
                onChange={(event) => setUploadForm((prev) => ({ ...prev, name: event.target.value }))}
                placeholder="Document title"
                className="w-full rounded-2xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-teal-500"
              />
              <select
                value={uploadForm.type}
                onChange={(event) => setUploadForm((prev) => ({ ...prev, type: event.target.value }))}
                className="w-full rounded-2xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-teal-500"
              >
                <option>Lab Report</option>
                <option>Consultation</option>
                <option>Prescription</option>
              </select>
              <label className="block cursor-pointer rounded-2xl border border-dashed border-slate-300 p-5 text-center text-sm text-slate-500 transition-colors hover:bg-slate-50">
                {uploadForm.fileName || 'Choose file to upload'}
                <input
                  type="file"
                  className="hidden"
                  onChange={(event) => {
                    const file = event.target.files?.[0] || null;
                    setUploadForm((prev) => ({ ...prev, file, fileName: file?.name || '' }));
                  }}
                />
              </label>
              <label className="flex items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white px-4 py-3">
                <div>
                  <p className="text-sm font-semibold text-slate-700">Mark as Sensitive</p>
                  <p className="text-xs text-slate-500">Use for private lab reports or intimate medical documents.</p>
                </div>
                <input
                  type="checkbox"
                  checked={uploadForm.sensitive}
                  onChange={(event) => setUploadForm((prev) => ({ ...prev, sensitive: event.target.checked }))}
                  className="h-4 w-4"
                />
              </label>
            </div>
            <div className="mt-6 flex gap-3">
              <button
                onClick={() => setShowUpload(false)}
                className="flex-1 rounded-2xl border border-slate-200 px-4 py-3 text-sm font-medium text-slate-600 transition-colors hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                onClick={handleUpload}
                className="flex-1 rounded-2xl bg-teal-600 px-4 py-3 text-sm font-semibold text-white transition-colors hover:bg-teal-700"
              >
                Upload
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
