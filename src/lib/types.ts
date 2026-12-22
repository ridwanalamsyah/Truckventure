export type Locale = "id" | "en";

export type UserRole = "owner" | "admin_cs" | "crew";

export interface UserProfile {
  id: string;
  role: UserRole;
  full_name: string;
  phone: string;
  email: string;
  pin?: string;
}

export interface Vehicle {
  id: string;
  name: string;
  short_name: string;
  plate_number: string;
  capacity: number;
  status: "available" | "maintenance" | "inactive";
  last_km: number;
  next_service_date: string;
  image_url: string;
  tagline_id: string;
  tagline_en: string;
  specs: string[];
}

export interface ItineraryStep {
  time: string;
  title_id: string;
  title_en: string;
  detail_id: string;
  detail_en: string;
  elevation?: string;
}

export type PriceUnit = "pax" | "group";

export interface Package {
  id: string;
  slug: string;
  title_id: string;
  title_en: string;
  summary_id: string;
  summary_en: string;
  duration_label: string;
  base_price_weekday: number;
  base_price_weekend: number;
  /** "pax" = price per guest (default), "group" = one flat price for the whole car */
  price_unit?: PriceUnit;
  /** Calendar days the vehicle is out (2 for an overnight camp). Defaults to 1. */
  duration_days?: number;
  max_pax: number;
  itinerary_json: ItineraryStep[];
  inclusions_id: string[];
  inclusions_en: string[];
  is_active: boolean;
  sort_order: number;
  badge_id?: string;
  badge_en?: string;
  /** Convoy trip: one booking takes every car */
  all_vehicles?: boolean;
}

export interface Addon {
  id: string;
  name_id: string;
  name_en: string;
  price: number;
  unit_type: "per_trip" | "per_pax";
  is_active: boolean;
}

export type BookingStatus =
  | "pending_payment"
  | "waiting_verification"
  | "dp_confirmed"
  | "paid"
  | "completed"
  | "cancelled"
  | "expired";

export type PaymentScheme = "dp" | "full";

export interface BookingAddonItem {
  id: string;
  booking_id: string;
  addon_id: string;
  addon_name_id?: string;
  addon_name_en?: string;
  qty: number;
  price_snapshot: number;
}

/** One person on the trip. The booker is added first; friends add themselves via the group link. */
export interface Participant {
  id: string;
  name: string;
  phone?: string;
  /** Under 12: the waiver is agreed by the adult who adds them */
  is_child?: boolean;
  /** Allergies, medication, motion sickness, anything the crew should know */
  notes?: string;
  waiver_agreed_at: string;
  added_by: "booker" | "guest" | "staff";
  created_at: string;
}

export interface Booking {
  id: string;
  booking_code: string;
  package_id: string;
  vehicle_id: string;
  /** Convoy booking: every car is taken, vehicle_id is only the first one */
  all_vehicles?: boolean;
  crew_id: string | null;
  trip_date: string; // YYYY-MM-DD
  pax_count: number;
  customer_name: string;
  customer_phone: string;
  customer_email: string;
  dietary_notes: string;
  emergency_contact: string;
  waiver_signed_at: string;
  waiver_signature_url: string;
  subtotal: number;
  discount_amount: number;
  total_amount: number;
  payment_scheme: PaymentScheme;
  paid_amount: number;
  status: BookingStatus;
  hold_expires_at: string | null;
  gdrive_doc_url: string | null;
  promo_code: string | null;
  referral_code?: string | null;
  referral_commission?: number;
  voucher_code?: string | null;
  voucher_discount?: number;
  /** Shown to the guest until a new receipt is uploaded */
  proof_rejected_reason?: string | null;
  reschedule_requested_date: string | null;
  reschedule_reason: string | null;
  created_at: string;
  /** Everyone on the trip (filled by the booker, by friends via the group link, or by staff) */
  participants?: Participant[];
  /** Secret for the shareable "fill in your details" link */
  group_token?: string;
  /** Entered by staff for a WhatsApp / walk-in booking */
  source?: "web" | "manual";
}

export interface Payment {
  id: string;
  booking_id: string;
  method: "manual_transfer" | "gateway";
  amount: number;
  proof_image_url: string | null;
  verified_by: string | null;
  verified_at: string | null;
  /** Staff could not accept this receipt; the guest is asked for a new one */
  rejected_at?: string | null;
  notes: string;
  created_at: string;
}

