import { useCallback, useEffect, useState } from 'react';
import { DEFAULT_CENTER } from '../components/map/icons';

const LOCATION_KEY = 'fikrnot_search_location';

// The last search location, remembered for this browser tab
const savedLocation = () => {
  try {
    const saved = JSON.parse(sessionStorage.getItem(LOCATION_KEY));
    return typeof saved?.lat === 'number' ? saved : null;
  } catch {
    return null;
  }
};

// Where the patient is searching from: phone GPS, a spot picked on the map, or New Delhi by default.
// Shared by doctor search and lab search, so the location is asked for only once.
// t: translate function (for the error messages)
export default function useSearchLocation(t) {
  const [origin, setOrigin] = useState(() => savedLocation() || { ...DEFAULT_CENTER, source: 'default' });
  const [locating, setLocating] = useState(false);
  const [locationError, setLocationError] = useState('');
  const [picking, setPicking] = useState(false);

  const updateOrigin = useCallback((next) => {
    setOrigin(next);
    sessionStorage.setItem(LOCATION_KEY, JSON.stringify(next));
  }, []);

  const locate = useCallback(
    (silent = false) => {
      if (!navigator.geolocation) {
        if (!silent) setLocationError(t('map.unsupported'));
        return;
      }
      setLocating(true);
      setLocationError('');
      navigator.geolocation.getCurrentPosition(
        (result) => {
          setLocating(false);
          setPicking(false);
          updateOrigin({ lat: result.coords.latitude, lng: result.coords.longitude, source: 'gps' });
        },
        () => {
          setLocating(false);
          if (!silent) setLocationError(t('map.denied'));
        },
        { enableHighAccuracy: true, timeout: 15000 }
      );
    },
    [t, updateOrigin]
  );

  // First visit: try the phone's location once (falls back to New Delhi)
  useEffect(() => {
    if (!savedLocation()) locate(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- run once on page open
  }, []);

  return { origin, updateOrigin, locate, locating, locationError, picking, setPicking };
}
