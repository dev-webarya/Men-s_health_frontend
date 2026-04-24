import React from 'react';

const variants = {
  primary: 'bg-[#00b8a7] hover:bg-[#00897b] text-white shadow-sm',
  secondary: 'bg-white hover:bg-[#f0fdfa] text-[#00897b] border border-[#99f6e4]',
  outline: 'bg-transparent hover:bg-[#f0fdfa] text-[#00897b] border border-[#00b8a7]',
  danger: 'bg-red-500 hover:bg-red-600 text-white shadow-sm',
  ghost: 'bg-transparent hover:bg-slate-100 text-slate-600',
  success: 'bg-emerald-500 hover:bg-emerald-600 text-white shadow-sm',
};

const sizes = {
  sm: 'px-3 py-1.5 text-base',
  md: 'px-5 py-2.5 text-base',
  lg: 'px-7 py-3 text-base',
  xl: 'px-9 py-4 text-base',
};

export default function Button({
  children,
  variant = 'primary',
  size = 'md',
  className = '',
  disabled = false,
  loading = false,
  fullWidth = false,
  onClick,
  type = 'button',
  ...props
}) {
  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled || loading}
      className={`
        inline-flex items-center justify-center gap-2 font-medium rounded-xl
        transition-all duration-200 cursor-pointer select-none
        disabled:opacity-50 disabled:cursor-not-allowed
        ${variants[variant]}
        ${sizes[size]}
        ${fullWidth ? 'w-full' : ''}
        ${className}
      `}
      {...props}
    >
      {loading && (
        <svg className="animate-spin h-4 w-4" fill="none" viewBox="0 0 24 24">
          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
        </svg>
      )}
      {children}
    </button>
  );
}


