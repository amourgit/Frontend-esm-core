import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useNavigate, useLocation } from 'react-router-dom';
import {
  Users,
  Search,
  X,
  MapPin,
  Briefcase,
  Sparkles,
  RotateCcw,
  Printer,
  FileSpreadsheet,
  Network,
  Globe,
  LayoutGrid,
  List,
  Rows3,
  FilterX,
  Info,
  RefreshCw,
  SlidersHorizontal,
  ArrowRight,
  Tag as TagIcon,
  Award,
  Phone,
  Mail,
  QrCode,
  UserCheck,
  ExternalLink,
  UserPlus,
  CaseSensitive,
} from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import {
  ClickExpandGallery,
  type ClickExpandItem,
  type ClickExpandTone,
} from '../components/ui/click-expand-gallery.component';
import { type DirectoryDimension, type DirectoryEmployee, getEmployeeUuid } from '../data/directory-data';
import { EmployeeCard } from '../directory/employee-card.component';
import { EmployeeListView } from '../directory/employee-list-view.component';
import { EmployeeDetailModal } from '../directory/employee-detail-modal.component';
import {
  FilterBar,
  playXboxSound,
  useFilterSchema,
  createFilterPredicate,
  type Filter,
  type FilterSchema,
} from '@egen/ui-kit/internal';
import { ChapterScrubber, type Chapter } from '@egen/ui-kit/components/navigation/chapter-scrubber';

interface PersonnelDirectoryProps {
  onShowNotification?: (msg: string, type?: 'success' | 'info' | 'warning' | 'error') => void;
  /**
   * Source de données optionnelle. Par défaut : DIRECTORY_EMPLOYEES.
   * Passez ici vos données chargées depuis l'API pour un annuaire dynamique.
   */
  employees: DirectoryEmployee[];
  /** Dimensions occupées, utilisées comme filtres rapides. */
  dimensions: DirectoryDimension[];
  /**
   * Appelée par le bouton « Actualiser ». Rechargez vos données ici
   * (le composant attend la fin de la promesse avant de confirmer).
   */
  onRefresh?: () => void | Promise<void>;
}

type Lang = 'fr' | 'en';

// ─────────────────────────────────────────────────────────────
// Traductions (FR / EN)
// ─────────────────────────────────────────────────────────────

interface Dict {
  addPerson: string;
  stOffline: string;
  locale: string;
  langName: string;

  tabDirectory: string;
  tabOrg: string;
  tabAbout: string;

  title: string;
  searchPlaceholder: string;
  searchAria: string;
  clearSearch: string;
  refresh: string;
  language: string;
  print: string;
  exportCsv: string;
  resetFilters: string;
  viewGrid: string;
  viewList: string;
  viewExpand: string;
  filtersBtn: string;

  filterAdd: string;
  filterEmpty: string;
  filterClear: string;
  filterAria: string;

  dimensionsLabel: string;
  allDimensions: string;

  emptyTitle: string;
  emptyText: string;
  emptyReset: string;

  alphabetAria: string;
  letterAll: string;
  letterAllTitle: string;
  letterTitle: (letter: string) => string;

  notifFiltersReset: string;
  notifRefreshDone: (count: number) => string;
  notifRefreshError: string;
  notifLangChanged: (name: string) => string;
  notifExportDone: (count: number) => string;
  notifNothingToExport: string;
  notifNothingToPrint: string;

  fInitial: string;
  fDimension: string;
  fRole: string;
  fStatus: string;
  fBadge: string;
  fSkills: string;
  stAvailable: string;
  stBusy: string;
  stMeeting: string;
  stAway: string;
  bAdmin: string;
  bHr: string;

  colName: string;
  colRole: string;
  colDimension: string;
  colExt: string;
  colPhone: string;
  colEmail: string;
  colStatus: string;

  orgTitle: string;
  orgSubtitle: string;
  orgTop: string;
  orgDG: string;
  orgDGSub: string;
  orgMembers: (count: number) => string;
  orgViewAll: (count: number) => string;

  aboutTitle: string;
  aboutP1: string;
  aboutSyncTitle: string;
  aboutSyncText: string;
  aboutP3: string;

  printTitle: string;
  printGenerated: (date: string) => string;
  printCount: (count: number) => string;
  printCriteria: string;
  printCritDimension: (name: string) => string;
  printCritLetter: (letter: string) => string;
  printCritSearch: (query: string) => string;
  printCritAdvanced: (count: number) => string;
}

