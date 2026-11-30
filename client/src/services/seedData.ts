// Auto-generated master seed data from local SQLite database (charvik.db)
// This file guarantees that ALL tabs on Vercel immediately display the full operational dataset.

export const BASE_FLEET_BUSES: any[] = [];

export const BASE_FLEET_EMPLOYEES: any[] = [];

export const BASE_FLEET_ROUTES: any[] = [];

export const BASE_FLEET_ORGANIZERS: any[] = [];

export const BASE_FLEET_TASKS: any[] = [];

export const BASE_TYRE_RECORDS: any[] = [];

export const BASE_TYRE_AIR_CHECKUPS: any[] = [];

export const BASE_WHEEL_ALLOTMENTS: any[] = [];

export const BASE_NEW_TYRES: any[] = [];

export const BASE_AC_MAINTENANCE_RECORDS: any[] = [];

export const BASE_BUS_CONDITION_INSPECTIONS: any[] = [];

export const BASE_DAILY_KM_ENTRIES: any[] = [];

export const BASE_MAINTENANCE_SCHEDULES: any[] = [];

export const BASE_PRODUCTS: any[] = [];

export const BASE_SERVICE_RECORDS: any[] = [];

export const BASE_CAPTAIN_AUDITS: any[] = [];

export const BASE_STAFF_CREDENTIALS: any[] = [
  {
    "id": 1,
    "name": "Admin Manager",
    "email_or_username": "admin@charvik.com",
    "password_hash": "$2a$10$7UweF.KhsRgrp3u6BGLaW.oT8JY2DIXYSBfPsQsk3gFVb43SC6rH6",
    "role": "Super Admin",
    "status": "Active",
    "created_at": "2026-10-26 07:14:51",
    "updated_at": "2026-10-26 07:14:51",
    "phone_number": "9505151527",
    "categories": null
  }
];

export const BASE_APP_SETTINGS: any = [
  {
    "key": "company_name",
    "value": "Charvik Staffing Consultancy",
    "description": "Official business name",
    "updated_at": "2026-10-16 17:01:55"
  },
  {
    "key": "company_email",
    "value": "charvikstaffingconsulrancy@gmail.com",
    "description": "Company contact email",
    "updated_at": "2026-10-16 17:01:55"
  },
  {
    "key": "company_phone",
    "value": "+91 95051 51527",
    "description": "Primary phone",
    "updated_at": "2026-10-16 17:01:55"
  },
  {
    "key": "office_address",
    "value": "Hyderabad, Telangana",
    "description": "Head office address",
    "updated_at": "2026-10-16 17:01:55"
  },
  {
    "key": "upcoming_km_threshold",
    "value": "1000",
    "description": "Kilometres before due to alert",
    "updated_at": "2026-10-16 17:01:55"
  },
  {
    "key": "upcoming_days_threshold",
    "value": "15",
    "description": "Days before due date to alert",
    "updated_at": "2026-10-16 17:01:55"
  },
  {
    "key": "tyre_interval_km",
    "value": "10000",
    "description": "Default tyre check interval",
    "updated_at": "2026-10-16 17:01:55"
  },
  {
    "key": "ac_interval_km",
    "value": "10000",
    "description": "Default AC service interval",
    "updated_at": "2026-10-16 17:01:55"
  },
  {
    "key": "oil_filter_interval_km",
    "value": "40000",
    "description": "Default oil & DPF filter interval",
    "updated_at": "2026-10-16 17:01:55"
  },
  {
    "key": "engine_interval_km",
    "value": "120000",
    "description": "Default engine service interval",
    "updated_at": "2026-10-16 17:01:55"
  },
  {
    "key": "battery_interval_km",
    "value": "10000",
    "description": "Default battery check interval",
    "updated_at": "2026-10-16 17:01:55"
  }
];

export const BASE_FLEET_MAINTENANCE_BUSES: any[] = [];

export const BASE_FLEET_MAINTENANCE_HISTORY: any[] = [];

export const BASE_DAILY_MAINTENANCE_RECORDS: any[] = [];

export const BASE_VYSHNAVI_RECORDS: any[] = [];

export const BASE_VYSHNAVI_TRANSACTIONS: any[] = [];

export interface VehicleComplaintItem {
  id?: string;
  complaint: string;
  remarks: string;
}

export interface ConsumablePartItem {
  id?: string;
  part_name: string;
  part_number_details: string;
  quantity: number | string;
  amount: number | string;
}

