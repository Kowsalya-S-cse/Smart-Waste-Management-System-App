import { useEffect, useRef, useState } from 'react';
import { MapPin, Trash2, Truck } from 'lucide-react';
import { renderToString } from 'react-dom/server';
import type { WasteBin, GarbageTruck } from '@/types';

// Leaflet + Google Maps Integration
interface WasteMapProps {
  bins: WasteBin[];
  trucks: GarbageTruck[];
  userLocation: { lat: number; lng: number } | null;
  onBinClick?: (bin: WasteBin) => void;
  onTruckClick?: (truck: GarbageTruck) => void;
}

export default function WasteMap({ bins, trucks, userLocation, onBinClick, onTruckClick }: WasteMapProps) {
  const mapRef = useRef<HTMLDivElement>(null);
  const leafletMapRef = useRef<any>(null);
  const markersRef = useRef<any[]>([]);
  const [selectedItem, setSelectedItem] = useState<{ type: 'bin' | 'truck'; data: WasteBin | GarbageTruck } | null>(null);

  const getBinColor = (status: WasteBin['status']) => {
    switch (status) {
      case 'full':
        return '#ef4444';
      case 'damaged':
        return '#f97316';
      default:
        return '#4ade80';
    }
  };

  const createCustomIcon = (color: string, iconSvg: string) => {
    if (!window.L) return null;
    
    const html = `
      <div style="
        background-color: ${color};
        border-radius: 50%;
        width: 32px;
        height: 32px;
        display: flex;
        align-items: center;
        justify-content: center;
        box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06);
        border: 2px solid white;
      ">
        ${iconSvg}
      </div>
    `;
    
    return window.L.divIcon({
      html,
      className: 'custom-marker',
      iconSize: [32, 32],
      iconAnchor: [16, 16],
      popupAnchor: [0, -16]
    });
  };

  useEffect(() => {
    if (!mapRef.current || !window.L) return;

    // Initialize map if not already created
    if (!leafletMapRef.current) {
      const defaultCenter: [number, number] = userLocation 
        ? [userLocation.lat, userLocation.lng] 
        : [40.7580, -73.9855];

      leafletMapRef.current = window.L.map(mapRef.current).setView(defaultCenter, 13);

      // Add Google Maps tile layer
      window.L.tileLayer('https://{s}.google.com/vt/lyrs=m&x={x}&y={y}&z={z}', {
        maxZoom: 20,
        subdomains: ['mt0', 'mt1', 'mt2', 'mt3'],
        attribution: '© Google Maps'
      }).addTo(leafletMapRef.current);
    }

    // Clear existing markers
    markersRef.current.forEach(marker => marker.remove());
    markersRef.current = [];

    // Add user location marker
    if (userLocation && window.L) {
      const userIconSvg = renderToString(
        <MapPin style={{ width: '20px', height: '20px', color: 'white' }} />
      );
      
      const userIcon = window.L.divIcon({
        html: `
          <div style="position: relative;">
            <div style="
              position: absolute;
              width: 32px;
              height: 32px;
              background-color: #4ade80;
              border-radius: 50%;
              animation: ping 1s cubic-bezier(0, 0, 0.2, 1) infinite;
              opacity: 0.75;
            "></div>
            <div style="
              background-color: #4ade80;
              border-radius: 50%;
              width: 32px;
              height: 32px;
              display: flex;
              align-items: center;
              justify-content: center;
              box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1);
              border: 3px solid white;
              position: relative;
              z-index: 10;
            ">
              ${userIconSvg}
            </div>
          </div>
        `,
        className: 'user-location-marker',
        iconSize: [32, 32],
        iconAnchor: [16, 16]
      });

      const userMarker = window.L.marker([userLocation.lat, userLocation.lng], { 
        icon: userIcon,
        zIndexOffset: 1000 
      }).addTo(leafletMapRef.current);
      
      userMarker.bindPopup('<b>Your Location</b>');
      markersRef.current.push(userMarker);
    }

    // Add bin markers
    bins.forEach((bin) => {
      if (!window.L) return;
      
      const binIconSvg = renderToString(
        <Trash2 style={{ width: '16px', height: '16px', color: 'white' }} />
      );
      
      const binIcon = createCustomIcon(getBinColor(bin.status), binIconSvg);
      if (!binIcon) return;

      const marker = window.L.marker([bin.latitude, bin.longitude], { icon: binIcon })
        .addTo(leafletMapRef.current);

      const popupContent = `
        <div style="min-width: 200px;">
          <h3 style="font-weight: bold; margin-bottom: 8px;">${bin.name}</h3>
          <p style="margin: 4px 0;"><strong>Type:</strong> ${bin.type}</p>
          <p style="margin: 4px 0;"><strong>Status:</strong> ${bin.status}</p>
          <p style="margin: 4px 0;"><strong>Capacity:</strong> ${bin.capacity_percentage}%</p>
        </div>
      `;
      
      marker.bindPopup(popupContent);
      marker.on('click', () => {
        setSelectedItem({ type: 'bin', data: bin });
        onBinClick?.(bin);
      });
      
      markersRef.current.push(marker);
    });

    // Add truck markers
    trucks.forEach((truck) => {
      if (!window.L) return;
      
      const truckIconSvg = renderToString(
        <Truck style={{ width: '16px', height: '16px', color: 'white' }} />
      );
      
      const truckIcon = createCustomIcon('#3b82f6', truckIconSvg);
      if (!truckIcon) return;

      const marker = window.L.marker([truck.latitude, truck.longitude], { icon: truckIcon })
        .addTo(leafletMapRef.current);

      const popupContent = `
        <div style="min-width: 200px;">
          <h3 style="font-weight: bold; margin-bottom: 8px;">${truck.truck_number}</h3>
          <p style="margin: 4px 0;"><strong>Route:</strong> ${truck.route_name || 'N/A'}</p>
          <p style="margin: 4px 0;"><strong>Status:</strong> ${truck.status}</p>
        </div>
      `;
      
      marker.bindPopup(popupContent);
      marker.on('click', () => {
        setSelectedItem({ type: 'truck', data: truck });
        onTruckClick?.(truck);
      });
      
      markersRef.current.push(marker);
    });

    // Fit bounds to show all markers
    if (markersRef.current.length > 0 && window.L) {
      const group = window.L.featureGroup(markersRef.current);
      leafletMapRef.current.fitBounds(group.getBounds().pad(0.1));
    }

    return () => {
      // Cleanup markers on unmount
      markersRef.current.forEach(marker => marker.remove());
    };
  }, [bins, trucks, userLocation]);

  return (
    <div className="relative w-full h-full">
      <style>{`
        @keyframes ping {
          75%, 100% {
            transform: scale(2);
            opacity: 0;
          }
        }
        .custom-marker {
          background: transparent !important;
          border: none !important;
        }
        .user-location-marker {
          background: transparent !important;
          border: none !important;
        }
        .leaflet-popup-content-wrapper {
          border-radius: 8px;
        }
        .leaflet-popup-content {
          margin: 12px;
        }
      `}</style>
      <div ref={mapRef} className="w-full h-full rounded-lg" />
      
      {selectedItem && (
        <div className="absolute bottom-4 left-4 right-4 bg-background border rounded-lg p-4 shadow-lg z-[1000]">
          <h3 className="font-bold text-lg mb-2">
            {selectedItem.type === 'bin' 
              ? (selectedItem.data as WasteBin).name 
              : (selectedItem.data as GarbageTruck).truck_number}
          </h3>
          {selectedItem.type === 'bin' ? (
            <div className="space-y-1 text-sm">
              <p><strong>Type:</strong> {(selectedItem.data as WasteBin).type}</p>
              <p><strong>Status:</strong> {(selectedItem.data as WasteBin).status}</p>
              <p><strong>Capacity:</strong> {(selectedItem.data as WasteBin).capacity_percentage}%</p>
            </div>
          ) : (
            <div className="space-y-1 text-sm">
              <p><strong>Route:</strong> {(selectedItem.data as GarbageTruck).route_name || 'N/A'}</p>
              <p><strong>Status:</strong> {(selectedItem.data as GarbageTruck).status}</p>
            </div>
          )}
          <button
            onClick={() => setSelectedItem(null)}
            className="mt-3 text-sm text-primary hover:underline"
          >
            Close
          </button>
        </div>
      )}
    </div>
  );
}
