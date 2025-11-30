import { useEffect, useRef, useState } from 'react';
import { MapPin, Trash2, Truck } from 'lucide-react';
import type { WasteBin, GarbageTruck } from '@/types';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';

interface WasteMapProps {
  bins: WasteBin[];
  trucks: GarbageTruck[];
  userLocation: { lat: number; lng: number } | null;
  onBinClick?: (bin: WasteBin) => void;
  onTruckClick?: (truck: GarbageTruck) => void;
}

export default function WasteMap({ bins, trucks, userLocation, onBinClick, onTruckClick }: WasteMapProps) {
  const mapRef = useRef<HTMLDivElement>(null);
  const [selectedItem, setSelectedItem] = useState<{ type: 'bin' | 'truck'; data: WasteBin | GarbageTruck } | null>(null);

  const getBinColor = (status: WasteBin['status']) => {
    switch (status) {
      case 'full':
        return 'bg-destructive';
      case 'damaged':
        return 'bg-orange-500';
      default:
        return 'bg-primary';
    }
  };

  const getBinIconColor = (status: WasteBin['status']) => {
    switch (status) {
      case 'full':
        return 'text-destructive-foreground';
      case 'damaged':
        return 'text-white';
      default:
        return 'text-primary-foreground';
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

  const getMapBounds = () => {
    const allLats = [
      ...bins.map(b => b.latitude),
      ...trucks.map(t => t.latitude),
      ...(userLocation ? [userLocation.lat] : [])
    ];
    const allLngs = [
      ...bins.map(b => b.longitude),
      ...trucks.map(t => t.longitude),
      ...(userLocation ? [userLocation.lng] : [])
    ];

    return {
      minLat: Math.min(...allLats),
      maxLat: Math.max(...allLats),
      minLng: Math.min(...allLngs),
      maxLng: Math.max(...allLngs),
      centerLat: (Math.min(...allLats) + Math.max(...allLats)) / 2,
      centerLng: (Math.min(...allLngs) + Math.max(...allLngs)) / 2
    };
  };

  const bounds = getMapBounds();
  const latRange = bounds.maxLat - bounds.minLat || 0.01;
  const lngRange = bounds.maxLng - bounds.minLng || 0.01;

  const convertToPixels = (lat: number, lng: number) => {
    const x = ((lng - bounds.minLng) / lngRange) * 100;
    const y = ((bounds.maxLat - lat) / latRange) * 100;
    return { x, y };
  };

  return (
    <div className="relative w-full h-full">
      <div 
        ref={mapRef}
        className="w-full h-full bg-secondary rounded-lg overflow-hidden relative"
        style={{
          backgroundImage: `
            linear-gradient(to right, hsl(var(--border)) 1px, transparent 1px),
            linear-gradient(to bottom, hsl(var(--border)) 1px, transparent 1px)
          `,
          backgroundSize: '20px 20px'
        }}
      >
        {userLocation && (
          <div
            className="absolute transform -translate-x-1/2 -translate-y-1/2 z-20"
            style={{
              left: `${convertToPixels(userLocation.lat, userLocation.lng).x}%`,
              top: `${convertToPixels(userLocation.lat, userLocation.lng).y}%`
            }}
          >
            <div className="relative flex items-center justify-center">
              <div className="absolute bg-primary rounded-full animate-ping opacity-75 w-6 h-6" />
              <MapPin className="w-6 h-6 text-primary relative z-10" fill="currentColor" />
            </div>
          </div>
        )}

        {bins.map((bin) => {
          const pos = convertToPixels(bin.latitude, bin.longitude);
          return (
            <div
              key={bin.id}
              className="absolute transform -translate-x-1/2 -translate-y-1/2 cursor-pointer z-10 transition-transform hover:scale-110"
              style={{ left: `${pos.x}%`, top: `${pos.y}%` }}
              onClick={() => {
                setSelectedItem({ type: 'bin', data: bin });
                onBinClick?.(bin);
              }}
            >
              <div className={`${getBinColor(bin.status)} rounded-full p-2 shadow-lg`}>
                <Trash2 className={`w-4 h-4 ${getBinIconColor(bin.status)}`} />
              </div>
            </div>
          );
        })}

        {trucks.map((truck) => {
          const pos = convertToPixels(truck.latitude, truck.longitude);
          return (
            <div
              key={truck.id}
              className="absolute transform -translate-x-1/2 -translate-y-1/2 cursor-pointer z-10 transition-transform hover:scale-110"
              style={{ left: `${pos.x}%`, top: `${pos.y}%` }}
              onClick={() => {
                setSelectedItem({ type: 'truck', data: truck });
                onTruckClick?.(truck);
              }}
            >
              <div className="bg-primary rounded-full p-2 shadow-lg animate-pulse">
                <Truck className="w-4 h-4 text-primary-foreground" />
              </div>
            </div>
          );
        })}

        {selectedItem && (
          <Card className="absolute bottom-4 left-4 right-4 p-4 z-30 max-w-sm">
            {selectedItem.type === 'bin' && (
              <div>
                <div className="flex items-center justify-between mb-2">
                  <h3 className="font-semibold">{(selectedItem.data as WasteBin).name}</h3>
                  <Badge variant={
                    (selectedItem.data as WasteBin).status === 'full' ? 'destructive' :
                    (selectedItem.data as WasteBin).status === 'damaged' ? 'secondary' : 'default'
                  }>
                    {(selectedItem.data as WasteBin).status}
                  </Badge>
                </div>
                <p className="text-sm text-muted-foreground mb-1">
                  Type: {(selectedItem.data as WasteBin).type}
                </p>
                <p className="text-sm text-muted-foreground">
                  Capacity: {(selectedItem.data as WasteBin).capacity_percentage}%
                </p>
                {userLocation && (
                  <p className="text-sm text-muted-foreground mt-2">
                    Distance: {calculateDistance(
                      userLocation.lat,
                      userLocation.lng,
                      (selectedItem.data as WasteBin).latitude,
                      (selectedItem.data as WasteBin).longitude
                    ).toFixed(2)} km
                  </p>
                )}
              </div>
            )}
            {selectedItem.type === 'truck' && (
              <div>
                <div className="flex items-center justify-between mb-2">
                  <h3 className="font-semibold">{(selectedItem.data as GarbageTruck).truck_number}</h3>
                  <Badge>{(selectedItem.data as GarbageTruck).status}</Badge>
                </div>
                <p className="text-sm text-muted-foreground">
                  Route: {(selectedItem.data as GarbageTruck).route_name || 'N/A'}
                </p>
                {userLocation && (
                  <p className="text-sm text-muted-foreground mt-2">
                    Distance: {calculateDistance(
                      userLocation.lat,
                      userLocation.lng,
                      (selectedItem.data as GarbageTruck).latitude,
                      (selectedItem.data as GarbageTruck).longitude
                    ).toFixed(2)} km
                  </p>
                )}
              </div>
            )}
          </Card>
        )}
      </div>

      <div className="absolute top-4 right-4 bg-card p-3 rounded-lg shadow-lg z-20">
        <div className="space-y-2 text-sm">
          <div className="flex items-center gap-2">
            <MapPin className="w-4 h-4 text-primary" />
            <span>Your Location</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="bg-primary rounded-full p-1">
              <Trash2 className="w-3 h-3 text-primary-foreground" />
            </div>
            <span>Normal Bin</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="bg-destructive rounded-full p-1">
              <Trash2 className="w-3 h-3 text-destructive-foreground" />
            </div>
            <span>Full Bin</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="bg-primary rounded-full p-1">
              <Truck className="w-3 h-3 text-primary-foreground" />
            </div>
            <span>Active Truck</span>
          </div>
        </div>
      </div>
    </div>
  );
}
