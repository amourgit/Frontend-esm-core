import type React from 'react';
import TabsContourDomeShowcase from '../../../../demos/examples/tabs-contour-dome-showcase';
import type { UiKitComponentEntry, UiKitPropDoc, UiKitVariant } from '../../../kit/types';

// =============================================================================
//  tabs-contour-dome — « Contour Dome » — vitrine
//
//  Le composant vit dans @egen-civitas/ui-kit (registry/new-york-v4/ui/tabs-contour-dome.tsx).
//  Barre de sections en verre : une ligne court le long de la barre et s'élève en
//  dôme autour de l'élément courant. Horizontale ou verticale, collée (sticky).
//  Cette fiche rend la démo pilotable `TabsContourDomeShowcase` : toutes les props
//  y sont passées à plat, l'atelier JSON permet de les essayer à chaud. Chaque
//  variante est autonome (les variantes ne sont pas fusionnées avec les props
//  par défaut). Le verre a besoin d'un fond : `backdrop` en pose un.
// =============================================================================

const v = (name: string, props: Record<string, unknown> = {}): UiKitVariant => ({ name, props });

const variants: UiKitVariant[] = [
  // — Orientation : même design, deux axes
  v('Horizontal — base'),
  v('Horizontal · icônes', { icons: true }),
  v('Vertical', { orientation: 'vertical' }),
  v('Vertical · icônes', { orientation: 'vertical', icons: true }),
  v('Ligne en haut', { contourSide: 'start' }),
  v('Vertical · ligne à gauche', { orientation: 'vertical', contourSide: 'start', icons: true }),

  // — Identités du verre (preset)
  v('Clear — verre clair (défaut)', { preset: 'clear', icons: true }),
  v('Frost — dépoli', { preset: 'frost', icons: true }),
  v('Crystal — réfraction forte', { preset: 'crystal', icons: true, backdrop: 'sunset' }),
  v('Smoke — verre fumé', { preset: 'smoke', icons: true, backdrop: 'night' }),
  v('Aurora', { preset: 'aurora', icons: true, backdrop: 'aurora' }),
  v('Sunset', { preset: 'sunset', icons: true, backdrop: 'sunset' }),
  v('Mint', { preset: 'mint', icons: true, backdrop: 'lagoon' }),
  v('Vertical · Smoke', { preset: 'smoke', orientation: 'vertical', icons: true, backdrop: 'night' }),

  // — Verre et couleurs sur mesure
  v('Verre sur mesure', {
    glass: { blur: 4, opacity: 0.2, saturation: 1.8, edge: 1, distortion: 40, tint: '#ffffff' },
    icons: true,
    backdrop: 'lagoon',
  }),
  v('Accent personnalisé', { accent: '#ef4444', icons: true }),
  v('Teinte et accent', { glass: { tint: '#fde68a', opacity: 0.6 }, accent: '#b45309', backdrop: 'sunset' }),
  v('Sans réfraction', { glass: { distortion: 0 } }),
  v('Schéma sombre forcé', { theme: 'dark', icons: true, backdrop: 'night' }),

  // — Forme du dôme et du trait
  v('Dôme bas', { contourHeight: 0.45, icons: true }),
  v('Dôme large', { dome: { shoulder: 28, crown: 56, reach: 14 }, icons: true }),
  v('Dôme serré', { dome: { shoulder: 8, crown: 18, reach: 4 } }),
  v('Trait épais, sans halo ni remplissage', { line: { width: 3, glow: false, area: false }, icons: true }),
  v('Trait fin', { line: { width: 0.8 }, icons: true }),

  // — Gabarits, rayon, mise en page
  v('Petit (sm)', { size: 'sm' }),
  v('Grand (lg)', { size: 'lg', icons: true }),
  v('Épaisseur 80 px', { thickness: 80, icons: true }),
  v('Rayon carré', { radius: 14, icons: true }),
  v('Icônes seules', { labels: 'hidden', icons: true }),
  v('Éléments plus larges', { itemMin: 96, icons: true }),
  v('Pleine largeur', { fill: true, icons: true }),
  v('Alignée à gauche', { align: 'start', icons: true }),
  v('Beaucoup d’éléments — la barre défile', { count: 12, maxSize: 360, icons: true }),
  v('Vertical · beaucoup d’éléments', { count: 12, maxSize: 280, orientation: 'vertical', icons: true }),
  v('Pastille de mise à jour', { withBadge: true, icons: true }),

  // — Animation
  v('Ralenti ×0,5', { effects: { speed: 0.5 }, icons: true }),
  v('Étirement maximal', { effects: { stretch: 1 }, icons: true }),
  v('Sans étirement', { effects: { stretch: 0 }, icons: true }),
  v('Sans animation', { motion: false, icons: true }),

  // — Sticky : la barre reste collée pendant le défilement (défilez dans le cadre)
  v('Sticky — page qui défile', { demo: 'page', icons: true }),
  v('Sticky — vertical', { demo: 'page', orientation: 'vertical', icons: true }),
  v('Sticky — décalage 24 px', { demo: 'page', stickyOffset: 24, preset: 'frost' }),
  v('Sans sticky', { demo: 'page', sticky: false }),
];