const FR: Dict = {
  addPerson: 'Nouvelle personne',
  stOffline: 'Sans emploi actif',
  locale: 'fr-FR',
  langName: 'Français',

  tabDirectory: 'Annuaire des Collaborateurs',
  tabOrg: 'Organigramme institutionnel',
  tabAbout: 'À propos',

  title: 'Annuaire Collaborateurs',
  searchPlaceholder: 'Rechercher un collaborateur, un poste, une dimension, une compétence...',
  searchAria: 'Rechercher dans le personnel',
  clearSearch: 'Effacer la recherche',
  refresh: 'Actualiser la liste',
  language: 'Langue du portail',
  print: 'Imprimer la liste',
  exportCsv: 'Exporter au format Excel / CSV',
  resetFilters: 'Effacer tous les filtres',
  viewGrid: 'Affichage en Grille de cartes',
  viewList: 'Affichage en Liste',
  viewExpand: 'Affichage Dépliable (Galerie)',
  filtersBtn: 'Filtres',

  filterAdd: 'Filtrer',
  filterEmpty: 'Ajouter un filtre (Dimension, Poste, Statut...)',
  filterClear: 'Effacer les filtres',
  filterAria: 'Filtrer les collaborateurs du personnel',

  dimensionsLabel: 'Dimensions :',
  allDimensions: 'Toutes les dimensions',

  emptyTitle: 'Aucun collaborateur ne correspond à ces critères',
  emptyText:
    "Vérifiez l'orthographe du nom, la lettre sélectionnée ou retirez certains filtres pour élargir la recherche.",
  emptyReset: 'Réinitialiser les filtres',

  alphabetAria: 'Filtre alphabétique vertical',
  letterAll: 'Tous',
  letterAllTitle: 'Afficher toutes les initiales',
  letterTitle: (l) => `Filtrer par l'initiale ${l}`,

  notifFiltersReset: 'Tous les filtres ont été réinitialisés',
  notifRefreshDone: (n) => `Liste actualisée : ${n} collaborateur${n > 1 ? 's' : ''}`,
  notifRefreshError: "Échec de l'actualisation du personnel",
  notifLangChanged: (name) => `Langue active : ${name}`,
  notifExportDone: (n) => `Export de ${n} fiche${n > 1 ? 's' : ''} collaborateur${n > 1 ? 's' : ''} généré`,
  notifNothingToExport: 'Aucun collaborateur à exporter avec les filtres actuels',
  notifNothingToPrint: 'Aucun collaborateur à imprimer avec les filtres actuels',

  fInitial: 'Initiale',
  fDimension: 'Dimension',
  fRole: 'Poste / Titre',
  fStatus: 'Statut de présence',
  fBadge: 'Distinction / Rôle',
  fSkills: 'Compétence',
  stAvailable: 'En ligne (Disponible)',
  stBusy: 'Occupé',
  stMeeting: 'En réunion',
  stAway: 'En déplacement',
  bAdmin: 'Administrateur',
  bHr: 'Ressources Humaines',

  colName: 'Nom Complet',
  colRole: 'Rôle / Poste',
  colDimension: 'Dimension',
  colExt: 'Poste Fixe',
  colPhone: 'Téléphone',
  colEmail: 'Email',
  colStatus: 'Statut',

  orgTitle: "Organigramme Institutionnel de l'Entreprise",
  orgSubtitle: 'Structure des délégations régionales et affectations directes par Dimensions.',
  orgTop: 'Sommet Hiérarchique',
  orgDG: 'Direction Générale',
  orgDGSub: 'Gouvernance Stratégique & Arbitrages',
  orgMembers: (n) => `${n} collaborateur${n > 1 ? 's' : ''} affecté${n > 1 ? 's' : ''}`,
  orgViewAll: (n) => `Voir les ${n} collaborateurs`,

  aboutTitle: "À propos de l'Annuaire du Personnel",
  aboutP1:
    "L'Annuaire du Personnel rassemble l'ensemble des agents, directeurs, ingénieurs et collaborateurs répartis sur toutes nos dimensions organisationnelles.",
  aboutSyncTitle: 'Synchronisation des coordonnées',
  aboutSyncText:
    "Les numéros de postes internes fixes, coordonnées directes, emails et affectations de dimensions sont automatiquement synchronisées avec le référentiel d'entreprise.",
  aboutP3:
    "Vous pouvez exporter n'importe quelle fiche contact sous format standard vCard (.vcf) compatible avec vos clients de messagerie et smartphones en scannant le QR code dédié.",

  printTitle: 'Annuaire du Personnel',
  printGenerated: (date) => `Généré le ${date}`,
  printCount: (n) => `${n} collaborateur${n > 1 ? 's' : ''}`,
  printCriteria: 'Critères',
  printCritDimension: (name) => `Dimension : ${name}`,
  printCritLetter: (l) => `Initiale : ${l}`,
  printCritSearch: (q) => `Recherche : « ${q} »`,
  printCritAdvanced: (n) => `${n} filtre${n > 1 ? 's' : ''} avancé${n > 1 ? 's' : ''}`,
};

const EN: Dict = {
  addPerson: 'New person',
  stOffline: 'No active employment',
  locale: 'en-GB',
  langName: 'English',

  tabDirectory: 'Staff Directory',
  tabOrg: 'Organization Chart',
  tabAbout: 'About',

  title: 'Staff Directory',
  searchPlaceholder: 'Search for a colleague, a job title, a dimension, a skill...',
  searchAria: 'Search the directory',
  clearSearch: 'Clear search',
  refresh: 'Refresh list',
  language: 'Portal language',
  print: 'Print the directory',
  exportCsv: 'Export as Excel / CSV',
  resetFilters: 'Clear all filters',
  viewGrid: 'Card grid view',
  viewList: 'List view',
  viewExpand: 'Expandable Gallery view',
  filtersBtn: 'Filters',

  filterAdd: 'Filter',
  filterEmpty: 'Add a filter (Dimension, Role, Status...)',
  filterClear: 'Clear filters',
  filterAria: 'Filter the directory members',

  dimensionsLabel: 'Dimensions:',
  allDimensions: 'All dimensions',

  emptyTitle: 'No colleague matches these criteria',
  emptyText: 'Check the spelling of the name, the selected letter, or remove some filters to widen the search.',
  emptyReset: 'Reset filters',

  alphabetAria: 'Vertical alphabetical filter',
  letterAll: 'All',
  letterAllTitle: 'Show all initials',
  letterTitle: (l) => `Filter by initial ${l}`,

  notifFiltersReset: 'All filters have been reset',
  notifRefreshDone: (n) => `List refreshed: ${n} colleague${n > 1 ? 's' : ''}`,
  notifRefreshError: 'Failed to refresh the directory',
  notifLangChanged: (name) => `Active language: ${name}`,
  notifExportDone: (n) => `Export of ${n} colleague record${n > 1 ? 's' : ''} generated`,
  notifNothingToExport: 'No colleague to export with the current filters',
  notifNothingToPrint: 'No colleague to print with the current filters',

  fInitial: 'Initial',
  fDimension: 'Dimension',
  fRole: 'Job title',
  fStatus: 'Presence status',
  fBadge: 'Distinction / Role',
  fSkills: 'Skill',
  stAvailable: 'Online (Available)',
  stBusy: 'Busy',
  stMeeting: 'In a meeting',
  stAway: 'Away / travelling',
  bAdmin: 'Administrator',
  bHr: 'Human Resources',

  colName: 'Full name',
  colRole: 'Role / Job title',
  colDimension: 'Dimension',
  colExt: 'Desk extension',
  colPhone: 'Phone',
  colEmail: 'Email',
  colStatus: 'Status',

  orgTitle: 'Institutional Organization Chart',
  orgSubtitle: 'Structure of regional delegations and direct assignments by Dimension.',
  orgTop: 'Top of the hierarchy',
  orgDG: 'General Management',
  orgDGSub: 'Strategic governance & arbitration',
  orgMembers: (n) => `${n} colleague${n > 1 ? 's' : ''} assigned`,
  orgViewAll: (n) => `View all ${n} colleagues`,

  aboutTitle: 'About the Staff Directory',
  aboutP1:
    'The Staff Directory brings together all agents, directors, engineers and colleagues across every organizational dimension.',
  aboutSyncTitle: 'Contact details synchronization',
  aboutSyncText:
    'Internal desk extensions, direct contact details, emails and dimension assignments are automatically synchronized with the company repository.',
  aboutP3:
    'You can export any contact card in the standard vCard (.vcf) format, compatible with your email clients and smartphones, by scanning the dedicated QR code.',

  printTitle: 'Staff Directory',
  printGenerated: (date) => `Generated on ${date}`,
  printCount: (n) => `${n} colleague${n > 1 ? 's' : ''}`,
  printCriteria: 'Criteria',
  printCritDimension: (name) => `Dimension: ${name}`,
  printCritLetter: (l) => `Initial: ${l}`,
  printCritSearch: (q) => `Search: "${q}"`,
  printCritAdvanced: (n) => `${n} advanced filter${n > 1 ? 's' : ''}`,
};

