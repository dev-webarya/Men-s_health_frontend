import React, { useState, useEffect } from 'react';

function LiveWaitTime({ createdAt, className = 'text-xs font-medium text-slate-400' }) {
  const [displayTime, setDisplayTime] = useState(() => formatSubmittedTime(createdAt));

  useEffect(() => {
    setDisplayTime(formatSubmittedTime(createdAt));

    const interval = setInterval(() => {
      setDisplayTime(formatSubmittedTime(createdAt));
    }, 60000);

    return () => clearInterval(interval);
  }, [createdAt]);

  return <p className={className}>{displayTime}</p>;
}

export function formatSubmittedTime(createdAt) {
  const createdTime = new Date(createdAt || Date.now());
  if (Number.isNaN(createdTime.getTime())) return '-';

  return createdTime.toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

/**
 * Format wait time from creation timestamp
 * Shows: "Just now", "X min ago", "X hrs ago", "X days ago"
 */
export function formatWaitTime(createdAt) {
  const createdTime = new Date(createdAt || Date.now()).getTime();
  const diffMs = Math.max(0, Date.now() - createdTime);
  const minutes = Math.floor(diffMs / 60000);

  if (minutes < 1) return 'Just now';
  if (minutes < 60) return `${minutes} min ago`;

  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} hr${hours > 1 ? 's' : ''} ago`;

  const days = Math.floor(hours / 24);
  return `${days} day${days > 1 ? 's' : ''} ago`;
}

export default LiveWaitTime;