const propsDoc: UiKitPropDoc[] = [
  // Contenu et contrôle
  {
    name: 'items',
    type: '{ id, label, href, icon?, badge? }[]',
    description:
      'Éléments de la barre. De vrais liens ; `badge` ajoute une pastille et enrichit le nom accessible ; `icon` est un nœud (ex. une icône lucide-react).',
    defaultValue: 'requis',
  },
  {
    name: 'activeId',
    type: 'string',
    description: 'Élément courant (mode contrôlé). `useSectionSpy` le déduit du scroll.',
    defaultValue: '—',
  },
  {
    name: 'defaultActiveId',
    type: 'string',
    description:
      'Élément courant au départ (mode non contrôlé). Sans activeId ni defaultActiveId, la ligne reste plate.',
    defaultValue: '—',
  },
  {
    name: 'onActiveChange',
    type: '(id) => void',
    description: 'Appelé quand l’utilisateur choisit un élément (clic simple).',
    defaultValue: '—',
  },
  {
    name: 'onNavigate',
    type: '(item, event) => void',
    description:
      'Pour les routeurs clients et le scroll programmatique : appelez event.preventDefault() pour reprendre la main. Non appelé pour les clics modifiés (Ctrl, ⌘, Maj, Alt, bouton ≠ gauche, target _blank).',
    defaultValue: '—',
  },
  { name: 'label', type: 'string', description: 'Nom accessible du repère de navigation.', defaultValue: '"Sections"' },

  // Orientation et dôme
  {
    name: 'orientation',
    type: '"horizontal" | "vertical"',
    description:
      'Même design dans les deux modes : la ligne est générée à plat puis transposée ; en vertical la barre devient une colonne et le dôme se bombe vers l’intérieur. Clavier : flèches Gauche/Droite en horizontal, Haut/Bas en vertical, Home/End.',
    defaultValue: '"horizontal"',
  },
  {
    name: 'contourSide',
    type: '"start" | "end"',
    description:
      'Bord porteur de la ligne : bas (horizontal) ou droite (vertical) par défaut ; `start` = haut ou gauche.',
    defaultValue: '"end"',
  },
  {
    name: 'contourHeight',
    type: 'number (0–1)',
    description: 'Hauteur du dôme. 1 enveloppe tout le libellé.',
    defaultValue: '1',
  },
  {
    name: 'effectIntensity',
    type: 'number (0–1)',
    description: 'Alias de `contourHeight`, conservé pour les versions précédentes.',
    defaultValue: '—',
  },
  {
    name: 'dome',
    type: '{ shoulder, crown, reach }',
    description:
      'Forme du dôme (px) : largeur de l’épaulement (16), rayon de la couronne (36 ; dôme plein si l’élément est plus court), marge autour du contenu (8).',
    defaultValue: '{ 16, 36, 8 }',
  },
  {
    name: 'line',
    type: '{ width, glow, area }',
    description: 'Aspect du trait : épaisseur (1,5 px), halo lumineux (true), remplissage dégradé sous le dôme (true).',
    defaultValue: '{ 1.5, true, true }',
  },

  // Verre
  {
    name: 'preset',
    type: '"clear" | "frost" | "crystal" | "smoke" | "aurora" | "sunset" | "mint"',
    description: 'Identité du verre prête à l’emploi. `clear` reproduit le rendu d’origine.',
    defaultValue: '"clear"',
  },
  {
    name: 'glass',
    type: '{ blur, opacity, saturation, tint, edge, distortion }',
    description:
      'Surcharge fine du verre, par-dessus `preset` : flou 0–40 px (8), remplissage 0–0,95 (0,58), saturation 0,5–2 (1,5), teinte CSS (couleur de carte du thème), liseré 0–1 (1), réfraction du bord 0–60 px (16, Chromium uniquement ; ailleurs : dépoli).',
    defaultValue: 'preset',
  },
  {
    name: 'theme',
    type: '"light" | "dark"',
    description: 'Force un schéma. Sans elle, suit le thème hôte (--card, --card-foreground, --primary).',
    defaultValue: 'thème hôte',
  },
  {
    name: 'accent',
    type: 'string',
    description: 'Couleur de la ligne, de la pastille de badge et du halo (CSS).',
    defaultValue: 'var(--primary)',
  },

  // Mise en page
  {
    name: 'size',
    type: '"sm" | "md" | "lg"',
    description:
      'Épaisseur de la barre : sm 40/56/44 px, md 48/64/52, lg 56/72/60 (sans icônes / avec icônes / icônes seules).',
    defaultValue: '"md"',
  },
  {
    name: 'thickness',
    type: 'number',
    description:
      'Épaisseur en px (prioritaire sur size). En vertical, la barre s’élargit si un libellé est plus large.',
    defaultValue: '—',
  },
  {
    name: 'radius',
    type: 'number | string',
    description: 'Rayon de la barre (px ou longueur CSS).',
    defaultValue: 'pilule complète',
  },
  {
    name: 'fill',
    type: 'boolean',
    description: 'Occupe tout l’axe disponible et répartit les éléments.',
    defaultValue: 'false',
  },
  {
    name: 'align',
    type: '"start" | "center" | "end"',
    description: 'Placement de la barre dans son conteneur.',
    defaultValue: 'centre (horizontal), début (vertical)',
  },
  {
    name: 'maxSize',
    type: 'number | string',
    description: 'Taille maximale de la barre sur son axe ; au-delà elle défile et garde l’élément courant visible.',
    defaultValue: '100 %',
  },
  {
    name: 'itemMin',
    type: 'number',
    description: 'Taille minimale de chaque élément sur l’axe (px).',
    defaultValue: '44 (74 avec icônes en horizontal, 64 en vertical)',
  },
  {
    name: 'labels',
    type: '"show" | "hidden"',
    description: '`hidden` masque les libellés visuellement (icônes seules) en les gardant pour les lecteurs d’écran.',
    defaultValue: '"show"',
  },

  // Animation
  {
    name: 'motion',
    type: 'boolean',
    description: '`false` coupe l’animation de déplacement. Les utilisateurs « mouvement réduit » ne l’ont jamais.',
    defaultValue: 'true',
  },
  {
    name: 'effects',
    type: '{ speed, stretch }',
    description: 'Vitesse du déplacement ×0,5 à ×2 (1) ; retard du bord de queue sur le bord de tête, 0 à 1 (0,5).',
    defaultValue: '{ 1, 0.5 }',
  },

  // Sticky
  {
    name: 'sticky',
    type: 'boolean',
    description:
      'Barre collée : elle ne défile pas tant que le contenu de la section courante n’est pas terminé, dans les deux orientations. Aucun ancêtre ne doit avoir overflow hidden/auto entre la barre et le conteneur de scroll.',
    defaultValue: 'true',
  },
  {
    name: 'stickyOffset',
    type: 'number | string',
    description: 'Distance au bord haut du conteneur de scroll quand la barre est collée (ex. sous une topbar).',
    defaultValue: '0',
  },

  // Slots
  {
    name: 'className / classNames / style',
    type: 'string / { root, bar, surface, scroll, link, label, icon, badge } / CSSProperties',
    description: 'Classes de chaque zone. Tout le CSS est en :where() : vos utilitaires Tailwind l’emportent toujours.',
    defaultValue: '—',
  },

  // Hook et alias
  {
    name: 'useSectionSpy(ids, { root?, offset? })',
    type: 'hook',
    description:
      'Renvoie [activeId, goTo(id)] : déduit la section en vue du scroll (fenêtre ou conteneur `root`, décalage `offset` px) ; `goTo` défile jusque-là et garde la sélection jusqu’à l’arrivée, le dôme voyage une seule fois.',
    defaultValue: '—',
  },
  {
    name: 'LiquidGlassContourNavigation',
    type: 'alias',
    description: 'Nom d’origine du composant : même composant, pour migrer sans changer d’import.',
    defaultValue: '—',
  },

  // Démo
  {
    name: 'demo',
    type: '"bar" | "page"',
    description:
      '[Démo] `bar` : la barre seule ; `page` : conteneur qui défile avec useSectionSpy (prouve le sticky et le suivi de section).',
    defaultValue: '"bar"',
  },
  {
    name: 'backdrop',
    type: '"none" | "aurora" | "sunset" | "lagoon" | "night"',
    description: '[Démo] Fond coloré derrière la barre (le verre en a besoin).',
    defaultValue: '"aurora"',
  },
  {
    name: 'icons / withBadge / count',
    type: 'boolean / boolean / number',
    description: '[Démo] Affiche des icônes ; ajoute une pastille de mise à jour ; nombre d’éléments (1 à 12).',
    defaultValue: 'false / false / 5',
  },
];

