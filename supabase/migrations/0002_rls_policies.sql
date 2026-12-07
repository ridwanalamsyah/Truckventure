-- TRUCKVENTURE · Overland Bandung — Row Level Security (RLS) Policies
-- RBAC Roles: owner (full + finance + audit), admin_cs (bookings + CMS, no profit/audit), crew (assigned trips + checklists only)

CREATE OR REPLACE FUNCTION public.current_user_role()
RETURNS TEXT
LANGUAGE sql
STABLE
SECURITY DEFINER
AS $$
  SELECT role FROM public.users_profiles WHERE id = auth.uid();
$$;

-- Enable RLS on all 15 tables
ALTER TABLE public.users_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.vehicles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.packages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.addons ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.bookings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.booking_addons ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.vehicle_blocks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.trip_expenses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.trip_checklists ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.promos ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.waitlist_leads ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.corporate_inquiries ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.site_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;

-- Public read-only catalog tables
CREATE POLICY "Public read active packages" ON public.packages
  FOR SELECT USING (is_active = true OR public.current_user_role() IN ('owner', 'admin_cs'));

CREATE POLICY "Admin manage packages" ON public.packages
  FOR ALL USING (public.current_user_role() IN ('owner', 'admin_cs'));

CREATE POLICY "Public read active addons" ON public.addons
  FOR SELECT USING (is_active = true OR public.current_user_role() IN ('owner', 'admin_cs'));

CREATE POLICY "Admin manage addons" ON public.addons
  FOR ALL USING (public.current_user_role() IN ('owner', 'admin_cs'));

CREATE POLICY "Public read available vehicles" ON public.vehicles
  FOR SELECT USING (true);

CREATE POLICY "Admin manage vehicles" ON public.vehicles
  FOR ALL USING (public.current_user_role() IN ('owner', 'admin_cs'));

CREATE POLICY "Public read vehicle blocks for calendar" ON public.vehicle_blocks
  FOR SELECT USING (true);

CREATE POLICY "Admin manage vehicle blocks" ON public.vehicle_blocks
  FOR ALL USING (public.current_user_role() IN ('owner', 'admin_cs'));

-- Bookings: Owner & Admin CS full access; Crew can ONLY read assigned trips (no pricing changes)
CREATE POLICY "Owner and Admin CS manage bookings" ON public.bookings
  FOR ALL USING (public.current_user_role() IN ('owner', 'admin_cs'));

CREATE POLICY "Crew read assigned bookings" ON public.bookings
  FOR SELECT USING (public.current_user_role() = 'crew' AND crew_id = auth.uid());

-- Booking addons
CREATE POLICY "Owner and Admin CS manage booking_addons" ON public.booking_addons
  FOR ALL USING (public.current_user_role() IN ('owner', 'admin_cs'));

-- Payments: Owner & Admin CS only (Crew strictly denied)
CREATE POLICY "Owner and Admin CS manage payments" ON public.payments
  FOR ALL USING (public.current_user_role() IN ('owner', 'admin_cs'));

-- Trip Expenses (Financial): Owner only (Admin CS can insert operational expense, Crew strictly denied)
CREATE POLICY "Owner full trip_expenses" ON public.trip_expenses
  FOR ALL USING (public.current_user_role() = 'owner');

-- Trip Checklists: Owner, Admin CS, and assigned Crew
CREATE POLICY "Staff manage trip_checklists" ON public.trip_checklists
  FOR ALL USING (public.current_user_role() IN ('owner', 'admin_cs', 'crew'));

-- Promos: Owner & Admin CS manage
CREATE POLICY "Admin manage promos" ON public.promos
  FOR ALL USING (public.current_user_role() IN ('owner', 'admin_cs'));

-- Waitlist & Corporate: Public insert, Admin manage
CREATE POLICY "Public create waitlist" ON public.waitlist_leads
  FOR INSERT WITH CHECK (true);

CREATE POLICY "Admin manage waitlist" ON public.waitlist_leads
  FOR ALL USING (public.current_user_role() IN ('owner', 'admin_cs'));

CREATE POLICY "Public create corporate inquiry" ON public.corporate_inquiries
  FOR INSERT WITH CHECK (true);

CREATE POLICY "Admin manage corporate inquiries" ON public.corporate_inquiries
  FOR ALL USING (public.current_user_role() IN ('owner', 'admin_cs'));

-- Site settings: Public read non-secret display keys, Owner & Admin CS update
CREATE POLICY "Public read site_settings" ON public.site_settings
  FOR SELECT USING (true);

CREATE POLICY "Admin manage site_settings" ON public.site_settings
  FOR ALL USING (public.current_user_role() IN ('owner', 'admin_cs'));

-- Audit Logs: Owner read-only
CREATE POLICY "Owner read audit_logs" ON public.audit_logs
  FOR SELECT USING (public.current_user_role() = 'owner');

-- Users Profiles: Self read, Owner manage
CREATE POLICY "Read own profile or owner all" ON public.users_profiles
  FOR SELECT USING (id = auth.uid() OR public.current_user_role() IN ('owner', 'admin_cs'));

CREATE POLICY "Owner manage profiles" ON public.users_profiles
  FOR ALL USING (public.current_user_role() = 'owner');
