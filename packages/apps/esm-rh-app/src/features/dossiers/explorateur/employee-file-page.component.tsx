import React, { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { TFunction } from 'i18next';
import useSWR from 'swr';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { Badge, Button, GlassFolder, Section, type ArtPreset, type GlassFolderLabels } from '@egen/ui-kit';
import { InteractiveCard } from '@egen/ui-kit/components/layout/interactive-card';
import { ThreeColumnsLayout } from '@egen/ui-kit/internal';
import { ChevronRight, File, FileImage, FileSpreadsheet, FileText, Folder, LayoutGrid, List } from 'lucide-react';
import type { Employment, Person } from '../../../domain/hr';
import { useRhAccess, useRhPorts, useRhRole } from '../../../shared/rh-data.context';
import { listAll } from '../../../shared/list-all';
import { formatDate } from '../../../shared/format';
import { RhPage } from '../../../shared/rh-page.component';
import { RhEmpty, RhError, RhForbidden, RhLoading } from '../../../shared/rh-page-state';
import { useDirectory } from '../../personnel/data/use-directory';
import type { DirectoryEmployee } from '../../personnel/data/directory-data';
import { FicheSphere } from '../../personnel/fiche/fiche-sphere.component';
import {
  buildEmployeeTree,
  countChildren,
  countFiles,
  previewFiles,
  resolvePath,
  type ExplorerFileKind,
  type ExplorerNode,
} from './explorer-model';

// =============================================================================
//  Dossier Employé — explorateur de fichiers
//
//  Colonne de gauche : la sphère des personnels (comme la fiche) — chaque
//  clic ouvre le dossier de l'employé correspondant. Zone de contenu :
//  dossiers en GlassFolder (survol = léger soulèvement, clic = ouverture),
//  fichiers en vignettes, vue grille ou liste, fil d'Ariane pour remonter,
//  animations d'ouverture du contenu.
// =============================================================================

interface ExplorerData {
  persons: Person[];
  employments: Employment[];
}

const ART_PRESETS: ArtPreset[] = ['aurora', 'ember', 'dusk', 'glacier', 'verdant'];

/** Œuvre stable par dossier : le même dossier garde toujours le même rendu. */
function artFor(node: ExplorerNode, depth: number): ArtPreset {
  if (depth === 0) return 'dusk';
  let hash = 0;
  for (let i = 0; i < node.id.length; i += 1) hash = (hash * 31 + node.id.charCodeAt(i)) >>> 0;
  return ART_PRESETS[hash % ART_PRESETS.length]!;
}

function fileIcon(kind?: ExplorerFileKind) {
  switch (kind) {
    case 'pdf':
    case 'doc':
    case 'txt':
      return FileText;
    case 'xls':
      return FileSpreadsheet;
    case 'img':
      return FileImage;
    default:
      return File;
  }
}

function itemCountLabel(t: TFunction, count: number): string {
  return `${count} ${count === 1 ? t('rhExplorerItem') : t('rhExplorerItems')}`;
}

// ---------------------------------------------------------------------------
// Vignette fichier (vue grille)

function FileTile({ node, selected, onSelect }: { node: ExplorerNode; selected?: boolean; onSelect?: () => void }) {
  const Icon = fileIcon(node.fileKind);
  return (
    <button
      type="button"
      onClick={onSelect}
      className={`flex w-full items-center gap-3 rounded-xl border bg-card px-4 py-3 text-left shadow-sm transition-colors ${
        selected ? 'border-primary/60 ring-1 ring-primary/40' : 'hover:border-foreground/20'
      }`}
    >
      <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-muted">
        <Icon className="size-5 text-muted-foreground" aria-hidden />
      </span>
      <span className="min-w-0">
        <span className="block truncate text-sm font-medium">{node.name}</span>
        <span className="block truncate text-xs text-muted-foreground">
          {[node.meta, node.modifiedAt ? formatDate(node.modifiedAt) : null].filter(Boolean).join(' · ')}
        </span>
      </span>
    </button>
  );
}

// ---------------------------------------------------------------------------
// Panneau de détails (colonne de droite)

function ExplorerDetails({ node, crumbs, onOpen }: { node: ExplorerNode; crumbs: string[]; onOpen?: () => void }) {
  const { t } = useTranslation();
  const Icon = node.kind === 'folder' ? Folder : fileIcon(node.fileKind);
  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3">
        <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-muted">
          <Icon
            className={`size-5 ${node.kind === 'folder' ? 'text-amber-600 dark:text-amber-400' : 'text-muted-foreground'}`}
            aria-hidden
          />
        </span>
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold">{node.name}</p>
          <p className="text-xs text-muted-foreground">
            {node.kind === 'folder' ? t('rhExplorerKindFolder') : t('rhExplorerKindFile')}
            {node.kind === 'folder'
              ? ` · ${countFiles(node)} ${countFiles(node) === 1 ? t('rhExplorerItem') : t('rhExplorerItems')}`
              : ''}
          </p>
        </div>
      </div>
      <dl className="space-y-2 text-sm">
        {node.meta ? (
          <div className="flex justify-between gap-3">
            <dt className="text-muted-foreground">{t('rhExplorerDetailsType')}</dt>
            <dd className="truncate text-right">{node.meta}</dd>
          </div>
        ) : null}
        {node.modifiedAt ? (
          <div className="flex justify-between gap-3">
            <dt className="text-muted-foreground">{t('rhExplorerDetailsModified')}</dt>
            <dd>{formatDate(node.modifiedAt)}</dd>
          </div>
        ) : null}
        <div className="flex justify-between gap-3">
          <dt className="shrink-0 text-muted-foreground">{t('rhExplorerDetailsLocation')}</dt>
          <dd className="truncate text-right" title={crumbs.join(' / ')}>
            {crumbs.join(' / ') || '—'}
          </dd>
        </div>
      </dl>
      {onOpen ? (
        <Button type="button" size="sm" className="w-full" onClick={onOpen}>
          {t('rhExplorerOpen')}
        </Button>
      ) : null}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Carte profil de l'employé courant — même InteractiveCard que le bilan.

function profileBadgeVariant(status: DirectoryEmployee['status']) {
  return status === 'available' ? 'secondary' : status === 'offline' ? 'destructive' : 'outline';
}

function EmployeeProfileCard({ employee, onOpen }: { employee: DirectoryEmployee; onOpen: () => void }) {
  return (
    <InteractiveCard
      className="w-52 shrink-0 border-t-0"
      align="start"
      media={<img src={employee.avatar} alt="" className="h-10 w-10 rounded-full object-cover" />}
      onNavigate={onOpen}
    >
      <div className="min-w-0">
        <div className="truncate text-sm font-medium">{employee.fullName}</div>
        {employee.role !== '—' ? <div className="truncate text-xs text-muted-foreground">{employee.role}</div> : null}
        <Badge variant={profileBadgeVariant(employee.status)} className="mt-0.5">
          {employee.statusLabel}
        </Badge>
      </div>
    </InteractiveCard>
  );
}

// ---------------------------------------------------------------------------
// Page

export default function EmployeeFilePage() {
  const { t } = useTranslation();
  const routerNavigate = useNavigate();
  const ports = useRhPorts();
  const access = useRhAccess();
  const role = useRhRole();
  const allowed = access.can('view', 'documents') || access.can('view', 'rh');

  // Le chemin courant est porté par l'URL (?path=ids joints par "/") : la page
  // est partageable et un rechargement rouvre le dossier affiché.
  const [searchParams, setSearchParams] = useSearchParams();
  const pathParam = searchParams.get('path') ?? '';
  const path = useMemo(() => (pathParam ? pathParam.split('/').filter(Boolean) : []), [pathParam]);

  const [view, setView] = useState<'grid' | 'list'>('grid');
  const [selection, setSelection] = useState<{ node: ExplorerNode; trail: string[] } | null>(null);

  const {
    data,
    error: loadError,
    isLoading,
  } = useSWR<ExplorerData>(allowed ? ['rh/explorer', role] : null, async () => {
    const [persons, employments] = await Promise.all([
      listAll((page) => ports.repositories.persons.list(page)),
      listAll((page) => ports.repositories.employments.list(page)),
    ]);
    return { persons: persons.items, employments: employments.items };
  });

  // Seules les personnes ayant au moins une relation de travail sont des « employés ».
  const employedIds = useMemo(
    () => new Set((data?.employments ?? []).map((employment) => employment.personId)),
    [data],
  );
  const tree = useMemo(
    () => (data ? buildEmployeeTree(data.persons.filter((person) => employedIds.has(person.id))) : []),
    [data, employedIds],
  );

  // Sphère des personnels (même source que la fiche) limitée aux employés.
  const { directory } = useDirectory(allowed);
  const sphereEmployees = useMemo(
    () => (directory?.employees ?? []).filter((employee) => employedIds.has(employee.id)),
    [directory, employedIds],
  );

  const root = useMemo<ExplorerNode>(() => ({ id: '', name: '', kind: 'folder', children: tree }), [tree]);

  const current = path.length === 0 ? root : resolvePath(tree, path);
  const currentTrail = path;
  const crumbs = useMemo(() => {
    const trail: ExplorerNode[] = [];
    let children = tree;
    for (const id of path) {
      const node = children.find((child) => child.id === id);
      if (!node) break;
      trail.push(node);
      children = node.children ?? [];
    }
    return trail;
  }, [tree, path]);

  // Textes du dossier vitré, localisés (seuls ceux réellement affichés :
  // action="none" masque la clé +/··· et le menu).
  const glassLabels = useMemo<GlassFolderLabels>(
    () => ({
      item: t('rhExplorerItem'),
      items: t('rhExplorerItems'),
      openVerb: t('rhExplorerOpen'),
      closeVerb: t('rhExplorerClose'),
      contents: t('rhExplorerContents'),
    }),
    [t],
  );

  const navigate = (trail: string[]) => {
    const params = new URLSearchParams(searchParams);
    if (trail.length === 0) params.delete('path');
    else params.set('path', trail.join('/'));
    setSearchParams(params);
  };
  const openEmployee = (personId: string) => navigate([`emp:${personId}`]);

  if (!allowed) {
    return (
      <RhPage title={t('navEmployeeFile')}>
        <RhForbidden />
      </RhPage>
    );
  }
  if (isLoading) {
    return (
      <RhPage title={t('navEmployeeFile')}>
        <RhLoading />
      </RhPage>
    );
  }
  if (loadError) {
    return (
      <RhPage title={t('navEmployeeFile')}>
        <RhError error={loadError} />
      </RhPage>
    );
  }
  if (!data) {
    return (
      <RhPage title={t('navEmployeeFile')}>
        <RhEmpty title={t('rhCommonEmpty')} />
      </RhPage>
    );
  }
  if (tree.length === 0) {
    return (
      <RhPage title={t('navEmployeeFile')} subtitle={t('navEmployeeFileDesc')}>
        <RhEmpty title={t('rhExplorerNoEmployees')} />
      </RhPage>
    );
  }
  if (!current) {
    // Le chemin a été invalidé (données rechargées) : retour à la racine.
    return (
      <RhPage title={t('navEmployeeFile')} subtitle={t('navEmployeeFileDesc')}>
        <RhEmpty title={t('rhCommonEmpty')} />
      </RhPage>
    );
  }

  const folders = (current.children ?? []).filter((node) => node.kind === 'folder');
  const files = (current.children ?? []).filter((node) => node.kind === 'file');
  const items = [...folders, ...files];
  const depth = currentTrail.length;

  // Employé dont le dossier est ouvert (premier niveau du chemin) — carte profil.
  const employeeId = path[0]?.startsWith('emp:') ? path[0].slice(4) : null;
  const currentEmployee = employeeId ? sphereEmployees.find((employee) => employee.id === employeeId) : undefined;

  // Noms du chemin de l'élément sélectionné, pour le panneau de détails.
  const selectionCrumbs: string[] = [];
  if (selection) {
    let children = tree;
    for (const id of selection.trail) {
      const node = children.find((child) => child.id === id);
      if (!node) break;
      selectionCrumbs.push(node.name);
      children = node.children ?? [];
    }
  }

  return (
    <ThreeColumnsLayout
      id="rh.dossier"
      settings={{
        root: { name: t('navEmployeeFile'), appearance: { padding: '1rem 1.25rem 1.5rem' } },
        columns: { name: t('rhExplorerRegionColumns') },
        left: { name: t('rhFicheSphere'), size: { width: '20rem' } },
        main: { name: t('rhExplorerRegionContent'), layout: { gap: '1rem' } },
        right: { name: t('rhExplorerRegionDetails'), size: { width: '18rem' } },
      }}
      header={
        <div className="flex flex-wrap items-center justify-between gap-4">
          {/* Fil d'Ariane : chemin courant dans l'explorateur */}
          <nav aria-label="breadcrumb" className="flex flex-wrap items-center gap-1 text-sm text-muted-foreground">
            <button
              type="button"
              className={`rounded px-1.5 py-0.5 hover:bg-muted ${path.length === 0 ? 'font-medium text-foreground' : ''}`}
              onClick={() => navigate([])}
            >
              {t('navEmployeeFile')}
            </button>
            {crumbs.map((crumb, index) => (
              <React.Fragment key={crumb.id}>
                <ChevronRight className="size-3.5" aria-hidden />
                <button
                  type="button"
                  className={`max-w-56 truncate rounded px-1.5 py-0.5 hover:bg-muted ${index === crumbs.length - 1 ? 'font-medium text-foreground' : ''}`}
                  onClick={() => navigate(path.slice(0, index + 1))}
                >
                  {crumb.name}
                </button>
              </React.Fragment>
            ))}
          </nav>
          {currentEmployee ? (
            <EmployeeProfileCard
              employee={currentEmployee}
              onOpen={() => routerNavigate(`/rh/personnes/${currentEmployee.id}`)}
            />
          ) : null}
        </div>
      }
      left={<FicheSphere employees={sphereEmployees} onSelectEmployee={openEmployee} />}
      right={
        <Section title={t('rhExplorerRegionDetails')}>
          {selection ? (
            <ExplorerDetails
              node={selection.node}
              crumbs={selectionCrumbs}
              onOpen={selection.node.kind === 'folder' ? () => navigate(selection.trail) : undefined}
            />
          ) : (
            <p className="text-sm text-muted-foreground">{t('rhExplorerDetailsEmpty')}</p>
          )}
        </Section>
      }
    >
      {/* Contenu du dossier courant */}
      <Section
        title={current.name || t('navEmployeeFile')}
        count={items.length}
        actions={
          <div className="flex items-center gap-1 rounded-lg border p-0.5">
            <Button
              type="button"
              size="sm"
              variant={view === 'grid' ? 'secondary' : 'ghost'}
              aria-label={t('rhExplorerViewGrid')}
              onClick={() => setView('grid')}
            >
              <LayoutGrid className="size-4" aria-hidden />
            </Button>
            <Button
              type="button"
              size="sm"
              variant={view === 'list' ? 'secondary' : 'ghost'}
              aria-label={t('rhExplorerViewList')}
              onClick={() => setView('list')}
            >
              <List className="size-4" aria-hidden />
            </Button>
          </div>
        }
      >
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={`${view}:${currentTrail.join('/')}`}
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.28, ease: 'easeOut' }}
          >
            {items.length === 0 ? (
              <RhEmpty title={t('rhExplorerEmptyFolder')} />
            ) : view === 'grid' ? (
              <div className="flex flex-wrap items-start gap-6">
                {folders.map((node, index) => (
                  <motion.div
                    key={node.id}
                    className="w-[210px]"
                    initial={{ opacity: 0, y: 18 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.05 + index * 0.05, duration: 0.32, ease: 'easeOut' }}
                  >
                    <GlassFolder
                      label={node.name}
                      meta={itemCountLabel(t, countChildren(node))}
                      files={previewFiles(node)}
                      art={artFor(node, depth)}
                      tone={depth === 0 ? 'dark' : 'light'}
                      action="none"
                      width={200}
                      labels={glassLabels}
                      onOpenChange={(open) => {
                        if (open) navigate([...currentTrail, node.id]);
                      }}
                    />
                  </motion.div>
                ))}
                {files.map((node, index) => (
                  <motion.div
                    key={node.id}
                    className="w-[210px]"
                    initial={{ opacity: 0, y: 18 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.05 + (folders.length + index) * 0.05, duration: 0.32, ease: 'easeOut' }}
                  >
                    <FileTile
                      node={node}
                      selected={selection?.node.id === node.id}
                      onSelect={() => setSelection({ node, trail: [...currentTrail, node.id] })}
                    />
                  </motion.div>
                ))}
              </div>
            ) : (
              <ul className="divide-y rounded-xl border bg-card shadow-sm">
                {items.map((node, index) => {
                  const Icon = node.kind === 'folder' ? Folder : fileIcon(node.fileKind);
                  const inner = (
                    <>
                      <Icon
                        className={`size-4 shrink-0 ${node.kind === 'folder' ? 'text-amber-600 dark:text-amber-400' : 'text-muted-foreground'}`}
                        aria-hidden
                      />
                      <span className="min-w-0 flex-1 truncate">{node.name}</span>
                      <span className="hidden shrink-0 text-xs text-muted-foreground sm:inline">{node.meta ?? ''}</span>
                      <span className="w-20 shrink-0 text-right text-xs text-muted-foreground">
                        {node.modifiedAt ? formatDate(node.modifiedAt) : ''}
                      </span>
                    </>
                  );
                  return (
                    <motion.li
                      key={node.id}
                      initial={{ opacity: 0, x: -10 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: index * 0.03, duration: 0.28, ease: 'easeOut' }}
                    >
                      {node.kind === 'folder' ? (
                        <button
                          type="button"
                          className="flex w-full items-center gap-3 px-4 py-2.5 text-left text-sm hover:bg-muted/60"
                          onClick={() => navigate([...currentTrail, node.id])}
                        >
                          {inner}
                          <span className="w-10 shrink-0 text-right text-[11px] text-muted-foreground">
                            {countFiles(node)}
                          </span>
                        </button>
                      ) : (
                        <button
                          type="button"
                          className={`flex w-full items-center gap-3 px-4 py-2.5 text-left text-sm hover:bg-muted/60 ${
                            selection?.node.id === node.id ? 'bg-primary/5' : ''
                          }`}
                          onClick={() => setSelection({ node, trail: [...currentTrail, node.id] })}
                        >
                          {inner}
                          <span className="w-10 shrink-0" />
                        </button>
                      )}
                    </motion.li>
                  );
                })}
              </ul>
            )}
          </motion.div>
        </AnimatePresence>
      </Section>
    </ThreeColumnsLayout>
  );
}
