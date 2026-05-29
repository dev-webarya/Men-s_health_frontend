import { Download, ExternalLink, FileText, X } from 'lucide-react';
import { resolveBackendUrl } from '../../apis/backendEndpoints';

function isFileLike(file) {
  return typeof File !== 'undefined' && file instanceof File;
}

function getName(file, fallback = 'attachment') {
  if (typeof file === 'string') return file.split('/').pop()?.split('?')[0] || fallback;
  const rawName = file?.name || file?.fileName || file?.filename || file?.attachment_name || '';
  if (rawName) return rawName;
  const rawUrl = file?.url || file?.file_url || file?.download_url || file?.downloadUrl || file?.href || '';
  return rawUrl.split('/').pop()?.split('?')[0] || fallback;
}

function getSize(file) {
  if (typeof file?.size !== 'number' || file.size <= 0) return '';
  if (file.size < 1024) return `${file.size} B`;
  if (file.size < 1024 * 1024) return `${(file.size / 1024).toFixed(1)} KB`;
  return `${(file.size / (1024 * 1024)).toFixed(2)} MB`;
}

function isUrl(value) {
  return typeof value === 'string' && /^(https?:|blob:|data:)/i.test(value);
}

function createTextBlobUrl(name) {
  const blob = new Blob(
    [
      `Demo attachment\n\nFile: ${name}\n\nThe real backend file URL is not attached in this local frontend build yet.`,
    ],
    { type: 'text/plain' },
  );
  return {
    url: URL.createObjectURL(blob),
    revoke: true,
  };
}

function createAttachmentUrl(file) {
  if (isFileLike(file)) {
    return {
      url: URL.createObjectURL(file),
      revoke: true,
    };
  }

  if (file?.dataUrl || file?.url || file?.file_url || file?.download_url || file?.downloadUrl || file?.href) {
    return {
      url: resolveBackendUrl(file.dataUrl || file.url || file.file_url || file.download_url || file.downloadUrl || file.href),
      revoke: false,
    };
  }

  if (isUrl(file)) {
    return {
      url: resolveBackendUrl(file),
      revoke: false,
    };
  }

  return createTextBlobUrl(getName(file));
}

function openAttachment(file) {
  const attachment = createAttachmentUrl(file);
  window.open(attachment.url, '_blank', 'noopener,noreferrer');
  if (attachment.revoke) {
    window.setTimeout(() => URL.revokeObjectURL(attachment.url), 30000);
  }
}

async function downloadAttachment(file) {
  const downloadUrl = resolveBackendUrl(
    typeof file === 'string'
      ? file
      : file?.download_url || file?.downloadUrl || file?.file_url || file?.url || file?.dataUrl || file?.href,
  );
  const attachment = downloadUrl ? { url: downloadUrl, revoke: false } : createAttachmentUrl(file);
  const link = document.createElement('a');
  let objectUrl = '';
  if (/^https?:/i.test(attachment.url)) {
    try {
      const response = await fetch(attachment.url);
      if (response.ok) {
        const blob = await response.blob();
        objectUrl = URL.createObjectURL(blob);
      }
    } catch {
      objectUrl = '';
    }
  }
  link.href = objectUrl || attachment.url;
  link.download = getName(file);
  document.body.appendChild(link);
  link.click();
  link.remove();

  if (objectUrl) {
    window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
  }
  if (attachment.revoke) {
    window.setTimeout(() => URL.revokeObjectURL(attachment.url), 1000);
  }
}

export default function AttachmentActions({
  files = [],
  title,
  emptyText = 'No reports uploaded yet.',
  compact = false,
  allowRemove = false,
  onRemove,
}) {
  const normalizedFiles = Array.from(files || []).filter(Boolean);

  return (
    <div className={compact ? 'space-y-2' : 'space-y-3'}>
      {title && <h4 className="text-sm font-bold text-slate-900">{title}</h4>}

      {normalizedFiles.length === 0 ? (
        <p className="rounded-xl bg-slate-50 p-3 text-sm text-slate-500">{emptyText}</p>
      ) : (
        normalizedFiles.map((file, index) => {
          const name = getName(file, `attachment-${index + 1}`);
          const size = getSize(file);

          return (
            <div
              key={`${name}-${index}`}
              className={`rounded-xl border border-slate-100 bg-slate-50 ${compact ? 'px-2.5 py-2' : 'px-3 py-2.5'}`}
            >
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                <div className="flex min-w-0 flex-1 items-center gap-2">
                  <FileText className="h-4 w-4 shrink-0 text-slate-400" />
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-slate-800">{name}</p>
                    {size && <p className="text-xs text-slate-500">{size}</p>}
                  </div>
                </div>

                <div className="flex flex-wrap gap-1.5">
                  <button
                    type="button"
                    onClick={() => openAttachment(file)}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs font-bold text-slate-700 transition hover:bg-slate-100"
                  >
                    <ExternalLink className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => downloadAttachment(file)}
                    className="inline-flex items-center gap-1 rounded-lg border border-emerald-200 bg-white px-2 py-1 text-xs font-bold text-emerald-700 transition hover:bg-emerald-50"
                  >
                    <Download className="h-3.5 w-3.5" />
                  </button>
                  {allowRemove && (
                    <button
                      type="button"
                      onClick={() => onRemove?.(file)}
                      className="inline-flex items-center gap-1 rounded-lg border border-red-200 bg-white px-2 py-1 text-xs font-bold text-red-600 transition hover:bg-red-50"
                    >
                      <X className="h-3.5 w-3.5" />
                      Remove
                    </button>
                  )}
                </div>
              </div>
            </div>
          );
        })
      )}
    </div>
  );
}
