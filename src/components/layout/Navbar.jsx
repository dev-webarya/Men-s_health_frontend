import React, { useState } from 'react';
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
  const { isAuthenticated, user, logout, isPatient, isDoctor, isAdmin } = useAuth();
  const navigate = useNavigate();
  const dashboardLink = isAdmin ? '/admin' : isDoctor ? '/doctor' : '/patient';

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
  return (
    <>
    <div className="w-full bg-[#004d47] text-white/80 text-center py-2 px-4 text-base font-medium tracking-wide">
      Private men&apos;s health support with secure and discreet consultations
    </div>
    <header className="sticky top-0 z-40 bg-white border-b border-slate-100 shadow-sm">
      <div className="max-w-8xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Logo */}
          <Link to="/" className="flex items-center gap-2.5 flex-shrink-0">
            <div className="w-9 h-9 bg-[#00b8a7] rounded-xl flex items-center justify-center">
              <svg className="w-5 h-5 text-white" fill="currentColor" viewBox="0 0 24 24">
                <path d="M12 1L3 5v6c0 5.55 3.84 10.74 9 12 5.16-1.26 9-6.45 9-12V5l-9-4z" />
              </svg>
            </div>
            <span className="text-xl font-bold text-slate-800">MensHealth<span className="text-[#00b8a7]">.Care</span></span>
          </Link>
          {/* Desktop Nav */}
          <nav className="hidden md:flex items-center gap-1">
            {navLinks.map(link => (
              <NavLink
                key={link.to}
                to={link.to}
                end={link.to === '/'}
                onClick={handleNavClick}
                className={({ isActive }) =>
                  `px-3 py-2 rounded-lg text-base font-medium transition-colors ${isActive ? 'bg-[#f0fdfa] text-[#00897b]' : 'text-slate-600 hover:bg-slate-50 hover:text-slate-800'}`
                }
              >
                {link.label}
              </NavLink>
            ))}
            <div className="h-6 border-r border-slate-200 mx-1"></div>
            {footerLinks.map(link => (
              <NavLink
                key={link.to}
                to={link.to}
                onClick={handleNavClick}
                className={({ isActive }) =>
                  `px-3 py-2 rounded-lg text-base font-medium transition-colors ${isActive ? 'bg-[#f0fdfa] text-[#00897b]' : 'text-slate-600 hover:bg-slate-50 hover:text-slate-800'}`
                }
              >
                {link.label}
              </NavLink>
            ))}
          </nav>
          {/* Right actions */}
          <div className="hidden md:flex items-center gap-3">
           
            {isAuthenticated ? (
              <div className="relative">
                <button
                  onClick={() => setProfileOpen(!profileOpen)}
                  className="flex items-center gap-2 px-3 py-1.5 rounded-xl hover:bg-slate-50 transition-colors"
                >
                  <Avatar name={user?.name || 'User'} size="sm" />
                  <span className="text-base font-medium text-slate-700">{user?.name?.split(' ')[0]}</span>
                  <svg className="w-4 h-4 text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                  </svg>
                </button>
                {profileOpen && (
                  <div className="absolute right-0 mt-2 w-48 bg-white border border-slate-100 rounded-xl shadow-lg overflow-hidden">
                    <div className="px-4 py-3 border-b border-slate-100">
                      <p className="text-base font-semibold text-slate-800">{user?.name}</p>
                      <p className="text-base text-slate-500 capitalize">{user?.role}</p>
                    </div>
                    <Link to={dashboardLink} onClick={() => setProfileOpen(false)} className="flex items-center gap-2 px-4 py-2.5 text-base text-slate-700 hover:bg-slate-50">
                      Dashboard
                    </Link>
                    <button onClick={handleLogout} className="w-full flex items-center gap-2 px-4 py-2.5 text-base text-red-500 hover:bg-red-50">
                      Sign Out
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <>
                <button onClick={() => setLoginOpen(true)} className="text-base font-semibold text-slate-700 border border-slate-200 px-4 py-2 rounded-xl hover:bg-slate-50 transition-colors">Login</button>
              </>
            )}
             <button
              onClick={() => navigate('/consultation/selection')}
              className="flex items-center gap-2 bg-[#00b8a7] hover:bg-[#00897b] text-white text-base font-semibold px-4 py-2 rounded-xl transition-colors shadow-sm"
            >
              
              Book Appointment
            </button>
          </div>
          {/* Mobile menu button */}
          <button
            className="md:hidden p-2 rounded-lg text-slate-600 hover:bg-slate-50"
            onClick={() => setMenuOpen(!menuOpen)}
          >
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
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
        <div className="md:hidden border-t border-slate-100 bg-white pb-4 px-4">
          <nav className="flex flex-col gap-1 pt-3">
            {navLinks.map(link => (
              <NavLink
                key={link.to}
                to={link.to}
                end={link.to === '/'}
                onClick={() => { handleNavClick(); setMenuOpen(false); }}
                className={({ isActive }) =>
                  `px-3 py-2.5 rounded-lg text-base font-medium ${isActive ? 'bg-[#f0fdfa] text-[#00897b]' : 'text-slate-600 hover:bg-slate-50'}`
                }
              >
                {link.label}
              </NavLink>
            ))}
            <div className="border-t border-slate-100 my-2"></div>
            {footerLinks.map(link => (
              <NavLink
                key={link.to}
                to={link.to}
                onClick={() => { handleNavClick(); setMenuOpen(false); }}
                className={({ isActive }) =>
                  `px-3 py-2.5 rounded-lg text-base font-medium ${isActive ? 'bg-[#f0fdfa] text-[#00897b]' : 'text-slate-600 hover:bg-slate-50'}`
                }
              >
                {link.label}
              </NavLink>
            ))}
          </nav>
          <button
            onClick={() => { navigate('/consultation/selection'); setMenuOpen(false); }}
            className="mt-4 w-full flex items-center justify-center gap-2 bg-[#00b8a7] hover:bg-[#00897b] text-white text-base font-semibold px-4 py-3 rounded-xl transition-colors"
          >
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M12 4v16m8-8H4" />
            </svg>
            Book Appointment
          </button>
          <div className="flex flex-col gap-2 mt-4 pt-4 border-t border-slate-100">
            {isAuthenticated ? (
              <>
                <Link to={dashboardLink} onClick={() => setMenuOpen(false)} className="px-3 py-2.5 text-base font-medium text-[#00897b] hover:bg-[#f0fdfa] rounded-lg">Dashboard</Link>
                <button onClick={() => { handleLogout(); setMenuOpen(false); }} className="px-3 py-2.5 text-base font-medium text-red-500 hover:bg-red-50 rounded-lg text-left">Sign Out</button>
              </>
            ) : (
              <>
                <Button variant="primary" size="lg" fullWidth onClick={() => { setLoginOpen(true); setMenuOpen(false); }}>Login</Button>
              </>
            )}
          </div>
        </div>
      )}
    </header>
    <LoginModal isOpen={loginOpen} onClose={() => setLoginOpen(false)} onOpenRegister={() => setRegisterOpen(true)} />
    <RegisterModal isOpen={registerOpen} onClose={() => setRegisterOpen(false)} onSwitchToLogin={() => setLoginOpen(true)} />
    </>
  );
}



