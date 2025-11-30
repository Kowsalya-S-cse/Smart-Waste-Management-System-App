import { useState, useEffect } from 'react';
import { MapPin, MessageSquare, AlertCircle, Truck, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useToast } from '@/hooks/use-toast';
import WasteMap from '@/components/map/WasteMap';
import ChatBot from '@/components/chat/ChatBot';
import ReportIssueDialog from '@/components/reports/ReportIssueDialog';
import { wasteBinApi, garbageTruckApi } from '@/db/api';
import type { WasteBin, GarbageTruck } from '@/types';

export default function HomePage() {
  const [bins, setBins] = useState<WasteBin[]>([]);
  const [trucks, setTrucks] = useState<GarbageTruck[]>([]);
  const [userLocation, setUserLocation] = useState<{ lat: number; lng: number } | null>(null);
  const [isLoadingLocation, setIsLoadingLocation] = useState(false);
  const [activeTab, setActiveTab] = useState('map');
  const { toast } = useToast();

  useEffect(() => {
    loadData();
    getUserLocation();
    const interval = setInterval(() => {
      loadData();
    }, 30000);
    return () => clearInterval(interval);
  }, []);

  const loadData = async () => {
    try {
      const [binsData, trucksData] = await Promise.all([
        wasteBinApi.getAll(),
        garbageTruckApi.getActive(),
      ]);
      setBins(binsData);
      setTrucks(trucksData);
    } catch (error) {
      console.error('Error loading data:', error);
      toast({
        title: 'Error',
        description: 'Failed to load waste management data',
        variant: 'destructive',
      });
    }
  };

  const getUserLocation = () => {
    setIsLoadingLocation(true);
    if ('geolocation' in navigator) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          setUserLocation({
            lat: position.coords.latitude,
            lng: position.coords.longitude,
          });
          setIsLoadingLocation(false);
          toast({
            title: '✅ Location Found',
            description: 'Your current location has been detected successfully.',
          });
          checkNearbyTrucks(position.coords.latitude, position.coords.longitude);
        },
        (error) => {
          console.error('Error getting location:', error);
          setUserLocation({ lat: 40.7580, lng: -73.9855 });
          setIsLoadingLocation(false);
          
          let errorMessage = 'Using default location (New York City). ';
          if (error.code === 1) {
            errorMessage += 'Please enable location access in your browser settings for accurate results.';
          } else if (error.code === 2) {
            errorMessage += 'Location information is unavailable.';
          } else if (error.code === 3) {
            errorMessage += 'Location request timed out.';
          }
          
          toast({
            title: '📍 Location Access Required',
            description: errorMessage,
            variant: 'default',
            duration: 5000,
          });
        },
        {
          enableHighAccuracy: true,
          timeout: 10000,
          maximumAge: 0
        }
      );
    } else {
      setUserLocation({ lat: 40.7580, lng: -73.9855 });
      setIsLoadingLocation(false);
      toast({
        title: '⚠️ Geolocation Not Supported',
        description: 'Your browser does not support geolocation. Using default location.',
        variant: 'default',
      });
    }
  };

  const calculateDistance = (lat1: number, lon1: number, lat2: number, lon2: number) => {
    const R = 6371;
    const dLat = (lat2 - lat1) * Math.PI / 180;
    const dLon = (lon2 - lon1) * Math.PI / 180;
    const a = 
      Math.sin(dLat/2) * Math.sin(dLat/2) +
      Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
      Math.sin(dLon/2) * Math.sin(dLon/2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
    return R * c;
  };

  const checkNearbyTrucks = (lat: number, lng: number) => {
    trucks.forEach((truck) => {
      const distance = calculateDistance(lat, lng, truck.latitude, truck.longitude);
      if (distance < 0.5) {
        toast({
          title: '🚛 Garbage Truck Nearby',
          description: `${truck.truck_number} is approaching your area (${distance.toFixed(2)} km away)`,
        });
      }
    });
  };

  const getNearestBinDistance = () => {
    if (!userLocation || bins.length === 0) return undefined;
    const distances = bins.map(bin => 
      calculateDistance(userLocation.lat, userLocation.lng, bin.latitude, bin.longitude)
    );
    return Math.min(...distances);
  };

  const stats = {
    totalBins: bins.length,
    fullBins: bins.filter(b => b.status === 'full').length,
    activeTrucks: trucks.filter(t => t.status === 'active').length,
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-background to-secondary">
      <div className="container mx-auto p-4 max-w-7xl">
        <header className="mb-6">
          <h1 className="text-3xl xl:text-4xl font-bold text-primary mb-2">
            Smart Waste Management
          </h1>
          <p className="text-muted-foreground">
            Track waste collection, find nearby bins, and report issues
          </p>
        </header>

        <div className="grid grid-cols-1 xl:grid-cols-3 gap-4 mb-6">
          <Card className="p-4">
            <div className="flex items-center gap-3">
              <div className="bg-primary/10 p-3 rounded-lg">
                <Trash2 className="w-6 h-6 text-primary" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Total Bins</p>
                <p className="text-2xl font-bold">{stats.totalBins}</p>
              </div>
            </div>
          </Card>
          <Card className="p-4">
            <div className="flex items-center gap-3">
              <div className="bg-destructive/10 p-3 rounded-lg">
                <AlertCircle className="w-6 h-6 text-destructive" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Full Bins</p>
                <p className="text-2xl font-bold">{stats.fullBins}</p>
              </div>
            </div>
          </Card>
          <Card className="p-4">
            <div className="flex items-center gap-3">
              <div className="bg-primary/10 p-3 rounded-lg">
                <Truck className="w-6 h-6 text-primary" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Active Trucks</p>
                <p className="text-2xl font-bold">{stats.activeTrucks}</p>
              </div>
            </div>
          </Card>
        </div>

        <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-4">
          <div className="flex flex-col xl:flex-row gap-4 items-start xl:items-center justify-between">
            <TabsList className="grid w-full xl:w-auto grid-cols-3 gap-2">
              <TabsTrigger value="map" className="gap-2">
                <MapPin className="w-4 h-4" />
                <span className="hidden xl:inline">Map</span>
              </TabsTrigger>
              <TabsTrigger value="chat" className="gap-2">
                <MessageSquare className="w-4 h-4" />
                <span className="hidden xl:inline">Assistant</span>
              </TabsTrigger>
              <TabsTrigger value="report" className="gap-2">
                <AlertCircle className="w-4 h-4" />
                <span className="hidden xl:inline">Report</span>
              </TabsTrigger>
            </TabsList>
            <div className="flex gap-2 w-full xl:w-auto">
              <Button
                variant="outline"
                onClick={getUserLocation}
                disabled={isLoadingLocation}
                className="flex-1 xl:flex-none"
              >
                <MapPin className="w-4 h-4 mr-2" />
                {isLoadingLocation ? 'Locating...' : 'Update Location'}
              </Button>
              <ReportIssueDialog
                bins={bins}
                userLocation={userLocation}
                onReportSubmitted={loadData}
                trigger={
                  <Button className="flex-1 xl:flex-none">
                    <AlertCircle className="w-4 h-4 mr-2" />
                    Report Issue
                  </Button>
                }
              />
            </div>
          </div>

          <TabsContent value="map" className="mt-0">
            <Card className="overflow-hidden">
              <div className="h-[500px] xl:h-[600px]">
                <WasteMap
                  bins={bins}
                  trucks={trucks}
                  userLocation={userLocation}
                />
              </div>
            </Card>
          </TabsContent>

          <TabsContent value="chat" className="mt-0">
            <div className="h-[500px] xl:h-[600px]">
              <ChatBot
                userLocation={userLocation}
                nearestBinDistance={getNearestBinDistance()}
              />
            </div>
          </TabsContent>

          <TabsContent value="report" className="mt-0">
            <Card className="p-6">
              <h2 className="text-2xl font-bold mb-4">Report an Issue</h2>
              <p className="text-muted-foreground mb-6">
                Help us maintain clean and efficient waste management by reporting issues you encounter.
              </p>
              <div className="space-y-4">
                <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
                  <Card className="p-4 border-2 border-primary/20 hover:border-primary transition-colors cursor-pointer">
                    <h3 className="font-semibold mb-2">🗑️ Full Bin</h3>
                    <p className="text-sm text-muted-foreground">
                      Report bins that are completely full or overflowing
                    </p>
                  </Card>
                  <Card className="p-4 border-2 border-primary/20 hover:border-primary transition-colors cursor-pointer">
                    <h3 className="font-semibold mb-2">🔧 Damaged Bin</h3>
                    <p className="text-sm text-muted-foreground">
                      Report bins with broken lids or structural damage
                    </p>
                  </Card>
                  <Card className="p-4 border-2 border-primary/20 hover:border-primary transition-colors cursor-pointer">
                    <h3 className="font-semibold mb-2">📅 Missed Collection</h3>
                    <p className="text-sm text-muted-foreground">
                      Report when scheduled collection was missed
                    </p>
                  </Card>
                  <Card className="p-4 border-2 border-primary/20 hover:border-primary transition-colors cursor-pointer">
                    <h3 className="font-semibold mb-2">❓ Other Issues</h3>
                    <p className="text-sm text-muted-foreground">
                      Report any other waste management concerns
                    </p>
                  </Card>
                </div>
                <div className="flex justify-center pt-4">
                  <ReportIssueDialog
                    bins={bins}
                    userLocation={userLocation}
                    onReportSubmitted={loadData}
                  />
                </div>
              </div>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}
