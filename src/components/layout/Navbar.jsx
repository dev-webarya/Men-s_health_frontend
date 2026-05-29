import React, { useEffect, useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import Button from '../common/Button';
import Avatar from '../common/Avatar';
import LoginModal from '../common/LoginModal';
import RegisterModal from '../common/RegisterModal';

const navLinks = [
  { to: '/video?step=landing', label: 'Video Consult' },
  { to: '/audio?step=landing', label: 'Audio Consult' },
  { to: '/chat?step=landing', label: 'Chat Consult' },
  { to: '/message?step=landing', label: 'Message' },
];
const footerLinks = [
  { to: '/about', label: 'About Us' },
  { to: '/contact', label: 'Contact Us' },
];
export default function Navbar() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [loginOpen, setLoginOpen] = useState(false);
  const [registerOpen, setRegisterOpen] = useState(false);
  const { isAuthenticated, user, logout, isDoctor, isAdmin } = useAuth();
  const navigate = useNavigate();
  const dashboardLink = isAdmin ? '/admin' : isDoctor ? '/doctor' : '/patient';

  useEffect(() => {
    const closeMenusOnResize = () => {
      if (window.innerWidth >= 1024) {
        setMenuOpen(false);
      } else {
        setProfileOpen(false);
      }
    };

    window.addEventListener('resize', closeMenusOnResize);
    return () => window.removeEventListener('resize', closeMenusOnResize);
  }, []);

  // Scroll to hero section when clicking navbar links
  const handleNavClick = () => {
    setTimeout(() => {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }, 100);
  };

  const handleLogout = () => {
    logout();
    setProfileOpen(false);
    navigate('/');
  };

  const handleOpenLogin = () => {
    setLoginOpen(true);
    setRegisterOpen(false);
  };

  const handleOpenRegister = () => {
    setRegisterOpen(true);
    setLoginOpen(false);
  };

  const navLinkClass = ({ isActive }) =>
    `rounded-lg px-3 py-2 text-sm font-semibold transition-colors xl:text-base ${
      isActive
        ? 'bg-[#f0fdfa] text-[#00897b]'
        : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
    }`;

  const mobileNavLinkClass = ({ isActive }) =>
    `rounded-xl px-3 py-3 text-base font-semibold transition-colors ${
      isActive ? 'bg-[#f0fdfa] text-[#00897b]' : 'text-slate-700 hover:bg-slate-50'
    }`;

  return (
    <>
    <div className="w-full bg-[#004d47] px-3 py-2 text-center text-xs font-semibold leading-snug tracking-wide text-white/85 sm:px-4 sm:text-sm md:text-base">
      Private men&apos;s health support with secure and discreet consultations
    </div>
    <header className="sticky top-0 z-40 border-b border-slate-100 bg-white shadow-sm">
      <div className="mx-auto w-full max-w-screen-2xl px-3 sm:px-4 lg:px-6 xl:px-8">
        <div className="flex min-h-16 items-center justify-between gap-3 py-2 lg:h-16 lg:py-0">
          {/* Logo */}
          <Link
            to="/"
            onClick={() => setMenuOpen(false)}
            className="flex min-w-0 flex-shrink items-center gap-2 sm:gap-2.5"
            aria-label="MensHealth.Care home"
          >
            <div className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-xl bg-[#00b8a7] sm:h-10 sm:w-10">
              <svg className="h-5 w-5 text-white" fill="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                <path d="M12 1L3 5v6c0 5.55 3.84 10.74 9 12 5.16-1.26 9-6.45 9-12V5l-9-4z" />
              </svg>
            </div>
            <span className="truncate text-lg font-bold text-slate-800 sm:text-xl">
              MensHealth<span className="text-[#00b8a7]">.Care</span>
            </span>
          </Link>

          {/* Desktop Nav */}
          <nav className="hidden min-w-0 flex-1 items-center justify-center gap-0.5 lg:flex xl:gap-1">
            {navLinks.map(link => (
              <NavLink
                key={link.to}
                to={link.to}
                end={link.to === '/'}
                onClick={handleNavClick}
                className={navLinkClass}
              >
                {link.label}
              </NavLink>
            ))}
            <div className="mx-1 h-6 border-r border-slate-200 xl:mx-2"></div>
            {footerLinks.map(link => (
              <NavLink
                key={link.to}
                to={link.to}
                onClick={handleNavClick}
                className={navLinkClass}
              >
                {link.label}
              </NavLink>
            ))}
          </nav>

          {/* Right actions */}
          <div className="hidden flex-shrink-0 items-center gap-2 lg:flex xl:gap-3">
            {isAuthenticated ? (
              <div className="relative">
                <button
                  onClick={() => setProfileOpen(!profileOpen)}
                  className="flex max-w-[170px] items-center gap-2 rounded-xl px-2 py-1.5 transition-colors hover:bg-slate-50 xl:max-w-[210px] xl:px-3"
                  aria-expanded={profileOpen}
                  aria-haspopup="menu"
                >
                  <Avatar name={user?.name || 'User'} src={user?.image || user?.photoUrl} size="sm" />
                  <span className="truncate text-sm font-semibold text-slate-700 xl:text-base">{user?.name?.split(' ')[0] || 'User'}</span>
                  <svg className="h-4 w-4 flex-shrink-0 text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                  </svg>
                </button>
                {profileOpen && (
                  <div className="absolute right-0 mt-2 w-56 overflow-hidden rounded-xl border border-slate-100 bg-white shadow-lg" role="menu">
                    <div className="border-b border-slate-100 px-4 py-3">
                      <p className="truncate text-sm font-bold text-slate-800">{user?.name || 'User'}</p>
                      <p className="text-sm capitalize text-slate-500">{user?.role}</p>
                    </div>
                    <Link to={dashboardLink} onClick={() => setProfileOpen(false)} className="flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50" role="menuitem">
                      Dashboard
                    </Link>
                    <button onClick={handleLogout} className="flex w-full items-center gap-2 px-4 py-2.5 text-left text-sm font-semibold text-red-500 hover:bg-red-50" role="menuitem">
                      Sign Out
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <button onClick={handleOpenLogin} className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-bold text-slate-700 transition-colors hover:bg-slate-50 xl:text-base">Login</button>
            )}
            <button
              onClick={() => navigate('/consultation/selection')}
              className="flex items-center justify-center gap-2 rounded-xl bg-[#00b8a7] px-3 py-2 text-sm font-bold text-white shadow-sm transition-colors hover:bg-[#00897b] xl:px-4 xl:text-base"
            >
              Book Appointment
            </button>
          </div>

          {/* Mobile menu button */}
          <button
            className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-lg text-slate-600 hover:bg-slate-50 lg:hidden"
            onClick={() => setMenuOpen(!menuOpen)}
            aria-label={menuOpen ? 'Close menu' : 'Open menu'}
            aria-expanded={menuOpen}
          >
            <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
              {menuOpen ? (
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              ) : (
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
              )}
            </svg>
          </button>
        </div>
      </div>
      {/* Mobile Menu */}
      {menuOpen && (
        <div className="border-t border-slate-100 bg-white px-3 pb-4 shadow-lg sm:px-4 lg:hidden">
          {isAuthenticated && (
            <div className="mt-3 flex items-center gap-3 rounded-2xl bg-slate-50 px-3 py-3">
              <Avatar name={user?.name || 'User'} src={user?.image || user?.photoUrl} size="sm" />
              <div className="min-w-0">
                <p className="truncate text-sm font-bold text-slate-800">{user?.name || 'User'}</p>
                <p className="text-xs font-semibold capitalize text-slate-500">{user?.role}</p>
              </div>
            </div>
          )}

          <nav className="grid gap-1 pt-3 sm:grid-cols-2">
            {navLinks.map(link => (
              <NavLink
                key={link.to}
                to={link.to}
                end={link.to === '/'}
                onClick={() => { handleNavClick(); setMenuOpen(false); }}
                className={mobileNavLinkClass}
              >
                {link.label}
              </NavLink>
            ))}
            <div className="my-2 border-t border-slate-100 sm:col-span-2"></div>
            {footerLinks.map(link => (
              <NavLink
                key={link.to}
                to={link.to}
                onClick={() => { handleNavClick(); setMenuOpen(false); }}
                className={mobileNavLinkClass}
              >
                {link.label}
              </NavLink>
            ))}
          </nav>

          <button
            onClick={() => { navigate('/consultation/selection'); setMenuOpen(false); }}
            className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-[#00b8a7] px-4 py-3 text-base font-bold text-white transition-colors hover:bg-[#00897b]"
          >
            <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M12 4v16m8-8H4" />
            </svg>
            Book Appointment
          </button>

          <div className="mt-4 flex flex-col gap-2 border-t border-slate-100 pt-4">
            {isAuthenticated ? (
              <>
                <Link to={dashboardLink} onClick={() => setMenuOpen(false)} className="rounded-xl px-3 py-3 text-base font-bold text-[#00897b] hover:bg-[#f0fdfa]">Dashboard</Link>
                <button onClick={() => { handleLogout(); setMenuOpen(false); }} className="rounded-xl px-3 py-3 text-left text-base font-bold text-red-500 hover:bg-red-50">Sign Out</button>
              </>
            ) : (
              <Button variant="primary" size="lg" fullWidth onClick={() => { handleOpenLogin(); setMenuOpen(false); }}>Login</Button>
            )}
          </div>
        </div>
      )}
    </header>
    <LoginModal isOpen={loginOpen} onClose={() => setLoginOpen(false)} onOpenRegister={handleOpenRegister} />
    <RegisterModal isOpen={registerOpen} onClose={() => setRegisterOpen(false)} onSwitchToLogin={handleOpenLogin} />
    </>
  );
}



