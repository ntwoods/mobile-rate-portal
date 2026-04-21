import { useCallback, useEffect, useRef, useState } from 'react';
import { getProducts } from '../services/portalApi';
import type { ProductRow } from '../types/rate';
import { logError } from '../utils/logger';

export function useProducts(search: string) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [products, setProducts] = useState<ProductRow[]>([]);
  const requestIdRef = useRef(0);

  const load = useCallback(async () => {
    const requestId = Date.now();
    requestIdRef.current = requestId;
    setLoading(true);
    setError('');
    try {
      const data = await getProducts(search);
      if (requestIdRef.current !== requestId) {
        return;
      }
      setProducts(data);
    } catch (err) {
      if (requestIdRef.current !== requestId) {
        return;
      }
      setProducts([]);
      setError((err as Error)?.message || 'Unable to load products.');
      logError('useProducts', err, { search });
    } finally {
      if (requestIdRef.current === requestId) {
        setLoading(false);
      }
    }
  }, [search]);

  useEffect(() => {
    load();
  }, [load]);

  return { loading, error, products, reload: load };
}
