export interface Option {
  label: string;
  value: string;
  icon?: React.ComponentType<{ className?: string }>;
  withCount?: boolean;
}

export type UserRole = 'user' | 'admin';

export interface Profile {
  id: string;
  username: string;
  full_name: string | null;
  avatar_url: string | null;
  role: UserRole;
  created_at: string;
  updated_at: string;
}

export interface WasteBin {
  id: string;
  name: string;
  latitude: number;
  longitude: number;
  type: 'general' | 'recycling' | 'organic' | 'hazardous';
  status: 'normal' | 'full' | 'damaged';
  capacity_percentage: number;
  created_at: string;
  updated_at: string;
}

export interface GarbageTruck {
  id: string;
  truck_number: string;
  latitude: number;
  longitude: number;
  status: 'active' | 'inactive' | 'maintenance';
  route_name: string | null;
  last_updated: string;
  created_at: string;
}

export interface IssueReport {
  id: string;
  bin_id: string | null;
  user_id: string | null;
  issue_type: 'full_bin' | 'damaged_bin' | 'missed_collection' | 'other';
  description: string;
  address: string | null;
  latitude: number | null;
  longitude: number | null;
  status: 'pending' | 'in_progress' | 'resolved';
  image_urls: string[];
  reporter_id: string | null;
  created_at: string;
  resolved_at: string | null;
}

export interface ChatMessage {
  role: 'user' | 'model';
  parts: Array<{
    text: string;
  }>;
}
