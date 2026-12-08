import { useEffect, useState } from 'react';
import { MapContainer, TileLayer, Marker, useMap, useMapEvents } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import Icon from './ui/Icon';
import Spinner from './ui/Spinner';
import { btn } from './ui/styles';
import useLanguage from '../hooks/useLanguage';

// Leaflet's default marker image breaks with bundlers like Vite,
// so we draw our own pin with plain HTML + SVG.
const pinIcon = L.divIcon({
  className: '',
  html: `<svg width="36" height="44" viewBox="0 0 36 44" xmlns="http://www.w3.org/2000/svg">
    <path d="M18 43s15-14.2 15-25.5C33 8.4 26.3 2 18 2S3 8.4 3 17.5C3 28.8 18 43 18 43z" fill="#059669" stroke="#fff" stroke-width="3"/>
    <circle cx="18" cy="17.5" r="5.5" fill="#fff"/>
  </svg>`,
  iconSize: [36, 44],
  iconAnchor: [18, 43], // the tip of the pin sits on the exact spot
});

const DEFAULT_CENTER = [28.6139, 77.209]; // New Delhi, used until we know a location

// Clicking anywhere on the map moves the pin there
function ClickToPin({ onPick }) {
  useMapEvents({
    click: (event) => onPick({ lat: event.latlng.lat, lng: event.latlng.lng }),
  });
  return null;
}

// When the pin changes from outside (e.g. "Use my location"), fly the map there
function FollowPin({ position }) {
  const map = useMap();
  useEffect(() => {
    if (position) map.flyTo([position.lat, position.lng], Math.max(map.getZoom(), 16), { duration: 0.8 });
  }, [map, position]);
  return null;
}

/**
 * value:    { lat, lng } or null
 * onChange: called with { lat, lng } when the user picks a spot
 * readOnly: show the pin only (used by the admin review page)
 */
export default function MapPicker({ value, onChange, readOnly = false, error, heightClass = 'h-72' }) {
  const { t } = useLanguage();
  const [locating, setLocating] = useState(false);
  const [locationError, setLocationError] = useState('');

  const pick = (position) => {
    setLocationError('');
    onChange?.({ lat: Number(position.lat.toFixed(6)), lng: Number(position.lng.toFixed(6)) });
  };

  const useMyLocation = () => {
    if (!navigator.geolocation) {
      setLocationError(t('map.unsupported'));
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (result) => {
        setLocating(false);
        pick({ lat: result.coords.latitude, lng: result.coords.longitude });
      },
      () => {
        setLocating(false);
        setLocationError(t('map.denied'));
      },
      { enableHighAccuracy: true, timeout: 15000 }
    );
  };

  const center = value ? [value.lat, value.lng] : DEFAULT_CENTER;

  return (
    <div className="space-y-2">
      {/* "isolate" keeps Leaflet's layers below our sticky navbar */}
      <div
        className={`relative isolate overflow-hidden rounded-xl border ${
          error ? 'border-red-400' : 'border-slate-300'
        } ${heightClass}`}
      >
        <MapContainer center={center} zoom={value ? 16 : 12} scrollWheelZoom={!readOnly} className="h-full w-full">
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />
          {value && (
            <Marker
              position={[value.lat, value.lng]}
              icon={pinIcon}
              draggable={!readOnly}
              eventHandlers={{ dragend: (event) => pick(event.target.getLatLng()) }}
            />
          )}
          {!readOnly && <ClickToPin onPick={pick} />}
          {!readOnly && <FollowPin position={value} />}
        </MapContainer>
      </div>

      {!readOnly && (
        <div className="flex flex-wrap items-center gap-3">
          <button type="button" onClick={useMyLocation} disabled={locating} className={`${btn.secondary} ${btn.sm}`}>
            {locating ? <Spinner className="h-4 w-4" /> : <Icon name="locate" className="h-4 w-4" />}
            {locating ? t('map.locating') : t('map.useMyLocation')}
          </button>
          <span className="text-sm text-slate-500">
            {value ? t('map.pinned', { lat: value.lat.toFixed(5), lng: value.lng.toFixed(5) }) : t('map.tapToPin')}
          </span>
        </div>
      )}
      {(locationError || error) && <p className="text-sm font-medium text-red-600">{locationError || error}</p>}
    </div>
  );
}
