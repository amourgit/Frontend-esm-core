import React, { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { UiKitComponentEntry } from './types';
import styles from '../component-showcase.module.css';

// =============================================================================
//  ComponentCard — fiche d'un composant du UI Kit
//
//  Documentation (exemple d'utilisation + tableau des props), rendu principal,
//  variantes nommées et atelier : l'éditeur JSON réinjecte des props à chaud
//  pour tester les configurations sans toucher au code.
//
//  Limite connue : les props JSON ne peuvent pas exprimer de fonction ni de
//  ReactNode — pour celles-là, on crée une variante nommée dans l'entrée.
// =============================================================================

interface ParsedProps {
  ok: boolean;
  props?: Record<string, unknown>;
  error?: string;
}

const parseProps = (text: string): ParsedProps => {
  try {
    const parsed: unknown = JSON.parse(text);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return { ok: false, error: 'Le JSON doit être un objet de props ({ "clé": valeur }).' };
    }
    return { ok: true, props: parsed as Record<string, unknown> };
  } catch {
    return { ok: false, error: 'JSON invalide.' };
  }
};

const ComponentCard: React.FC<{ entry: UiKitComponentEntry }> = ({ entry }) => {
  const { t } = useTranslation();
  const { component: Component, defaultProps = {}, variants = [] } = entry;
  const [propsText, setPropsText] = useState(() => JSON.stringify(defaultProps, null, 2));
  const [playground, setPlayground] = useState<ParsedProps>({ ok: true, props: defaultProps });

  const parsed = useMemo(() => parseProps(propsText), [propsText]);

  const applyProps = () => setPlayground(parsed.ok && parsed.props ? { ok: true, props: parsed.props } : { ok: false });

  return (
    <article className={styles.kitCard} aria-label={entry.name}>
      <header className={styles.kitCardHeader}>
        <h3 className={styles.kitCardTitle}>
          {entry.category && <span className={styles.kitCategory}>{entry.category} / </span>}
          {entry.name}
        </h3>
        {entry.description && <p className={styles.kitCardDescription}>{entry.description}</p>}
      </header>

      {(entry.usage || (entry.propsDoc && entry.propsDoc.length > 0)) && (
        <div className={styles.kitDocs}>
          {entry.usage && (
            <div>
              <h4 className={styles.kitDocTitle}>{t('uiKitUsage', 'Utilisation')}</h4>
              <pre className={styles.kitCode}>{entry.usage}</pre>
            </div>
          )}
          {entry.propsDoc && entry.propsDoc.length > 0 && (
            <div>
              <h4 className={styles.kitDocTitle}>{t('uiKitProps', 'Props')}</h4>
              <table className={styles.kitPropsTable}>
                <thead>
                  <tr>
                    <th>{t('uiKitPropName', 'Prop')}</th>
                    <th>{t('uiKitPropType', 'Type')}</th>
                    <th>{t('uiKitPropDescription', 'Description')}</th>
                    <th>{t('uiKitPropDefault', 'Défaut')}</th>
                  </tr>
                </thead>
                <tbody>
                  {entry.propsDoc.map((prop) => (
                    <tr key={prop.name}>
                      <td>
                        <code>{prop.name}</code>
                      </td>
                      <td>
                        <code>{prop.type}</code>
                      </td>
                      <td>{prop.description}</td>
                      <td>{prop.defaultValue ?? '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      <div className={styles.kitCardBody}>
        <Component {...defaultProps} />
      </div>

      {variants.length > 0 && (
        <div className={styles.variantsGrid}>
          {variants.map((variant) => (
            <figure key={variant.name} className={styles.variantCard}>
              <figcaption className={styles.variantLabel}>{variant.name}</figcaption>
              <div className={styles.variantOutput}>
                <Component {...(variant.props ?? {})} />
              </div>
            </figure>
          ))}
        </div>
      )}

      <div className={styles.kitPlayground}>
        <h4 className={styles.kitDocTitle}>{t('uiKitPlayground', 'Atelier — props JSON')}</h4>
        <textarea
          className={styles.kitCodeInput}
          value={propsText}
          onChange={(e) => setPropsText(e.target.value)}
          rows={6}
          spellCheck={false}
          aria-label={t('uiKitPlaygroundJson', 'Props JSON du composant')}
        />
        <div className={styles.kitPlaygroundActions}>
          <button type="button" className={styles.controlButton} onClick={applyProps} disabled={!parsed.ok}>
            {t('uiKitApply', 'Appliquer')}
          </button>
          <button
            type="button"
            className={styles.controlButton}
            onClick={() => {
              setPropsText(JSON.stringify(defaultProps, null, 2));
              setPlayground({ ok: true, props: defaultProps });
            }}
          >
            {t('uiKitReset', 'Réinitialiser')}
          </button>
          {!parsed.ok && <span className={styles.kitError}>{parsed.error}</span>}
        </div>
        <div className={styles.kitCardBody} data-testid="kit-playground-output">
          {playground.ok && playground.props ? (
            <Component {...playground.props} />
          ) : (
            <p className={styles.kitError}>
              {t('uiKitInvalidProps', 'Props invalides — corrigez le JSON puis appliquez.')}
            </p>
          )}
        </div>
      </div>
    </article>
  );
};

export default ComponentCard;
