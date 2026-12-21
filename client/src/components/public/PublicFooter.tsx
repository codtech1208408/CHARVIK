import React from 'react';
import { Link } from 'react-router-dom';
import { Phone, Mail, MapPin, MessageCircle, Clock, ArrowUp, ChevronRight } from 'lucide-react';

export const PublicFooter: React.FC = () => {
  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <footer className="bg-white text-slate-800 border-t border-slate-200">
      {/* Top CTA Banner */}
      <div className="bg-gradient-to-r from-blue-700 via-blue-600 to-[#1E3A5F] py-10 px-4 sm:px-6 lg:px-8 shadow-inner">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-6 text-center md:text-left">
          <div>
            <h3 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
              Looking for Reliable Fleet & Transportation?
            </h3>
            <p className="text-blue-100 text-sm mt-1 max-w-xl">
              Get immediate fleet availability, custom commercial contracts, or verified drivers & support staff today.
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-3">
            <a
              href="https://wa.me/919505151527?text=Hello%20Charvik%20Fleet%2C%20I%20would%20like%20a%20quote%20for%20bus%20rental%20%2F%20fleet%20supply."
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 px-5 py-3 rounded-xl font-bold text-sm bg-emerald-500 hover:bg-emerald-600 text-white shadow-lg transition-transform hover:-translate-y-0.5"
            >
              <MessageCircle className="w-4 h-4" />
              WhatsApp Us
            </a>

            <a
              href="tel:+919505151527"
              className="inline-flex items-center gap-2 px-5 py-3 rounded-xl font-bold text-sm bg-white hover:bg-slate-100 text-[#142B4A] shadow-lg transition-transform hover:-translate-y-0.5"
            >
              <Phone className="w-4 h-4 text-blue-600" />
              Call +91 95051 51527
            </a>
          </div>
        </div>
      </div>

      {/* Main Footer Links */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-10">
          {/* Company Column */}
          <div className="space-y-4">
            <div className="flex items-center">
              <Link to="/" className="flex items-center py-1 group cursor-pointer" title="Charvik Staffing Consultancy">
                <img
                  src="/logo-navbar.png?v=20261123_clean_v7"
                  alt="Charvik Staffing Consultancy Logo"
                  className="h-16 sm:h-20 w-auto max-w-[280px] object-contain transition-transform group-hover:scale-[1.02]"
                />
              </Link>
            </div>

            <p className="text-xs text-slate-600 leading-relaxed font-normal">
              Premier fleet supply, bus rentals, qualified crew staffing, and maintenance-backed transportation logistics tailored for corporates, educational institutions, and infrastructure projects across India.
            </p>
          </div>

          {/* Quick Links with Supporter Login */}
          <div className="space-y-3">
            <h4 className="text-sm font-bold uppercase tracking-wider text-blue-900 border-b border-slate-200 pb-2">
              Quick Navigation
            </h4>
            <ul className="space-y-2 text-xs text-slate-600">
              <li>
                <Link to="/" className="hover:text-blue-700 flex items-center gap-1.5 transition-colors font-medium">
                  <ChevronRight className="w-3.5 h-3.5 text-blue-600" /> Home
                </Link>
              </li>
              <li>
                <Link to="/about" className="hover:text-blue-700 flex items-center gap-1.5 transition-colors font-medium">
                  <ChevronRight className="w-3.5 h-3.5 text-blue-600" /> About Company
                </Link>
              </li>
              <li>
                <Link to="/services" className="hover:text-blue-700 flex items-center gap-1.5 transition-colors font-medium">
                  <ChevronRight className="w-3.5 h-3.5 text-blue-600" /> All Services
                </Link>
              </li>
              <li>
                <Link to="/donations" className="hover:text-blue-700 flex items-center gap-1.5 transition-colors font-medium">
                  <ChevronRight className="w-3.5 h-3.5 text-blue-600" /> Donations & Welfare
                </Link>
              </li>
              <li>
                <Link to="/contact" className="hover:text-blue-700 flex items-center gap-1.5 transition-colors font-medium">
                  <ChevronRight className="w-3.5 h-3.5 text-blue-600" /> Contact & Location
                </Link>
              </li>
            </ul>
          </div>

          {/* Services List */}
          <div className="space-y-3">
            <h4 className="text-sm font-bold uppercase tracking-wider text-blue-900 border-b border-slate-200 pb-2">
              Core Services
            </h4>
            <ul className="space-y-2 text-xs text-slate-600">
              <li>
                <Link to="/services#bus-rental" className="hover:text-blue-700 flex items-center gap-1.5 transition-colors font-medium">
                  <ChevronRight className="w-3.5 h-3.5 text-blue-600" /> Bus Rental & Hire
                </Link>
              </li>
              <li>
                <Link to="/services#fleet-supply" className="hover:text-blue-700 flex items-center gap-1.5 transition-colors font-medium">
                  <ChevronRight className="w-3.5 h-3.5 text-blue-600" /> Corporate Fleet Supply
                </Link>
              </li>
              <li>
                <Link to="/services#driver-provision" className="hover:text-blue-700 flex items-center gap-1.5 transition-colors font-medium">
                  <ChevronRight className="w-3.5 h-3.5 text-blue-600" /> Drivers, Helpers & Captains
                </Link>
              </li>
              <li>
                <Link to="/services#maintenance-fleet" className="hover:text-blue-700 flex items-center gap-1.5 transition-colors font-medium">
                  <ChevronRight className="w-3.5 h-3.5 text-blue-600" /> Maintenance-Backed Operations
                </Link>
              </li>
              <li>
                <Link to="/services#project-transport" className="hover:text-blue-700 flex items-center gap-1.5 transition-colors font-medium">
                  <ChevronRight className="w-3.5 h-3.5 text-blue-600" /> Project & Contract Mobility
                </Link>
              </li>
            </ul>
          </div>

          {/* Contact Details */}
          <div className="space-y-3">
            <h4 className="text-sm font-bold uppercase tracking-wider text-blue-900 border-b border-slate-200 pb-2">
              Corporate Office
            </h4>
            <ul className="space-y-3 text-xs text-slate-600">
              <li className="flex items-start gap-2.5">
                <MapPin className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
                <span className="leading-relaxed">NH65, opp. Bajaj Electronic, beside Kakinada Subbayya Gari Hotel, Agamaiah Nagar Colony, Bank Colony, L. B. Nagar, Vanasthalipuram, Hyderabad, Telangana</span>
              </li>
              <li className="flex items-center gap-2.5">
                <Phone className="w-4 h-4 text-blue-600 shrink-0" />
                <a href="tel:+919505151527" className="hover:text-blue-700 font-medium transition-colors">
                  +91 95051 51527
                </a>
              </li>
              <li className="flex items-center gap-2.5">
                <Mail className="w-4 h-4 text-blue-600 shrink-0" />
                <a href="mailto:charvikconsultancy2026@gmail.com" className="hover:text-blue-700 font-medium transition-colors">
                  charvikconsultancy2026@gmail.com
                </a>
              </li>
              <li className="flex items-center gap-2.5">
                <Clock className="w-4 h-4 text-blue-600 shrink-0" />
                <span>Mon – Sun: 24/7 Operations</span>
              </li>
            </ul>
          </div>
        </div>

        {/* Bottom Bar */}
        <div className="mt-12 pt-8 border-t border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500">
          <p>© {new Date().getFullYear()} Charvik Staffing Consultancy. All rights reserved.</p>
          <p>
            Powered by{' '}
            <a
              href="https://codtechitsolutions.com"
              target="_blank"
              rel="noopener noreferrer"
              className="font-bold text-blue-600 hover:text-blue-700 hover:underline transition-colors"
            >
              CODTECH IT SOLUTIONS
            </a>
          </p>
          <div className="flex items-center gap-3">
            <button
              onClick={scrollToTop}
              className="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 hover:text-slate-900 border border-slate-200 transition-colors flex items-center gap-1.5 font-medium"
              aria-label="Back to top"
            >
              <span>Top</span>
              <ArrowUp className="w-3.5 h-3.5 text-blue-600" />
            </button>
          </div>
        </div>
      </div>
    </footer>
  );
};
