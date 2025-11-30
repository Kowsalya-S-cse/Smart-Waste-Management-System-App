/*
# Create Waste Management System Tables

## 1. New Tables

### waste_bins
Stores information about waste disposal facilities and bins
- `id` (uuid, primary key, default: gen_random_uuid())
- `name` (text, not null) - Name/identifier of the bin
- `latitude` (double precision, not null) - GPS latitude coordinate
- `longitude` (double precision, not null) - GPS longitude coordinate
- `type` (text, not null) - Type of waste bin (general, recycling, organic, etc.)
- `status` (text, not null, default: 'normal') - Status: normal, full, damaged
- `capacity_percentage` (integer, default: 0) - Fill level percentage (0-100)
- `created_at` (timestamptz, default: now())
- `updated_at` (timestamptz, default: now())

### garbage_trucks
Stores real-time location and status of collection vehicles
- `id` (uuid, primary key, default: gen_random_uuid())
- `truck_number` (text, unique, not null) - Vehicle identification number
- `latitude` (double precision, not null) - Current GPS latitude
- `longitude` (double precision, not null) - Current GPS longitude
- `status` (text, not null, default: 'active') - Status: active, inactive, maintenance
- `route_name` (text) - Current route being serviced
- `last_updated` (timestamptz, default: now()) - Last location update time
- `created_at` (timestamptz, default: now())

### issue_reports
Stores user-submitted reports about waste management issues
- `id` (uuid, primary key, default: gen_random_uuid())
- `bin_id` (uuid, references waste_bins) - Related bin if applicable
- `issue_type` (text, not null) - Type: full_bin, damaged_bin, missed_collection, other
- `description` (text, not null) - Detailed description of the issue
- `latitude` (double precision) - Location where issue was reported
- `longitude` (double precision) - Location where issue was reported
- `status` (text, not null, default: 'pending') - Status: pending, in_progress, resolved
- `reporter_id` (text) - Anonymous user identifier (UUID from localStorage)
- `created_at` (timestamptz, default: now())
- `resolved_at` (timestamptz) - When the issue was resolved

## 2. Security
- No RLS enabled - public access for all users to view and report issues
- All tables are publicly accessible for read and write operations
- This is a public service application where all citizens can view and contribute data

## 3. Indexes
- Create indexes on latitude/longitude for efficient geospatial queries
- Create index on truck_number for quick lookups
- Create index on status fields for filtering

## 4. Notes
- All coordinates use WGS84 standard (latitude: -90 to 90, longitude: -180 to 180)
- Capacity percentage is 0-100 for easy percentage calculations
- Reporter ID uses UUID stored in browser localStorage for anonymous tracking
*/

-- Create waste_bins table
CREATE TABLE IF NOT EXISTS waste_bins (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  latitude double precision NOT NULL CHECK (latitude >= -90 AND latitude <= 90),
  longitude double precision NOT NULL CHECK (longitude >= -180 AND longitude <= 180),
  type text NOT NULL CHECK (type IN ('general', 'recycling', 'organic', 'hazardous')),
  status text NOT NULL DEFAULT 'normal' CHECK (status IN ('normal', 'full', 'damaged')),
  capacity_percentage integer DEFAULT 0 CHECK (capacity_percentage >= 0 AND capacity_percentage <= 100),
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Create garbage_trucks table
CREATE TABLE IF NOT EXISTS garbage_trucks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  truck_number text UNIQUE NOT NULL,
  latitude double precision NOT NULL CHECK (latitude >= -90 AND latitude <= 90),
  longitude double precision NOT NULL CHECK (longitude >= -180 AND longitude <= 180),
  status text NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'inactive', 'maintenance')),
  route_name text,
  last_updated timestamptz DEFAULT now(),
  created_at timestamptz DEFAULT now()
);

-- Create issue_reports table
CREATE TABLE IF NOT EXISTS issue_reports (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  bin_id uuid REFERENCES waste_bins(id) ON DELETE SET NULL,
  issue_type text NOT NULL CHECK (issue_type IN ('full_bin', 'damaged_bin', 'missed_collection', 'other')),
  description text NOT NULL,
  latitude double precision CHECK (latitude >= -90 AND latitude <= 90),
  longitude double precision CHECK (longitude >= -180 AND longitude <= 180),
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'in_progress', 'resolved')),
  reporter_id text,
  created_at timestamptz DEFAULT now(),
  resolved_at timestamptz
);

-- Create indexes for efficient queries
CREATE INDEX IF NOT EXISTS idx_waste_bins_location ON waste_bins(latitude, longitude);
CREATE INDEX IF NOT EXISTS idx_waste_bins_status ON waste_bins(status);
CREATE INDEX IF NOT EXISTS idx_garbage_trucks_location ON garbage_trucks(latitude, longitude);
CREATE INDEX IF NOT EXISTS idx_garbage_trucks_number ON garbage_trucks(truck_number);
CREATE INDEX IF NOT EXISTS idx_issue_reports_status ON issue_reports(status);
CREATE INDEX IF NOT EXISTS idx_issue_reports_bin_id ON issue_reports(bin_id);

-- Insert sample waste bins data for demonstration
INSERT INTO waste_bins (name, latitude, longitude, type, status, capacity_percentage) VALUES
  ('Central Park Bin A', 40.7829, -73.9654, 'general', 'normal', 45),
  ('Central Park Bin B', 40.7812, -73.9665, 'recycling', 'normal', 30),
  ('5th Avenue Bin', 40.7614, -73.9776, 'general', 'full', 95),
  ('Times Square Recycling', 40.7580, -73.9855, 'recycling', 'normal', 60),
  ('Brooklyn Bridge Bin', 40.7061, -73.9969, 'general', 'normal', 20),
  ('Organic Waste Station 1', 40.7489, -73.9680, 'organic', 'normal', 55),
  ('Battery Park Bin', 40.7033, -74.0170, 'general', 'damaged', 0),
  ('Union Square Recycling', 40.7359, -73.9911, 'recycling', 'normal', 70);

-- Insert sample garbage trucks data
INSERT INTO garbage_trucks (truck_number, latitude, longitude, status, route_name, last_updated) VALUES
  ('TRUCK-001', 40.7580, -73.9855, 'active', 'Manhattan Route A', now()),
  ('TRUCK-002', 40.7489, -73.9680, 'active', 'Manhattan Route B', now()),
  ('TRUCK-003', 40.7061, -73.9969, 'active', 'Brooklyn Route 1', now());

-- Insert sample issue reports
INSERT INTO issue_reports (bin_id, issue_type, description, latitude, longitude, status) VALUES
  ((SELECT id FROM waste_bins WHERE name = '5th Avenue Bin'), 'full_bin', 'This bin is completely full and overflowing', 40.7614, -73.9776, 'pending'),
  ((SELECT id FROM waste_bins WHERE name = 'Battery Park Bin'), 'damaged_bin', 'The lid is broken and cannot close properly', 40.7033, -74.0170, 'in_progress');