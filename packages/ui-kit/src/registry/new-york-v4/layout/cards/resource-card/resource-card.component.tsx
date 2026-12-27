/** @category ResourceCard */
import React, { forwardRef } from 'react';
import classNames from 'classnames';
import type { ResourceCardIconType, ResourceCardProps } from './resource-card.types';
import styles from './resource-card.module.css';

function TypeIcon({ type }: { type: ResourceCardIconType }) {
  return (
    <svg width="18" height="18" viewBox="0 0 18 18" fill="none" aria-hidden="true">
      {type === 'document' ? (
        <g stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round">
          <path d="M10 1.5H4.5A1.5 1.5 0 0 0 3 3v12a1.5 1.5 0 0 0 1.5 1.5h9A1.5 1.5 0 0 0 15 15V6.5Z" />
          <path d="M10 1.5V7h5M5.5 10h7M5.5 13h7M5.5 6h2" />
        </g>
      ) : type === 'podcast' ? (
        <g stroke="currentColor" strokeWidth="1.4">
          <rect x="6" y="1.5" width="6" height="10" rx="3" />
          <path d="M3 7v2a6 6 0 0 0 12 0V7M9 15v2" />
        </g>
      ) : (
        <g stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round">
          <rect x="1.5" y="3" width="15" height="12" rx="1.5" />
          <path d="m7 6 5 3-5 3Z" />
        </g>
      )}
    </svg>
  );
}

function Arrow() {
  return (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M5 12h14M12 5l7 7-7 7"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/**
 * `ResourceCard` — carte éditoriale 24/31 : vignette, voile dépoli en bas qui se déploie au survol
 * pour révéler description et action. Se pose dans une `ResourceCardGrid`.
 *
 * Palette propre à la carte (fond violet nuit, texte blanc), identique dans les deux modes du thème.
 * Elle se surcharge par variables CSS : `--resource-card-surface`, `--resource-card-foreground`,
 * `--resource-card-muted`, `--resource-card-line`, `--resource-card-veil`, `--resource-card-font`,
 * `--resource-card-mono`.
 *
 * @example
 * ```tsx
 * <ResourceCardGrid aria-label="Ressources">
 *   <ResourceCard image={cover} type="WHITEPAPER" title="…" description="…" cta="Lire" href="/…" actionLabel="Lire …" />
 * </ResourceCardGrid>
 * ```
 */
export const ResourceCard = forwardRef<HTMLElement, ResourceCardProps>(
  (
    {
      image,
      imageAlt = '',
      type,
      icon = 'document',
      title,
      description,
      cta,
      href,
      onClick,
      actionLabel,
      badges,
      actions,
      className,
      ...rest
    },
    ref,
  ) => (
    <article ref={ref} className={classNames(styles.card, className)} {...rest}>
      <div className={styles.thumbnail}>
        <img src={image} alt={imageAlt} loading="lazy" referrerPolicy="no-referrer" />
      </div>

      <div className={styles.overlay}>
        <div className={styles.content}>
          <div className={styles.type}>
            {typeof icon === 'string' ? <TypeIcon type={icon} /> : icon}
            <span>{type}</span>
          </div>
          <h3 className={styles.title}>{title}</h3>
        </div>
        <div className={styles.reveal}>
          {description ? <div className={styles.description}>{description}</div> : null}
          {cta ? (
            <div className={styles.cta}>
              <span>{cta}</span>
              <Arrow />
            </div>
          ) : null}
        </div>
      </div>

      {/* Zone cliquable étirée, sœur des actions : aucun contrôle imbriqué dans un autre. */}
      {href ? (
        <a className={styles.hit} href={href} onClick={onClick} aria-label={actionLabel} />
      ) : (
        <button type="button" className={styles.hit} onClick={onClick} aria-label={actionLabel} />
      )}

      {badges ? <div className={styles.badges}>{badges}</div> : null}
      {actions ? <div className={styles.actions}>{actions}</div> : null}
    </article>
  ),
);

ResourceCard.displayName = 'ResourceCard';
