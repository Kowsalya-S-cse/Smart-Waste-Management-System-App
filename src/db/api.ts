import { supabase } from './supabase';
import type { WasteBin, GarbageTruck, IssueReport, Profile } from '@/types';

export const authApi = {
  async signUp(username: string, password: string): Promise<{ user: any; error: any }> {
    const email = `${username}@miaoda.com`;
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
    });

    return { user: data.user, error };
  },

  async signIn(username: string, password: string): Promise<{ user: any; error: any }> {
    const email = `${username}@miaoda.com`;
    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    return { user: data.user, error };
  },

  async signOut(): Promise<{ error: any }> {
    const { error } = await supabase.auth.signOut();
    return { error };
  },

  async getCurrentUser() {
    const { data: { user } } = await supabase.auth.getUser();
    return user;
  },

  async getSession() {
    const { data: { session } } = await supabase.auth.getSession();
    return session;
  }
};

export const profileApi = {
  async getById(id: string): Promise<Profile | null> {
    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', id)
      .maybeSingle();

    if (error) {
      console.error('Error fetching profile:', error);
      throw error;
    }

    return data;
  },

  async getAll(): Promise<Profile[]> {
    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) {
      console.error('Error fetching profiles:', error);
      throw error;
    }

    return Array.isArray(data) ? data : [];
  },

  async updateProfile(id: string, updates: Partial<Profile>): Promise<void> {
    const { error } = await supabase
      .from('profiles')
      .update({
        full_name: updates.full_name,
        avatar_url: updates.avatar_url,
        updated_at: new Date().toISOString()
      })
      .eq('id', id);

    if (error) {
      console.error('Error updating profile:', error);
      throw error;
    }
  },

  async updateRole(id: string, role: 'user' | 'admin'): Promise<void> {
    const { error } = await supabase
      .from('profiles')
      .update({ role, updated_at: new Date().toISOString() })
      .eq('id', id);

    if (error) {
      console.error('Error updating role:', error);
      throw error;
    }
  }
};

export const wasteBinApi = {
  async getAll(): Promise<WasteBin[]> {
    const { data, error } = await supabase
      .from('waste_bins')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) {
      console.error('Error fetching waste bins:', error);
      throw error;
    }

    return Array.isArray(data) ? data : [];
  },

  async getById(id: string): Promise<WasteBin | null> {
    const { data, error } = await supabase
      .from('waste_bins')
      .select('*')
      .eq('id', id)
      .maybeSingle();

    if (error) {
      console.error('Error fetching waste bin:', error);
      throw error;
    }

    return data;
  },

  async updateStatus(id: string, status: WasteBin['status'], capacity: number): Promise<void> {
    const { error } = await supabase
      .from('waste_bins')
      .update({ 
        status, 
        capacity_percentage: capacity,
        updated_at: new Date().toISOString()
      })
      .eq('id', id);

    if (error) {
      console.error('Error updating waste bin:', error);
      throw error;
    }
  }
};

export const garbageTruckApi = {
  async getAll(): Promise<GarbageTruck[]> {
    const { data, error } = await supabase
      .from('garbage_trucks')
      .select('*')
      .order('truck_number', { ascending: true });

    if (error) {
      console.error('Error fetching garbage trucks:', error);
      throw error;
    }

    return Array.isArray(data) ? data : [];
  },

  async getActive(): Promise<GarbageTruck[]> {
    const { data, error } = await supabase
      .from('garbage_trucks')
      .select('*')
      .eq('status', 'active')
      .order('truck_number', { ascending: true });

    if (error) {
      console.error('Error fetching active trucks:', error);
      throw error;
    }

    return Array.isArray(data) ? data : [];
  },

  async updateLocation(id: string, latitude: number, longitude: number): Promise<void> {
    const { error } = await supabase
      .from('garbage_trucks')
      .update({ 
        latitude, 
        longitude,
        last_updated: new Date().toISOString()
      })
      .eq('id', id);

    if (error) {
      console.error('Error updating truck location:', error);
      throw error;
    }
  }
};

export const issueReportApi = {
  async getAll(): Promise<IssueReport[]> {
    const { data, error } = await supabase
      .from('issue_reports')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) {
      console.error('Error fetching issue reports:', error);
      throw error;
    }

    return Array.isArray(data) ? data : [];
  },

  async getByUserId(userId: string): Promise<IssueReport[]> {
    const { data, error } = await supabase
      .from('issue_reports')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false });

    if (error) {
      console.error('Error fetching user reports:', error);
      throw error;
    }

    return Array.isArray(data) ? data : [];
  },

  async create(report: Omit<IssueReport, 'id' | 'created_at' | 'resolved_at'>): Promise<IssueReport> {
    const { data, error } = await supabase
      .from('issue_reports')
      .insert({
        bin_id: report.bin_id,
        user_id: report.user_id,
        issue_type: report.issue_type,
        description: report.description,
        latitude: report.latitude,
        longitude: report.longitude,
        status: report.status || 'pending',
        image_urls: report.image_urls || [],
        reporter_id: report.reporter_id
      })
      .select()
      .maybeSingle();

    if (error) {
      console.error('Error creating issue report:', error);
      throw error;
    }

    if (!data) {
      throw new Error('Failed to create issue report');
    }

    return data;
  },

  async updateStatus(id: string, status: IssueReport['status']): Promise<void> {
    const updateData: { status: string; resolved_at?: string } = { status };
    
    if (status === 'resolved') {
      updateData.resolved_at = new Date().toISOString();
    }

    const { error } = await supabase
      .from('issue_reports')
      .update(updateData)
      .eq('id', id);

    if (error) {
      console.error('Error updating issue report:', error);
      throw error;
    }
  }
};

export const storageApi = {
  async uploadImage(file: File, userId: string): Promise<string> {
    // Validate filename - only English letters and numbers
    const originalName = file.name;
    const extension = originalName.split('.').pop();
    const timestamp = Date.now();
    const sanitizedName = `${timestamp}.${extension}`;
    
    const filePath = `${userId}/${sanitizedName}`;

    const { data, error } = await supabase.storage
      .from('app-7wnvvdffwoox_issue_images')
      .upload(filePath, file, {
        cacheControl: '3600',
        upsert: false
      });

    if (error) {
      console.error('Error uploading image:', error);
      throw error;
    }

    const { data: { publicUrl } } = supabase.storage
      .from('app-7wnvvdffwoox_issue_images')
      .getPublicUrl(data.path);

    return publicUrl;
  },

  async deleteImage(url: string): Promise<void> {
    const path = url.split('/').slice(-2).join('/');
    
    const { error } = await supabase.storage
      .from('app-7wnvvdffwoox_issue_images')
      .remove([path]);

    if (error) {
      console.error('Error deleting image:', error);
      throw error;
    }
  }
};
