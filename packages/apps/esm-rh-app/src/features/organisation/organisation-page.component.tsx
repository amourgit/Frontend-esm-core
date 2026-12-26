import { StatusName } from '../../shared/status-name';
import React, { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import useSWR from 'swr';
import { Badge, Button, Input, Section } from '@egen/ui-kit';
import type { DimensionTreeNode, OrganizationDimension } from '../../domain/dimensions';
import { todayDateOnly, type DateOnly } from '../../domain/dates';
import { useRhAccess, useRhPorts, useRhRole } from '../../shared/rh-data.context';
import { RhAtDate } from '../../shared/rh-at-date.component';
import { RhPage } from '../../shared/rh-page.component';
import { RhEmpty, RhError, RhForbidden, RhLoading } from '../../shared/rh-page-state';

function TreeNode({
  node,
  query,
  selectedId,
  onSelect,
}: {
  node: DimensionTreeNode;
  query: string;
  selectedId?: string;
  onSelect: (dimension: OrganizationDimension) => void;
}) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(node.depth < 2);
  const needle = query.trim().toLowerCase();
  const matches =
    !needle ||
    node.dimension.code.toLowerCase().includes(needle) ||
    node.dimension.name.toLowerCase().includes(needle) ||
    node.template.code.toLowerCase().includes(needle);
  const hasMatchingDescendant = useMemo(() => {
    if (!needle) return true;
    const walk = (item: DimensionTreeNode): boolean =>
      item.dimension.code.toLowerCase().includes(needle) ||
      item.dimension.name.toLowerCase().includes(needle) ||
      item.children.some(walk);
    return node.children.some(walk);
  }, [node, needle]);

  if (!matches && !hasMatchingDescendant) return null;

  const selected = node.dimension.id === selectedId;

  return (
    <li>
      <div
        className={`flex items-center gap-2 rounded-lg px-2 py-1.5 ${selected ? 'bg-muted' : 'hover:bg-muted/50'}`}
        style={{ paddingLeft: `${node.depth * 1.25 + 0.5}rem` }}
      >
        {node.children.length > 0 ? (
          <Button type="button" variant="ghost" size="icon-xs" onClick={() => setOpen((value) => !value)} aria-label={open ? t('rhOrgCollapse') : t('rhOrgExpand')}>
            {open ? '−' : '+'}
          </Button>
        ) : (
          <span className="w-6" />
        )}
        <button type="button" className="min-w-0 flex-1 text-left" onClick={() => onSelect(node.dimension)}>
          <p className="truncate font-medium">
            {node.dimension.name} <span className="text-muted-foreground">({node.dimension.code})</span>
          </p>
          <p className="text-xs text-muted-foreground">
            {node.template.name} · {node.dimension.isLegalEmployer ? t('rhOrgLegalEmployer') : t('rhOrgUnit')} · <StatusName code={node.dimension.status} />
          </p>
        </button>
        {node.dimension.isLegalEmployer ? <Badge variant="secondary">{t('rhOrgEmployerBadge')}</Badge> : null}
      </div>
      {open && node.children.length > 0 ? (
        <ul className="mt-1 space-y-1">
          {node.children.map((child) => (
            <TreeNode key={child.dimension.id} node={child} query={query} selectedId={selectedId} onSelect={onSelect} />
          ))}
        </ul>
      ) : null}
    </li>
  );
}

interface OrganisationData {
  tree: DimensionTreeNode[];
}

export default function OrganisationPage() {
  const { t } = useTranslation();
  const ports = useRhPorts();
  const access = useRhAccess();
  const role = useRhRole();
  const [query, setQuery] = useState('');
  const [at, setAt] = useState<DateOnly>(todayDateOnly());
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const allowed = access.can('view', 'organisation');

  const { data, error, isLoading } = useSWR<OrganisationData>(
    allowed ? ['rh/dimension-tree', at, role] : null,
    async () => ({ tree: await ports.repositories.dimensions.tree(at) }),
  );

  const detail = useSWR(
    allowed && selectedId ? ['rh/dimension-detail', selectedId, at] : null,
    async () => {
      const [dimension, path, children, ancestors, assignable] = await Promise.all([
        ports.repositories.dimensions.getDimension(selectedId!),
        ports.repositories.dimensions.path(selectedId!, at),
        ports.repositories.dimensions.children(selectedId!, at),
        ports.repositories.dimensions.ancestors(selectedId!, at),
        ports.repositories.dimensions.canAssignAt(selectedId!, at),
      ]);
      return { dimension, path, children, ancestors, assignable };
    },
  );

  if (!allowed) return <RhPage title={t('rhOrganisationTitle')}><RhForbidden /></RhPage>;
  if (isLoading) return <RhPage title={t('rhOrganisationTitle')}><RhLoading /></RhPage>;
  if (error) return <RhPage title={t('rhOrganisationTitle')}><RhError error={error} /></RhPage>;
  if (!data || data.tree.length === 0) return <RhPage title={t('rhOrganisationTitle')}><RhEmpty title={t('rhCommonEmpty')} /></RhPage>;

  return (
    <RhPage title={t('rhOrganisationTitle')}>
      <div className="flex flex-wrap items-center gap-4">
        <RhAtDate value={at} onChange={setAt} />
        <div className="max-w-md flex-1">
          <Input value={query} onChange={(event) => setQuery(event.target.value)} placeholder={t('rhCommonSearch')} />
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_22rem]">
        <Section title={t('rhOrganisationTree')} description={t('rhOrganisationTreeDescription')}>
          <ul className="space-y-1">
            {data.tree.map((node) => (
              <TreeNode key={node.dimension.id} node={node} query={query} selectedId={selectedId ?? undefined} onSelect={(dimension) => setSelectedId(dimension.id)} />
            ))}
          </ul>
        </Section>

        {selectedId ? (
          <Section title={t('rhOrgDetailTitle')}>
            {detail.isLoading ? (
              <RhLoading />
            ) : detail.error ? (
              <RhError error={detail.error} />
            ) : detail.data ? (
              <div className="space-y-3 text-sm">
                <div>
                  <p className="text-base font-semibold">{detail.data.dimension.name}</p>
                  <p className="text-muted-foreground">{detail.data.dimension.code} · <StatusName code={detail.data.dimension.status} /></p>
                </div>
                <div>
                  <p className="text-xs font-semibold uppercase text-muted-foreground">{t('rhOrgPath')}</p>
                  <p>{detail.data.path.map((item) => item.code).join(' / ') || '—'}</p>
                </div>
                <div>
                  <p className="text-xs font-semibold uppercase text-muted-foreground">{t('rhOrgChildren')}</p>
                  <p>{detail.data.children.length === 0 ? '—' : detail.data.children.map((item) => item.code).join(', ')}</p>
                </div>
                <div>
                  <p className="text-xs font-semibold uppercase text-muted-foreground">{t('rhOrgAssignable')}</p>
                  <Badge variant={detail.data.assignable.allowed ? 'secondary' : 'outline'}>
                    {detail.data.assignable.allowed ? t('rhOrgAssignableYes') : detail.data.assignable.reason ?? t('rhOrgAssignableNo')}
                  </Badge>
                </div>
                <Button type="button" variant="ghost" size="sm" onClick={() => setSelectedId(null)}>
                  {t('rhCommonClose')}
                </Button>
              </div>
            ) : null}
          </Section>
        ) : null}
      </div>
    </RhPage>
  );
}
