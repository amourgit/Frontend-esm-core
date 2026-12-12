import React from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useParams } from 'react-router-dom';
import ComponentShowcasePage from './component-showcase.page';
import ComponentCard from './kit/component-card.component';
import { findKitEntry, uiKitFamilies, uiKitGroups } from './kit/groups';
import { uiKitSources } from './kit/sources';
import styles from './component-showcase.module.css';

// =============================================================================
//  KitBrowserPage — navigateur de la vitrine UI Kit
//
//  Routage interne (BrowserRouter dans root.component.tsx) :
//    ui-kit                      → vue d'ensemble : familles (Composants, Démos) et leurs groupes
//    ui-kit/<groupe>             → grille des composants du groupe
//    ui-kit/<groupe>/<nom>       → fiche complète (ComponentCard)
//    ui-kit/framework            → vitrine des composants @egen/ui-kit
//
//  La zone de gauche (rail-panel) pilote la navigation via `navigate()` ; cette
//  page réagit aux paramètres d'URL et reste dans la zone principale scrollable.
// =============================================================================

const kitBase = '/ui-kit';

const OverviewView: React.FC = () => {
  const { t } = useTranslation();
  return (
    <>
      <header className={styles.pageHeader}>
        <h1 className={styles.pageTitle}>{t('uiKitBrowserTitle', 'UI Kit')}</h1>
        <p className={styles.pageSubtitle}>
          {t(
            'uiKitBrowserSubtitle',
            'Composants de @egen/ui-kit testés avec des données mocks — documentation, variantes et atelier de props pour chaque entrée.',
          )}
        </p>
      </header>

      <div className={styles.kitDocs}>
        <div>
          <h4 className={styles.kitDocTitle}>{t('uiKitSourcesTitle', 'Sources externes (registries open-source)')}</h4>
          <ul className={styles.kitSources}>
            {uiKitSources.map((source) => (
              <li key={source.name}>
                <strong>{source.name}</strong>
                {source.description && <span>— {source.description}</span>}
                <code>yarn workspace @egen/ui-kit add:component {source.name} &lt;composant&gt;</code>
              </li>
            ))}
          </ul>
        </div>
      </div>

      {uiKitFamilies.map((family) => (
        <section key={family.id} aria-label={family.label}>
          <h2 className={styles.kitGroupTitle}>{family.label}</h2>
          <p className={styles.sectionDescription}>{family.description}</p>
          <div className={styles.kitGrid}>
            {family.groups.map((group) => (
              <Link key={group.id} to={`${kitBase}/${group.id}`} className={styles.kitGroupCard}>
                <span className={styles.kitTileName}>{group.label}</span>
                <span className={styles.kitTileDescription}>{group.description}</span>
                <span className={styles.kitTileDescription}>
                  {group.entries.length > 0
                    ? `${group.entries.length} ${t('uiKitComponentsCount', 'composants')}`
                    : t('uiKitToDocument', 'À documenter')}
                </span>
              </Link>
            ))}
          </div>
        </section>
      ))}
      <h2 className={styles.kitGroupTitle}>{t('uiKitFrameworkGroup', 'Framework (styleguide)')}</h2>
      <div className={styles.kitGrid}>
        <Link to={`${kitBase}/framework`} className={styles.kitGroupCard}>
          <span className={styles.kitTileName}>{t('uiKitFrameworkGroup', 'Framework (styleguide)')}</span>
          <span className={styles.kitTileDescription}>
            {t(
              'uiKitFrameworkDescription',
              'Primitives et composants du styleguide framework en cours de validation visuelle.',
            )}
          </span>
        </Link>
      </div>
    </>
  );
};

const GroupView: React.FC<{ groupId: string }> = ({ groupId }) => {
  const { t } = useTranslation();
  const group = uiKitGroups.find((g) => g.id === groupId);

  if (!group) {
    return (
      <p className={styles.sectionDescription}>
        {t('uiKitGroupNotFound', 'Groupe inconnu — retour à la vue d’ensemble.')}{' '}
        <Link to={kitBase}>{t('uiKitBackOverview', 'Vue d’ensemble')}</Link>
      </p>
    );
  }

  return (
    <>
      <Link to={kitBase} className={styles.kitBackButton}>
        ← {t('uiKitAllGroups', 'Vue d’ensemble')}
      </Link>
      <h2 className={styles.kitGroupTitle}>
        {group.label} <span className={styles.kitGroupCount}>({group.entries.length})</span>
      </h2>
      <p className={styles.sectionDescription}>{group.description}</p>
      {group.entries.length === 0 && (
        <p className={styles.sectionDescription}>
          {t(
            'uiKitGroupEmpty',
            'Pas encore de fiche pour ce groupe. Déposez un dossier catalog/{{id}}/<nom>/index.tsx ou importez un composant avec « yarn workspace @egen/ui-kit add:component ».',
            { id: group.id },
          )}
        </p>
      )}
      <div className={styles.kitGrid}>
        {group.entries.map((entry) => (
          <Link key={entry.name} to={`${kitBase}/${group.id}/${entry.name}`} className={styles.kitTile}>
            <span className={styles.kitTileName}>{entry.name}</span>
            {entry.description && <span className={styles.kitTileDescription}>{entry.description}</span>}
          </Link>
        ))}
      </div>
    </>
  );
};

const DetailView: React.FC<{ groupId: string; name: string }> = ({ groupId, name }) => {
  const { t } = useTranslation();
  const entry = findKitEntry(groupId, name);

  if (!entry) {
    return (
      <p className={styles.sectionDescription}>
        {t('uiKitEntryNotFound', 'Composant introuvable dans ce groupe.')}{' '}
        <Link to={`${kitBase}/${groupId}`}>{t('uiKitBackToGroup', 'Retour au groupe')}</Link>
      </p>
    );
  }

  return (
    <>
      <Link to={`${kitBase}/${groupId}`} className={styles.kitBackButton}>
        ← {t('uiKitBackToGroup', 'Retour au groupe')}
      </Link>
      <ComponentCard entry={entry} />
    </>
  );
};

const KitBrowserPage: React.FC = () => {
  const { group, name } = useParams<{ group?: string; name?: string }>();

  return (
    <div className={styles.page}>
      {group === 'framework' ? (
        <ComponentShowcasePage />
      ) : name ? (
        <main className={styles.sections}>
          <DetailView groupId={group ?? ''} name={name} />
        </main>
      ) : group ? (
        <main className={styles.sections}>
          <GroupView groupId={group} />
        </main>
      ) : (
        <main className={styles.sections}>
          <OverviewView />
        </main>
      )}
    </div>
  );
};

export default KitBrowserPage;