const entry: UiKitComponentEntry = {
  group: 'ui',
  name: 'tabs-contour-dome',
  description:
    'Tabs « Contour Dome » : une barre de sections en verre dont la ligne s’élève en dôme autour de l’élément courant. Le dôme est mesuré sur l’élément et s’étire vers sa destination. Horizontale ou verticale, toujours collée (sticky), 7 identités de verre, entièrement configurable.',
  component: TabsContourDomeShowcase as unknown as React.ComponentType<Record<string, unknown>>,
  defaultProps: {},
  variants,
  usage: `import { TabsContourDome, useSectionSpy } from '@egen-civitas/ui-kit/components/ui/tabs-contour-dome';

const SECTIONS = [
  { id: 'overview', label: 'Aperçu', href: '#overview', icon: <HomeIcon /> },
  { id: 'usage', label: 'Usage', href: '#usage', icon: <BookIcon /> },
  { id: 'api', label: 'API', href: '#api', icon: <CodeIcon />, badge: 'mis à jour cette semaine' },
];

// Suivi du scroll : la barre reste collée, le dôme suit la section en vue
function DocPage() {
  const [active, goTo] = useSectionSpy(SECTIONS.map((s) => s.id));
  return (
    <>
      <TabsContourDome
        items={SECTIONS}
        activeId={active}
        stickyOffset={16}
        onNavigate={(item, event) => {
          event.preventDefault();
          goTo(item.id);
        }}
      />
      {/* <section id="overview">…</section> */}
    </>
  );
}

// Colonne latérale, ligne à gauche, verre fumé
<TabsContourDome items={SECTIONS} orientation="vertical" contourSide="start" preset="smoke" defaultActiveId="usage" />

// Réglages fins
<TabsContourDome
  items={SECTIONS}
  defaultActiveId="overview"
  glass={{ blur: 4, opacity: 0.25, distortion: 40, tint: '#ffffff' }}
  accent="#ef4444"
  dome={{ shoulder: 24, crown: 48 }}
  line={{ width: 2, glow: false }}
  effects={{ speed: 0.8, stretch: 1 }}
  size="lg"
/>

// Le verre se lit sur un fond : posez la barre sur une image ou un dégradé.`,
  propsDoc,
};

export default entry;
