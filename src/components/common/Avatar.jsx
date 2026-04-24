import React from 'react';

export default function Avatar({ name = '', size = 'md', src, online = false, className = '' }) {
  const sizes = {
    xs: 'w-7 h-7 text-base',
    sm: 'w-9 h-9 text-base',
    md: 'w-11 h-11 text-base',
    lg: 'w-14 h-14 text-base',
    xl: 'w-20 h-20 text-xl',
  };

  const initials = name
    .split(' ')
    .map(w => w[0])
    .join('')
    .toUpperCase()
    .slice(0, 2);

  const colors = ['bg-blue-500', 'bg-emerald-500', 'bg-purple-500', 'bg-orange-500', 'bg-pink-500'];
  const colorIndex = name.charCodeAt(0) % colors.length;

  return (
    <div className={`relative inline-flex ${className}`}>
      <div className={`
        ${sizes[size]} rounded-full flex items-center justify-center overflow-hidden
        ${src ? '' : colors[colorIndex] + ' text-white font-semibold'}
        flex-shrink-0
      `}>
        {src ? (
          <img src={src} alt={name} className="w-full h-full object-cover" />
        ) : (
          initials || '?'
        )}
      </div>
      {online && (
        <span className="absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full bg-emerald-500 border-2 border-white" />
      )}
    </div>
  );
}


