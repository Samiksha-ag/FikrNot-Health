import { useEffect } from 'react';
import { MapContainer, TileLayer, Marker, Popup, useMap } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { clinicPin, clinicPinActive, youPin, TILE_URL, TILE_ATTRIBUTION } from './icons';
import useLanguage from '../../hooks/useLanguage';

// Zoom the map so the patient and every result are visible.
// No animation: if the user leaves the page mid-zoom, an animating Leaflet map throws errors.
// A map that starts hidden (mobile "List" tab) has zero size, so any zoom worked out then is wrong.
// We watch the map's box: when it changes size we tell Leaflet, and when it goes from hidden
// to visible we fit the markers again.
function FitToMarkers({ origin, places, getPosition }) {
  const map = useMap();

  useEffect(() => {
    const fit = () => {
      const points = [[origin.lat, origin.lng], ...places.map(getPosition)];
      if (points.length === 1) map.setView(points[0], 14, { animate: false });
      else map.fitBounds(L.latLngBounds(points), { padding: [40, 40], maxZoom: 16, animate: false });
    };

    const container = map.getContainer();
    let wasHidden = container.offsetWidth === 0;
    if (!wasHidden) fit();

    const observer = new ResizeObserver(() => {
      const hidden = container.offsetWidth === 0;
      if (hidden) {
        wasHidden = true;
        return;
      }
      map.invalidateSize({ animate: false });
      if (wasHidden) fit();
      wasHidden = false;
    });
    observer.observe(container);
    return () => observer.disconnect();
  }, [map, origin, places, getPosition]);

  return null;
}

/**
 * Map of search results (doctors' clinics or labs).
 * origin:      { lat, lng } where the patient is searching from
 * places:      search results, each with an `id`. Pass the SAME array between renders
 *              (not a new .map() each time), or the map re-zooms on every render.
 * getPosition: place => [lat, lng]. Define it outside the component so it never changes.
 * renderPopup: place => what to show when a pin is tapped
 * activeId:    result highlighted in the list
 */
export default function ResultsMap({ origin, places, getPosition, renderPopup, activeId, onSelect, heightClass = 'h-96' }) {
  const { t } = useLanguage();

  return (
    <div className={`relative isolate overflow-hidden rounded-2xl border border-slate-200 dark:border-slate-700 ${heightClass}`}>
      <MapContainer center={[origin.lat, origin.lng]} zoom={13} className="h-full w-full">
        <TileLayer attribution={TILE_ATTRIBUTION} url={TILE_URL} />
        <FitToMarkers origin={origin} places={places} getPosition={getPosition} />

        <Marker position={[origin.lat, origin.lng]} icon={youPin}>
          <Popup>{t('search.youAreHere')}</Popup>
        </Marker>

        {places.map((place) => (
          <Marker
            key={place.id}
            position={getPosition(place)}
            icon={place.id === activeId ? clinicPinActive : clinicPin}
            zIndexOffset={place.id === activeId ? 1000 : 0}
            eventHandlers={{ click: () => onSelect?.(place.id) }}
          >
            <Popup>
              <div className="space-y-0.5 text-sm">{renderPopup(place)}</div>
            </Popup>
          </Marker>
        ))}
      </MapContainer>
    </div>
  );
}
