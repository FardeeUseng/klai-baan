-- ============================================================================
-- Migration: 20261221_auth_profile_trigger.sql
-- Project: ใกล้บ้าน (KlaiBaan)
--
-- Verified live schema of public.profiles (checked via Supabase OpenAPI):
--   - id (UUID, Primary Key)
--   - email (TEXT, nullable)
--   - role (TEXT, NOT NULL, current default 'partner')
--   - created_at (TIMESTAMPTZ, default now())
--
-- Columns NOT yet present on live public.profiles:
--   - full_name, phone, tambon (added idempotently below)
-- ============================================================================

-- 1. Ensure expected profile columns exist, allow 'user' role, and set default role to 'user'
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS email TEXT,
  ADD COLUMN IF NOT EXISTS full_name TEXT,
  ADD COLUMN IF NOT EXISTS phone TEXT,
  ADD COLUMN IF NOT EXISTS tambon TEXT;

ALTER TABLE public.profiles
  DROP CONSTRAINT IF EXISTS profiles_role_check;

ALTER TABLE public.profiles
  ADD CONSTRAINT profiles_role_check
  CHECK (role IN ('user', 'partner', 'admin'));

ALTER TABLE public.profiles
  ALTER COLUMN role SET DEFAULT 'user';

-- 2. Create or replace trigger function to auto-create profile on signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (
    id,
    email,
    full_name,
    phone,
    role
  )
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(
      NULLIF(btrim(NEW.raw_user_meta_data->>'full_name'), ''),
      NULLIF(btrim(NEW.raw_user_meta_data->>'display_name'), '')
    ),
    NULLIF(btrim(NEW.raw_user_meta_data->>'phone'), ''),
    'user'
  )
  ON CONFLICT (id) DO NOTHING;

  RETURN NEW;
END;
$$;

-- 3. Attach trigger to auth.users
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_new_user();

-- 4. Backfill any existing auth.users rows that do not yet have a profile row
INSERT INTO public.profiles (
  id,
  email,
  full_name,
  phone,
  role
)
SELECT
  u.id,
  u.email,
  COALESCE(
    NULLIF(btrim(u.raw_user_meta_data->>'full_name'), ''),
    NULLIF(btrim(u.raw_user_meta_data->>'display_name'), '')
  ),
  NULLIF(btrim(u.raw_user_meta_data->>'phone'), ''),
  'user'
FROM auth.users u
LEFT JOIN public.profiles p ON p.id = u.id
WHERE p.id IS NULL
ON CONFLICT (id) DO NOTHING;

-- Refresh PostgREST schema cache
NOTIFY pgrst, 'reload schema';
