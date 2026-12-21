-- ============================================================================
-- Migration: 20261221_orders_realtime.sql
-- Project: ใกล้บ้าน (KlaiBaan)
--
-- Verified live schema of public.listings (checked via Supabase OpenAPI):
--   - Approval column : approval_status (TEXT: 'pending' | 'approved' | 'rejected')
--     (NO `status` column exists on public.listings — keep approval_status!)
--   - Owner column    : owner_id (UUID, nullable for demo seed rows)
--   - Mode column     : mode (TEXT: 'service' | 'market')
--
-- Verified live schema of public.profiles:
--   - id (UUID), email (TEXT), role (TEXT), created_at (TIMESTAMPTZ)
--   - public.is_admin() already exists; ensured idempotently below.
-- ============================================================================

-- 1. Ensure public.profiles.role and public.is_admin() exist
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS role TEXT NOT NULL DEFAULT 'partner';

CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.profiles p
    WHERE p.id = auth.uid()
      AND p.role = 'admin'
  );
$$;

-- Note: public.listings already uses `approval_status` as its canonical
-- approval/visibility column ('pending' | 'approved' | 'rejected'), so we do
-- NOT add a duplicate `status` column to public.listings. All policies below
-- reference `l.approval_status` and `l.owner_id`.

-- 2. Create Enums idempotently
DO $$
BEGIN
  CREATE TYPE public.order_type AS ENUM ('service', 'market');
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;

DO $$
BEGIN
  CREATE TYPE public.order_status AS ENUM (
    'pending',
    'accepted',
    'in_progress',
    'completed',
    'cancelled'
  );
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;

DO $$
BEGIN
  CREATE TYPE public.payment_method AS ENUM ('cash', 'promptpay');
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;

-- 3. Drop & recreate orders and order_status_logs (safe for test data)
DROP TABLE IF EXISTS public.order_status_logs CASCADE;
DROP TABLE IF EXISTS public.orders CASCADE;

CREATE TABLE public.orders (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_code TEXT NOT NULL UNIQUE,
  listing_id UUID NOT NULL REFERENCES public.listings(id) ON DELETE CASCADE,
  customer_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  order_type public.order_type NOT NULL DEFAULT 'service',
  status public.order_status NOT NULL DEFAULT 'pending',
  payment_method public.payment_method NOT NULL DEFAULT 'cash',
  items_summary TEXT NOT NULL,
  note TEXT,
  scheduled_at TEXT,
  service_address TEXT NOT NULL,
  sub_district TEXT NOT NULL,
  customer_name TEXT NOT NULL,
  customer_phone TEXT NOT NULL,
  total_amount NUMERIC(10, 2) NOT NULL DEFAULT 0 CHECK (total_amount >= 0),
  payment_slip_path TEXT,
  cancel_reason TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_orders_order_code ON public.orders (order_code);
CREATE INDEX idx_orders_customer_id ON public.orders (customer_id, created_at DESC);
CREATE INDEX idx_orders_listing_id ON public.orders (listing_id, created_at DESC);
CREATE INDEX idx_orders_status ON public.orders (status);

CREATE TABLE public.order_status_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id UUID NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  from_status public.order_status,
  to_status public.order_status NOT NULL,
  changed_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  note TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_order_status_logs_order_id
  ON public.order_status_logs (order_id, created_at ASC);

-- 4. Triggers: updated_at and automatic status audit logs
CREATE OR REPLACE FUNCTION public.set_orders_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at := now();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_orders_set_updated_at ON public.orders;
CREATE TRIGGER trg_orders_set_updated_at
  BEFORE UPDATE ON public.orders
  FOR EACH ROW
  EXECUTE FUNCTION public.set_orders_updated_at();

CREATE OR REPLACE FUNCTION public.log_order_status_change()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_note TEXT;
BEGIN
  IF TG_OP = 'INSERT' THEN
    INSERT INTO public.order_status_logs (
      order_id,
      from_status,
      to_status,
      changed_by,
      note
    ) VALUES (
      NEW.id,
      NULL,
      NEW.status,
      auth.uid(),
      'สร้างคำสั่งซื้อใหม่'
    );
    RETURN NEW;
  END IF;

  IF TG_OP = 'UPDATE' AND OLD.status IS DISTINCT FROM NEW.status THEN
    v_note := NULL;
    IF NEW.status = 'cancelled' THEN
      v_note := NEW.cancel_reason;
    END IF;

    INSERT INTO public.order_status_logs (
      order_id,
      from_status,
      to_status,
      changed_by,
      note
    ) VALUES (
      NEW.id,
      OLD.status,
      NEW.status,
      auth.uid(),
      v_note
    );
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_orders_log_status_change ON public.orders;
CREATE TRIGGER trg_orders_log_status_change
  AFTER INSERT OR UPDATE OF status ON public.orders
  FOR EACH ROW
  EXECUTE FUNCTION public.log_order_status_change();

-- 5. Row Level Security on public.orders and public.order_status_logs
ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.order_status_logs ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "orders_select_participants" ON public.orders;
CREATE POLICY "orders_select_participants"
  ON public.orders
  FOR SELECT
  TO authenticated
  USING (
    customer_id = auth.uid()
    OR EXISTS (
      SELECT 1
      FROM public.listings l
      WHERE l.id = orders.listing_id
        AND l.owner_id = auth.uid()
    )
    OR public.is_admin()
  );

DROP POLICY IF EXISTS "orders_insert_customer" ON public.orders;
CREATE POLICY "orders_insert_customer"
  ON public.orders
  FOR INSERT
  TO authenticated
  WITH CHECK (
    (
      customer_id = auth.uid()
      AND EXISTS (
        SELECT 1
        FROM public.listings l
        WHERE l.id = orders.listing_id
          AND l.approval_status = 'approved'
          AND COALESCE(
            l.owner_id,
            '00000000-0000-0000-0000-000000000000'::uuid
          ) <> auth.uid()
      )
    )
    OR public.is_admin()
  );

DROP POLICY IF EXISTS "orders_update_participants" ON public.orders;
CREATE POLICY "orders_update_participants"
  ON public.orders
  FOR UPDATE
  TO authenticated
  USING (
    customer_id = auth.uid()
    OR EXISTS (
      SELECT 1
      FROM public.listings l
      WHERE l.id = orders.listing_id
        AND l.owner_id = auth.uid()
    )
    OR public.is_admin()
  )
  WITH CHECK (
    customer_id = auth.uid()
    OR EXISTS (
      SELECT 1
      FROM public.listings l
      WHERE l.id = orders.listing_id
        AND l.owner_id = auth.uid()
    )
    OR public.is_admin()
  );

DROP POLICY IF EXISTS "orders_delete_admin" ON public.orders;
CREATE POLICY "orders_delete_admin"
  ON public.orders
  FOR DELETE
  TO authenticated
  USING (public.is_admin());

DROP POLICY IF EXISTS "order_status_logs_select_participants" ON public.order_status_logs;
CREATE POLICY "order_status_logs_select_participants"
  ON public.order_status_logs
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1
      FROM public.orders o
      WHERE o.id = order_status_logs.order_id
        AND (
          o.customer_id = auth.uid()
          OR EXISTS (
            SELECT 1
            FROM public.listings l
            WHERE l.id = o.listing_id
              AND l.owner_id = auth.uid()
          )
          OR public.is_admin()
        )
    )
  );

