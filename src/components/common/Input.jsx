import React from 'react';

export default function Input({
  label,
  type = 'text',
  placeholder,
  value,
  onChange,
  error,
  hint,
  required = false,
  disabled = false,
  prefix,
  suffix,
  className = '',
  ...props
}) {
  return (
    <div className={`flex flex-col gap-1 ${className}`}>
      {label && (
        <label className="text-base font-medium text-slate-700">
          {label} {required && <span className="text-red-500">*</span>}
        </label>
      )}
      <div className="relative flex items-center">
        {prefix && (
          <span className="absolute left-3 text-slate-400 text-base">{prefix}</span>
        )}
        {type === 'textarea' ? (
          <textarea
            value={value}
            onChange={onChange}
            placeholder={placeholder}
            disabled={disabled}
            rows={4}
            className={`
              w-full px-4 py-2.5 rounded-xl border text-base text-slate-800
              placeholder:text-slate-400 outline-none transition-all duration-150
              ${error ? 'border-red-400 focus:border-red-500 focus:ring-2 focus:ring-red-100' : 'border-slate-200 focus:border-blue-400 focus:ring-2 focus:ring-blue-50'}
              ${prefix ? 'pl-9' : ''}
              ${suffix ? 'pr-9' : ''}
              disabled:bg-slate-50 disabled:cursor-not-allowed resize-none
            `}
            {...props}
          />
        ) : (
          <input
            type={type}
            value={value}
            onChange={onChange}
            placeholder={placeholder}
            disabled={disabled}
            className={`
              w-full px-4 py-2.5 rounded-xl border text-base text-slate-800
              placeholder:text-slate-400 outline-none transition-all duration-150
              ${error ? 'border-red-400 focus:border-red-500 focus:ring-2 focus:ring-red-100' : 'border-slate-200 focus:border-blue-400 focus:ring-2 focus:ring-blue-50'}
              ${prefix ? 'pl-9' : ''}
              ${suffix ? 'pr-9' : ''}
              disabled:bg-slate-50 disabled:cursor-not-allowed
            `}
            {...props}
          />
        )}
        {suffix && (
          <span className="absolute right-3 text-slate-400 text-base">{suffix}</span>
        )}
      </div>
      {error && <p className="text-base text-red-500">{error}</p>}
      {hint && !error && <p className="text-base text-slate-400">{hint}</p>}
    </div>
  );
}


