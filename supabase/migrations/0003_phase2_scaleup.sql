-- TRUCKVENTURE · Overland Bandung — Phase 2 (Scale-Up & Growth Automation) Migration
-- Pure Manual Transfer mode (no payment gateway).
-- Adds: referral_partners, gift_vouchers, reviews, field_notes + booking referral/voucher columns.

-- 1. Referral / Local Partner System (Hotel, Villa, Cafe, Creator Bandung)
CREATE TABLE IF NOT EXISTS public.referral_partners (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code TEXT NOT NULL UNIQUE,
  partner_name TEXT NOT NULL,
  category TEXT NOT NULL CHECK (category IN ('hotel', 'villa', 'cafe', 'creator', 'other')),
  contact_phone TEXT NOT NULL DEFAULT '',
  commission_type TEXT NOT NULL DEFAULT 'percent' CHECK (commission_type IN ('percent', 'fixed')),
  commission_value BIGINT NOT NULL DEFAULT 10 CHECK (commission_value >= 0),
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 2. Digital Gift Vouchers (Manual Transfer Activation & Booking Redemption)
CREATE TABLE IF NOT EXISTS public.gift_vouchers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code TEXT NOT NULL UNIQUE,
  buyer_name TEXT NOT NULL,
  buyer_phone TEXT NOT NULL,
  recipient_name TEXT NOT NULL,
  recipient_email TEXT NOT NULL DEFAULT '',
  message TEXT NOT NULL DEFAULT '',
  value_amount BIGINT NOT NULL CHECK (value_amount > 0),
  status TEXT NOT NULL DEFAULT 'pending_payment' CHECK (status IN ('pending_payment', 'active', 'redeemed', 'expired')),
  redeemed_booking_id UUID REFERENCES public.bookings(id),
  redeemed_at TIMESTAMPTZ,
  expires_at DATE NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 3. Alumni Reviews (H+1) with 1-Click Moderation
CREATE TABLE IF NOT EXISTS public.reviews (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  booking_id UUID REFERENCES public.bookings(id),
  booking_code TEXT NOT NULL DEFAULT '',
  author_name TEXT NOT NULL,
  author_city TEXT NOT NULL DEFAULT 'Bandung',
  trip_title TEXT NOT NULL DEFAULT '',
  rating INT NOT NULL CHECK (rating BETWEEN 1 AND 5),
  quote_id TEXT NOT NULL,
  quote_en TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 4. Bilingual Field Notes / Mini Blog for Organic SEO
CREATE TABLE IF NOT EXISTS public.field_notes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug TEXT NOT NULL UNIQUE,
  title_id TEXT NOT NULL,
  title_en TEXT NOT NULL,
  excerpt_id TEXT NOT NULL,
  excerpt_en TEXT NOT NULL,
  body_id TEXT NOT NULL,
  body_en TEXT NOT NULL,
  location_label TEXT NOT NULL DEFAULT 'Bandung Highlands',
  read_minutes INT NOT NULL DEFAULT 4,
  is_published BOOLEAN NOT NULL DEFAULT true,
  published_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 5. Extend bookings for Referral & Gift Voucher tracking
ALTER TABLE public.bookings
  ADD COLUMN IF NOT EXISTS referral_code TEXT,
  ADD COLUMN IF NOT EXISTS referral_commission BIGINT NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS voucher_code TEXT,
  ADD COLUMN IF NOT EXISTS voucher_discount BIGINT NOT NULL DEFAULT 0;

-- Enable RLS
ALTER TABLE public.referral_partners ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.gift_vouchers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reviews ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.field_notes ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admin manage referral_partners" ON public.referral_partners
  FOR ALL USING (public.current_user_role() IN ('owner', 'admin_cs'));

CREATE POLICY "Public create gift_vouchers" ON public.gift_vouchers
  FOR INSERT WITH CHECK (true);

CREATE POLICY "Admin manage gift_vouchers" ON public.gift_vouchers
  FOR ALL USING (public.current_user_role() IN ('owner', 'admin_cs'));

CREATE POLICY "Public read approved reviews" ON public.reviews
  FOR SELECT USING (status = 'approved' OR public.current_user_role() IN ('owner', 'admin_cs'));

CREATE POLICY "Public submit review" ON public.reviews
  FOR INSERT WITH CHECK (true);

CREATE POLICY "Admin moderate reviews" ON public.reviews
  FOR UPDATE USING (public.current_user_role() IN ('owner', 'admin_cs'));

CREATE POLICY "Public read published field_notes" ON public.field_notes
  FOR SELECT USING (is_published = true OR public.current_user_role() IN ('owner', 'admin_cs'));

CREATE POLICY "Admin manage field_notes" ON public.field_notes
  FOR ALL USING (public.current_user_role() IN ('owner', 'admin_cs'));