const I18N: Record<Lang, Dict> = { fr: FR, en: EN };

// ─────────────────────────────────────────────────────────────
// Helpers
// ─────────────────────────────────────────────────────────────

/** Minuscules + suppression des accents (é → e) pour une recherche tolérante. */
const normalizeText = (value: string): string =>
  value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();

/** Initiale normalisée en majuscule (É → E). */
const initialOf = (value: string): string => normalizeText(value).charAt(0).toUpperCase();

/** Partie « nom de la dimension » avant le séparateur « • ». */

/**
 * Appartenance d'un collaborateur à une dimension.
 * Correspondance exacte prioritaire, sinon correspondance sur la partie avant « • ».
 */
const employeeInDimension = (emp: DirectoryEmployee, dimension: DirectoryDimension): boolean => {
  if (emp.dimension === dimension.name) return true;
  return false;
};

/** Échappement d'une cellule CSV. */
const csvCell = (value: unknown): string => `"${String(value ?? '').replace(/"/g, '""')}"`;

/** Schéma de filtres du FilterBar, traduit selon la langue active. */
const buildFilterSchema = (
  t: Dict,
  dimensions: DirectoryDimension[],
  initialOptions: { value: string; label: string }[],
): FilterSchema => ({
  fields: [
    {
      id: 'initial',
      label: t.fInitial,
      type: 'select',
      icon: <CaseSensitive className="w-3.5 h-3.5" />,
      options: initialOptions,
    },
    {
      id: 'dimension',
      label: t.fDimension,
      type: 'select',
      icon: <MapPin className="w-3.5 h-3.5" />,
      options: dimensions.map((s) => ({
        value: s.name,
        label: s.name,
      })),
    },
    {
      id: 'role',
      label: t.fRole,
      type: 'text',
      icon: <Briefcase className="w-3.5 h-3.5" />,
    },
    {
      id: 'status',
      label: t.fStatus,
      type: 'select',
      icon: <Sparkles className="w-3.5 h-3.5" />,
      options: [
        { value: 'available', label: t.stAvailable },
        { value: 'offline', label: t.stOffline },
        { value: 'away', label: t.stAway },
      ],
    },
    {
      id: 'skills',
      label: t.fSkills,
      type: 'text',
      icon: <TagIcon className="w-3.5 h-3.5" />,
    },
  ],
});

function getDirectoryEmployeeFieldValue(employee: DirectoryEmployee, fieldId: string): unknown {
  switch (fieldId) {
    case 'initial':
      return [initialOf(employee.lastName), initialOf(employee.firstName)];
    case 'dimension':
      return employee.dimension;
    case 'role':
      return employee.role;
    case 'status':
      return employee.status;
    case 'badge':
      return employee.badge ?? '';
    case 'skills':
      return employee.skills ?? [];
    default:
      return undefined;
  }
}

// ─────────────────────────────────────────────────────────────
// Hauteur explicite pour les zones scrollables
//
// Le scroll interne exige une hauteur bornée sur toute la chaîne des parents
// (TabbedViewLayout → TabsContent → ...). Si un maillon n'a pas de hauteur
// définie, la zone s'agrandit avec son contenu, ne déborde jamais, et le
// parent qui rogne (overflow-hidden) coupe la liste sans permettre de scroller.
//
// Ce hook mesure l'espace réellement visible sous l'élément (en tenant compte
// de tous les ancêtres qui rognent) et lui applique une hauteur en pixels.
// Il se recalcule au redimensionnement de la fenêtre et quand on l'appelle.
// ─────────────────────────────────────────────────────────────

function useFillHeight<T extends HTMLElement>() {
  const nodeRef = useRef<T | null>(null);
  const rafRef = useRef<number>(0);

  const measure = useCallback(() => {
    const node = nodeRef.current;
    if (!node || !node.isConnected) return;

    // 1) Hauteur volontairement exagérée : les ancêtres qui rognent vraiment
    //    le contenu deviennent détectables (scrollHeight > clientHeight).
    node.style.flex = '0 0 auto';
    node.style.height = `${window.innerHeight * 2}px`;

    // 2) Limite basse visible = la plus proche entre le bas du viewport
    //    et le bas de chaque ancêtre qui rogne (padding et bordure déduits).
    let limit = window.innerHeight;
    let parent = node.parentElement;
    while (parent && parent !== document.documentElement) {
      const cs = window.getComputedStyle(parent);
      if (cs.overflowY !== 'visible' && parent.scrollHeight > parent.clientHeight + 1) {
        const bottom =
          parent.getBoundingClientRect().bottom -
          (parseFloat(cs.borderBottomWidth) || 0) -
          (parseFloat(cs.paddingBottom) || 0);
        limit = Math.min(limit, bottom);
      }
      parent = parent.parentElement;
    }

    // 3) Hauteur finale = espace restant entre le haut de l'élément et cette limite.
    const top = node.getBoundingClientRect().top;
    node.style.height = `${Math.max(120, Math.floor(limit - top))}px`;
  }, []);

  const schedule = useCallback(() => {
    window.cancelAnimationFrame(rafRef.current);
    rafRef.current = window.requestAnimationFrame(measure);
  }, [measure]);

  // Ref à placer sur l'élément : mesure au montage puis après les animations d'entrée
  const ref = useCallback(
    (node: T | null) => {
      nodeRef.current = node;
      if (!node) return;
      schedule();
      window.setTimeout(measure, 150);
      window.setTimeout(measure, 500);
    },
    [measure, schedule],
  );

  useEffect(() => {
    window.addEventListener('resize', schedule);
    window.addEventListener('orientationchange', schedule);
    const viewport = window.visualViewport;
    viewport?.addEventListener('resize', schedule);
    return () => {
      window.removeEventListener('resize', schedule);
      window.removeEventListener('orientationchange', schedule);
      viewport?.removeEventListener('resize', schedule);
      window.cancelAnimationFrame(rafRef.current);
    };
  }, [schedule]);

  return { ref, remeasure: schedule };
}

// ─────────────────────────────────────────────────────────────
// Pilule de dimension (indicateur actif animé)
// ─────────────────────────────────────────────────────────────

interface DimensionPillProps {
  key?: React.Key;
  active: boolean;
  onClick: () => void;
  reduceMotion: boolean;
  children: React.ReactNode;
}

function DimensionPill({ active, onClick, reduceMotion, children }: DimensionPillProps) {
  return (
    <motion.button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      whileTap={reduceMotion ? undefined : { scale: 0.95 }}
      className={`relative shrink-0 whitespace-nowrap rounded-full border px-3 py-1 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50 ${
        active
          ? 'border-transparent font-bold text-primary-foreground'
          : 'border-border bg-muted text-foreground hover:bg-accent'
      }`}
    >
      {active && (
        <motion.span
          layoutId="directory-dimension-pill"
          className="absolute inset-0 rounded-full bg-primary shadow-md shadow-primary/20"
          transition={reduceMotion ? { duration: 0 } : { type: 'spring', stiffness: 460, damping: 34 }}
        />
      )}
      <span className="relative z-10 flex items-center gap-1.5">{children}</span>
    </motion.button>
  );
}

