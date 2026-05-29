import React from 'react';
import { Link } from 'react-router-dom';

export default function Footer() {
  return (
    <footer className="bg-slate-900 text-slate-300">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 md:gap-10">
          {/* Brand */}
          <div className="col-span-1 text-center md:text-left lg:col-span-1">
            <div className="flex items-center justify-center gap-2.5 mb-4 md:justify-start">
              <div className="w-9 h-9 bg-[#00b8a7] rounded-xl flex items-center justify-center">
                <svg className="w-5 h-5 text-white" fill="currentColor" viewBox="0 0 24 24">
                  <path d="M12 1L3 5v6c0 5.55 3.84 10.74 9 12 5.16-1.26 9-6.45 9-12V5l-9-4z" />
                </svg>
              </div>
              <span className="text-sm md:text-base font-bold text-white">MensHealth<span className="text-[#00b8a7]">.Care</span></span>
            </div>
            <p className="text-sm md:text-base text-slate-400 leading-relaxed mb-4">
              A privacy-first men's health consultation platform. Consult verified doctors confidentially, 24/7.
            </p>
            <div className="flex items-center justify-center gap-2 md:justify-start">
              <span className="w-2 h-2 bg-emerald-400 rounded-full animate-pulse" />
              <span className="text-sm md:text-base text-emerald-400">100% Confidential</span>
            </div>
            <div className="flex items-center justify-center gap-3 mt-4 md:justify-start">
              {/* YouTube */}
              <a href="https://youtube.com" target="_blank" rel="noopener noreferrer" aria-label="YouTube"
                className="w-8 h-8 rounded-lg bg-slate-800 hover:bg-red-600 flex items-center justify-center transition-colors">
                <svg className="w-4 h-4 text-slate-300" fill="currentColor" viewBox="0 0 24 24">
                  <path d="M23.5 6.2a3 3 0 0 0-2.1-2.1C19.5 3.6 12 3.6 12 3.6s-7.5 0-9.4.5A3 3 0 0 0 .5 6.2C0 8.1 0 12 0 12s0 3.9.5 5.8a3 3 0 0 0 2.1 2.1c1.9.5 9.4.5 9.4.5s7.5 0 9.4-.5a3 3 0 0 0 2.1-2.1C24 15.9 24 12 24 12s0-3.9-.5-5.8zM9.7 15.5V8.5l6.3 3.5-6.3 3.5z"/>
                </svg>
              </a>
              {/* Instagram */}
              <a href="https://instagram.com" target="_blank" rel="noopener noreferrer" aria-label="Instagram"
                className="w-8 h-8 rounded-lg bg-slate-800 hover:bg-pink-600 flex items-center justify-center transition-colors">
                <svg className="w-4 h-4 text-slate-300" fill="currentColor" viewBox="0 0 24 24">
                  <path d="M12 2.2c3.2 0 3.6 0 4.9.1 3.3.2 4.8 1.7 5 5 .1 1.3.1 1.6.1 4.8 0 3.2 0 3.6-.1 4.8-.2 3.3-1.7 4.8-5 5-1.3.1-1.6.1-4.9.1-3.2 0-3.6 0-4.8-.1-3.3-.2-4.8-1.7-5-5C2.1 15.6 2 15.3 2 12c0-3.2 0-3.6.1-4.8.2-3.3 1.7-4.8 5-5C8.4 2.2 8.8 2.2 12 2.2zm0-2.2C8.7 0 8.3 0 7.1.1 2.7.3.3 2.7.1 7.1 0 8.3 0 8.7 0 12c0 3.3 0 3.7.1 4.9.2 4.4 2.6 6.8 7 7C8.3 24 8.7 24 12 24c3.3 0 3.7 0 4.9-.1 4.4-.2 6.8-2.6 7-7 .1-1.2.1-1.6.1-4.9 0-3.3 0-3.7-.1-4.9C23.7 2.7 21.3.3 16.9.1 15.7 0 15.3 0 12 0zm0 5.8a6.2 6.2 0 1 0 0 12.4A6.2 6.2 0 0 0 12 5.8zm0 10.2a4 4 0 1 1 0-8 4 4 0 0 1 0 8zm6.4-11.8a1.4 1.4 0 1 0 0 2.8 1.4 1.4 0 0 0 0-2.8z"/>
                </svg>
              </a>
              {/* Twitter / X */}
              <a href="https://twitter.com" target="_blank" rel="noopener noreferrer" aria-label="Twitter"
                className="w-8 h-8 rounded-lg bg-slate-800 hover:bg-sky-500 flex items-center justify-center transition-colors">
                <svg className="w-4 h-4 text-slate-300" fill="currentColor" viewBox="0 0 24 24">
                  <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/>
                </svg>
              </a>
              {/* Facebook */}
              <a href="https://facebook.com" target="_blank" rel="noopener noreferrer" aria-label="Facebook"
                className="w-8 h-8 rounded-lg bg-slate-800 hover:bg-blue-600 flex items-center justify-center transition-colors">
                <svg className="w-4 h-4 text-slate-300" fill="currentColor" viewBox="0 0 24 24">
                  <path d="M24 12.07C24 5.41 18.63 0 12 0S0 5.41 0 12.07C0 18.1 4.39 23.1 10.13 24v-8.44H7.08v-3.49h3.04V9.41c0-3.02 1.8-4.7 4.54-4.7 1.31 0 2.68.24 2.68.24v2.97h-1.51c-1.49 0-1.95.93-1.95 1.88v2.27h3.32l-.53 3.49h-2.79V24C19.61 23.1 24 18.1 24 12.07z"/>
                </svg>
              </a>
            </div>
          </div>

          {/* Consultations */}
          <div className="text-center md:text-left">
            <h4 className="text-white font-semibold mb-3 md:mb-4 text-sm md:text-base">Consultations</h4>
            <ul className="space-y-2.5">
              {[
                { to: '/message', label: 'Message Consultation' },
                { to: '/chat', label: 'Chat Consultation' },
                { to: '/audio', label: 'Audio Call' },
                { to: '/video', label: 'Video Call' },

              ].map(l => (
                <li key={l.to}>
                  <Link to={l.to} className="text-sm md:text-base text-slate-400 hover:text-white transition-colors">
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Platform */}
          <div className="text-center md:text-left">
            <h4 className="text-white font-semibold mb-3 md:mb-4 text-sm md:text-base">Platform</h4>
            <ul className="space-y-2.5">
              {[
                { to: '/patient', label: 'Patient Portal' },
                { to: '/doctor', label: 'Doctor Portal' },
                { to: '/doctor/register', label: 'Register as Doctor' },
                { to: '/admin', label: 'Admin Panel' },
                { to: '/consultation/form', label: 'Book Now' },
              ].map(l => (
                <li key={l.to}>
                  <Link to={l.to} className="text-sm md:text-base text-slate-400 hover:text-white transition-colors">
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Legal & Contact */}
          <div className="text-center md:text-left">
            <h4 className="text-white font-semibold mb-3 md:mb-4 text-sm md:text-base">Legal & Support</h4>
            <ul className="space-y-2.5">
              {[
                { to: '/privacy-policy', label: 'Privacy Policy' },
                { to: '/terms', label: 'Terms & Conditions' },
                { to: '/about', label: 'About Us' },
                { to: '/contact', label: 'Contact Us' },
                { to: '/support', label: 'Support' },
              ].map(l => (
                <li key={l.to}>
                  <Link to={l.to} className="text-sm md:text-base text-slate-400 hover:text-white transition-colors">
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
            <div className="mt-5 space-y-2">
              <p className="text-sm md:text-base text-slate-500">Contact us at:</p>
              <p className="text-sm md:text-base text-slate-400">support@menshealth.care</p>
              <p className="text-sm md:text-base text-slate-400">1800-XXX-XXXX (Toll Free)</p>
            </div>
          </div>
        </div>

        <div className="border-t border-slate-800 mt-10 pt-7 flex flex-col md:flex-row items-center justify-between gap-4">
          <p className="text-sm md:text-base text-slate-500 text-center md:text-left">
            © 2026 MensHealth.Care. All rights reserved. HIPAA compliant platform.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-4 md:justify-end">
            <span className="text-sm md:text-base text-slate-500 flex items-center gap-1.5">
              <svg className="w-3.5 h-3.5 text-emerald-500" fill="currentColor" viewBox="0 0 24 24">
                <path d="M12 1L3 5v6c0 5.55 3.84 10.74 9 12 5.16-1.26 9-6.45 9-12V5l-9-4z" />
              </svg>
              Encrypted & Secure
            </span>
            <span className="text-sm md:text-base text-slate-500">GDPR Compliant</span>
            <span className="text-sm md:text-base text-slate-500">ISO 27001</span>
          </div>
        </div>
      </div>
    </footer>
  );
}