export interface VehicleBlock {
  id: string;
  vehicle_id: string;
  start_date: string; // YYYY-MM-DD
  end_date: string; // YYYY-MM-DD
  reason: "service" | "offline_charter" | "other";
  notes: string;
  created_at: string;
}

export interface TripExpense {
  id: string;
  booking_id: string;
  category: "fuel" | "crew_fee" | "food" | "ticket" | "other";
  amount: number;
  notes: string;
  created_at: string;
}

export interface ChecklistItem {
  key: string;
  label_id: string;
  label_en: string;
  checked: boolean;
}

export interface TripChecklist {
  id: string;
  booking_id: string;
  items_json: ChecklistItem[];
  completed_by: string | null;
  completed_at: string | null;
}

export interface Promo {
  id: string;
  code: string;
  discount_type: "percent" | "fixed";
  value: number;
  valid_from: string;
  valid_until: string;
  weekday_only: boolean;
  max_uses: number;
  used_count: number;
  is_active: boolean;
}

export interface WaitlistLead {
  id: string;
  desired_date: string;
  package_id: string | null;
  customer_name: string;
  customer_phone: string;
  notes: string;
  notified: boolean;
  created_at: string;
}

export interface CorporateInquiry {
  id: string;
  company_name: string;
  contact_name: string;
  phone: string;
  email: string;
  estimated_pax: number;
  preferred_date: string;
  notes: string;
  status: "new" | "contacted" | "quoted" | "confirmed" | "archived";
  created_at: string;
}

export interface SiteSettings {
  bank_name: string;
  bank_account_number: string;
  bank_account_holder: string;
  qris_note: string;
  wa_admin_number: string;
  meeting_point_name: string;
  meeting_point_maps_url: string;
  meeting_point_coords: string;
  meta_pixel_id: string;
  tiktok_pixel_id: string;
  ga4_id: string;
  dp_percentage: number;
  calendar_feed_token?: string;
}

export interface ReferralPartner {
  id: string;
  code: string;
  partner_name: string;
  category: "hotel" | "villa" | "cafe" | "creator" | "other";
  contact_phone: string;
  commission_type: "percent" | "fixed";
  commission_value: number;
  is_active: boolean;
  created_at: string;
}

export interface GiftVoucher {
  id: string;
  code: string;
  buyer_name: string;
  buyer_phone: string;
  recipient_name: string;
  recipient_email: string;
  message: string;
  value_amount: number;
  status: "pending_payment" | "active" | "redeemed" | "expired";
  redeemed_booking_id: string | null;
  redeemed_at: string | null;
  expires_at: string;
  created_at: string;
}

export interface Review {
  id: string;
  booking_id: string | null;
  booking_code: string;
  author_name: string;
  author_city: string;
  trip_title: string;
  rating: number;
  quote_id: string;
  quote_en: string;
  status: "pending" | "approved" | "rejected";
  created_at: string;
}

export interface FieldNote {
  id: string;
  slug: string;
  title_id: string;
  title_en: string;
  excerpt_id: string;
  excerpt_en: string;
  body_id: string;
  body_en: string;
  location_label: string;
  read_minutes: number;
  is_published: boolean;
  published_at: string;
}

export interface AuditLog {
  id: string;
  actor_id: string;
  actor_name: string;
  action: string;
  entity_type: string;
  entity_id: string;
  payload_json: Record<string, unknown>;
  created_at: string;
}

export interface DatabaseState {
  users_profiles: UserProfile[];
  vehicles: Vehicle[];
  packages: Package[];
  addons: Addon[];
  bookings: Booking[];
  booking_addons: BookingAddonItem[];
  payments: Payment[];
  vehicle_blocks: VehicleBlock[];
  trip_expenses: TripExpense[];
  trip_checklists: TripChecklist[];
  promos: Promo[];
  waitlist_leads: WaitlistLead[];
  corporate_inquiries: CorporateInquiry[];
  site_settings: SiteSettings;
  audit_logs: AuditLog[];
  referral_partners: ReferralPartner[];
  gift_vouchers: GiftVoucher[];
  reviews: Review[];
  field_notes: FieldNote[];
  /** Server-only values; never sent to the browser. */
  secrets?: { session_secret: string; migrations?: string[] };
  /** Failed staff logins per email, shared by every server instance. */
  login_failures?: Record<string, { count: number; first_at: number }>;
}
