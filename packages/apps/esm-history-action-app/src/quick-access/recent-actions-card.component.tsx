import React, { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { AnimatePresence, LayoutGroup, motion } from 'framer-motion';
import { ArrowLeft, ArrowRight, ChevronDown, ChevronUp } from 'lucide-react';
import type { HistoryAction } from '../data/history';
import { CATEGORY_ICONS, FALLBACK_ICON } from '../history/category-icons';
import { PageLink } from '../history/page-link.component';
import { formatDateTime, formatDuration, formatRelative, formatTime } from '../history/format';
import styles from './quick-access.module.css';

// =============================================================================
//  RECENT ACTIONS CARD — widget « dernières actions » pour l'accès rapide
//
//  Composant purement présentationnel : toutes les données arrivent par props
//  (`actions`, `onViewAll`, états de chargement). La section contributrice
//  (`history-section.component.tsx`) les fournit depuis le repository.
//
//  Comportement :
//    - les `initialVisible` (5) actions les plus récentes sont listées ;
//    - « Afficher plus » déroule jusqu'à `maxVisible` (10) ;
//    - un clic sur une action ouvre sa fiche dans la carte (morph animé
//      `layoutId` icône / titre / sous-titre, comme la démo transactions) ;
//    - « Tout voir » délègue à `onViewAll` (navigation vers la page complète).
// =============================================================================

const EASE = [0.32, 0.72, 0, 1] as const;

interface RecentActionsCardProps {
  /** Actions triées du plus récent au plus ancien. */
  actions: HistoryAction[];
  /** Navigation vers la page complète de l'historique. */
  onViewAll?: () => void;
  /** Nombre d'actions visibles au premier rendu (défaut 5). */
  initialVisible?: number;
  /** Nombre maximum d'actions déroulables (défaut 10). */
  maxVisible?: number;
  loading?: boolean;
  error?: boolean;
}

const STATUS_DOT: Record<HistoryAction['meta']['status'], string> = {
  success: styles['dot-success'],
  error: styles['dot-error'],
  denied: styles['dot-denied'],
  pending: styles['dot-pending'],
};

export function RecentActionsCard({
  actions,
  onViewAll,
  initialVisible = 5,
  maxVisible = 10,
  loading = false,
  error = false,
}: RecentActionsCardProps) {
  const { t } = useTranslation();
  const [selected, setSelected] = useState<HistoryAction | null>(null);
  const [expanded, setExpanded] = useState(false);

  const limit = expanded ? maxVisible : initialVisible;
  const visible = useMemo(() => actions.slice(0, limit), [actions, limit]);
  const canExpand = actions.length > initialVisible;
  const selectedMeta = selected?.meta;
  const selectedDetails = selected?.details;

  return (
    <LayoutGroup>
      <motion.div
        layout
        transition={{ duration: 0.4, ease: EASE }}
        className={styles.card}
        data-testid="recent-actions-card"
      >
        <AnimatePresence mode="wait" initial={false}>
          {selected && selectedMeta ? (
            /* ------------------------- Vue détail ------------------------- */
            <motion.div
              key="detail"
              className={styles.detail}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.22, ease: EASE }}
              data-testid="widget-detail"
            >
              <div className={styles['detail-head']}>
                <button
                  type="button"
                  className={styles.back}
                  onClick={() => setSelected(null)}
                  aria-label={t('widgetBack')}
                >
                  <ArrowLeft className="h-4 w-4" />
                </button>
                <motion.span
                  layoutId={`ha-icon-${selectedMeta.id}`}
                  className={`${styles.icon} ${styles['icon-detail']}`}
                  transition={{ duration: 0.4, ease: EASE }}
                >
                  {React.createElement(CATEGORY_ICONS[selectedMeta.category] ?? FALLBACK_ICON, {
                    className: 'h-4 w-4',
                  })}
                </motion.span>
                <div className={styles['detail-title']}>
                  <motion.p layoutId={`ha-title-${selectedMeta.id}`} className={styles.label}>
                    {selectedMeta.actionLabel}
                  </motion.p>
                  <motion.p layoutId={`ha-sub-${selectedMeta.id}`} className={styles.sub}>
                    {selectedMeta.app.name}
                  </motion.p>
                </div>
                <span
                  className={`${styles.dot} ${STATUS_DOT[selectedMeta.status]}`}
                  title={t(`historyStatus_${selectedMeta.status}`)}
                />
              </div>

              <motion.div
                className={styles['detail-body']}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.3, delay: 0.15, ease: EASE }}
              >
                <p className={styles['detail-time']}>
                  {formatDateTime(selectedMeta.occurredAt)}
                  <span className={styles['detail-relative']}> · {formatRelative(selectedMeta.occurredAt)}</span>
                </p>

                {selectedDetails?.target?.label || selectedDetails?.summary ? (
                  <p className={styles['detail-summary']}>
                    {selectedDetails.target?.label ? (
                      <span className={styles.chip}>{selectedDetails.target.label}</span>
                    ) : null}
                    {selectedDetails.summary}
                  </p>
                ) : null}

                <dl className={styles.meta}>
                  <div className={styles['meta-row']}>
                    <dt>{t('historyMetaActor')}</dt>
                    <dd>{selectedMeta.actor.name}</dd>
                  </div>
                  <div className={styles['meta-row']}>
                    <dt>{t('historyMetaApp')}</dt>
                    <dd>{selectedMeta.app.name}</dd>
                  </div>
                  <div className={styles['meta-row']}>
                    <dt>{t('historyMetaCategory')}</dt>
                    <dd>{t(`historyCategory_${selectedMeta.category}`)}</dd>
                  </div>
                  <div className={styles['meta-row']}>
                    <dt>{t('historyMetaStatus')}</dt>
                    <dd>{t(`historyStatus_${selectedMeta.status}`)}</dd>
                  </div>
                  {selectedMeta.durationMs !== undefined ? (
                    <div className={styles['meta-row']}>
                      <dt>{t('historyMetaDuration')}</dt>
                      <dd>{formatDuration(selectedMeta.durationMs)}</dd>
                    </div>
                  ) : null}
                  {selectedMeta.requestId ? (
                    <div className={styles['meta-row']}>
                      <dt>{t('historyMetaRequest')}</dt>
                      <dd>
                        <code>{selectedMeta.requestId}</code>
                      </dd>
                    </div>
                  ) : null}
                  {selectedMeta.sessionId ? (
                    <div className={styles['meta-row']}>
                      <dt>{t('historyMetaSession')}</dt>
                      <dd>
                        <code>{selectedMeta.sessionId}</code>
                      </dd>
                    </div>
                  ) : null}
                  {selectedMeta.initiator ? (
                    <div className={styles['meta-row']}>
                      <dt>{t('historyMetaInitiator')}</dt>
                      <dd>{t(`historyInitiator_${selectedMeta.initiator}`)}</dd>
                    </div>
                  ) : null}
                  {selectedMeta.error ? (
                    <div className={styles['meta-row']}>
                      <dt>{t('historyMetaError')}</dt>
                      <dd>{[selectedMeta.error.code, selectedMeta.error.message].filter(Boolean).join(' — ')}</dd>
                    </div>
                  ) : null}
                  {selectedMeta.pageUrl ? (
                    <div className={styles['meta-row']}>
                      <dt>{t('historyMetaPage')}</dt>
                      <dd>
                        <PageLink url={selectedMeta.pageUrl} className={styles['page-link']} />
                      </dd>
                    </div>
                  ) : null}
                </dl>

                {selectedDetails?.changes && selectedDetails.changes.length > 0 ? (
                  <div className={styles.changes}>
                    <h5>{t('historyChangesTitle')}</h5>
                    {selectedDetails.changes.map((change, index) => (
                      <div key={index} className={styles['change-row']}>
                        <code>{change.field}</code>
                        <span>
                          {change.before === undefined || change.before === null ? '—' : String(change.before)}
                          {' → '}
                          <strong>
                            {change.after === undefined || change.after === null ? '—' : String(change.after)}
                          </strong>
                        </span>
                      </div>
                    ))}
                  </div>
                ) : null}
              </motion.div>
            </motion.div>
          ) : (
            /* --------------------------- Vue liste ------------------------ */
            <motion.div
              key="list"
              className={styles.list}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.2, ease: EASE }}
            >
              {loading ? (
                <p className={styles.state}>{t('historyLoading')}</p>
              ) : error ? (
                <p className={styles.state}>{t('historyError')}</p>
              ) : visible.length === 0 ? (
                <p className={styles.state}>{t('widgetEmpty')}</p>
              ) : (
                <ul className={styles.rows}>
                  <AnimatePresence initial={false}>
                    {visible.map((action) => {
                      const { meta } = action;
                      const Icon = CATEGORY_ICONS[meta.category] ?? FALLBACK_ICON;
                      return (
                        <motion.li
                          key={meta.id}
                          layout
                          initial={{ opacity: 0, y: 8 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, y: -8 }}
                          transition={{ duration: 0.25, ease: EASE }}
                        >
                          <button
                            type="button"
                            className={styles.row}
                            onClick={() => setSelected(action)}
                            data-testid="widget-row"
                            aria-label={meta.actionLabel}
                          >
                            <motion.span
                              layoutId={`ha-icon-${meta.id}`}
                              className={styles.icon}
                              transition={{ duration: 0.4, ease: EASE }}
                            >
                              <Icon className="h-3.5 w-3.5" />
                            </motion.span>
                            <span className={styles['row-text']}>
                              <motion.span layoutId={`ha-title-${meta.id}`} className={styles.label}>
                                {meta.actionLabel}
                              </motion.span>
                              <motion.span layoutId={`ha-sub-${meta.id}`} className={styles.sub}>
                                {meta.app.name} · {t(`historyCategory_${meta.category}`)}
                              </motion.span>
                            </span>
                            <span className={styles['row-side']}>
                              <span className={`${styles.dot} ${STATUS_DOT[meta.status]}`} />
                              <span className={styles.time}>{formatTime(meta.occurredAt)}</span>
                            </span>
                          </button>
                        </motion.li>
                      );
                    })}
                  </AnimatePresence>
                </ul>
              )}

              {canExpand || onViewAll ? (
                <div className={styles.footer}>
                  {canExpand ? (
                    <button
                      type="button"
                      className={styles.more}
                      onClick={() => setExpanded((value) => !value)}
                      aria-expanded={expanded}
                    >
                      {expanded ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
                      {expanded ? t('widgetShowLess') : t('widgetShowMore')}
                    </button>
                  ) : null}
                  {onViewAll ? (
                    <button
                      type="button"
                      className={styles['view-all']}
                      onClick={onViewAll}
                      data-testid="widget-view-all"
                    >
                      {t('widgetViewAll')}
                      <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                  ) : null}
                </div>
              ) : null}
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>
    </LayoutGroup>
  );
}
