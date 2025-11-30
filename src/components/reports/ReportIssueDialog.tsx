import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { AlertCircle } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { useToast } from '@/hooks/use-toast';
import { issueReportApi } from '@/db/api';
import { useAuth } from '@/contexts/AuthContext';
import ImageUpload from '@/components/upload/ImageUpload';
import type { WasteBin } from '@/types';

const reportSchema = z.object({
  issueType: z.enum(['full_bin', 'damaged_bin', 'missed_collection', 'other'], {
    required_error: 'Please select an issue type',
  }),
  address: z.string().min(5, 'Address must be at least 5 characters'),
  description: z.string().min(10, 'Description must be at least 10 characters'),
  binId: z.string().optional(),
});

type ReportFormValues = z.infer<typeof reportSchema>;

interface ReportIssueDialogProps {
  bins: WasteBin[];
  userLocation?: { lat: number; lng: number } | null;
  onReportSubmitted?: () => void;
  trigger?: React.ReactNode;
}

export default function ReportIssueDialog({ 
  bins, 
  userLocation, 
  onReportSubmitted,
  trigger 
}: ReportIssueDialogProps) {
  const [open, setOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [imageUrls, setImageUrls] = useState<string[]>([]);
  const { toast } = useToast();
  const { user } = useAuth();

  const form = useForm<ReportFormValues>({
    resolver: zodResolver(reportSchema),
    defaultValues: {
      address: '',
      description: '',
    },
  });

  const getReporterId = () => {
    let reporterId = localStorage.getItem('waste_reporter_id');
    if (!reporterId) {
      reporterId = crypto.randomUUID();
      localStorage.setItem('waste_reporter_id', reporterId);
    }
    return reporterId;
  };

  const onSubmit = async (data: ReportFormValues) => {
    if (!user) {
      toast({
        title: '⚠️ Login Required',
        description: 'Please login to submit a report.',
        variant: 'destructive',
      });
      return;
    }

    setIsSubmitting(true);
    try {
      await issueReportApi.create({
        issue_type: data.issueType,
        description: data.description,
        address: data.address,
        bin_id: data.binId || null,
        user_id: user.id,
        latitude: userLocation?.lat || null,
        longitude: userLocation?.lng || null,
        status: 'pending',
        image_urls: imageUrls,
        reporter_id: getReporterId(),
      });

      toast({
        title: '✅ Report Submitted',
        description: 'Your issue report has been submitted successfully. Authorities will be notified.',
      });

      form.reset();
      setImageUrls([]);
      setOpen(false);
      onReportSubmitted?.();
    } catch (error) {
      console.error('Error submitting report:', error);
      toast({
        title: '❌ Error',
        description: 'Failed to submit report. Please try again.',
        variant: 'destructive',
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleOpenChange = (newOpen: boolean) => {
    if (!newOpen) {
      // Reset form when closing
      form.reset();
      setImageUrls([]);
    }
    setOpen(newOpen);
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger asChild>
        {trigger || (
          <Button variant="default" className="gap-2">
            <AlertCircle className="w-4 h-4" />
            Report Issue
          </Button>
        )}
      </DialogTrigger>
      <DialogContent className="max-w-md max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Report Waste Management Issue</DialogTitle>
          <DialogDescription>
            Help us improve waste management by reporting issues you encounter.
          </DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <FormField
              control={form.control}
              name="issueType"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Issue Type</FormLabel>
                  <Select onValueChange={field.onChange} value={field.value}>
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder="Select issue type" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      <SelectItem value="full_bin">Full Bin</SelectItem>
                      <SelectItem value="damaged_bin">Damaged Bin</SelectItem>
                      <SelectItem value="missed_collection">Missed Collection</SelectItem>
                      <SelectItem value="other">Other</SelectItem>
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="binId"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Related Bin (Optional)</FormLabel>
                  <Select onValueChange={field.onChange} value={field.value}>
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder="Select a bin if applicable" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      <SelectItem value="none">None</SelectItem>
                      {bins.map((bin) => (
                        <SelectItem key={bin.id} value={bin.id}>
                          {bin.name} - {bin.type}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="address"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Address / Location</FormLabel>
                  <FormControl>
                    <Input
                      {...field}
                      placeholder="Enter street address or location description"
                      disabled={isSubmitting}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="description"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Description</FormLabel>
                  <FormControl>
                    <Textarea
                      placeholder="Describe the issue in detail..."
                      className="min-h-[100px]"
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            {user && (
              <div>
                <FormLabel>Upload Images (Optional)</FormLabel>
                <div className="mt-2">
                  <ImageUpload
                    userId={user.id}
                    onUploadComplete={setImageUrls}
                    maxImages={3}
                    existingImages={imageUrls}
                  />
                </div>
              </div>
            )}

            {userLocation && (
              <div className="text-sm text-muted-foreground">
                📍 Your location will be included with this report
              </div>
            )}

            {!user && (
              <div className="text-sm text-yellow-600 bg-yellow-50 dark:bg-yellow-950 p-3 rounded">
                ⚠️ You must be logged in to submit a report with images.
              </div>
            )}

            <div className="flex gap-2 justify-end">
              <Button
                type="button"
                variant="outline"
                onClick={() => setOpen(false)}
                disabled={isSubmitting}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={isSubmitting || !user}>
                {isSubmitting ? 'Submitting...' : 'Submit Report'}
              </Button>
            </div>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
