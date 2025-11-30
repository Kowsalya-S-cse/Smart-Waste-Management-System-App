/*
# Create Profiles Table and Authentication System

## 1. Overview
This migration sets up the user authentication and profile management system for the Smart Waste Management application.

## 2. New Tables
- `profiles`
  - `id` (uuid, primary key, references auth.users)
  - `username` (text, unique, not null)
  - `full_name` (text)
  - `avatar_url` (text)
  - `role` (user_role enum, default: 'user', not null)
  - `created_at` (timestamptz, default: now())
  - `updated_at` (timestamptz, default: now())

## 3. Enums
- `user_role`: 'user', 'admin'

## 4. Security
- Enable RLS on `profiles` table
- First registered user automatically becomes admin
- Admins have full access to all profiles
- Users can view their own profile
- Users can update their own profile except role field
- Public view for shareable profile information

## 5. Triggers
- Auto-sync new users from auth.users to profiles table
- Only triggers when confirmed_at changes from NULL to NOT NULL
- First user gets admin role, subsequent users get user role

## 6. Functions
- `handle_new_user()`: Syncs confirmed users to profiles table
- `is_admin()`: Helper function to check if user is admin
*/

-- Create user_role enum
CREATE TYPE user_role AS ENUM ('user', 'admin');

-- Create profiles table
CREATE TABLE IF NOT EXISTS profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  username text UNIQUE NOT NULL,
  full_name text,
  avatar_url text,
  role user_role DEFAULT 'user'::user_role NOT NULL,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Enable RLS
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;

-- Create helper function to check if user is admin
CREATE OR REPLACE FUNCTION is_admin(uid uuid)
RETURNS boolean 
LANGUAGE sql 
SECURITY DEFINER 
AS $$
  SELECT EXISTS (
    SELECT 1 FROM profiles p
    WHERE p.id = uid AND p.role = 'admin'::user_role
  );
$$;

-- Create function to handle new user registration
CREATE OR REPLACE FUNCTION handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER SET search_path = public
AS $$
DECLARE
  user_count int;
  extracted_username text;
BEGIN
  -- Count existing users
  SELECT COUNT(*) INTO user_count FROM profiles;
  
  -- Extract username from email (remove @miaoda.com)
  extracted_username := REPLACE(NEW.email, '@miaoda.com', '');
  
  -- Insert new profile
  INSERT INTO profiles (id, username, role)
  VALUES (
    NEW.id,
    extracted_username,
    CASE WHEN user_count = 0 THEN 'admin'::user_role ELSE 'user'::user_role END
  );
  
  RETURN NEW;
END;
$$;

-- Create trigger for new user confirmation
DROP TRIGGER IF EXISTS on_auth_user_confirmed ON auth.users;
CREATE TRIGGER on_auth_user_confirmed
  AFTER UPDATE ON auth.users
  FOR EACH ROW
  WHEN (OLD.confirmed_at IS NULL AND NEW.confirmed_at IS NOT NULL)
  EXECUTE FUNCTION handle_new_user();

-- RLS Policies

-- Admins have full access to all profiles
CREATE POLICY "Admins have full access to profiles" ON profiles
  FOR ALL TO authenticated 
  USING (is_admin(auth.uid()));

-- Users can view their own profile
CREATE POLICY "Users can view own profile" ON profiles
  FOR SELECT TO authenticated
  USING (auth.uid() = id);

-- Users can update their own profile (except role)
CREATE POLICY "Users can update own profile" ON profiles
  FOR UPDATE TO authenticated
  USING (auth.uid() = id)
  WITH CHECK (role IS NOT DISTINCT FROM (SELECT role FROM profiles WHERE id = auth.uid()));

-- Create public view for shareable profile information
CREATE VIEW public_profiles AS
SELECT
  id,
  username,
  full_name,
  avatar_url,
  created_at
FROM profiles;

-- Allow anyone to view public profiles
GRANT SELECT ON public_profiles TO anon, authenticated;

-- Update issue_reports table to link to profiles instead of storing user info directly
ALTER TABLE issue_reports ADD COLUMN IF NOT EXISTS user_id uuid REFERENCES profiles(id);
CREATE INDEX IF NOT EXISTS idx_issue_reports_user_id ON issue_reports(user_id);