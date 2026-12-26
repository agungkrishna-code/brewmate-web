import { useCallback } from 'react';
import { useNavigate } from 'react-router';

/** Goes back, or to `fallback` when the page was opened straight from its address. */
export function useBack(fallback: string): () => void {
  const navigate = useNavigate();
  return useCallback(() => {
    const position = (window.history.state as { idx?: number } | null)?.idx ?? 0;
    if (position > 0) navigate(-1);
    else navigate(fallback, { replace: true });
  }, [fallback, navigate]);
}
