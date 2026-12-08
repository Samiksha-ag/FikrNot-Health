import L from 'leaflet';

// Leaflet's default marker image breaks with bundlers like Vite,
// so we draw our own pins with plain HTML + SVG.
const pinSvg = (fill) => `<svg width="36" height="44" viewBox="0 0 36 44" xmlns="http://www.w3.org/2000/svg">
  <path d="M18 43s15-14.2 15-25.5C33 8.4 26.3 2 18 2S3 8.4 3 17.5C3 28.8 18 43 18 43z" fill="${fill}" stroke="#fff" stroke-width="3"/>
  <circle cx="18" cy="17.5" r="5.5" fill="#fff"/>
</svg>`;

// Clinic pin (green). The tip of the pin sits on the exact spot.
export const clinicPin = L.divIcon({ className: '', html: pinSvg('#059669'), iconSize: [36, 44], iconAnchor: [18, 43], popupAnchor: [0, -38] });

// Highlighted clinic (the one selected in the list)
export const clinicPinActive = L.divIcon({ className: '', html: pinSvg('#f59e0b'), iconSize: [36, 44], iconAnchor: [18, 43], popupAnchor: [0, -38] });

// "You are here" (blue dot)
export const youPin = L.divIcon({
  className: '',
  html: '<span style="display:block;width:18px;height:18px;border-radius:9999px;background:#2563eb;border:3px solid #fff;box-shadow:0 0 0 6px rgba(37,99,235,.25)"></span>',
  iconSize: [18, 18],
  iconAnchor: [9, 9],
});

export const DEFAULT_CENTER = { lat: 28.6139, lng: 77.209 }; // New Delhi, used until we know a location

export const TILE_URL = 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png';
export const TILE_ATTRIBUTION = '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors';
