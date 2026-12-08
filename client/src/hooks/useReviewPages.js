import { useCallback, useEffect, useState } from 'react';
import api from '../api/client';

// Loads reviews 10 at a time from `url` (public doctor profile or the doctor's own page).
// Returns the rating summary, the reviews so far, and loadMore() for the "Show more" button.
export default function useReviewPages(url) {
  const [state, setState] = useState({ url: null, data: null, reviews: [], page: 1, hasMore: false, error: null });
  const [loadingMore, setLoadingMore] = useState(false);

  useEffect(() => {
    let active = true;
    api
      .get(url)
      .then(({ data }) => active && setState({ url, data, reviews: data.reviews, page: 1, hasMore: data.hasMore, error: null }))
      .catch((error) => active && setState({ url, data: null, reviews: [], page: 1, hasMore: false, error }));
    return () => {
      active = false;
    };
  }, [url]);

  const loadMore = useCallback(async () => {
    setLoadingMore(true);
    try {
      const next = state.page + 1;
      const { data } = await api.get(url, { params: { page: next } });
      setState((s) => ({ ...s, reviews: [...s.reviews, ...data.reviews], page: next, hasMore: data.hasMore }));
    } catch (error) {
      setState((s) => ({ ...s, error }));
    } finally {
      setLoadingMore(false);
    }
  }, [url, state.page]);

  // Swap in an updated review (e.g. after the doctor replies)
  const replaceReview = useCallback((review) => {
    setState((s) => ({ ...s, reviews: s.reviews.map((r) => (r.id === review.id ? review : r)) }));
  }, []);

  const current = state.url === url;
  return {
    loading: !current,
    data: current ? state.data : null,
    reviews: current ? state.reviews : [],
    hasMore: current && state.hasMore,
    error: current ? state.error : null,
    loadingMore,
    loadMore,
    replaceReview,
  };
}
