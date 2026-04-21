import { useEffect, useState } from 'react';
import { getCurrentUserRole } from '../services/portalApi';
import type { UserRoleState } from '../types/rate';
import { logError } from '../utils/logger';

const DEFAULT_ROLE: UserRoleState = {
  email: '',
  name: '',
  role: 'USER',
  active: false,
  found: false,
  isAdmin: false
};

export function useUserRole(userEmail: string) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [roleState, setRoleState] = useState<UserRoleState>(DEFAULT_ROLE);

  useEffect(() => {
    const email = userEmail.trim().toLowerCase();
    if (!email) {
      setRoleState(DEFAULT_ROLE);
      setError('');
      setLoading(false);
      return;
    }

    let cancelled = false;
    setLoading(true);
    setError('');

    getCurrentUserRole(email)
      .then((data) => {
        if (cancelled) {
          return;
        }
        setRoleState(data);
      })
      .catch((err) => {
        if (cancelled) {
          return;
        }
        setRoleState({ ...DEFAULT_ROLE, email });
        setError((err as Error)?.message || 'Unable to resolve role.');
        logError('useUserRole', err, { email });
      })
      .finally(() => {
        if (!cancelled) {
          setLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [userEmail]);

  return { loading, error, ...roleState };
}
