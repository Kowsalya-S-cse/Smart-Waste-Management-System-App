import { useState, useEffect } from 'react';
import { Shield, Users, FileText, Trash2 } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { useAuth } from '@/contexts/AuthContext';
import { profileApi, issueReportApi, wasteBinApi } from '@/db/api';
import { useToast } from '@/hooks/use-toast';
import type { Profile, IssueReport, WasteBin } from '@/types';
import { useNavigate } from 'react-router-dom';

export default function AdminPage() {
  const { profile } = useAuth();
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [reports, setReports] = useState<IssueReport[]>([]);
  const [bins, setBins] = useState<WasteBin[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const { toast } = useToast();
  const navigate = useNavigate();

  useEffect(() => {
    if (profile?.role !== 'admin') {
      toast({
        title: '⛔ Access Denied',
        description: 'You do not have permission to access this page.',
        variant: 'destructive',
      });
      navigate('/home');
      return;
    }
    loadData();
  }, [profile]);

  const loadData = async () => {
    setIsLoading(true);
    try {
      const [profilesData, reportsData, binsData] = await Promise.all([
        profileApi.getAll(),
        issueReportApi.getAll(),
        wasteBinApi.getAll(),
      ]);
      setProfiles(profilesData);
      setReports(reportsData);
      setBins(binsData);
    } catch (error) {
      console.error('Error loading admin data:', error);
      toast({
        title: '❌ Error',
        description: 'Failed to load admin data.',
        variant: 'destructive',
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleRoleChange = async (userId: string, newRole: 'user' | 'admin') => {
    try {
      await profileApi.updateRole(userId, newRole);
      toast({
        title: '✅ Role Updated',
        description: 'User role has been updated successfully.',
      });
      loadData();
    } catch (error) {
      console.error('Error updating role:', error);
      toast({
        title: '❌ Update Failed',
        description: 'Failed to update user role.',
        variant: 'destructive',
      });
    }
  };

  const handleReportStatusChange = async (reportId: string, newStatus: IssueReport['status']) => {
    try {
      await issueReportApi.updateStatus(reportId, newStatus);
      toast({
        title: '✅ Status Updated',
        description: 'Report status has been updated successfully.',
      });
      loadData();
    } catch (error) {
      console.error('Error updating report status:', error);
      toast({
        title: '❌ Update Failed',
        description: 'Failed to update report status.',
        variant: 'destructive',
      });
    }
  };

  const stats = {
    totalUsers: profiles.length,
    totalReports: reports.length,
    pendingReports: reports.filter(r => r.status === 'pending').length,
    totalBins: bins.length,
    fullBins: bins.filter(b => b.status === 'full').length,
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-b from-background to-secondary flex items-center justify-center">
        <p className="text-muted-foreground">Loading admin panel...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-background to-secondary">
      <div className="container mx-auto p-4 max-w-7xl">
        <header className="mb-6">
          <h1 className="text-3xl xl:text-4xl font-bold text-primary mb-2 flex items-center gap-2">
            <Shield className="w-8 h-8" />
            Admin Panel
          </h1>
          <p className="text-muted-foreground">
            Manage users, reports, and system settings
          </p>
        </header>

        <div className="grid grid-cols-1 xl:grid-cols-4 gap-4 mb-6">
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center gap-3">
                <div className="bg-primary/10 p-3 rounded-lg">
                  <Users className="w-6 h-6 text-primary" />
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Total Users</p>
                  <p className="text-2xl font-bold">{stats.totalUsers}</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center gap-3">
                <div className="bg-primary/10 p-3 rounded-lg">
                  <FileText className="w-6 h-6 text-primary" />
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Total Reports</p>
                  <p className="text-2xl font-bold">{stats.totalReports}</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center gap-3">
                <div className="bg-yellow-500/10 p-3 rounded-lg">
                  <FileText className="w-6 h-6 text-yellow-600" />
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Pending Reports</p>
                  <p className="text-2xl font-bold">{stats.pendingReports}</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center gap-3">
                <div className="bg-destructive/10 p-3 rounded-lg">
                  <Trash2 className="w-6 h-6 text-destructive" />
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Full Bins</p>
                  <p className="text-2xl font-bold">{stats.fullBins}</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Users className="w-5 h-5" />
                User Management
              </CardTitle>
              <CardDescription>Manage user roles and permissions</CardDescription>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Username</TableHead>
                    <TableHead>Full Name</TableHead>
                    <TableHead>Role</TableHead>
                    <TableHead>Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {profiles.map((user) => (
                    <TableRow key={user.id}>
                      <TableCell className="font-medium">{user.username}</TableCell>
                      <TableCell>{user.full_name || 'N/A'}</TableCell>
                      <TableCell>
                        <Badge variant={user.role === 'admin' ? 'default' : 'secondary'}>
                          {user.role}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <Select
                          value={user.role}
                          onValueChange={(value) => handleRoleChange(user.id, value as 'user' | 'admin')}
                          disabled={user.id === profile?.id}
                        >
                          <SelectTrigger className="w-28">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="user">User</SelectItem>
                            <SelectItem value="admin">Admin</SelectItem>
                          </SelectContent>
                        </Select>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <FileText className="w-5 h-5" />
                Report Management
              </CardTitle>
              <CardDescription>Review and update report statuses</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-3 max-h-[500px] overflow-y-auto">
                {reports.map((report) => (
                  <Card key={report.id} className="border-l-4 border-l-primary">
                    <CardContent className="pt-4">
                      <div className="flex flex-col gap-2">
                        <div className="flex justify-between items-start">
                          <div>
                            <h4 className="font-semibold text-sm">
                              {report.issue_type.replace('_', ' ').toUpperCase()}
                            </h4>
                            <p className="text-xs text-muted-foreground mt-1">
                              {report.description}
                            </p>
                            <p className="text-xs text-muted-foreground mt-1">
                              {new Date(report.created_at).toLocaleString()}
                            </p>
                          </div>
                        </div>
                        <Select
                          value={report.status}
                          onValueChange={(value) => handleReportStatusChange(report.id, value as IssueReport['status'])}
                        >
                          <SelectTrigger className="w-full">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="pending">Pending</SelectItem>
                            <SelectItem value="in_progress">In Progress</SelectItem>
                            <SelectItem value="resolved">Resolved</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