DROP POLICY IF EXISTS "order_status_logs_insert_admin" ON public.order_status_logs;
CREATE POLICY "order_status_logs_insert_admin"
  ON public.order_status_logs
  FOR INSERT
  TO authenticated
  WITH CHECK (public.is_admin());

-- 6. Safe Realtime publication registration
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_publication_tables
    WHERE pubname = 'supabase_realtime'
      AND schemaname = 'public'
      AND tablename = 'orders'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.orders;
  END IF;

  IF NOT EXISTS (
    SELECT 1
    FROM pg_publication_tables
    WHERE pubname = 'supabase_realtime'
      AND schemaname = 'public'
      AND tablename = 'order_status_logs'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.order_status_logs;
  END IF;
END $$;

-- 7. Private storage bucket for payment slips (5 MB max, jpeg/png/webp)
INSERT INTO storage.buckets (
  id,
  name,
  public,
  file_size_limit,
  allowed_mime_types
) VALUES (
  'payment-slips',
  'payment-slips',
  false,
  5242880,
  ARRAY['image/jpeg', 'image/png', 'image/webp']
)
ON CONFLICT (id) DO UPDATE SET
  public = false,
  file_size_limit = 5242880,
  allowed_mime_types = ARRAY['image/jpeg', 'image/png', 'image/webp'];

-- Path format: ${order_id}/${filename}
DROP POLICY IF EXISTS "payment_slips_select_participants" ON storage.objects;
CREATE POLICY "payment_slips_select_participants"
  ON storage.objects
  FOR SELECT
  TO authenticated
  USING (
    bucket_id = 'payment-slips'
    AND (
      public.is_admin()
      OR EXISTS (
        SELECT 1
        FROM public.orders o
        WHERE o.id::text = (storage.foldername(name))[1]
          AND (
            o.customer_id = auth.uid()
            OR EXISTS (
              SELECT 1
              FROM public.listings l
              WHERE l.id = o.listing_id
                AND l.owner_id = auth.uid()
            )
          )
      )
    )
  );

DROP POLICY IF EXISTS "payment_slips_insert_customer" ON storage.objects;
CREATE POLICY "payment_slips_insert_customer"
  ON storage.objects
  FOR INSERT
  TO authenticated
  WITH CHECK (
    bucket_id = 'payment-slips'
    AND (
      public.is_admin()
      OR EXISTS (
        SELECT 1
        FROM public.orders o
        WHERE o.id::text = (storage.foldername(name))[1]
          AND o.customer_id = auth.uid()
      )
    )
  );

DROP POLICY IF EXISTS "payment_slips_update_customer" ON storage.objects;
CREATE POLICY "payment_slips_update_customer"
  ON storage.objects
  FOR UPDATE
  TO authenticated
  USING (
    bucket_id = 'payment-slips'
    AND (
      public.is_admin()
      OR EXISTS (
        SELECT 1
        FROM public.orders o
        WHERE o.id::text = (storage.foldername(name))[1]
          AND o.customer_id = auth.uid()
      )
    )
  )
  WITH CHECK (
    bucket_id = 'payment-slips'
    AND (
      public.is_admin()
      OR EXISTS (
        SELECT 1
        FROM public.orders o
        WHERE o.id::text = (storage.foldername(name))[1]
          AND o.customer_id = auth.uid()
      )
    )
  );

DROP POLICY IF EXISTS "payment_slips_delete_customer" ON storage.objects;
CREATE POLICY "payment_slips_delete_customer"
  ON storage.objects
  FOR DELETE
  TO authenticated
  USING (
    bucket_id = 'payment-slips'
    AND (
      public.is_admin()
      OR EXISTS (
        SELECT 1
        FROM public.orders o
        WHERE o.id::text = (storage.foldername(name))[1]
          AND o.customer_id = auth.uid()
      )
    )
  );

-- Refresh PostgREST schema cache
NOTIFY pgrst, 'reload schema';
