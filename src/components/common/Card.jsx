import React from 'react';

export default function Card({ children, className = '', hover = false, padding = true }) {
  return (
    <div className={`
      bg-white rounded-2xl shadow-sm border border-slate-100
      ${hover ? 'hover:shadow-md hover:-translate-y-0.5 transition-all duration-200 cursor-pointer' : ''}
      ${padding ? 'p-6' : ''}
      ${className}
    `}>
      {children}
    </div>
  );
}

export function CardHeader({ title, subtitle, action, className = '' }) {
  return (
    <div className={`flex items-start justify-between mb-4 ${className}`}>
      <div>
        <h3 className="text-base font-semibold text-slate-800">{title}</h3>
        {subtitle && <p className="text-base text-slate-500 mt-0.5">{subtitle}</p>}
      </div>
      {action && <div>{action}</div>}
    </div>
  );
}

export function StatCard({ label, value, icon, change, color = 'blue' }) {
  const colors = {
    blue: 'bg-blue-50 text-blue-600',
    green: 'bg-emerald-50 text-emerald-600',
    orange: 'bg-orange-50 text-orange-600',
    purple: 'bg-purple-50 text-purple-600',
    red: 'bg-red-50 text-red-600',
  };
  return (
    <Card>
      <div className="flex items-center justify-between">
        <div>
          <p className="text-base text-slate-500 mb-1">{label}</p>
          <p className="text-xl font-bold text-slate-800">{value}</p>
          {change && (
            <p className={`text-base mt-1 ${change > 0 ? 'text-emerald-600' : 'text-red-500'}`}>
              {change > 0 ? '↑' : '↓'} {Math.abs(change)}% from last month
            </p>
          )}
        </div>
        {icon && (
          <div className={`w-12 h-12 rounded-xl flex items-center justify-center text-base ${colors[color]}`}>
            {icon}
          </div>
        )}
      </div>
    </Card>
  );
}


