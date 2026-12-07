-- TRUCKVENTURE · Overland Bandung — Phase 1 (MVP) Database Schema
-- 15 Core Tables + Anti-Double-Booking Partial Unique Index + Atomic Hold RPC

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- 1. users_profiles
CREATE TABLE IF NOT EXISTS public.users_profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  role TEXT NOT NULL CHECK (role IN ('owner', 'admin_cs', 'crew')),
  full_name TEXT NOT NULL,
  phone TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 2. vehicles
CREATE TABLE IF NOT EXISTS public.vehicles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  plate_number TEXT NOT NULL UNIQUE,
  capacity INT NOT NULL DEFAULT 6 CHECK (capacity BETWEEN 1 AND 12),
  status TEXT NOT NULL DEFAULT 'available' CHECK (status IN ('available', 'maintenance', 'inactive')),
  last_km INT NOT NULL DEFAULT 0,
  next_service_date DATE,
  image_url TEXT,
  specs_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 3. packages
CREATE TABLE IF NOT EXISTS public.packages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug TEXT NOT NULL UNIQUE,
  title_id TEXT NOT NULL,
  title_en TEXT NOT NULL,
  summary_id TEXT NOT NULL,
  summary_en TEXT NOT NULL,
  duration_label TEXT NOT NULL,
  base_price_weekday BIGINT NOT NULL CHECK (base_price_weekday >= 0),
  base_price_weekend BIGINT NOT NULL CHECK (base_price_weekend >= 0),
  max_pax INT NOT NULL DEFAULT 6 CHECK (max_pax BETWEEN 1 AND 12),
  itinerary_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  inclusions_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  is_active BOOLEAN NOT NULL DEFAULT true,
  sort_order INT NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 4. addons
CREATE TABLE IF NOT EXISTS public.addons (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name_id TEXT NOT NULL,
  name_en TEXT NOT NULL,
  price BIGINT NOT NULL CHECK (price >= 0),
  unit_type TEXT NOT NULL CHECK (unit_type IN ('per_trip', 'per_pax')),
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 5. bookings
CREATE TABLE IF NOT EXISTS public.bookings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  booking_code TEXT NOT NULL UNIQUE,
  package_id UUID NOT NULL REFERENCES public.packages(id),
  vehicle_id UUID NOT NULL REFERENCES public.vehicles(id),
  crew_id UUID REFERENCES public.users_profiles(id),
  trip_date DATE NOT NULL,
  pax_count INT NOT NULL CHECK (pax_count BETWEEN 1 AND 12),
  customer_name TEXT NOT NULL,
  customer_phone TEXT NOT NULL,
  customer_email TEXT NOT NULL DEFAULT '',
  dietary_notes TEXT NOT NULL DEFAULT '',
  emergency_contact TEXT NOT NULL,
  waiver_signed_at TIMESTAMPTZ NOT NULL,
  waiver_signature_url TEXT NOT NULL,
  subtotal BIGINT NOT NULL CHECK (subtotal >= 0),
  discount_amount BIGINT NOT NULL DEFAULT 0 CHECK (discount_amount >= 0),
  total_amount BIGINT NOT NULL CHECK (total_amount >= 0),
  payment_scheme TEXT NOT NULL CHECK (payment_scheme IN ('dp', 'full')),
  paid_amount BIGINT NOT NULL DEFAULT 0 CHECK (paid_amount >= 0),
  status TEXT NOT NULL DEFAULT 'pending_payment' CHECK (
    status IN (
      'pending_payment',
      'waiting_verification',
      'dp_confirmed',
      'paid',
      'completed',
      'cancelled',
      'expired'
    )
  ),
  hold_expires_at TIMESTAMPTZ,
  gdrive_doc_url TEXT,
  promo_code TEXT,
  reschedule_requested_date DATE,
  reschedule_reason TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ZERO DOUBLE BOOKING GUARANTEE:
-- Only one active booking (including 2-hour pending_payment holds) can exist per vehicle per trip_date.
CREATE UNIQUE INDEX IF NOT EXISTS idx_bookings_unique_active_vehicle_date
  ON public.bookings (vehicle_id, trip_date)
  WHERE status IN ('pending_payment', 'waiting_verification', 'dp_confirmed', 'paid', 'completed');

CREATE INDEX IF NOT EXISTS idx_bookings_trip_date ON public.bookings (trip_date);
CREATE INDEX IF NOT EXISTS idx_bookings_status_hold ON public.bookings (status, hold_expires_at);

-- 6. booking_addons
CREATE TABLE IF NOT EXISTS public.booking_addons (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  booking_id UUID NOT NULL REFERENCES public.bookings(id) ON DELETE CASCADE,
  addon_id UUID NOT NULL REFERENCES public.addons(id),
  qty INT NOT NULL DEFAULT 1 CHECK (qty >= 1),
  price_snapshot BIGINT NOT NULL CHECK (price_snapshot >= 0)
);

-- 7. payments
CREATE TABLE IF NOT EXISTS public.payments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  booking_id UUID NOT NULL REFERENCES public.bookings(id) ON DELETE CASCADE,
  method TEXT NOT NULL DEFAULT 'manual_transfer' CHECK (method IN ('manual_transfer', 'gateway')),
  amount BIGINT NOT NULL CHECK (amount >= 0),
  proof_image_url TEXT,
  verified_by UUID REFERENCES public.users_profiles(id),
  verified_at TIMESTAMPTZ,
  notes TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 8. vehicle_blocks
CREATE TABLE IF NOT EXISTS public.vehicle_blocks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  vehicle_id UUID NOT NULL REFERENCES public.vehicles(id) ON DELETE CASCADE,
  start_date DATE NOT NULL,
  end_date DATE NOT NULL,
  reason TEXT NOT NULL CHECK (reason IN ('service', 'offline_charter', 'other')),
  notes TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CHECK (end_date >= start_date)
);

