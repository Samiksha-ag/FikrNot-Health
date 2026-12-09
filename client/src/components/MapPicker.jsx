import { useEffect, useState } from 'react';
import { MapContainer, TileLayer, Marker, useMap, useMapEvents } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import Icon from './ui/Icon';
import Spinner from './ui/Spinner';
import { btn } from './ui/styles';
import { clinicPin, DEFAULT_CENTER, TILE_URL, TILE_ATTRIBUTION } from './map/icons';
import useLanguage from '../hooks/useLanguage';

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
    // No cleanup needed: flyTo() cancels any running animation itself, and react-leaflet's
    // map.remove() on unmount does too. Calling map.stop() after removal crashes Leaflet.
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

  const center = value ? [value.lat, value.lng] : [DEFAULT_CENTER.lat, DEFAULT_CENTER.lng];

  return (
    <div className="space-y-2">
      {/* "isolate" keeps Leaflet's layers below our sticky navbar */}
      <div
        className={`relative isolate overflow-hidden rounded-xl border ${
          error ? 'border-red-400' : 'border-slate-300 dark:border-slate-600'
        } ${heightClass}`}
      >
        <MapContainer center={center} zoom={value ? 16 : 12} scrollWheelZoom={!readOnly} className="h-full w-full">
          <TileLayer attribution={TILE_ATTRIBUTION} url={TILE_URL} />
          {value && (
            <Marker
              position={[value.lat, value.lng]}
              icon={clinicPin}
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
          <span className="text-sm text-slate-500 dark:text-slate-400">
            {value ? t('map.pinned', { lat: value.lat.toFixed(5), lng: value.lng.toFixed(5) }) : t('map.tapToPin')}
          </span>
        </div>
      )}
      {(locationError || error) && <p className="text-sm font-medium text-red-600 dark:text-red-400">{locationError || error}</p>}
    </div>
  );
}
