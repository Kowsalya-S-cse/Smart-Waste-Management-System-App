import { useState, useRef } from 'react';
import { Upload, X, Image as ImageIcon } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { useToast } from '@/hooks/use-toast';
import { storageApi } from '@/db/api';

interface ImageUploadProps {
  userId: string;
  onUploadComplete: (urls: string[]) => void;
  maxImages?: number;
  existingImages?: string[];
}

export default function ImageUpload({ 
  userId, 
  onUploadComplete, 
  maxImages = 3,
  existingImages = []
}: ImageUploadProps) {
  const [images, setImages] = useState<string[]>(existingImages);
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { toast } = useToast();

  const compressImage = async (file: File): Promise<File> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.readAsDataURL(file);
      reader.onload = (event) => {
        const img = new Image();
        img.src = event.target?.result as string;
        img.onload = () => {
          const canvas = document.createElement('canvas');
          let width = img.width;
          let height = img.height;

          // Resize to max 1080p while maintaining aspect ratio
          const maxDimension = 1080;
          if (width > height && width > maxDimension) {
            height = (height * maxDimension) / width;
            width = maxDimension;
          } else if (height > maxDimension) {
            width = (width * maxDimension) / height;
            height = maxDimension;
          }

          canvas.width = width;
          canvas.height = height;

          const ctx = canvas.getContext('2d');
          if (!ctx) {
            reject(new Error('Failed to get canvas context'));
            return;
          }

          ctx.drawImage(img, 0, 0, width, height);

          // Try different quality levels to get under 1MB
          let quality = 0.8;
          const tryCompress = () => {
            canvas.toBlob(
              (blob) => {
                if (!blob) {
                  reject(new Error('Failed to compress image'));
                  return;
                }

                // If still over 1MB and quality can be reduced, try again
                if (blob.size > 1048576 && quality > 0.3) {
                  quality -= 0.1;
                  tryCompress();
                  return;
                }

                const compressedFile = new File([blob], file.name.replace(/\.[^.]+$/, '.webp'), {
                  type: 'image/webp',
                  lastModified: Date.now(),
                });

                if (compressedFile.size > 1048576) {
                  toast({
                    title: '⚠️ Image Too Large',
                    description: `Image compressed to ${(compressedFile.size / 1024 / 1024).toFixed(2)}MB but still exceeds 1MB limit.`,
                    variant: 'destructive',
                  });
                  reject(new Error('Image too large even after compression'));
                  return;
                }

                if (compressedFile.size < file.size) {
                  toast({
                    title: '✅ Image Compressed',
                    description: `Image compressed from ${(file.size / 1024 / 1024).toFixed(2)}MB to ${(compressedFile.size / 1024 / 1024).toFixed(2)}MB`,
                  });
                }

                resolve(compressedFile);
              },
              'image/webp',
              quality
            );
          };

          tryCompress();
        };
        img.onerror = () => reject(new Error('Failed to load image'));
      };
      reader.onerror = () => reject(new Error('Failed to read file'));
    });
  };

  const validateFile = (file: File): boolean => {
    // Check file type
    const allowedTypes = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
    if (!allowedTypes.includes(file.type)) {
      toast({
        title: '❌ Invalid File Type',
        description: 'Only JPEG, PNG, WEBP, and GIF images are allowed.',
        variant: 'destructive',
      });
      return false;
    }

    // Check filename - only English letters and numbers
    const filenameRegex = /^[a-zA-Z0-9_.-]+$/;
    if (!filenameRegex.test(file.name)) {
      toast({
        title: '❌ Invalid Filename',
        description: 'Filename can only contain English letters, numbers, underscores, dots, and hyphens.',
        variant: 'destructive',
      });
      return false;
    }

    return true;
  };

  const handleFileSelect = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = event.target.files;
    if (!files || files.length === 0) return;

    if (images.length + files.length > maxImages) {
      toast({
        title: '❌ Too Many Images',
        description: `You can only upload up to ${maxImages} images.`,
        variant: 'destructive',
      });
      return;
    }

    setUploading(true);
    setProgress(0);

    const uploadedUrls: string[] = [];

    try {
      for (let i = 0; i < files.length; i++) {
        const file = files[i];
        
        if (!validateFile(file)) {
          continue;
        }

        setProgress(((i + 0.5) / files.length) * 100);

        // Compress if needed
        let fileToUpload = file;
        if (file.size > 1048576) {
          try {
            fileToUpload = await compressImage(file);
          } catch (error) {
            console.error('Compression error:', error);
            continue;
          }
        }

        // Upload to Supabase
        try {
          const url = await storageApi.uploadImage(fileToUpload, userId);
          uploadedUrls.push(url);
        } catch (error) {
          console.error('Upload error:', error);
          toast({
            title: '❌ Upload Failed',
            description: `Failed to upload ${file.name}`,
            variant: 'destructive',
          });
        }

        setProgress(((i + 1) / files.length) * 100);
      }

      if (uploadedUrls.length > 0) {
        const newImages = [...images, ...uploadedUrls];
        setImages(newImages);
        onUploadComplete(newImages);
        toast({
          title: '✅ Upload Successful',
          description: `${uploadedUrls.length} image(s) uploaded successfully.`,
        });
      }
    } finally {
      setUploading(false);
      setProgress(0);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  const handleRemoveImage = async (url: string) => {
    try {
      await storageApi.deleteImage(url);
      const newImages = images.filter(img => img !== url);
      setImages(newImages);
      onUploadComplete(newImages);
      toast({
        title: '✅ Image Removed',
        description: 'Image has been removed successfully.',
      });
    } catch (error) {
      console.error('Delete error:', error);
      toast({
        title: '❌ Delete Failed',
        description: 'Failed to remove image.',
        variant: 'destructive',
      });
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2">
        <input
          ref={fileInputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp,image/gif"
          multiple
          onChange={handleFileSelect}
          className="hidden"
          disabled={uploading || images.length >= maxImages}
        />
        <Button
          type="button"
          variant="outline"
          onClick={() => fileInputRef.current?.click()}
          disabled={uploading || images.length >= maxImages}
          className="w-full"
        >
          <Upload className="w-4 h-4 mr-2" />
          {uploading ? 'Uploading...' : `Upload Images (${images.length}/${maxImages})`}
        </Button>
      </div>

      {uploading && (
        <div className="space-y-2">
          <Progress value={progress} />
          <p className="text-xs text-center text-muted-foreground">
            Uploading... {Math.round(progress)}%
          </p>
        </div>
      )}

      {images.length > 0 && (
        <div className="grid grid-cols-3 gap-2">
          {images.map((url, index) => (
            <div key={index} className="relative group">
              <img
                src={url}
                alt={`Upload ${index + 1}`}
                className="w-full h-24 object-cover rounded border"
              />
              <button
                type="button"
                onClick={() => handleRemoveImage(url)}
                className="absolute top-1 right-1 bg-destructive text-destructive-foreground rounded-full p-1 opacity-0 group-hover:opacity-100 transition-opacity"
              >
                <X className="w-3 h-3" />
              </button>
            </div>
          ))}
        </div>
      )}

      <p className="text-xs text-muted-foreground">
        <ImageIcon className="w-3 h-3 inline mr-1" />
        Supported formats: JPEG, PNG, WEBP, GIF. Max size: 1MB per image. Images will be automatically compressed if needed.
      </p>
    </div>
  );
}
