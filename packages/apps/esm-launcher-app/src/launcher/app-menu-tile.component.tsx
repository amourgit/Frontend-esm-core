import React from 'react';
import { useTranslation } from 'react-i18next';
import { Pictogram, pictogramIds, type PictogramId, resolveWorkbenchIcon } from '@egen-civitas/ui-kit/internal';
import { type ExtensionMeta, isSafeToolWindowIconUrl } from '@egen-civitas/esm-framework';
import styles from './launcher.module.css';

// Tuile du panneau « Applications » pour les extensions du slot `app-menu-slot`.
// L'app fournit son identité visuelle dans la `meta` de son extension :
//   - `logoUrl`  : image (URL validée par isSafeToolWindowIconUrl)
//   - `pictogram`: id `egen-pict-*` de la bibliothèque styleguide
//   - `icon`     : nom Lucide de la whitelist workbench (resolveWorkbenchIcon)
// `iconUrl` est accepté comme alias de `logoUrl`. Priorité : logo > pictogram > icon > initiale.
// Le contenu de l'extension (le lien de l'app) est étiré sur toute la tuile ;
// son libellé reste dans le DOM (accessibilité) mais masqué visuellement.

const asString = (value: unknown): string | undefined =>
  typeof value === 'string' && value.trim() ? value : undefined;

const safeImageUrl = (value: unknown): string | undefined => {
  const url = asString(value);
  return url && isSafeToolWindowIconUrl(url) ? url : undefined;
};

const resolvePictogram = (value: unknown): PictogramId | undefined => {
  const id = asString(value);
  return id && (pictogramIds as readonly string[]).includes(id) ? (id as PictogramId) : undefined;
};

export const AppMenuTile: React.FC<{
  meta: Readonly<ExtensionMeta>;
  name: string;
  children: React.ReactNode;
}> = ({ meta, name, children }) => {
  const { t } = useTranslation();
  const titleKey = asString(meta.titleKey);
  const label = asString(meta.title) ?? (titleKey ? t(titleKey) : name);
  const logoUrl = safeImageUrl(meta.logoUrl) ?? safeImageUrl(meta.iconUrl);
  const pictogram = resolvePictogram(meta.pictogram);
  const Icon = resolveWorkbenchIcon(asString(meta.icon));

  return (
    <div className={styles.appTile} title={label}>
      <span className={styles.appTileIcon} aria-hidden="true">
        {logoUrl ? (
          <img className={styles.appTileLogo} src={logoUrl} alt="" />
        ) : pictogram ? (
          <Pictogram pictogram={pictogram} pictogramProps={{ size: 40 }} />
        ) : Icon ? (
          <Icon size={30} />
        ) : (
          <span className={styles.appTileInitial}>{label.trim().charAt(0).toUpperCase()}</span>
        )}
      </span>
      <span className={styles.appTileLabel}>{label}</span>
      <span className={styles.appTileLink}>{children}</span>
    </div>
  );
};
