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

  const getBinLabel = (status: WasteBin['status']) => {
    switch (status) {
      case 'full':
        return 'FULL';
      case 'damaged':
        return 'DAMAGED';
      default:
        return 'EMPTY';
    }
  };

  const createCustomIcon = (color: string, iconSvg: string, label?: string) => {
    if (!window.L) return null;
    
    const html = `
      <div style="display: flex; flex-direction: column; align-items: center;">
        <div style="
          background-color: ${color};
          border-radius: 50%;
          width: 40px;
          height: 40px;
          display: flex;
          align-items: center;
          justify-content: center;
          box-shadow: 0 4px 12px rgba(0, 0, 0, 0.3);
          border: 3px solid white;
        ">
          ${iconSvg}
        </div>
        ${label ? `
          <div style="
            background-color: ${color};
            color: white;
            font-size: 10px;
            font-weight: bold;
            padding: 2px 6px;
            border-radius: 4px;
            margin-top: 4px;
            white-space: nowrap;
            box-shadow: 0 2px 4px rgba(0, 0, 0, 0.2);
          ">
            ${label}
          </div>
        ` : ''}
      </div>
    `;
    
    return window.L.divIcon({
      html,
      className: 'custom-marker',
      iconSize: [40, label ? 60 : 40],
      iconAnchor: [20, label ? 60 : 40],
      popupAnchor: [0, label ? -60 : -40]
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
        <MapPin style={{ width: '24px', height: '24px', color: 'white' }} />
      );
      
      const userIcon = window.L.divIcon({
        html: `
          <div style="position: relative; display: flex; flex-direction: column; align-items: center;">
            <div style="
              position: absolute;
              width: 50px;
              height: 50px;
              background-color: #3b82f6;
              border-radius: 50%;
              animation: ping 1.5s cubic-bezier(0, 0, 0.2, 1) infinite;
              opacity: 0.6;
              top: 0;
              left: 50%;
              transform: translateX(-50%);
            "></div>
            <div style="
              background: linear-gradient(135deg, #3b82f6, #2563eb);
              border-radius: 50%;
              width: 50px;
              height: 50px;
              display: flex;
              align-items: center;
              justify-content: center;
              box-shadow: 0 8px 16px rgba(59, 130, 246, 0.4);
              border: 4px solid white;
              position: relative;
              z-index: 10;
            ">
              ${userIconSvg}
            </div>
            <div style="
              background-color: #3b82f6;
              color: white;
              font-size: 11px;
              font-weight: bold;
              padding: 3px 8px;
              border-radius: 4px;
              margin-top: 6px;
              white-space: nowrap;
              box-shadow: 0 2px 8px rgba(0, 0, 0, 0.3);
            ">
              YOU ARE HERE
            </div>
          </div>
        `,
        className: 'user-location-marker',
        iconSize: [50, 80],
        iconAnchor: [25, 80]
      });

      const userMarker = window.L.marker([userLocation.lat, userLocation.lng], { 
        icon: userIcon,
        zIndexOffset: 1000 
      }).addTo(leafletMapRef.current);
      
      userMarker.bindPopup('<div style="text-align: center;"><b>📍 Your Current Location</b></div>');
      markersRef.current.push(userMarker);

      // Center map on user location
      leafletMapRef.current.setView([userLocation.lat, userLocation.lng], 14);
    }

    // Add bin markers
    bins.forEach((bin) => {
      if (!window.L) return;
      
      const binIconSvg = renderToString(
        <Trash2 style={{ width: '20px', height: '20px', color: 'white' }} />
      );
      
      const binIcon = createCustomIcon(getBinColor(bin.status), binIconSvg, getBinLabel(bin.status));
      if (!binIcon) return;

      const marker = window.L.marker([bin.latitude, bin.longitude], { icon: binIcon })
        .addTo(leafletMapRef.current);

      const statusEmoji = bin.status === 'full' ? '🔴' : bin.status === 'damaged' ? '⚠️' : '✅';
      const popupContent = `
        <div style="min-width: 200px;">
          <h3 style="font-weight: bold; margin-bottom: 8px;">${statusEmoji} ${bin.name}</h3>
          <p style="margin: 4px 0;"><strong>Type:</strong> ${bin.type}</p>
          <p style="margin: 4px 0;"><strong>Status:</strong> <span style="color: ${getBinColor(bin.status)}; font-weight: bold;">${bin.status.toUpperCase()}</span></p>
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
      
      {/* Legend */}
      <div className="absolute top-4 right-4 bg-background border rounded-lg p-3 shadow-lg z-[1000] max-w-[200px]">
        <h4 className="font-bold text-sm mb-2">Map Legend</h4>
        <div className="space-y-2 text-xs">
          <div className="flex items-center gap-2">
            <div className="w-4 h-4 rounded-full" style={{ backgroundColor: '#3b82f6' }}></div>
            <span>Your Location</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-4 h-4 rounded-full" style={{ backgroundColor: '#4ade80' }}></div>
            <span>Empty Bin</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-4 h-4 rounded-full" style={{ backgroundColor: '#ef4444' }}></div>
            <span>Full Bin</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-4 h-4 rounded-full" style={{ backgroundColor: '#f97316' }}></div>
            <span>Damaged Bin</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-4 h-4 rounded-full" style={{ backgroundColor: '#3b82f6' }}></div>
            <span>Garbage Truck</span>
          </div>
        </div>
      </div>
      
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
