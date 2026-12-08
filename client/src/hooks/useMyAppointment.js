import { useEffect, useState } from 'react';
import api from '../api/client';

// Loads one of the logged-in patient's own appointments.
// appointment: undefined while loading, null if it is not theirs / does not exist.
export default function useMyAppointment(id) {
  const [state, setState] = useState({ id: null, appointment: undefined, error: null });

  useEffect(() => {
    let active = true;
    api
      .get('/appointments/mine')
      .then(({ data }) => active && setState({ id, appointment: data.appointments.find((a) => a.id === id) || null, error: null }))
      .catch((error) => active && setState({ id, appointment: undefined, error }));
    return () => {
      active = false;
    };
  }, [id]);

  // Ignore a result that belongs to a previous id
  return state.id === id ? state : { appointment: undefined, error: null };
}
