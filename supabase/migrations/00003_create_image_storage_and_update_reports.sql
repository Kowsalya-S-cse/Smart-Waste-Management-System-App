/*
# Create Image Storage Bucket and Update Issue Reports

## 1. Overview
This migration sets up image storage for issue reports and user avatars.

## 2. Storage Buckets
- `app-7wnvvdffwoox_issue_images`: For storing issue report images
  - Max file size: 1MB
  - Allowed MIME types: image/jpeg, image/png, image/webp, image/gif

## 3. Table Updates
- `issue_reports`
  - Add `image_urls` (text array) to store multiple image URLs
  - Add index for better query performance

## 4. Security
- Authenticated users can upload images
- Anyone can view images (for public issue reports)
- Users can delete their own uploaded images
*/

-- Create storage bucket for issue images
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'app-7wnvvdffwoox_issue_images',
  'app-7wnvvdffwoox_issue_images',
  true,
  1048576, -- 1MB in bytes
  ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/gif']
)
ON CONFLICT (id) DO NOTHING;

-- Storage policies for issue images

-- Allow authenticated users to upload images
CREATE POLICY "Authenticated users can upload issue images" ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'app-7wnvvdffwoox_issue_images');

-- Allow anyone to view images
CREATE POLICY "Anyone can view issue images" ON storage.objects
  FOR SELECT
  USING (bucket_id = 'app-7wnvvdffwoox_issue_images');

-- Allow users to delete their own images
CREATE POLICY "Users can delete own issue images" ON storage.objects
  FOR DELETE TO authenticated
  USING (
    bucket_id = 'app-7wnvvdffwoox_issue_images' AND
    auth.uid()::text = (storage.foldername(name))[1]
  );

-- Update issue_reports table to include image URLs
ALTER TABLE issue_reports ADD COLUMN IF NOT EXISTS image_urls text[] DEFAULT ARRAY[]::text[];

-- Create index for better performance
CREATE INDEX IF NOT EXISTS idx_issue_reports_image_urls ON issue_reports USING GIN(image_urls);

-- Update RLS policies for issue_reports to allow authenticated users to create reports
DROP POLICY IF EXISTS "Anyone can view issue reports" ON issue_reports;
DROP POLICY IF EXISTS "Authenticated users can create reports" ON issue_reports;
DROP POLICY IF EXISTS "Users can update own reports" ON issue_reports;

-- Enable RLS if not already enabled
ALTER TABLE issue_reports ENABLE ROW LEVEL SECURITY;

-- Allow anyone to view issue reports
CREATE POLICY "Anyone can view issue reports" ON issue_reports
  FOR SELECT
  USING (true);

-- Allow authenticated users to create reports
CREATE POLICY "Authenticated users can create reports" ON issue_reports
  FOR INSERT TO authenticated
  WITH CHECK (true);

-- Allow users to update their own reports
CREATE POLICY "Users can update own reports" ON issue_reports
  FOR UPDATE TO authenticated
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

-- Allow users to delete their own reports
CREATE POLICY "Users can delete own reports" ON issue_reports
  FOR DELETE TO authenticated
  USING (user_id = auth.uid());