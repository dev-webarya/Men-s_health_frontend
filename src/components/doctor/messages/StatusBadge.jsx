import { AlertCircle, Check, Clock, Lock, FileText, Calendar, ArrowRight } from 'lucide-react';

const STATUS_CONFIG = {
  awaiting_doctor_reply: {
    label: 'Awaiting My Reply',
    icon: Clock,
    bgColor: 'bg-amber-50',
    textColor: 'text-amber-700',
    borderColor: 'border-amber-200',
    dotColor: 'bg-amber-500',
  },
  awaiting_patient_reply: {
    label: 'Awaiting Patient',
    icon: Clock,
    bgColor: 'bg-blue-50',
    textColor: 'text-blue-700',
    borderColor: 'border-blue-200',
    dotColor: 'bg-blue-500',
  },
  open: {
    label: 'Open',
    icon: AlertCircle,
    bgColor: 'bg-emerald-50',
    textColor: 'text-emerald-700',
    borderColor: 'border-emerald-200',
    dotColor: 'bg-emerald-500',
  },
  closed: {
    label: 'Closed',
    icon: Lock,
    bgColor: 'bg-slate-50',
    textColor: 'text-slate-700',
    borderColor: 'border-slate-200',
    dotColor: 'bg-slate-500',
  },
  prescription_shared: {
    label: 'Prescription Shared',
    icon: FileText,
    bgColor: 'bg-purple-50',
    textColor: 'text-purple-700',
    borderColor: 'border-purple-200',
    dotColor: 'bg-purple-500',
  },
  followup_recommended: {
    label: 'Follow-up Recommended',
    icon: Calendar,
    bgColor: 'bg-pink-50',
    textColor: 'text-pink-700',
    borderColor: 'border-pink-200',
    dotColor: 'bg-pink-500',
  },
  converted_to_consultation: {
    label: 'Converted',
    icon: ArrowRight,
    bgColor: 'bg-indigo-50',
    textColor: 'text-indigo-700',
    borderColor: 'border-indigo-200',
    dotColor: 'bg-indigo-500',
  },
  free_first_message: {
    label: 'Free Message',
    icon: Check,
    bgColor: 'bg-teal-50',
    textColor: 'text-teal-700',
    borderColor: 'border-teal-200',
    dotColor: 'bg-teal-500',
  },
};

export default function StatusBadge({ status = 'open', variant = 'default', size = 'md' }) {
  const config = STATUS_CONFIG[status] || STATUS_CONFIG.open;
  const Icon = config.icon;

  if (variant === 'dot') {
    return (
      <div className={`inline-block h-2.5 w-2.5 rounded-full ${config.dotColor}`} title={config.label} />
    );
  }

  if (variant === 'pill') {
    const sizeClass = size === 'sm' ? 'px-2 py-1 text-xs' : 'px-3 py-1.5 text-sm';
    return (
      <span className={`inline-flex items-center gap-1.5 rounded-full ${config.bgColor} ${config.textColor} font-semibold ${sizeClass}`}>
        <Icon className={size === 'sm' ? 'h-3 w-3' : 'h-4 w-4'} />
        {config.label}
      </span>
    );
  }

  if (variant === 'badge') {
    return (
      <span className={`inline-flex items-center gap-1.5 rounded-lg border ${config.borderColor} ${config.bgColor} ${config.textColor} px-2.5 py-1 text-xs font-semibold`}>
        {config.label}
      </span>
    );
  }

  // Default variant - full badge with icon and label
  return (
    <div className={`inline-flex items-center gap-2 rounded-lg border ${config.borderColor} ${config.bgColor} ${config.textColor} px-3 py-2`}>
      <Icon className="h-4 w-4" />
      <span className="font-semibold">{config.label}</span>
    </div>
  );
}
