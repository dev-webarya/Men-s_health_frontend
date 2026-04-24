import React from 'react';

const variants = {
  blue: 'bg-blue-100 text-blue-700',
  green: 'bg-emerald-100 text-emerald-700',
  red: 'bg-red-100 text-red-700',
  yellow: 'bg-yellow-100 text-yellow-700',
  purple: 'bg-purple-100 text-purple-700',
  slate: 'bg-slate-100 text-slate-600',
  orange: 'bg-orange-100 text-orange-700',
};

export default function Badge({ children, variant = 'blue', className = '', dot = false }) {
  return (
    <span className={`
      inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-base font-medium
      ${variants[variant]}
      ${className}
    `}>
      {dot && <span className={`w-1.5 h-1.5 rounded-full bg-current`} />}
      {children}
    </span>
  );
}

export function StatusBadge({ status }) {
  const statusMap = {
    pending: { variant: 'yellow', label: 'Pending' },
    confirmed: { variant: 'blue', label: 'Confirmed' },
    ongoing: { variant: 'green', label: 'Ongoing' },
    completed: { variant: 'slate', label: 'Completed' },
    cancelled: { variant: 'red', label: 'Cancelled' },
  };
  const config = statusMap[status] || { variant: 'slate', label: status };
  return <Badge variant={config.variant} dot>{config.label}</Badge>;
}


