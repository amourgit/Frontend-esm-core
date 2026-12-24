import React from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { Section, Table, TableBody, TableCell, TableRow } from '@egen/ui-kit';
import { formatDate } from '../../../shared/format';
import { RhEmpty, RhLoading } from '../../../shared/rh-page-state';
import type { RhRecordRow } from './use-records';

/** Lien discret « Voir tout » placé dans les actions d'en-tête de section. */
export function FicheSeeAll({ to }: { to: string }) {
  const { t } = useTranslation();
  return (
    <Link
      to={to}
      className="inline-flex items-center gap-1 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
    >
      {t('rhFicheSeeAll')}
      <ArrowRight className="h-3.5 w-3.5" />
    </Link>
  );
}

/** Section de fiche : en-tête `Section` du kit + action « Voir tout » optionnelle. */
export function FicheSection({
  title,
  seeAllTo,
  variant,
  children,
}: {
  title: string;
  seeAllTo?: string;
  variant?: 'plain' | 'glass';
  children: React.ReactNode;
}) {
  return (
    <Section
      title={title}
      titleAs="h3"
      variant={variant}
      classNames={{ divider: 'bg-foreground/70' }}
      actions={seeAllTo ? <FicheSeeAll to={seeAllTo} /> : undefined}
    >
      {children}
    </Section>
  );
}

/** Table compacte des lignes d'enregistrements (congés, compétences, documents). */
export function FicheRecordsTable({ rows, loading }: { rows: RhRecordRow[]; loading?: boolean }) {
  const { t } = useTranslation();
  if (loading) return <RhLoading />;
  if (rows.length === 0) return <RhEmpty title={t('rhCommonEmpty')} />;
  return (
    <Table>
      <TableBody>
        {rows.map((row) => (
          <TableRow key={row.id} className="border-foreground/70 hover:bg-transparent">
            <TableCell className="font-medium">{row.label}</TableCell>
            <TableCell>{row.date ? formatDate(row.date) : null}</TableCell>
            <TableCell className="text-right">{row.value}</TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
