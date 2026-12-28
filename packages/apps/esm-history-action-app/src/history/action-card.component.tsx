import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { AnimatePresence, motion } from 'framer-motion';
import {
  BadgeCheck,
  CheckCircle2,
  ChevronDown,
  CirclePlus,
  Clock3,
  Compass,
  Cpu,
  Download,
  Eye,
  KeyRound,
  Pencil,
  Trash2,
  type LucideIcon,
} from 'lucide-react';
import { Badge } from '@egen/ui-kit';
import type { ActionCategory, ActionStatus, HistoryAction } from '../data/history';
import { formatDateTime, formatDuration, formatRelative, formatTime } from './format';
import styles from './history.module.css';

// =============================================================================
//  ACTION CARD — une entrée de la timeline, dépliable pour le détail complet
// =============================================================================

const CATEGORY_ICONS: Record<ActionCategory, LucideIcon> = {
  creation: CirclePlus,
  modification: Pencil,
  suppression: Trash2,
  consultation: Eye,
  authentification: KeyRound,
  navigation: Compass,
  validation: BadgeCheck,
  export: Download,
  systeme: Cpu,
};

const STATUS_VARIANTS: Record<ActionStatus, 'secondary' | 'destructive' | 'outline'> = {
  success: 'secondary',
  error: 'destructive',
  denied: 'outline',
  pending: 'outline',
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

export function ActionCard({ action, index }: { action: HistoryAction; index: number }) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const { meta, details } = action;
  const Icon = CATEGORY_ICONS[meta.category] ?? CheckCircle2;
  const duration = formatDuration(meta.durationMs);
  const hasDetails =
    details &&
    (details.summary || details.target || (details.changes && details.changes.length > 0) || details.payload);

  return (
    <motion.li
      className={styles['timeline-item']}
      initial={{ opacity: 0, y: 18 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, delay: Math.min(index * 0.03, 0.6), ease: 'easeOut' }}
    >
      {/* Colonne heure */}
      <div className={styles['time-col']}>
        <span className={styles['time']}>{formatTime(meta.occurredAt)}</span>
        <span className={styles['relative']}>{formatRelative(meta.occurredAt)}</span>
      </div>

      {/* Nœud catégorie sur la ligne */}
      <div className={`${styles['node']} ${styles[`node-${meta.status}`]}`} aria-hidden="true">
        <Icon className="h-3.5 w-3.5" />
      </div>

      {/* Carte */}
      <motion.article
        layout
        data-testid="action-card"
        className={`${styles['card']} ${open ? styles['card-open'] : ''}`}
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
          <div className={styles['card-badges']}>
            {duration ? (
              <span className={styles['duration']} title={t('historyDurationHint')}>
                <Clock3 className="h-3 w-3" />
                {duration}
              </span>
            ) : null}
            <Badge variant={STATUS_VARIANTS[meta.status]}>{t(`historyStatus_${meta.status}`)}</Badge>
            {hasDetails ? (
              <motion.span animate={{ rotate: open ? 180 : 0 }} transition={{ duration: 0.2 }}>
                <ChevronDown className="h-4 w-4 text-muted-foreground" />
              </motion.span>
            ) : null}
          </div>
        </header>

        {details?.target?.label || details?.summary ? (
          <p className={styles['card-summary']}>
            {details.target?.label ? <span className={styles['target']}>{details.target.label}</span> : null}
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
              className={styles['details']}
            >
              <div className={styles['details-grid']}>
                {/* Méta-complete : l'audit intégral de l'action */}
                <section className={styles['details-section']}>
                  <h4>{t('historyMetaTitle')}</h4>
                  <dl className={styles['meta-list']}>
                    <MetaRow label={t('historyMetaWhen')} value={formatDateTime(meta.occurredAt)} />
                    <MetaRow label={t('historyMetaActor')} value={meta.actor.name} />
                    <MetaRow label={t('historyMetaActorId')} value={meta.actor.id} />
                    <MetaRow label={t('historyMetaApp')} value={`${meta.app.name} (${meta.app.id})`} />
                    <MetaRow label={t('historyMetaAction')} value={`${meta.action} — ${meta.actionLabel}`} />
                    <MetaRow label={t('historyMetaCategory')} value={t(`historyCategory_${meta.category}`)} />
                    <MetaRow label={t('historyMetaStatus')} value={t(`historyStatus_${meta.status}`)} />
                    <MetaRow label={t('historyMetaDuration')} value={duration ?? undefined} />
                    <MetaRow label={t('historyMetaRequest')} value={meta.requestId} />
                    <MetaRow
                      label={t('historyMetaClient')}
                      value={
                        meta.client
                          ? [meta.client.device, meta.client.browser, meta.client.ip].filter(Boolean).join(' · ')
                          : undefined
                      }
                    />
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
                            <td>
                              {change.before === undefined || change.before === null ? '—' : String(change.before)}
                            </td>
                            <td className={styles['after']}>{String(change.after ?? '—')}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </section>
                ) : null}

                {/* Charge utile complète — le JSON brut de l'action */}
                <section className={`${styles['details-section']} ${styles['details-section-wide']}`}>
                  <h4>{t('historyPayloadTitle')}</h4>
                  <pre className={styles['payload']}>
                    {JSON.stringify({ meta, ...(details ? { details } : {}) }, null, 2)}
                  </pre>
                </section>
              </div>
            </motion.div>
          ) : null}
        </AnimatePresence>
      </motion.article>
    </motion.li>
  );
}