CREATE INDEX IF NOT EXISTS idx_vehicle_blocks_range ON public.vehicle_blocks (vehicle_id, start_date, end_date);

-- 9. trip_expenses
CREATE TABLE IF NOT EXISTS public.trip_expenses (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  booking_id UUID NOT NULL REFERENCES public.bookings(id) ON DELETE CASCADE,
  category TEXT NOT NULL CHECK (category IN ('fuel', 'crew_fee', 'food', 'ticket', 'other')),
  amount BIGINT NOT NULL CHECK (amount >= 0),
  notes TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 10. trip_checklists
CREATE TABLE IF NOT EXISTS public.trip_checklists (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  booking_id UUID NOT NULL UNIQUE REFERENCES public.bookings(id) ON DELETE CASCADE,
  items_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  completed_by UUID REFERENCES public.users_profiles(id),
  completed_at TIMESTAMPTZ
);

-- 11. promos
CREATE TABLE IF NOT EXISTS public.promos (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code TEXT NOT NULL UNIQUE,
  discount_type TEXT NOT NULL CHECK (discount_type IN ('percent', 'fixed')),
  value BIGINT NOT NULL CHECK (value > 0),
  valid_from DATE NOT NULL,
  valid_until DATE NOT NULL,
  weekday_only BOOLEAN NOT NULL DEFAULT false,
  max_uses INT NOT NULL DEFAULT 100 CHECK (max_uses >= 1),
  used_count INT NOT NULL DEFAULT 0 CHECK (used_count >= 0),
  is_active BOOLEAN NOT NULL DEFAULT true,
  CHECK (valid_until >= valid_from)
);

-- 12. waitlist_leads
CREATE TABLE IF NOT EXISTS public.waitlist_leads (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  desired_date DATE NOT NULL,
  package_id UUID REFERENCES public.packages(id),
  customer_name TEXT NOT NULL,
  customer_phone TEXT NOT NULL,
  notes TEXT NOT NULL DEFAULT '',
  notified BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 13. corporate_inquiries
CREATE TABLE IF NOT EXISTS public.corporate_inquiries (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_name TEXT NOT NULL,
  contact_name TEXT NOT NULL,
  phone TEXT NOT NULL,
  email TEXT NOT NULL DEFAULT '',
  estimated_pax INT NOT NULL CHECK (estimated_pax >= 1),
  preferred_date DATE,
  notes TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'new' CHECK (status IN ('new', 'contacted', 'quoted', 'confirmed', 'archived')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 14. site_settings
CREATE TABLE IF NOT EXISTS public.site_settings (
  key TEXT PRIMARY KEY,
  value_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 15. audit_logs
CREATE TABLE IF NOT EXISTS public.audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_id UUID REFERENCES public.users_profiles(id),
  action TEXT NOT NULL,
  entity_type TEXT NOT NULL,
  entity_id TEXT NOT NULL,
  payload_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Auto-expire overdue pending_payment holds (2-hour hold rule)
CREATE OR REPLACE FUNCTION public.expire_overdue_booking_holds()
RETURNS INT
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  expired_count INT;
BEGIN
  UPDATE public.bookings
  SET status = 'expired'
  WHERE status = 'pending_payment'
    AND hold_expires_at IS NOT NULL
    AND hold_expires_at < now();

  GET DIAGNOSTICS expired_count = ROW_COUNT;
  RETURN expired_count;
END;
$$;
