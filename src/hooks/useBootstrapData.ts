import { useCallback, useEffect, useState } from 'react';
import { getBootstrap } from '../services/portalApi';
import type { Party } from '../types/rate';
import { logError } from '../utils/logger';

export function useBootstrapData() {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [settings, setSettings] = useState<Record<string, unknown>>({});
  const [parties, setParties] = useState<Party[]>([]);
  const [metadata, setMetadata] = useState<Record<string, unknown>>({});

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await getBootstrap();
      setSettings(res.settings || {});
      setParties(res.parties || []);
      setMetadata(res.metadata || {});
    } catch (err) {
      setSettings({});
      setParties([]);
      setMetadata({});
      setError((err as Error)?.message || 'Unable to load bootstrap.');
      logError('useBootstrapData', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  return { loading, error, settings, parties, metadata, reload: load };
}
