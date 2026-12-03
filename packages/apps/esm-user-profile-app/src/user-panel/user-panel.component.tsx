import React, { useMemo } from 'react';
import { useSession } from '@egen-civitas/esm-framework';

/**
 * Identité de la session, première ligne du panneau du menu utilisateur
 * (slot `user-panel-slot`). Carte d'en-tête : avatar à initiales, nom affiché
 * et identifiant de connexion — le reste du panneau (options, déconnexion)
 * vient des autres contributions aux slots.
 */
const UserPanel: React.FC = () => {
  const session = useSession();
  const user = session?.user;

  const displayName = user?.person?.display ?? user?.display ?? '';
  const handle = user?.username ? `@${user.username}` : (user?.systemId ?? '');

  const initials = useMemo(() => {
    const parts = displayName.trim().split(/\s+/).filter(Boolean);
    if (parts.length === 0) return '?';
    return (parts[0].charAt(0) + (parts.length > 1 ? parts[parts.length - 1].charAt(0) : '')).toUpperCase();
  }, [displayName]);

  return (
    <li
      role="none"
      aria-label="User"
      className="flex items-center gap-3 rounded-xl border border-border/60 bg-muted/50 px-3 py-2.5"
    >
      <span
        aria-hidden="true"
        className="flex size-9 shrink-0 items-center justify-center rounded-full bg-primary text-xs font-bold text-primary-foreground"
      >
        {initials}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-sm font-semibold text-foreground">{displayName || '—'}</span>
        {handle ? <span className="block truncate text-xs text-muted-foreground">{handle}</span> : null}
      </span>
    </li>
  );
};

export default UserPanel;
