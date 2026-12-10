import React from 'react';
import { cn } from 'cn';

// =============================================================================
//  PanelItem — ligne d'option d'un panneau du shell (@egen-civitas/ui-kit)
//
//  Contrat visuel des contributions aux panneaux à slots (menu utilisateur
//  `user-panel-slot` / `user-panel-bottom-slot`, panneaux latéraux…) : une
//  ligne compacte et cohérente — icône, libellé (+ description), valeur
//  courante éventuelle, contrôle terminal (Switch, chevron, bouton).
//
//  Rendu `<li role="none">` : à placer dans un MenuList (<ul>) ou tout
//  conteneur de lignes. La zone cliquable (icône + libellé) est un <button>
//  ou un <a> DISTINCT du `trailing` : un Switch ou un bouton placé à droite
//  n'est jamais imbriqué dans un autre contrôle (HTML valide, focus propre).
//
//  Usage :
//    <PanelItem icon={KeyRound} label={t('password')} onSelect={openModal}
//      trailing={<ChevronRight className="size-4 text-muted-foreground" />} />
//    <PanelItem icon={Languages} label={t('language')} value="English"
//      onSelect={openModal} />
//    <PanelItem icon={WifiOff} label={t('offline')} trailing={<Switch … />} />
//    <PanelItem icon={LogOut} label={t('logout')} destructive onSelect={logout} />
// =============================================================================

export interface PanelItemProps extends Omit<React.LiHTMLAttributes<HTMLLIElement>, 'onSelect' | 'value'> {
  /** Icône affichée à gauche (composant recevant `className` : lucide, icônes du framework…). */
  icon?: React.ElementType;
  label: React.ReactNode;
  /** Ligne secondaire sous le libellé. */
  description?: React.ReactNode;
  /** Valeur courante affichée à droite du libellé (ex. langue active). */
  value?: React.ReactNode;
  /** Contrôle terminal hors zone cliquable (Switch, chevron, badge, bouton…). */
  trailing?: React.ReactNode;
  /** Action principale : clic sur la zone icône + libellé. */
  onSelect?: () => void;
  /** Rend la zone cliquable en lien vers cette adresse. */
  href?: string;
  target?: string;
  rel?: string;
  /** Ligne correspondant à l'élément courant (`aria-current`). */
  selected?: boolean;
  /** Style destructif (ex. déconnexion). */
  destructive?: boolean;
  disabled?: boolean;
}

export function PanelItem({
  icon: Icon,
  label,
  description,
  value,
  trailing,
  onSelect,
  href,
  target,
  rel,
  selected,
  destructive = false,
  disabled = false,
  className,
  ...rest
}: PanelItemProps) {
  const interactive = !disabled && (onSelect !== undefined || href !== undefined);
  const interactiveClass = cn(
    'flex min-w-0 flex-1 cursor-pointer items-center gap-3 rounded-lg px-3 py-2 text-left text-sm outline-none transition-colors',
    'focus-visible:ring-2 focus-visible:ring-ring',
    destructive
      ? 'text-destructive hover:bg-destructive/10 focus-visible:ring-destructive/40'
      : 'text-foreground hover:bg-accent hover:text-accent-foreground',
    selected && !destructive && 'bg-accent font-medium',
    disabled && 'pointer-events-none opacity-50',
  );
  const staticClass = 'flex min-w-0 flex-1 items-center gap-3 px-3 py-2 text-sm text-foreground';

  const content = (
    <>
      {Icon ? (
        <Icon
          aria-hidden="true"
          size={16}
          className={cn(
            'size-4 shrink-0',
            destructive ? 'text-destructive' : 'text-muted-foreground group-hover/row:text-foreground',
          )}
        />
      ) : null}
      <span className="min-w-0 flex-1">
        <span className="block truncate">{label}</span>
        {description ? <span className="block truncate text-xs text-muted-foreground">{description}</span> : null}
      </span>
      {value != null ? <span className="shrink-0 text-xs text-muted-foreground">{value}</span> : null}
    </>
  );

  return (
    <li role="none" data-slot="panel-item" className={cn('group/row flex items-center gap-1', className)} {...rest}>
      {href !== undefined ? (
        <a
          role="menuitem"
          href={href}
          target={target}
          rel={rel ?? (target === '_blank' ? 'noopener noreferrer' : undefined)}
          aria-current={selected || undefined}
          aria-disabled={disabled || undefined}
          className={interactive ? interactiveClass : staticClass}
          onClick={onSelect}
        >
          {content}
        </a>
      ) : interactive ? (
        <button
          type="button"
          role="menuitem"
          aria-current={selected || undefined}
          disabled={disabled}
          className={interactiveClass}
          onClick={onSelect}
        >
          {content}
        </button>
      ) : (
        <div className={staticClass}>{content}</div>
      )}
      {trailing != null ? <div className="flex shrink-0 items-center gap-1 pe-1">{trailing}</div> : null}
    </li>
  );
}
