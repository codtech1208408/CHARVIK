import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { SEO } from '../../components/common/SEO';
import { api } from '../../services/api';
import { BASE_WEBSITE_SERVICES } from '../../services/seedData';
import {
  Plane,
  Truck,
  Users,
  Star,
  Wrench,
  CheckCircle2,
  ArrowRight,
  Phone,
  MessageCircle,
  ArrowLeft,
  Sparkles,
  ShieldCheck,
  Bus,
  Clock,
  MapPin,
  Package,
  Award
} from 'lucide-react';

const ICON_MAP: Record<string, any> = {
  Plane,
  Truck,
  Users,
  Star,
  Wrench,
  Bus,
  ShieldCheck,
  Clock,
  MapPin,
  Package,
  Award,
  Sparkles
};

export const Services: React.FC = () => {
  const [servicesList, setServicesList] = useState<any[]>(BASE_WEBSITE_SERVICES);

  useEffect(() => {
    let isMounted = true;
    const fetchServices = async () => {
      try {
        const data = await api.getServices();
        if (isMounted && Array.isArray(data) && data.length > 0) {
          const activeOnly = data
            .filter((s: any) => s && s.is_active !== 0 && s.is_active !== false)
            .map((s: any) => ({
              ...s,
              id: s.service_slug || s.id,
              badgeColor: s.badge_color || s.badgeColor || 'bg-blue-50 text-blue-700 border-blue-200',
              features: Array.isArray(s.features)
                ? s.features
                : (typeof s.features === 'string' ? JSON.parse(s.features || '[]') : []),
              whatsappMsg: s.whatsapp_msg || s.whatsappMsg || `Hello Charvik, I would like to inquire about ${s.title}.`
            }))
            .sort((a: any, b: any) => (Number(a.display_order) || 0) - (Number(b.display_order) || 0));

          if (activeOnly.length > 0) {
            setServicesList(activeOnly);
          }
        }
      } catch (err) {
        console.warn('Failed to fetch services:', err);
      }
    };

    fetchServices();
    window.addEventListener('charvik_services_updated', fetchServices);
    window.addEventListener('storage', fetchServices);
    return () => {
      isMounted = false;
      window.removeEventListener('charvik_services_updated', fetchServices);
      window.removeEventListener('storage', fetchServices);
    };
  }, []);

  return (
    <div className="overflow-hidden">
      <SEO
        title="Our Services - Staffing, Travel & Cargo"
        description="Explore comprehensive transport services by Charvik: commercial vehicle staffing, bus & flight ticket bookings, tour packages, express cargo transport, and fleet maintenance."
        canonical="https://charvik-nu.vercel.app/services"
      />
      {/* 1. Header Banner */}
      <section className="bg-gradient-to-r from-[#0c1b30] via-[#142B4A] to-[#1E3A5F] text-white py-16 sm:py-20 text-center relative">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
          <div className="mb-4">
            <Link
              to="/"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-200 hover:text-white transition-colors bg-white/10 hover:bg-white/20 px-3.5 py-1.5 rounded-full border border-white/15"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Back to Home</span>
            </Link>
          </div>
          <span
            className="inline-block px-3.5 py-1 rounded-full text-xs font-bold uppercase tracking-widest bg-blue-500/20 text-blue-300 border border-blue-400/30 mb-3"
            data-aos="fade-down"
          >
            Comprehensive Fleet, Travel & Transport Solutions
          </span>
          <h1
            className="text-3xl sm:text-4xl md:text-5xl font-black tracking-tight"
            data-aos="fade-up"
          >
            Our Core Services & Operational Solutions
          </h1>
          <p
            className="mt-3 text-slate-300 max-w-2xl mx-auto text-sm sm:text-base leading-relaxed"
            data-aos="fade-up"
            data-aos-delay="100"
          >
            Delivering excellence across Pan-India travel bookings, cargo transportation, commercial crew staffing, 5-star bus audits, and 24/7 highway breakdown assistance.
          </p>
        </div>
      </section>

      {/* 2. Services Detailed Sections */}
      <section className="py-20 bg-slate-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-24">
          {servicesList.map((service, index) => {
            const isEven = index % 2 === 1;

            return (
              <div
                key={service.id}
                id={service.id}
                className="scroll-mt-28"
              >
                {/* Hidden anchor targets for backward compatibility with previous route hashes */}
                {service.anchorAliases?.map((alias) => (
                  <span key={alias} id={alias} className="scroll-mt-28 block h-0 -mt-0 invisible" />
                ))}

                <div
                  className={`grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center bg-white p-6 sm:p-10 rounded-3xl border border-slate-200 shadow-sm hover:shadow-md transition-shadow duration-300 ${
                    isEven ? 'lg:flex-row-reverse' : ''
                  }`}
                  data-aos={isEven ? 'fade-left' : 'fade-right'}
                >
                  {/* Visual / HD Poster Image Side */}
                  <div className={`lg:col-span-6 ${isEven ? 'lg:order-2' : ''}`}>
                    {service.image ? (
                      <div className="relative rounded-2xl overflow-hidden shadow-xl border-2 border-slate-200/90 bg-slate-950 group transition-all duration-300 hover:shadow-2xl hover:border-blue-400">
                        <img
                          src={service.image}
                          alt={service.title}
                          className="w-full h-auto object-contain select-none transition-transform duration-500 group-hover:scale-[1.01]"
                          loading="eager"
                        />
                      </div>
                    ) : (
                      <div className="relative rounded-2xl overflow-hidden shadow-xl border-2 border-slate-200/90 bg-gradient-to-br from-blue-900 to-slate-900 aspect-[16/9] flex flex-col items-center justify-center p-8 text-center text-white">
                        <div className="w-16 h-16 rounded-2xl bg-white/10 border border-white/20 flex items-center justify-center mb-3">
                          <Sparkles className="w-8 h-8 text-amber-300" />
                        </div>
                        <h3 className="text-xl font-bold">{service.title}</h3>
                        <p className="text-xs text-blue-200 mt-1 max-w-sm">{service.subtitle}</p>
                      </div>
                    )}
                  </div>

                  {/* Content Side beside the poster */}
                  <div className={`lg:col-span-6 space-y-5 ${isEven ? 'lg:order-1' : ''}`}>
                    <div>
                      <div className="flex items-center gap-2 flex-wrap mb-2">
                        {(() => {
                          const isHex = service.badgeColor && service.badgeColor.startsWith('#');
                          return (
                            <span
                              className={`text-xs font-black uppercase tracking-widest px-3 py-1 rounded-full border ${
                                isHex ? '' : (service.badgeColor || 'bg-blue-50 text-blue-700 border-blue-200')
                              }`}
                              style={
                                isHex
                                  ? {
                                      backgroundColor: `${service.badgeColor}18`,
                                      color: service.badgeColor,
                                      borderColor: `${service.badgeColor}40`
                                    }
                                  : undefined
                              }
                            >
                              Service #{index + 1}
                            </span>
                          );
                        })()}
                        <span className="text-[11px] font-bold text-slate-500 bg-slate-100 px-2.5 py-0.5 rounded-full border border-slate-200">
                          Pan-India Coverage
                        </span>
                      </div>
                      <h2 className="text-2xl sm:text-3xl font-black text-[#142B4A] tracking-tight">
                        {service.title}
                      </h2>
                      <p className="text-xs sm:text-sm font-bold text-blue-600 mt-1">
                        {service.subtitle}
                      </p>
                      <p className="text-[11px] font-semibold text-slate-500 mt-1 italic">
                        {service.tagline}
                      </p>
                    </div>

                    <p className="text-slate-600 text-sm leading-relaxed">
                      {service.desc}
                    </p>

                    <div className="space-y-2.5 pt-1">
                      <p className="text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center gap-1.5">
                        <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                        <span>Key Offerings & Operational Inclusions:</span>
                      </p>
                      <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs text-slate-700">
                        {service.features.map((feat, fIdx) => (
                          <li key={fIdx} className="flex items-start gap-2 bg-slate-50 p-2.5 rounded-xl border border-slate-200/80 hover:bg-white hover:border-blue-200 transition-colors">
                            <span className="w-1.5 h-1.5 rounded-full bg-blue-600 shrink-0 mt-1.5"></span>
                            <span className="leading-snug font-medium">{feat}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    {/* Actions */}
                    <div className="pt-3 flex flex-wrap items-center gap-3">
                      <a
                        href={`https://wa.me/919505151527?text=${encodeURIComponent(service.whatsappMsg)}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs shadow-md hover:shadow-lg transition-all cursor-pointer"
                      >
                        <MessageCircle className="w-4 h-4" />
                        <span>Book / Enquire on WhatsApp</span>
                      </a>

                      <a
                        href="tel:+919505151527"
                        className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-blue-50 hover:bg-blue-100 text-blue-800 border border-blue-200 font-bold text-xs transition-colors cursor-pointer"
                      >
                        <Phone className="w-4 h-4 text-blue-600" />
                        <span>Call +91 95051 51527</span>
                      </a>

                      <Link
                        to="/contact"
                        className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-white hover:bg-slate-50 text-slate-700 border border-slate-300 font-bold text-xs transition-colors"
                      >
                        <span>Custom Proposal</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </Link>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* 3. Bottom CTA */}
      <section className="py-16 bg-[#142B4A] text-white" data-aos="fade-up">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h2 className="text-2xl sm:text-3xl font-black">
            Have a Specific Fleet, Crew or Logistics Requirement?
          </h2>
          <p className="text-slate-300 text-sm max-w-xl mx-auto mt-2">
            Send us your travel schedules, crew staffing roster, or cargo specifications. Our logistics coordination managers will reach out within 2 hours.
          </p>

          <div className="mt-8 flex flex-wrap justify-center gap-4">
            <Link
              to="/contact"
              className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold text-sm shadow-xl transition"
            >
              <span>Submit Requirement Details</span>
              <ArrowRight className="w-4 h-4" />
            </Link>

            <a
              href="tel:+919505151527"
              className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-white/10 hover:bg-white/20 text-white font-bold text-sm border border-white/20 transition"
            >
              <Phone className="w-4 h-4 text-blue-400" />
              <span>Direct Hotline: +91 95051 51527</span>
            </a>
          </div>
        </div>
      </section>
    </div>
  );
};

export default Services;
