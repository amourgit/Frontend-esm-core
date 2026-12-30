import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { AnimatePresence, motion } from 'framer-motion';
import { ChevronDown, Clock3 } from 'lucide-react';
import { Badge } from '@egen/ui-kit';
import type { ActionStatus, HistoryAction } from '../data/history';
import { CATEGORY_ICONS, FALLBACK_ICON } from './category-icons';
import { PageLink } from './page-link.component';
import { formatDateTime, formatDuration, formatRelative, formatTime } from './format';
import styles from './history.module.css';

// =============================================================================
//  ACTION CARD — une entrée de la timeline, dépliable pour le détail complet
//
//  Rendue dans le contenu d'une étape de `Timeline` (une étape = un jour) :
//  la carte porte elle-même l'heure et le statut, sans nœud ni colonne dédiée.
// =============================================================================

const STATUS_BADGE: Record<ActionStatus, string> = {
  success: styles['badge-success'],
  error: styles['badge-error'],
  denied: styles['badge-denied'],
  pending: styles['badge-pending'],
};

function MetaRow({ label, value }: { label: string; value?: string }) {
  if (!value) return null;
  return (
    <div className={styles['meta-row']}>
      <dt>{label}</dt>
      <dd>{value}</dd>
    </div>
  );
}

export function ActionCard({ action }: { action: HistoryAction }) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const { meta, details } = action;
  const Icon = CATEGORY_ICONS[meta.category] ?? FALLBACK_ICON;
  const duration = formatDuration(meta.durationMs);
  const hasDetails =
    details &&
    (details.summary || details.target || (details.changes && details.changes.length > 0) || details.payload);

  return (
    <motion.article
      layout
      data-testid="action-card"
      className={`${styles.card} ${styles[`card-${meta.status}`]} ${open ? styles['card-open'] : ''}`}
      onClick={() => hasDetails && setOpen((value) => !value)}
      role={hasDetails ? 'button' : undefined}
      aria-label={hasDetails ? meta.actionLabel : undefined}
      tabIndex={hasDetails ? 0 : undefined}
      aria-expanded={hasDetails ? open : undefined}
      onKeyDown={(event) => {
        if (hasDetails && (event.key === 'Enter' || event.key === ' ')) {
          event.preventDefault();
          setOpen((value) => !value);
        }
      }}
    >
      <header className={styles['card-head']}>
        <div className={styles['card-title']}>
          <span className={styles['app-chip']}>{meta.app.name}</span>
          <h3 className={styles['action-label']}>{meta.actionLabel}</h3>
          <code className={styles['action-code']}>{meta.action}</code>
        </div>
        <div className={styles['card-time']}>
          <span className={styles.time}>{formatTime(meta.occurredAt)}</span>
          <span className={styles.relative}>{formatRelative(meta.occurredAt)}</span>
        </div>
        <div className={styles['card-badges']}>
          {duration ? (
            <span className={styles.duration} title={t('historyDurationHint')}>
              <Clock3 className="h-3 w-3" />
              {duration}
            </span>
          ) : null}
          <Badge variant="ghost" className={STATUS_BADGE[meta.status]}>
            {t(`historyStatus_${meta.status}`)}
          </Badge>
          {hasDetails ? (
            <motion.span animate={{ rotate: open ? 180 : 0 }} transition={{ duration: 0.2 }}>
              <ChevronDown className="h-4 w-4 text-muted-foreground" />
            </motion.span>
          ) : null}
        </div>
      </header>

      {details?.target?.label || details?.summary ? (
        <p className={styles['card-summary']}>
          {details.target?.label ? <span className={styles.target}>{details.target.label}</span> : null}
          {details.summary}
        </p>
      ) : null}

      <AnimatePresence initial={false}>
        {open && hasDetails ? (
          <motion.div
            key="details"
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.28, ease: 'easeInOut' }}
            className={styles.details}
          >
            <div className={styles['details-grid']}>
              {/* Méta-complete : l'audit intégral de l'action */}
              <section className={styles['details-section']}>
                <h4>{t('historyMetaTitle')}</h4>
                <dl className={styles['meta-list']}>
                  <MetaRow label={t('historyMetaWhen')} value={formatDateTime(meta.occurredAt)} />
                  <MetaRow label={t('historyMetaActor')} value={meta.actor.name} />
                  <MetaRow label={t('historyMetaActorId')} value={meta.actor.id} />
                  <MetaRow
                    label={t('historyMetaLogin')}
                    value={
                      meta.actor.username || meta.actor.email
                        ? [meta.actor.username, meta.actor.email].filter(Boolean).join(' · ')
                        : undefined
                    }
                  />
                  <MetaRow label={t('historyMetaRoles')} value={meta.actor.roles?.join(', ') || undefined} />
                  <MetaRow label={t('historyMetaApp')} value={`${meta.app.name} (${meta.app.id})`} />
                  <MetaRow label={t('historyMetaVersion')} value={meta.app.version} />
                  <MetaRow label={t('historyMetaAction')} value={`${meta.action} — ${meta.actionLabel}`} />
                  <MetaRow label={t('historyMetaCategory')} value={t(`historyCategory_${meta.category}`)} />
                  <MetaRow label={t('historyMetaStatus')} value={t(`historyStatus_${meta.status}`)} />
                  <MetaRow
                    label={t('historyMetaError')}
                    value={meta.error ? [meta.error.code, meta.error.message].filter(Boolean).join(' — ') : undefined}
                  />
                  <MetaRow label={t('historyMetaDuration')} value={duration ?? undefined} />
                  <MetaRow label={t('historyMetaRequest')} value={meta.requestId} />
                  <MetaRow label={t('historyMetaSession')} value={meta.sessionId} />
                  <MetaRow
                    label={t('historyMetaInitiator')}
                    value={meta.initiator ? t(`historyInitiator_${meta.initiator}`) : undefined}
                  />
                  <MetaRow
                    label={t('historyMetaEnvironment')}
                    value={meta.environment ? t(`historyEnv_${meta.environment}`) : undefined}
                  />
                  <MetaRow label={t('historyMetaOnBehalf')} value={meta.onBehalfOf} />
                  {meta.pageUrl ? (
                    <div className={styles['meta-row']}>
                      <dt>{t('historyMetaPage')}</dt>
                      <dd>
                        <PageLink url={meta.pageUrl} className={styles['page-link']} />
                      </dd>
                    </div>
                  ) : null}
                  <MetaRow
                    label={t('historyMetaDimensions')}
                    value={meta.context?.dimensions?.join(', ') || undefined}
                  />
                  <MetaRow
                    label={t('historyMetaTheme')}
                    value={meta.context?.theme ? t(`historyTheme_${meta.context.theme}`) : undefined}
                  />
                  <MetaRow
                    label={t('historyMetaClient')}
                    value={
                      meta.client
                        ? [meta.client.device, meta.client.browser, meta.client.os, meta.client.ip]
                            .filter(Boolean)
                            .join(' · ')
                        : undefined
                    }
                  />
                  <MetaRow
                    label={t('historyMetaLocale')}
                    value={
                      meta.client?.locale || meta.client?.timezone
                        ? [meta.client.locale, meta.client.timezone].filter(Boolean).join(' · ')
                        : undefined
                    }
                  />
                  <MetaRow label={t('historyMetaUserAgent')} value={meta.client?.userAgent} />
                  <MetaRow
                    label={t('historyMetaTarget')}
                    value={
                      details?.target
                        ? [details.target.type, details.target.id, details.target.label].filter(Boolean).join(' · ')
                        : undefined
                    }
                  />
                </dl>
              </section>

              {/* Changements avant/après */}
              {details?.changes && details.changes.length > 0 ? (
                <section className={styles['details-section']}>
                  <h4>{t('historyChangesTitle')}</h4>
                  <table className={styles['changes-table']}>
                    <thead>
                      <tr>
                        <th>{t('historyChangeField')}</th>
                        <th>{t('historyChangeBefore')}</th>
                        <th>{t('historyChangeAfter')}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {details.changes.map((change, i) => (
                        <tr key={i}>
                          <td>
                            <code>{change.field}</code>
                          </td>
                          <td>{change.before === undefined || change.before === null ? '—' : String(change.before)}</td>
                          <td className={styles.after}>{String(change.after ?? '—')}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </section>
              ) : null}

              {/* Charge utile complète — le JSON brut de l'action */}
              <section className={`${styles['details-section']} ${styles['details-section-wide']}`}>
                <h4>{t('historyPayloadTitle')}</h4>
                <pre className={styles.payload}>
                  {JSON.stringify({ meta, ...(details ? { details } : {}) }, null, 2)}
                </pre>
              </section>
            </div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </motion.article>
  );
}