// ─────────────────────────────────────────────────────────────
// Feuille d'impression (rendue dans <body> via un portail)
// Nécessaire car la page utilise des scrolls internes : window.print() seul
// n'imprimerait que la partie visible à l'écran.
// ─────────────────────────────────────────────────────────────

const PRINT_CSS = `
  @page { size: A4 landscape; margin: 12mm; } #annuaire-print-root { display: none; } @media print { html, body { height: auto !important; overflow: visible !important; background: #fff !important; } body > *:not(#annuaire-print-root) { display: none !important; } #annuaire-print-root { display: block !important; color: #111; background: #fff; font-family: system-ui, -apple-system, 'Segoe UI', sans-serif; font-size: 11px; } #annuaire-print-root h1 { font-size: 18px; margin: 0 0 4px; } #annuaire-print-root p { margin: 0 0 4px; color: #444; } #annuaire-print-root table { width: 100%; border-collapse: collapse; margin-top: 10px; } #annuaire-print-root thead { display: table-header-group; } #annuaire-print-root tr { break-inside: avoid; page-break-inside: avoid; } #annuaire-print-root th, #annuaire-print-root td { border-bottom: 1px solid #ccc; padding: 4px 6px; text-align: left; vertical-align: top; } #annuaire-print-root th { border-bottom: 2px solid #111; font-weight: 700; } }
`;

interface PrintSheetProps {
  employees: DirectoryEmployee[];
  criteria: string[];
  t: Dict;
}