export interface VehicleMaintenanceJobCardRecord {
  id: number | string;
  job_card_no: string;
  date_of_request: string;
  km_reading: number | string;
  fleet_owner: string;
  vehicle_number: string;
  complaints: VehicleComplaintItem[];
  parts: ConsumablePartItem[];
  total_parts_amount: number;
  mechanic_name: string;
  mechanic_number: string;
  workshop_name: string;
  work_location: string;
  status?: string;
  created_at?: string;
}

export const BASE_VEHICLE_MAINTENANCE_JOB_CARDS: any[] = [];

export const BASE_DONATIONS: any[] = [];

export const BASE_WEBSITE_INQUIRIES: any[] = [];

export const BASE_WEBSITE_BANNERS: any[] = [
  {
    id: 1,
    image: '/assets/service-travel-banner.jpg?v=20261119_clean_perfect_v6',
    title: 'Travel Services - Your One-Stop Travel & Holiday Partner',
    subtitle: 'Luxury Sleeper & Seater Coach Rentals Across India',
    bgColor: 'bg-[#0a4275]',
    link: '/services#travel-services',
    display_order: 1,
    is_active: 1
  },
  {
    id: 2,
    image: '/assets/service-cargo-banner.jpg?v=20261119_clean_perfect_v6',
    title: 'Transport & Cargo Services - Safe, Reliable, Fast, Pan India',
    subtitle: 'Daily Scheduled Cargo Deliveries & Express Freight',
    bgColor: 'bg-[#052b52]',
    link: '/services#cargo-services',
    display_order: 2,
    is_active: 1
  },
  {
    id: 3,
    image: '/assets/service-manpower-banner.jpg?v=20261119_clean_perfect_v6',
    title: 'Manpower Supply for Transport & Fleet Operations',
    subtitle: 'Certified Heavy Vehicle Drivers, Helpers & Captains',
    bgColor: 'bg-[#093566]',
    link: '/services#manpower-supply',
    display_order: 3,
    is_active: 1
  },
  {
    id: 4,
    image: '/assets/service-rating-banner.jpg?v=20261119_clean_perfect_v6',
    title: 'Bus 5-Star Rating Service by Charvik',
    subtitle: 'Verified Passenger Feedback, Amenities & Cleanliness Audits',
    bgColor: 'bg-[#042142]',
    link: '/services#bus-rating',
    display_order: 4,
    is_active: 1
  },
  {
    id: 5,
    image: '/assets/service-breakdown-banner.jpg?v=20261119_clean_perfect_v6',
    title: 'On-Road Breakdown Support - Mechanic & Electrician Hiring Services',
    subtitle: '24/7 Highway Emergency Garages & Qualified Technicians',
    bgColor: 'bg-[#021731]',
    link: '/services#breakdown-support',
    display_order: 5,
    is_active: 1
  },
  {
    id: 6,
    image: '/assets/home-banner-5.jpg?v=20261119_pure_hd_v6',
    title: 'Employee Safety & Welfare Program - Employee Insurance & Donation Support',
    subtitle: 'Dedicated Welfare Fund for Crew, Drivers & Transit Staff',
    bgColor: 'bg-[#03152F]',
    link: '/donations',
    display_order: 6,
    is_active: 1
  }
];

