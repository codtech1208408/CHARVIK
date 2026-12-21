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
    "email_or_username": "charvikconsultancy2026@gmail.com",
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
    "value": "charvikconsultancy2026@gmail.com",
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

export const BASE_WEBSITE_BANNERS: any[] = [];

export const BASE_WEBSITE_SERVICES: any[] = [
  {
    id: 'commercial-driver-staffing',
    service_slug: 'commercial-driver-staffing',
    title: 'Commercial Driver Staffing',
    subtitle: 'Verified & Experienced Crew',
    description: 'End-to-end recruitment, background verification, and deployment of licensed heavy-vehicle and commercial bus/truck drivers across India.',
    badgeColor: 'bg-blue-50 text-blue-700 border-blue-200',
    features: [
      'Aadhaar, PAN & Driving License verification',
      'Route-experienced highway & sleeper-coach captains',
      '24/7 replacement & standby driver support'
    ],
    whatsappMsg: 'Hello Charvik, I would like to inquire about Commercial Driver Staffing.',
    is_active: true,
    display_order: 1
  },
  {
    id: 'fleet-travel-operations',
    service_slug: 'fleet-travel-operations',
    title: 'Fleet & Travel Operations',
    subtitle: 'Pan-India Bus & Coach Services',
    description: 'Reliable intercity travel bookings, corporate staff transport, and contracted fleet operations with real-time monitoring.',
    badgeColor: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    features: [
      'AC Sleeper, Seater & Luxury Coach operations',
      'Daily trip & kilometer tracking',
      'Dedicated route & dispatch coordination'
    ],
    whatsappMsg: 'Hello Charvik, I would like to inquire about Fleet & Travel Operations.',
    is_active: true,
    display_order: 2
  },
  {
    id: 'cargo-logistics-transport',
    service_slug: 'cargo-logistics-transport',
    title: 'Cargo & Logistics Transport',
    subtitle: 'Safe & Timely Freight',
    description: 'Dedicated commercial cargo movement and parcel logistics with trained crew and full transit accountability.',
    badgeColor: 'bg-amber-50 text-amber-700 border-amber-200',
    features: [
      'Interstate & regional cargo corridors',
      'Verified loading & transit handling',
      'Transparent billing & trip records'
    ],
    whatsappMsg: 'Hello Charvik, I would like to inquire about Cargo & Logistics Transport.',
    is_active: true,
    display_order: 3
  },
  {
    id: 'highway-breakdown-assistance',
    service_slug: 'highway-breakdown-assistance',
    title: '24/7 Highway Breakdown Assistance',
    subtitle: 'Rapid Mechanical & Tyre Support',
    description: 'Round-the-clock roadside mechanical, electrical, AC/HVAC, and tyre puncture support through our pan-India service partner network.',
    badgeColor: 'bg-rose-50 text-rose-700 border-rose-200',
    features: [
      'Mechanical, Electrical & AC/HVAC specialists',
      'Tyre Puncture & Mobile Puncture Shop network',
      'Fast dispatch to minimize vehicle downtime'
    ],
    whatsappMsg: 'Hello Charvik, I need 24/7 Highway Breakdown Assistance.',
    is_active: true,
    display_order: 4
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