function PrintSheet({ employees, criteria, t }: PrintSheetProps) {
  const date = new Date().toLocaleDateString(t.locale, { day: '2-digit', month: 'long', year: 'numeric' });

  return createPortal(
    <div id="annuaire-print-root">
      <style>{PRINT_CSS}</style>
      <h1>{t.printTitle}</h1>
      <p>
        {t.printGenerated(date)} — {t.printCount(employees.length)}
      </p>
      {criteria.length > 0 && (
        <p>
          {t.printCriteria} : {criteria.join(' · ')}
        </p>
      )}
      <table>
        <thead>
          <tr>
            <th>{t.colName}</th>
            <th>{t.colRole}</th>
            <th>{t.colDimension}</th>
            <th>{t.colExt}</th>
            <th>{t.colPhone}</th>
            <th>{t.colEmail}</th>
            <th>{t.colStatus}</th>
          </tr>
        </thead>
        <tbody>
          {employees.map((e) => (
            <tr key={e.id}>
              <td>{e.fullName}</td>
              <td>{e.role}</td>
              <td>{e.dimension}</td>
              <td>{e.extension}</td>
              <td>{e.phone}</td>
              <td>{e.email}</td>
              <td>{e.statusLabel}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>,
    document.body,
  );
}

// ─────────────────────────────────────────────────────────────
// Page
// ─────────────────────────────────────────────────────────────

export function PersonnelDirectory({ onShowNotification, employees, dimensions, onRefresh }: PersonnelDirectoryProps) {
  const reduceMotion = useReducedMotion() ?? false;

  const { i18n } = useTranslation();
  const lang: Lang = i18n.language?.startsWith('en') ? 'en' : 'fr';
  const t = I18N[lang];

  const navigate = useNavigate();
  const location = useLocation();

  // Filtre rapide par Dimension
  const [selectedDimensionPill, setSelectedDimensionPill] = useState<string>('all');

  // Barre de recherche libre
  const [searchQuery, setSearchQuery] = useState<string>('');

  // Filtres issus du composant de référence FilterBar (schéma traduit).
  // Le filtre alphabétique (scrubber) est synchronisé via le champ 'initial'.
  const [filters, setFilters] = useState<Filter[]>([]);

  // Affichage de la FilterBar sur mobile (toujours visible à partir de md)
  const [showFilters, setShowFilters] = useState<boolean>(false);

  // Mode d'affichage : Grille de cartes, Liste, ou Dépliable (Galerie)
  const [viewMode, setViewMode] = useState<'grid' | 'list' | 'expand'>('grid');

  // Collaborateur sélectionné pour la modale
  const [selectedEmployee, setSelectedEmployee] = useState<DirectoryEmployee | null>(null);
  const [showQrModal, setShowQrModal] = useState<boolean>(false);

  // Actualisation
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);

  // Impression
  const [showPrintSheet, setShowPrintSheet] = useState<boolean>(false);
  const [printRequest, setPrintRequest] = useState<number>(0);

  // Conteneur scrollable indépendant de la grille / liste
  const scrollRef = useRef<HTMLDivElement>(null);

  // Hauteurs explicites des zones scrollables (voir useFillHeight)
  const dirFill = useFillHeight<HTMLDivElement>();
  const orgFill = useFillHeight<HTMLDivElement>();
  const aboutFill = useFillHeight<HTMLDivElement>();

  // Quand l'en-tête change de taille (filtres ajoutés, ligne qui passe à la ligne,
  // bouton Filtres mobile...), la zone scrollable est recalculée.
  const headerObserver = useRef<ResizeObserver | null>(null);
  const { remeasure: remeasureDirectory } = dirFill;
  const setHeaderRef = useCallback(
    (node: HTMLDivElement | null) => {
      headerObserver.current?.disconnect();
      headerObserver.current = null;
      if (node && typeof ResizeObserver !== 'undefined') {
        const observer = new ResizeObserver(() => remeasureDirectory());
        observer.observe(node);
        headerObserver.current = observer;
      }
    },
    [remeasureDirectory],
  );

  // Index de recherche (recalculé uniquement si les données changent)
  const index = useMemo(
    () =>
      employees.map((emp) => ({
        emp,
        haystack: normalizeText(
          [emp.fullName, emp.role, emp.dimension, emp.extension, emp.phone, emp.email, ...(emp.skills ?? [])]
            .filter(Boolean)
            .join(' '),
        ),
        initials: new Set([initialOf(emp.lastName), initialOf(emp.firstName)]),
      })),
    [employees],
  );

  // Effectif par initiale (noms + prénoms), partagé entre le scrubber
  // alphabétique et le champ « initial » du FilterBar.
  const letterCounts = useMemo(() => {
    const counts = new Map<string, number>();
    for (const { initials } of index) {
      for (const letter of initials) counts.set(letter, (counts.get(letter) ?? 0) + 1);
    }
    return counts;
  }, [index]);

  const presentLetters = useMemo(
    () => 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('').filter((letter) => (letterCounts.get(letter) ?? 0) > 0),
    [letterCounts],
  );

  // Options du champ « initial » du schéma FilterBar (même source que le scrubber).
  const initialFilterOptions = useMemo(
    () => presentLetters.map((letter) => ({ value: letter, label: `${letter} · ${letterCounts.get(letter)}` })),
    [presentLetters, letterCounts],
  );

  const filterSchema = useMemo(
    () => buildFilterSchema(t, dimensions, initialFilterOptions),
    [t, dimensions, initialFilterOptions],
  );
  const { fields, onChange: onFiltersChange } = useFilterSchema(filterSchema, filters, setFilters);

  // Initiale active : dérivée du filtre « initial » du FilterBar, donc le
  // scrubber alphabétique et les filtres avancés restent synchronisés dans
  // les deux sens (chip « Initiale » ↔ tick de la lettre).
  const letterFilter = filters.find((f) => f.field === 'initial' && f.operator === 'is');
  const selectedLetter = letterFilter?.values[0] ?? 'All';
  const applyLetter = (letter: string) => {
    const next = filters.filter((f) => f.field !== 'initial');
    if (letter !== 'All') {
      next.push({ id: `initial-${letter}`, field: 'initial', operator: 'is', values: [letter] });
    }
    onFiltersChange(next);
  };

  // Chapitres du filtre alphabétique : « Tous » + une lettre par initiale
  // realmente présente dans l'annuaire (effectif affiché en meta).
  const letterChapters = useMemo<Chapter[]>(
    () => [
      { id: 'All', title: t.letterAll, meta: String(index.length) },
      ...presentLetters.map((letter) => ({
        id: letter,
        title: letter,
        meta: String(letterCounts.get(letter)),
        description: t.letterTitle(letter),
      })),
    ],
    [index.length, presentLetters, letterCounts, t],
  );

  const letterCurrentIndex = Math.max(
    0,
    letterChapters.findIndex((chapter) => chapter.id === selectedLetter),
  );

  // Nombre de collaborateurs par dimension
  const dimensionCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    dimensions.forEach((dimension) => {
      counts[dimension.id] = employees.filter((e) => employeeInDimension(e, dimension)).length;
    });
    return counts;
  }, [employees]);

  // Filtrage combiné : Recherche libre + Pilules Dimensions + Alphabétique + FilterBar
  const filteredEmployees = useMemo(() => {
    const matchesActiveFilters = createFilterPredicate(filters, filterSchema, getDirectoryEmployeeFieldValue);
    const tokens = normalizeText(searchQuery).split(/\s+/).filter(Boolean);
    const activeDimension =
      selectedDimensionPill === 'all' ? null : (dimensions.find((s) => s.id === selectedDimensionPill) ?? null);

    return index
      .filter(({ emp, haystack }) => {
        // 1. Filtre par Dimension via pilules rapides
        if (activeDimension && !employeeInDimension(emp, activeDimension)) return false;

        // 2. Recherche plein texte (tous les mots saisis doivent correspondre, accents ignorés)
        if (tokens.length > 0 && !tokens.every((tok) => haystack.includes(tok))) return false;

        // 3. Évaluation du composant de filtre de référence (FilterBar),
        //    qui inclut le filtre alphabétique « initial » synchronisé avec le scrubber
        return matchesActiveFilters(emp);
      })
      .map(({ emp }) => emp);
  }, [index, selectedDimensionPill, searchQuery, filters, filterSchema]);

  // Transformation des données pour le composant ClickExpandGallery
  const expandItems = useMemo<ClickExpandItem<DirectoryEmployee>[]>(() => {
    return filteredEmployees.map((emp) => {
      let tone: ClickExpandTone = 'neutral';
      if (emp.status === 'available') tone = 'success';
      else if (emp.status === 'busy') tone = 'danger';
      else if (emp.status === 'meeting') tone = 'warning';
      else if (emp.status === 'away') tone = 'info';

      const empUuid = emp.uuid || getEmployeeUuid(emp);

      return {
        id: emp.id,
        title: emp.fullName,
        subtitle: emp.role,
        image: emp.avatar,
        imageAlt: `Photo de ${emp.fullName}`,
        status: {
          label:
            emp.statusLabel ||
            (emp.status === 'available'
              ? t.stAvailable
              : emp.status === 'busy'
                ? t.stBusy
                : emp.status === 'meeting'
                  ? t.stMeeting
                  : emp.status === 'away'
                    ? t.stAway
                    : 'En ligne'),
          tone,
        },
        chips: [
          ...(emp.badge ? [{ label: emp.badge, tone: 'accent' as const, icon: <Award className="w-3 h-3" /> }] : []),
          ...(emp.department
            ? [{ label: emp.department, tone: 'neutral' as const, icon: <Briefcase className="w-3 h-3" /> }]
            : []),
          ...(emp.extension ? [{ label: `${t.colExt} : ${emp.extension}`, tone: 'neutral' as const }] : []),
        ],
        details: [
          { id: 'dimension', label: t.fDimension, value: emp.dimension, icon: <MapPin className="w-3.5 h-3.5" /> },
          {
            id: 'phone',
            label: t.colPhone,
            value: emp.phone,
            href: `tel:${emp.phone}`,
            icon: <Phone className="w-3.5 h-3.5" />,
          },
          {
            id: 'email',
            label: t.colEmail,
            value: emp.email,
            href: `mailto:${emp.email}`,
            icon: <Mail className="w-3.5 h-3.5" />,
          },
          { id: 'uuid', label: 'Matricule / UUID', value: `#${empUuid}`, icon: <UserCheck className="w-3.5 h-3.5" /> },
          ...(emp.manager
            ? [{ id: 'manager', label: 'Responsable', value: emp.manager, icon: <Users className="w-3.5 h-3.5" /> }]
            : []),
        ],
        tags: emp.skills,
        actions: [
          {
            id: 'open-profile',
            label: 'Fiche profil',
            variant: 'primary',
            icon: <ArrowRight className="w-3.5 h-3.5" />,
            onClick: (e) => {
              e.stopPropagation();
              playXboxSound('select');
              navigate(`/rh/personnes/${empUuid}/parcours`);
            },
          },
          {
            id: 'open-modal',
            label: 'Aperçu',
            variant: 'secondary',
            icon: <ExternalLink className="w-3.5 h-3.5" />,
            onClick: (e) => {
              e.stopPropagation();
              openEmployee(emp, false);
            },
          },
          {
            id: 'open-qr',
            label: 'QR vCard',
            variant: 'secondary',
            icon: <QrCode className="w-3.5 h-3.5" />,
            onClick: (e) => {
              e.stopPropagation();
              openEmployee(emp, true);
            },
          },
        ],
        data: emp,
      };
    });
  }, [filteredEmployees, t, navigate]);

  // Critères actifs (affichés en tête de la feuille d'impression)
  const printCriteria = useMemo(() => {
    const criteria: string[] = [];
    const dimension = dimensions.find((s) => s.id === selectedDimensionPill);
    if (dimension) criteria.push(t.printCritDimension(dimension.name));
    if (selectedLetter !== 'All') criteria.push(t.printCritLetter(selectedLetter));
    if (searchQuery.trim()) criteria.push(t.printCritSearch(searchQuery.trim()));
    if (filters.length > 0) criteria.push(t.printCritAdvanced(filters.length));
    return criteria;
  }, [selectedDimensionPill, selectedLetter, searchQuery, filters, t]);

  // Retour en haut de la liste dès que les critères changent
  useEffect(() => {
    scrollRef.current?.scrollTo({ top: 0, behavior: reduceMotion ? 'auto' : 'smooth' });
  }, [selectedDimensionPill, selectedLetter, searchQuery, filters, viewMode, reduceMotion]);

  // Lance l'impression une fois la feuille montée dans le DOM
  useEffect(() => {
    if (printRequest === 0) return;
    const id = window.requestAnimationFrame(() => window.print());
    return () => window.cancelAnimationFrame(id);
  }, [printRequest]);

  // Nettoie la feuille d'impression après l'impression / l'annulation
  useEffect(() => {
    const done = () => setShowPrintSheet(false);
    window.addEventListener('afterprint', done);
    return () => window.removeEventListener('afterprint', done);
  }, []);

  // Réinitialiser tous les filtres
  const handleResetFilters = () => {
    playXboxSound('back');
    setSelectedDimensionPill('all');
    setSearchQuery('');
    setFilters([]);
    onShowNotification?.(t.notifFiltersReset, 'info');
  };

  // Actualisation : appelle onRefresh si fourni, sinon rafraîchit l'affichage
  const handleRefresh = async () => {
    if (isRefreshing) return;
    playXboxSound('select');
    setIsRefreshing(true);
    try {
      if (onRefresh) {
        await onRefresh();
      } else {
        await new Promise((resolve) => window.setTimeout(resolve, 500));
        scrollRef.current?.scrollTo({ top: 0, behavior: reduceMotion ? 'auto' : 'smooth' });
      }
      onShowNotification?.(t.notifRefreshDone(employees.length), 'success');
    } catch {
      onShowNotification?.(t.notifRefreshError, 'error');
    } finally {
      setIsRefreshing(false);
    }
  };

  // Export CSV (séparateur « ; » pour une ouverture directe dans Excel en français)
  const handleExportCSV = () => {
    if (filteredEmployees.length === 0) {
      onShowNotification?.(t.notifNothingToExport, 'warning');
      return;
    }
    playXboxSound('achievement');
    const headers = [t.colName, t.colRole, t.colDimension, t.colExt, t.colPhone, t.colEmail, t.colStatus];
    const rows = filteredEmployees.map((e) => [
      e.fullName,
      e.role,
      e.dimension,
      e.extension,
      e.phone,
      e.email,
      e.statusLabel,
    ]);

    const csv = '\uFEFF' + [headers, ...rows].map((row) => row.map(csvCell).join(';')).join('\r\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `Personnel_${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);

    onShowNotification?.(t.notifExportDone(filteredEmployees.length), 'success');
  };

  // Impression de la liste filtrée complète (pas seulement la partie visible)
  const handlePrint = () => {
    if (filteredEmployees.length === 0) {
      onShowNotification?.(t.notifNothingToPrint, 'warning');
      return;
    }
    playXboxSound('select');
    setShowPrintSheet(true);
    setPrintRequest((n) => n + 1);
  };

  const openEmployee = (employee: DirectoryEmployee, withQr = false) => {
    setSelectedEmployee(employee);
    setShowQrModal(withQr);
  };

  // ── Animations (désactivées si l'utilisateur préfère réduire les mouvements) ──
  const viewAnim = reduceMotion
    ? {}
    : {
        initial: { opacity: 0, y: 8 },
        animate: { opacity: 1, y: 0 },
        exit: { opacity: 0 },
        transition: { duration: 0.18 },
      };

  const cardAnim = (i: number) =>
    reduceMotion
      ? {}
      : {
          initial: { opacity: 0, y: 14, scale: 0.98 },
          animate: {
            opacity: 1,
            y: 0,
            scale: 1,
            transition: { duration: 0.28, ease: 'easeOut' as const, delay: Math.min(i, 12) * 0.03 },
          },
          whileHover: { y: -3, transition: { duration: 0.15 } },
        };

  const toolBtn =
    'shrink-0 rounded-lg p-2 sm:p-1.5 transition-colors active:scale-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50';

  return (
    <div
      lang={lang}
      ref={(el) => el?.setAttribute('data-egen-fill', '')}
      className="w-full h-full min-h-full flex-1 flex flex-col bg-transparent relative overflow-hidden"
    >
      <div className="relative z-10 flex h-full min-h-0 flex-1 flex-col overflow-hidden px-3 py-2 text-foreground sm:px-6 lg:px-8">
        {/* ── PARTIE HAUTE FIXE (TITRE, RECHERCHE, FILTERBAR, PILULES DIMENSIONS) ── */}
        <motion.div
          initial={reduceMotion ? false : { opacity: 0, y: -8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.25 }}
          ref={setHeaderRef}
          className="relative z-20 shrink-0 flex flex-col gap-2 sm:gap-2.5 pb-2.5 border-b border-border select-none"
        >
          {/* Ligne 1 : Recherche (déplacée à la place du titre) avec largeur réduite + Outils d'action rapides */}
          <div className="w-full flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            {/* Côté Gauche : Champ de recherche compact + bouton Filtres (mobile) */}
            <div className="flex items-center gap-2 w-full sm:w-auto min-w-0">
              <div className="relative group w-full sm:w-64 md:w-80 lg:w-96 max-w-md shrink-0">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-muted-foreground group-focus-within:text-primary transition-colors">
                  <Search className="w-3.5 h-3.5" />
                </div>
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Escape' && searchQuery) setSearchQuery('');
                  }}
                  aria-label={t.searchAria}
                  placeholder={t.searchPlaceholder}
                  className="w-full pl-9 pr-9 py-1.5 sm:py-2 rounded-full bg-card hover:bg-card focus:bg-card border border-border focus:border-primary text-foreground placeholder-muted-foreground text-xs sm:text-sm shadow-md focus:outline-none focus:ring-2 focus:ring-primary/20 transition-all truncate"
                />
                <AnimatePresence>
                  {searchQuery && (
                    <motion.button
                      key="clear-search"
                      type="button"
                      initial={reduceMotion ? false : { opacity: 0, scale: 0.7 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.7 }}
                      transition={{ duration: 0.12 }}
                      onClick={() => {
                        playXboxSound('select');
                        setSearchQuery('');
                      }}
                      className="absolute inset-y-0 right-0 pr-3 flex items-center text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
                      title={t.clearSearch}
                      aria-label={t.clearSearch}
                    >
                      <X className="w-3.5 h-3.5" />
                    </motion.button>
                  )}
                </AnimatePresence>
              </div>

              {/* Bouton Filtres : uniquement sur petits écrans */}
              <button
                type="button"
                onClick={() => {
                  playXboxSound('select');
                  setShowFilters((v) => !v);
                }}
                aria-expanded={showFilters}
                aria-controls="directory-filterbar"
                className={`md:hidden shrink-0 flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50 ${
                  showFilters || filters.length > 0
                    ? 'border-primary/25 bg-primary/20 text-primary'
                    : 'border-border bg-card text-foreground'
                }`}
              >
                <SlidersHorizontal className="w-3.5 h-3.5" />
                <span>{t.filtersBtn}</span>
                {filters.length > 0 && (
                  <span className="min-w-[1.1rem] rounded-full bg-primary px-1 text-center text-[10px] font-black leading-[1.1rem] text-primary-foreground">
                    {filters.length}
                  </span>
                )}
              </button>
            </div>

            {/* Outils d'actions rapides et bascule de vue */}
            <div className="flex max-w-full items-center gap-1 sm:gap-1.5 self-end sm:self-auto overflow-x-auto scrollbar-none">
              <motion.span
                key={filteredEmployees.length}
                initial={reduceMotion ? false : { scale: 1.18, opacity: 0.6 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ duration: 0.2 }}
                aria-live="polite"
                className="shrink-0 text-xs font-mono font-bold text-primary bg-primary/10 px-2.5 py-1 rounded-lg border border-primary/20"
              >
                {filteredEmployees.length} / {employees.length}
              </motion.span>

              <button
                type="button"
                onClick={handleRefresh}
                disabled={isRefreshing}
                className={`${toolBtn} text-foreground hover:text-accent-foreground hover:bg-accent disabled:opacity-60`}
                title={t.refresh}
                aria-label={t.refresh}
              >
                {' '}
                <RefreshCw className={`w-4 h-4 ${isRefreshing ? 'animate-spin' : ''}`} />
              </button>

              <button
                type="button"
                onClick={() => navigate('/rh/personnes/gestion')}
                className={`${toolBtn} text-foreground hover:text-accent-foreground hover:bg-accent`}
                title={t.addPerson}
                aria-label={t.addPerson}
              >
                <UserPlus className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={handlePrint}
                className={`${toolBtn} text-muted-foreground hover:text-foreground hover:bg-accent`}
                title={t.print}
                aria-label={t.print}
              >
                {' '}
                <Printer className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={handleExportCSV}
                className={`${toolBtn} text-muted-foreground hover:text-success-500 hover:bg-success-500/10`}
                title={t.exportCsv}
                aria-label={t.exportCsv}
              >
                <FileSpreadsheet className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={handleResetFilters}
                className={`${toolBtn} text-muted-foreground hover:text-destructive hover:bg-destructive/10`}
                title={t.resetFilters}
                aria-label={t.resetFilters}
              >
                <FilterX className="w-4 h-4" />
              </button>

              {/* Bascule Grille / Liste / Dépliable (Galerie) */}
              <div className="shrink-0 flex items-center rounded-lg border border-border bg-muted p-0.5 ml-1">
                <button
                  type="button"
                  onClick={() => {
                    playXboxSound('select');
                    setViewMode('grid');
                  }}
                  aria-pressed={viewMode === 'grid'}
                  className={`rounded p-1.5 sm:p-1 transition-colors ${
                    viewMode === 'grid'
                      ? 'bg-primary text-primary-foreground font-bold shadow-sm'
                      : 'text-muted-foreground hover:text-foreground'
                  }`}
                  title={t.viewGrid}
                  aria-label={t.viewGrid}
                >
                  <LayoutGrid className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    playXboxSound('select');
                    setViewMode('list');
                  }}
                  aria-pressed={viewMode === 'list'}
                  className={`rounded p-1.5 sm:p-1 transition-colors ${
                    viewMode === 'list'
                      ? 'bg-primary text-primary-foreground font-bold shadow-sm'
                      : 'text-muted-foreground hover:text-foreground'
                  }`}
                  title={t.viewList}
                  aria-label={t.viewList}
                >
                  <List className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    playXboxSound('select');
                    setViewMode('expand');
                  }}
                  aria-pressed={viewMode === 'expand'}
                  className={`rounded p-1.5 sm:p-1 transition-colors ${
                    viewMode === 'expand'
                      ? 'bg-primary text-primary-foreground font-bold shadow-sm'
                      : 'text-muted-foreground hover:text-foreground'
                  }`}
                  title={t.viewExpand}
                  aria-label={t.viewExpand}
                >
                  <Rows3 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>

          {/* Ligne 3 : FilterBar (repliable sur mobile, toujours visible dès md) */}
          <div id="directory-filterbar" className={`dark w-full ${showFilters ? 'block' : 'hidden'} md:block`}>
            <motion.div
              key={showFilters ? 'open' : 'closed'}
              initial={reduceMotion ? false : { opacity: 0, y: -6 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.2 }}
            >
              <FilterBar
                fields={fields}
                value={filters}
                onChange={onFiltersChange}
                addLabel={t.filterAdd}
                emptyLabel={t.filterEmpty}
                clearLabel={t.filterClear}
                aria-label={t.filterAria}
              />
            </motion.div>
          </div>

          {/* Ligne 4 : Pilules rapides par Dimension */}
          <div className="w-full min-w-0 flex items-center gap-2">
            <div className="flex shrink-0 items-center gap-1 px-2.5 py-1 rounded-lg bg-muted border border-border text-[11px] font-bold text-primary">
              <MapPin className="w-3 h-3" />
              <span className="hidden sm:inline">{t.dimensionsLabel}</span>
            </div>

            <div
              className="flex min-w-0 flex-1 items-center gap-1.5 overflow-x-auto overscroll-x-contain py-0.5 scrollbar-none"
              onWheel={(e) => {
                // Permet de faire défiler les pilules horizontalement avec la molette
                if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) {
                  e.currentTarget.scrollLeft += e.deltaY;
                }
              }}
            >
              <DimensionPill
                active={selectedDimensionPill === 'all'}
                reduceMotion={reduceMotion}
                onClick={() => {
                  playXboxSound('select');
                  setSelectedDimensionPill('all');
                }}
              >
                {t.allDimensions} ({employees.length})
              </DimensionPill>

              {dimensions.map((dimension) => {
                const isSelected = selectedDimensionPill === dimension.id;
                return (
                  <DimensionPill
                    key={dimension.id}
                    active={isSelected}
                    reduceMotion={reduceMotion}
                    onClick={() => {
                      playXboxSound('select');
                      setSelectedDimensionPill(dimension.id);
                    }}
                  >
                    <MapPin className={`w-3 h-3 ${isSelected ? 'text-primary-foreground' : 'text-primary'}`} />
                    <span>{dimension.name}</span>
                    <span
                      className={`text-[10px] px-1.5 py-px rounded-full font-bold ${
                        isSelected
                          ? 'bg-primary-foreground/20 text-primary-foreground'
                          : 'bg-muted text-muted-foreground'
                      }`}
                    >
                      {dimensionCounts[dimension.id] ?? 0}
                    </span>
                  </DimensionPill>
                );
              })}
            </div>
          </div>
        </motion.div>

        {/* ── PARTIE BASSE : GRILLE SCROLLABLE + FILTRE ALPHABÉTIQUE, CHACUN AVEC SON SCROLL ── */}
        <div
          ref={dirFill.ref}
          className="flex-1 min-h-0 flex items-stretch gap-2 sm:gap-3 pt-2.5 overflow-hidden relative"
        >
          {/* Zone principale : scroll indépendant (grille de cartes ou liste) */}
          <div
            ref={scrollRef}
            className="flex-1 min-w-0 min-h-0 overflow-y-auto overflow-x-hidden overscroll-contain scroll-smooth pr-1.5 sm:pr-2 scrollbar-thin scrollbar-thumb-primary-500/30 hover:scrollbar-thumb-primary-400/50"
          >
            <AnimatePresence mode="wait">
              {filteredEmployees.length === 0 ? (
                <motion.div
                  key="empty"
                  {...viewAnim}
                  className="w-full py-12 sm:py-16 flex flex-col items-center justify-center text-center p-6 sm:p-8"
                >
                  <div className="w-14 h-14 rounded-full bg-muted flex items-center justify-center text-muted-foreground mb-3 border border-border">
                    <FilterX className="w-7 h-7" />
                  </div>
                  <h3 className="text-base font-bold text-foreground">{t.emptyTitle}</h3>
                  <p className="text-xs text-muted-foreground max-w-md mt-1 mb-4">{t.emptyText}</p>
                  <button
                    type="button"
                    onClick={handleResetFilters}
                    className="px-4 py-2 rounded-xl text-xs font-semibold bg-primary hover:bg-primary/90 text-primary-foreground flex items-center gap-2 shadow-lg transition-all active:scale-95"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>{t.emptyReset}</span>
                  </button>
                </motion.div>
              ) : viewMode === 'grid' ? (
                <motion.div
                  key="grid"
                  {...viewAnim}
                  className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,15rem),1fr))] border-t border-l border-foreground/60 pb-8 pt-0"
                >
                  {filteredEmployees.map((emp, i) => (
                    <motion.div
                      key={emp.id}
                      className="min-w-0 border-r border-b border-foreground/60"
                      {...cardAnim(i)}
                    >
                      <EmployeeCard
                        employee={emp}
                        onSelect={(selected) => openEmployee(selected, false)}
                        onOpenQr={(selected) => openEmployee(selected, true)}
                        onShowNotification={onShowNotification}
                      />
                    </motion.div>
                  ))}
                </motion.div>
              ) : viewMode === 'list' ? (
                <motion.div key="list" {...viewAnim} className="pb-8 pt-1.5 min-w-0">
                  <EmployeeListView
                    employees={filteredEmployees}
                    onSelect={(selected) => openEmployee(selected, false)}
                    onOpenQr={(selected) => openEmployee(selected, true)}
                  />
                </motion.div>
              ) : (
                <motion.div key="expand" {...viewAnim} className="pb-8 pt-1.5 min-w-0">
                  <ClickExpandGallery<DirectoryEmployee>
                    items={expandItems}
                    multiple={false}
                    minItemWidth={280}
                    gap={14}
                    avatarShape="morph"
                    duration={500}
                    labels={{
                      list: t.tabDirectory,
                      open: (item) => `Déplier la fiche de ${item.title}`,
                      close: (item) => `Replier la fiche de ${item.title}`,
                      tags: t.fSkills,
                    }}
                    classNames={{
                      item: 'rounded-2xl border border-current bg-background shadow-lg',
                      itemOpen: 'rounded-2xl border border-current bg-background text-card-foreground shadow-sm',
                      avatar: 'bg-muted ring-1 ring-current',
                      panel: 'border-t border-current/15',
                      tag: 'rounded-full border border-current/30 bg-background text-muted-foreground',
                      detailIcon: 'bg-background text-primary',
                      actionSecondary:
                        'border border-current/30 bg-background text-muted-foreground hover:bg-foreground/10 hover:text-foreground',
                    }}
                    onOpenChange={(_openIds, { open }) => {
                      if (open) playXboxSound('select');
                      else playXboxSound('toggle');
                    }}
                    empty={
                      <div className="w-full py-12 flex flex-col items-center justify-center text-center p-6 text-muted-foreground">
                        <p className="text-sm">{t.emptyTitle}</p>
                      </div>
                    }
                  />
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* ── FILTRE ALPHABÉTIQUE : rail de ticks ChapterScrubber (ui-kit) ── */}
          <motion.aside
            aria-label={t.alphabetAria}
            initial={reduceMotion ? false : { opacity: 0, x: 12 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.3, delay: 0.1 }}
            className="shrink-0 w-[4.5rem] sm:w-20 h-full max-h-full min-h-0 flex items-center justify-center z-10 select-none"
          >
            <ChapterScrubber
              chapters={letterChapters}
              currentIndex={letterCurrentIndex}
              side="left"
              rowHeight={13}
              label={t.alphabetAria}
              onSelect={(chapter) => {
                playXboxSound('select');
                // Re-cliquer sur la lettre active revient à « Tous » ; le
                // filtre « initial » du FilterBar suit (source unique).
                applyLetter(selectedLetter === chapter.id && chapter.id !== 'All' ? 'All' : chapter.id);
              }}
            />
          </motion.aside>
        </div>
      </div>

      {/* ── MODALE DÉTAILLÉE DU COLLABORATEUR / VCARD & QR CODE ── */}
      <EmployeeDetailModal
        employee={selectedEmployee}
        initialShowQr={showQrModal}
        onClose={() => {
          setSelectedEmployee(null);
          setShowQrModal(false);
        }}
        onShowNotification={onShowNotification}
      />

      {/* ── FEUILLE D'IMPRESSION (montée uniquement pendant l'impression) ── */}
      {showPrintSheet && <PrintSheet employees={filteredEmployees} criteria={printCriteria} t={t} />}
    </div>
  );
}
