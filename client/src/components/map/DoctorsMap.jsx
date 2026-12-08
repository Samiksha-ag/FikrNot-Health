import { useEffect } from 'react';
import { Link } from 'react-router';
import { MapContainer, TileLayer, Marker, Popup, useMap } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { clinicPin, clinicPinActive, youPin, TILE_URL, TILE_ATTRIBUTION } from './icons';
import useLanguage from '../../hooks/useLanguage';

// Zoom the map so the patient and every clinic are visible.
// No animation: if the user leaves the page mid-zoom, an animating Leaflet map throws errors.
function FitToMarkers({ origin, doctors }) {
  const map = useMap();
  useEffect(() => {
    const points = [[origin.lat, origin.lng], ...doctors.map((d) => [d.clinic.latitude, d.clinic.longitude])];
    if (points.length === 1) map.setView(points[0], 14, { animate: false });
    else map.fitBounds(L.latLngBounds(points), { padding: [40, 40], maxZoom: 16, animate: false });
  }, [map, origin, doctors]);
  return null;
}

// A map that starts hidden (mobile "List" tab) has zero size. Tell Leaflet whenever its box changes.
function AutoResize() {
  const map = useMap();
  useEffect(() => {
    const observer = new ResizeObserver(() => map.invalidateSize());
    observer.observe(map.getContainer());
    return () => observer.disconnect();
  }, [map]);
  return null;
}

/**
 * Map of search results.
 * origin:   { lat, lng } where the patient is searching from
 * doctors:  search results (each has clinic.latitude / clinic.longitude)
 * activeId: doctor highlighted in the list
 */
export default function DoctorsMap({ origin, doctors, activeId, onSelect, heightClass = 'h-96' }) {
  const { t } = useLanguage();

  return (
    <div className={`relative isolate overflow-hidden rounded-2xl border border-slate-200 ${heightClass}`}>
      <MapContainer center={[origin.lat, origin.lng]} zoom={13} className="h-full w-full">
        <TileLayer attribution={TILE_ATTRIBUTION} url={TILE_URL} />
        <AutoResize />
        <FitToMarkers origin={origin} doctors={doctors} />

        <Marker position={[origin.lat, origin.lng]} icon={youPin}>
          <Popup>{t('search.youAreHere')}</Popup>
        </Marker>

        {doctors.map((doctor) => (
          <Marker
            key={doctor.id}
            position={[doctor.clinic.latitude, doctor.clinic.longitude]}
            icon={doctor.id === activeId ? clinicPinActive : clinicPin}
            zIndexOffset={doctor.id === activeId ? 1000 : 0}
            eventHandlers={{ click: () => onSelect?.(doctor.id) }}
          >
            <Popup>
              <div className="space-y-0.5 text-sm">
                <p className="font-semibold">Dr. {doctor.name}</p>
                <p>
                  {t(`specialties.${doctor.specialty}`)} · ₹{doctor.fee}
                </p>
                <p className="text-slate-500">{t('search.kmAway', { km: doctor.distanceKm })}</p>
                <Link to={`/doctors/${doctor.id}`} className="font-semibold text-emerald-700">
                  {t('search.viewProfile')} →
                </Link>
              </div>
            </Popup>
          </Marker>
        ))}
      </MapContainer>
    </div>
  );
}
