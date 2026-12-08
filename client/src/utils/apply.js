// Helpers shared by the doctor and lab application forms.

// True when there is at least one timing and every row has opening time < closing time
export const timingsAreValid = (timings) =>
  timings.length > 0 && timings.every((row) => row.open && row.close && row.open < row.close);

// Asks for the phone's location when site photos are added, so the admin can
// compare it with the map pin. Denied = photos still upload, the admin checks manually.
export const capturePhotoGps = (onLocation) => {
  if (!navigator.geolocation) return;
  navigator.geolocation.getCurrentPosition(
    (result) => onLocation({ lat: result.coords.latitude, lng: result.coords.longitude }),
    () => {},
    { enableHighAccuracy: true, timeout: 15000 }
  );
};
