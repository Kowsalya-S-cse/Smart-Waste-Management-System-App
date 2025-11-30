import { supabase } from './supabase';
import type { WasteBin, GarbageTruck, IssueReport } from '@/types';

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

  async create(report: Omit<IssueReport, 'id' | 'created_at' | 'resolved_at'>): Promise<IssueReport> {
    const { data, error } = await supabase
      .from('issue_reports')
      .insert({
        bin_id: report.bin_id,
        issue_type: report.issue_type,
        description: report.description,
        latitude: report.latitude,
        longitude: report.longitude,
        status: report.status || 'pending',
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
