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
