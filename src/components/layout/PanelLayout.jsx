import React, { useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';

export function PanelLayout({ children, navItems, role = 'patient' }) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const { user, logout, sessionWarning, extendSession } = useAuth();
  const navigate = useNavigate();

  const activeNavClass = {
    patient: 'bg-teal-50 text-teal-700',
    doctor: 'bg-emerald-50 text-emerald-700',
    admin: 'bg-purple-50 text-purple-700',
  };

  const roleLabels = {
    patient: '',
    doctor: 'Doctor Workspace',
   
  };

  const roleBadgeClass = {
    patient: 'bg-teal-50 text-teal-700',
    doctor: 'bg-emerald-50 text-emerald-700',
    admin: 'bg-purple-50 text-purple-700',
  };

  const welcomeCardClass = role === 'patient'
    ? 'border border-teal-100 bg-white text-slate-900 shadow-sm'
    : 'bg-gradient-to-r from-[#003d38] via-[#00554d] to-[#00a896] text-white';
  const welcomeLabelClass = role === 'patient' ? 'text-teal-700' : 'text-teal-100';
  const welcomeBodyClass = role === 'patient' ? 'text-slate-500' : 'text-teal-50/80';

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  const getUserInitials = () => {
    const name = user?.name || 'User';
    return name.split(' ').map((word) => word[0]).join('').slice(0, 2).toUpperCase();
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      <header className="fixed top-0 left-0 right-0 z-50 flex h-16 items-center justify-between border-b border-slate-200 bg-white px-4 shadow-sm sm:px-6">
        <div className="flex items-center gap-2">
          <button
            className="mr-1 rounded-lg p-2 text-slate-600 transition-colors hover:bg-slate-100 lg:hidden"
            onClick={() => setSidebarOpen((value) => !value)}
          >
            <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
            </svg>
          </button>
          <svg className="h-6 w-6 shrink-0 text-teal-600" fill="currentColor" viewBox="0 0 24 24">
            <path d="M12 1L3 5v6c0 5.55 3.84 10.74 9 12 5.16-1.26 9-6.45 9-12V5l-9-4z" />
          </svg>
          <div>
            <span className="text-base font-bold text-slate-800">MensHealth.Care</span>
            {roleLabels[role] && (
              <p className="hidden text-[11px] font-semibold uppercase tracking-[0.18em] text-slate-400 sm:block">
                {roleLabels[role]}
              </p>
            )}
          </div>
        </div>

        <div className="flex items-center gap-3">
          {roleLabels[role] && (
            <span className={`hidden rounded-full px-3 py-1 text-[11px] font-semibold sm:inline-flex ${roleBadgeClass[role] || 'bg-slate-100 text-slate-700'}`}>
              {roleLabels[role]}
            </span>
          )}
          {user?.image || user?.photoUrl ? (
            <img src={user.image || user.photoUrl} alt={user?.name || 'User'} className="h-8 w-8 shrink-0 rounded-lg object-cover" />
          ) : (
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-teal-100">
              <span className="text-xs font-bold text-teal-700">{getUserInitials()}</span>
            </div>
          )}
          <span className="hidden text-sm font-semibold text-slate-800 sm:block">{user?.name || 'User'}</span>
        </div>
      </header>

      <div className="flex flex-1 pt-16">
        {sidebarOpen && (
          <div className="fixed inset-0 z-30 bg-black/30 lg:hidden" onClick={() => setSidebarOpen(false)} />
        )}

        <aside className={`
          fixed top-16 bottom-0 left-0 z-40 flex w-64 flex-col border-r border-slate-200 bg-white shadow-sm
          transform transition-transform duration-200
          lg:sticky lg:top-16 lg:h-[calc(100vh-4rem)] lg:translate-x-0
          ${sidebarOpen ? 'translate-x-0' : '-translate-x-full'}
        `}>
         
          <nav className="flex-1 space-y-0.5 overflow-y-auto px-3 py-4">
            {navItems.map((item, idx) => {
              if (item.divider) {
                return (
                  <div key={`divider-${idx}`} className="first:pt-1 px-3 pb-1 pt-4">
                    <p className="text-xs font-bold uppercase tracking-widest text-slate-400">{item.label}</p>
                  </div>
                );
              }

              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  onClick={() => setSidebarOpen(false)}
                  className={({ isActive }) =>
                    `flex items-center justify-between rounded-lg px-3 py-2.5 text-[15px] font-medium transition-colors duration-150 ${
                      isActive
                        ? activeNavClass[role]
                        : 'text-slate-700 hover:bg-slate-50 hover:text-slate-900'
                    }`
                  }
                >
                  <span>{item.label}</span>
                  {item.badge && (
                    <span className={`inline-flex h-5 min-w-5 items-center justify-center rounded-full px-1 text-xs font-bold ${
                      item.badgeColor || 'bg-slate-100 text-slate-700'
                    }`}>
                      {item.badge}
                    </span>
                  )}
                </NavLink>
              );
            })}
          </nav>

          <div className="mt-auto border-t border-slate-200 p-4">
            <button
              onClick={handleLogout}
              className="flex w-full items-center justify-center gap-2 rounded-lg bg-red-500 px-4 py-3 text-sm font-semibold text-white transition-colors duration-150 hover:bg-red-600"
            >
              <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
              </svg>
              Sign Out
            </button>
          </div>
        </aside>

        <main className="min-w-0 flex-1 overflow-y-auto bg-slate-50">
          <div className="mx-auto max-w-[1440px] p-4 sm:p-6">
            {children}
          </div>
        </main>
      </div>

      {sessionWarning && (
        <div className="fixed bottom-6 right-6 z-50 w-full max-w-xs rounded-xl border border-orange-200 bg-white p-4 shadow-xl">
          <div className="flex items-start gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-orange-100 text-lg">!</div>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold text-slate-800">Session expiring soon</p>
              <p className="mt-0.5 text-xs leading-relaxed text-slate-500">
                You&apos;ll be logged out in under 2 minutes due to inactivity.
              </p>
              <div className="mt-3 flex gap-2">
                <button
                  onClick={extendSession}
                  className="flex-1 rounded-lg bg-teal-600 px-3 py-2 text-xs font-semibold text-white transition-colors hover:bg-teal-700"
                >
                  Stay Logged In
                </button>
                <button
                  onClick={handleLogout}
                  className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-medium text-slate-500 transition-colors hover:bg-slate-50"
                >
                  Logout
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