export const BASE_WEBSITE_SERVICES: any[] = [
  {
    id: 1,
    service_slug: 'travel-services',
    title: 'Travel Services',
    subtitle: 'Your One-Stop Travel & Holiday Partner across India',
    tagline: 'Best Fares • Easy Booking • Secure Payments • 24/7 Support • Exclusive Deals • Customized Packages',
    desc: 'Charvik delivers comprehensive multimodal ticketing and holiday planning for corporate clients, tourist groups, and individual travelers. From reserved train tatkal bookings and scheduled intercity luxury buses to instant flight ticket issuance, chauffeur-driven rental cabs, and custom holiday tour packages, we guarantee seamless end-to-end journey coordination.',
    icon: 'Plane',
    image: '/assets/service-travel-banner.jpg?v=20261119_clean_perfect_v6',
    badge_color: 'bg-sky-50 text-sky-700 border-sky-200',
    features: [
      'Train Tickets: Confirmed and tatkal booking assistance with best fares across Indian Railways networks.',
      'Bus Tickets: Nationwide luxury sleeper, semi-sleeper, Volvo multi-axle, and AC/Non-AC intercity bookings.',
      'Flight Tickets: Domestic and international flight ticketing with instant seat confirmation and lowest airfares.',
      'Cab Services: On-demand airport transfers, outstation cab rentals, and city point-to-point chauffeur services.',
      'Tour Packages: Handcrafted family vacations, corporate retreats, and pilgrimage holiday packages.',
      'Holidays & Getaways: Tailored luxury hotel reservations, scenic sightseeing, and end-to-end travel management.'
    ],
    whatsapp_msg: 'Hello Charvik, I would like to inquire about your Travel Services (Train, Bus, Flight, Cab & Holidays).',
    display_order: 1,
    is_active: 1
  },
  {
    id: 2,
    service_slug: 'cargo-services',
    title: 'Transport & Cargo Services',
    subtitle: 'Safe, Reliable, Fast & Pan-India Logistics Solutions',
    tagline: 'Safe & Secure Handling • On-Time Delivery • Real-Time Tracking • Flexible Logistics • All Types of Cargo & Vehicles • 24/7 Support',
    desc: 'Charvik Transport & Cargo provides integrated logistics, parcel movement, and commercial vehicle supply across India. We manage door-to-door express parcel deliveries, full truck loads, and temperature-sensitive freight with complete transparency, transit insurance, and SLA-guaranteed delivery timelines.',
    icon: 'Truck',
    image: '/assets/service-cargo-banner.jpg?v=20261119_clean_perfect_v6',
    badge_color: 'bg-blue-50 text-blue-700 border-blue-200',
    features: [
      'Cargo Booking & Pickup: Convenient consignee dispatch, doorstep collection, and centralized hub handling.',
      'Door to Door Delivery: Safe, prompt transit from warehouse to doorstep across Tier-1, Tier-2, and remote destinations.',
      'Parcel & Small Cargo: Rapid logistics for small cartons, commercial merchandise, and priority shipments.',
      'Part Load (LTL) & Full Truck Load (FTL): Cost-effective multi-vendor consolidations and dedicated full-body trucks.',
      'Temperature Controlled Cargo: Modern reefer trucks for pharmaceuticals, cold-chain perishables, and dairy.',
      'Project & Heavy Cargo: Specialized trailers for heavy machinery, over-dimensional cargo, and plant equipment.',
      'Vehicle Transportation: Secure carrier transport for two-wheelers, four-wheelers, and commercial fleets.',
      'Bus Services & Group Travel: Dedicated bus booking, corporate charter leases, and institutional transit.'
    ],
    whatsapp_msg: 'Hello Charvik, I would like to inquire about Transport & Cargo Services.',
    display_order: 2,
    is_active: 1
  },
  {
    id: 3,
    service_slug: 'manpower-supply',
    title: 'Manpower Supply for Transport & Fleet Operations',
    subtitle: 'Verified, Experienced & Professionally Trained Commercial Transport Crew',
    tagline: 'Verified & Trained Staff • On-Demand Supply • Short & Long-Term Support • Transport Domain Expertise • Pan-India Staffing • Compliant Service',
    desc: 'Finding reliable, licensed, and responsible crew for heavy commercial bus fleets is critical for safety and uptime. Charvik specializes in sourcing, vetting, training, and deploying drivers, helpers, bus captains, and fleet supervisors for private operators, corporate shuttles, and intercity routes.',
    icon: 'Users',
    image: '/assets/service-manpower-banner.jpg?v=20261119_clean_perfect_v6',
    badge_color: 'bg-indigo-50 text-indigo-700 border-indigo-200',
    features: [
      'Driver Supply: Experienced, police-verified commercial heavy transport (HTV/HMV) drivers trained in defensive driving.',
      'Helper Supply: Courteous, dependable helpers for passenger luggage handling, boarding coordination, and bus maintenance.',
      'Captain Supply: Professional bus captains who manage route timings, passenger hospitality, onboard logistics, and digital ticketing.',
      'Supervisor Supply: Seasoned operations controllers who supervise fleet schedules, crew shifts, depot audits, and road incident response.',
      'Flexible Deployment: Available on daily shift-basis, monthly contracts, seasonal peak surges, or long-term institutional leases.',
      'Complete Compliance: Strict statutory verification, annual eye & medical checkups, and labor law compliance.'
    ],
    whatsapp_msg: 'Hello Charvik, I would like to enquire about Driver, Helper, Captain & Supervisor Supply.',
    display_order: 3,
    is_active: 1
  },
  {
    id: 4,
    service_slug: 'bus-rating',
    title: 'Bus 5-Star Rating Service',
    subtitle: 'Enhance Bus Quality, Safety, Comfort & Passenger Service Standards',
    tagline: 'Quality Bus Fleet • Better Passenger Experience • Safety Assurance • Higher Customer Satisfaction • Improved Business Reputation',
    desc: 'Our proprietary 5-Star Bus Rating & Certification program evaluates and rates passenger buses on safety, comfort, cleanliness, and crew etiquette. Operators and fleet owners use Charvik certification to build passenger trust, charge premium fares, and maintain world-class fleet standards.',
    icon: 'Star',
    image: '/assets/service-rating-banner.jpg?v=20261119_clean_perfect_v6',
    badge_color: 'bg-amber-50 text-amber-700 border-amber-200',
    features: [
      'Vehicle Condition Inspection: Comprehensive audit of chassis, brake systems, tyres, exterior bodywork, and lighting.',
      'Passenger Comfort Evaluation: Push-back ergonomics, legroom spacing, upholstery quality, USB charging, and suspension smoothness.',
      'AC & Climate Performance: Testing airflow efficiency, duct sanitation, cooling consistency, and compressor health.',
      'Safety & Compliance Check: Physical inspection of emergency exits, fire extinguishers, first-aid kits, GPS trackers, and speed governors.',
      'Cleanliness & Hygiene Standards: High-standard cabin disinfection, spotless seat covers, odor-free curtains, and pest control.',
      'Maintenance & Service Review: Verification of daily maintenance logs, oil change intervals, retread records, and battery health.',
      'Driver & Crew Professionalism: Assessment of driver uniform, road conduct, passenger courtesy, and sobriety checks.',
      'On-Road Service Experience: Real-world route audits measuring on-time departure, smooth driving, and passenger feedback.'
    ],
    whatsapp_msg: 'Hello Charvik, I want to get my bus fleet rated & certified with the 5-Star Rating Service.',
    display_order: 4,
    is_active: 1
  },
  {
    id: 5,
    service_slug: 'breakdown-support',
    title: 'On-Road Breakdown Support',
    subtitle: '24/7 Emergency Highway Breakdown, Mechanic & Electrician Hiring Services',
    tagline: 'Roadside Repair Support • Skilled Manpower • Quick Deployment • Verified Service Partners • All India Coverage',
    desc: 'Never leave your bus, truck, or commercial vehicle stranded on the highway. Charvik operates a rapid-response emergency breakdown assistance network spanning major national and state highways across India. With one call or dispatch request, we deploy certified mechanics and auto-electricians directly to your breakdown spot.',
    icon: 'Wrench',
    image: '/assets/service-breakdown-banner.jpg?v=20261119_clean_perfect_v6',
    badge_color: 'bg-rose-50 text-rose-700 border-rose-200',
    features: [
      'Mechanic Support: Emergency on-site repairs for engine overheating, radiator leaks, clutch plates, air-brake locks, gearboxes, and suspension.',
      'Electrician Support: Rapid diagnostics for alternator failure, dead battery jump-starts, starter motor faults, wiring burnout, and electronic sensors.',
      'Local Contact Person Hiring: Direct coordination with verified local mechanics and authorized garage specialists closest to the breakdown coordinates.',
      '24/7 Breakdown Assistance: Round-the-clock emergency dispatch desk operating 365 days a year across day and night highway shifts.',
      'Pan-India Verified Partner Network: Pre-screened workshops and mobile breakdown squads strategically positioned along high-density corridors.',
      'Towing & Transshipment Coordination: In case of catastrophic failure, Charvik coordinates passenger transshipment and heavy towing.'
    ],
    whatsapp_msg: 'Hello Charvik, I require emergency On-Road Breakdown Support / Mechanic & Electrician hiring.',
    display_order: 5,
    is_active: 1
  }
];

export interface DonationQrConfig {
  qr_image: string;
  account_number: string;
  bank_name: string;
  ifsc_code: string;
  account_holder?: string;
  upi_id: string;
  whatsapp_number: string;
  is_qr_enabled: boolean;
}

export const DEFAULT_DONATION_QR_CONFIG: DonationQrConfig = {
  qr_image: '/charvik-donation-qr.png',
  account_number: '50200095051515',
  bank_name: 'HDFC Bank',
  ifsc_code: 'HDFC0000542',
  account_holder: 'Charvik Staffing Consultancy',
  upi_id: '9505151527@ybl',
  whatsapp_number: '+91 9505151527',
  is_qr_enabled: true
};
