import type { AuthStatus, AuthUser } from '../types/auth';
import type { UserRoleState } from '../types/rate';
import styles from './Screen.module.css';

interface ProfileScreenProps {
  auth: {
    status: AuthStatus;
    user: AuthUser | null;
    error: string;
    isAuthenticated: boolean;
    setSignInHost: (element: HTMLElement | null) => void;
    signIn: () => void;
    signOut: () => void;
  };
  role: UserRoleState;
  roleLoading: boolean;
  roleError: string;
}

export function ProfileScreen({ auth, role, roleLoading, roleError }: ProfileScreenProps) {
  return (
    <section className={styles.root}>
      <div className={styles.card}>
        <h2 className={styles.title}>Profile</h2>
        <p className={styles.muted}>Status: {auth.status}</p>
        <p className={styles.muted}>Email: {auth.user?.email || '-'}</p>
        <p className={styles.muted}>Name: {auth.user?.name || '-'}</p>

        {auth.isAuthenticated ? (
          <>
            <p className={styles.muted}>Role: {roleLoading ? 'Loading...' : role.role}</p>
            <p className={styles.muted}>Admin: {role.isAdmin ? 'Yes' : 'No'}</p>
            {roleError ? <p className={styles.helperError}>{roleError}</p> : null}
            <button type="button" className={styles.secondary} onClick={auth.signOut}>Sign Out</button>
          </>
        ) : (
          <>
            <button type="button" className={styles.primary} onClick={auth.signIn}>Sign In</button>
            <div ref={auth.setSignInHost} />
          </>
        )}

        {auth.error ? <p className={styles.helperError}>{auth.error}</p> : null}
      </div>
    </section>
  );
}
