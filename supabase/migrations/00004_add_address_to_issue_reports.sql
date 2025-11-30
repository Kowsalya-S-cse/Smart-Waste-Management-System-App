/*
# Add Address Field to Issue Reports

## 1. Overview
This migration adds an address field to the issue_reports table to store the street address where the issue was reported.

## 2. Table Updates
- `issue_reports`
  - Add `address` (text) to store the street address or location description

## 3. Notes
- Address is optional and can be manually entered by users
- Complements the latitude/longitude coordinates
*/

-- Add address column to issue_reports table
ALTER TABLE issue_reports ADD COLUMN IF NOT EXISTS address text;