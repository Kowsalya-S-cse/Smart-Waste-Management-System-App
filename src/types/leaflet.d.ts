// Type declarations for Leaflet loaded via CDN
declare global {
  interface Window {
    L: typeof import('leaflet');
  }
}

export {};
