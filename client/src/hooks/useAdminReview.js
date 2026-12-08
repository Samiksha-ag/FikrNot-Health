import { useCallback, useEffect, useState } from 'react';
import api, { getErrorMessage } from '../api/client';

// Loads one application for an admin review page and lets the page act on it.
// basePath: '/admin/doctors/<id>' or '/admin/labs/<id>'
export default function useAdminReview(basePath) {
  const [data, setData] = useState(null);
  const [loadError, setLoadError] = useState('');
  const [refreshing, setRefreshing] = useState(false);
  const [notice, setNotice] = useState('');

  const load = useCallback(async () => {
    setRefreshing(true);
    try {
      const response = await api.get(basePath);
      setData(response.data);
      setLoadError('');
    } catch (error) {
      setLoadError(getErrorMessage(error));
    } finally {
      setRefreshing(false);
    }
  }, [basePath]);

  useEffect(() => {
    load();
  }, [load]);

  // Approve / reject / suspend / reinstate, then reload. Throws if the server refuses.
  const act = async (action, reason) => {
    const response = await api.patch(`${basePath}/status`, { action, reason });
    setNotice(response.data.message);
    await load();
  };

  return { data, loadError, refreshing, load, act, notice };
}
