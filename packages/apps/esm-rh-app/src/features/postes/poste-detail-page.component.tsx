import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useParams } from 'react-router-dom';
import useSWR, { useSWRConfig } from 'swr';
import { Badge, Button, Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger, Input, Section, Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@egen/ui-kit';
import { NativeSelect, NativeSelectOption } from '@egen/ui-kit/components/ui/native-select';
import type { Paged } from '../../data/ports';
import type { Assignment, Employment, Job, Person, Position, PositionOccupancy } from '../../domain/hr';
import type { DimensionSnapshot, OrganizationDimension } from '../../domain/dimensions';
import { isAssignmentInEffectAt, personDisplayName } from '../../domain/hr';
import { todayDateOnly, type DateOnly } from '../../domain/dates';
import { useRhPorts } from '../../shared/rh-data.context';
import { RhAtDate } from '../../shared/rh-at-date.component';
import { RhField } from '../../shared/rh-field.component';
import { formatDate, formatFte } from '../../shared/format';
import { RhPage } from '../../shared/rh-page.component';
import { RhEmpty, RhError, RhLoading } from '../../shared/rh-page-state';

interface PosteDetail {
  position: Position;
  job: Job | null;
  snapshot: DimensionSnapshot;
  path: OrganizationDimension[];
  supervisors: Position[];
  occupancy: PositionOccupancy;
  assignments: Assignment[];
  employments: Paged<Employment>;
  persons: Paged<Person>;
}

const ASSIGNMENT_KINDS = ['primary', 'secondary', 'interim'] as const;

export default function PosteDetailPage() {
  const { t } = useTranslation();
  const { id } = useParams<{ id: string }>();
  const ports = useRhPorts();
  const { mutate } = useSWRConfig();
  const [at, setAt] = useState<DateOnly>(todayDateOnly());
  const [form, setForm] = useState({ employmentId: '', kind: 'primary' as Assignment['kind'], startDate: todayDateOnly(), endDate: '', fte: '1' });
  const [closingId, setClosingId] = useState<string | null>(null);
  const [closeEndDate, setCloseEndDate] = useState<DateOnly>(todayDateOnly());
  const [error, setError] = useState<string | null>(null);

  const { data, error: loadError, isLoading } = useSWR<PosteDetail>(
    id ? ['rh/poste-detail', id, at] : null,
    async () => {
      const position = await ports.repositories.positions.get(id!);
      const [job, snapshot, path, occupancy, assignments, employments, persons] = await Promise.all([
        ports.repositories.jobs.get(position.jobId).catch(() => null),
        ports.repositories.dimensions.snapshot(),
        ports.repositories.dimensions.path(position.dimensionId, at),
        ports.repositories.positions.occupancy(position.id, at),
        ports.repositories.assignments.listByPosition(position.id),
        ports.repositories.employments.list({ page: 1, pageSize: 500 }),
        ports.repositories.persons.list({ page: 1, pageSize: 500 }),
      ]);

      // Chaîne de supervision : on remonte reportsToPositionId.
      const supervisors: Position[] = [];
      const seen = new Set<string>([position.id]);
      let current = position.reportsToPositionId ?? null;
      while (current && !seen.has(current) && supervisors.length < 20) {
        seen.add(current);
        const supervisor = await ports.repositories.positions.get(current).catch(() => null);
        if (!supervisor) break;
        supervisors.push(supervisor);
        current = supervisor.reportsToPositionId ?? null;
      }

      return { position, job, snapshot, path, supervisors, occupancy, assignments, employments, persons };
    },
  );

  const refresh = () => mutate((key) => Array.isArray(key) && typeof key[0] === 'string' && key[0].startsWith('rh/'));

  const employmentLabel = (employmentId: string) => {
    const employment = data?.employments.items.find((item) => item.id === employmentId);
    const person = employment ? data?.persons.items.find((item) => item.id === employment.personId) : undefined;
    return person ? personDisplayName(person) : employmentId;
  };

  const submitAssignment = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!id) return;
    setError(null);
    try {
      await ports.commands.assignPosition({
        employmentId: form.employmentId,
        positionId: id,
        kind: form.kind,
        startDate: form.startDate,
        endDate: form.endDate || null,
        fte: Number(form.fte),
      });
      setForm({ ...form, employmentId: '', endDate: '' });
      refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    }
  };

  const submitClose = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!closingId) return;
    setError(null);
    try {
      await ports.commands.closeAssignment({ assignmentId: closingId, endDate: closeEndDate });
      setClosingId(null);
      refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    }
  };

  const closePosition = async () => {
    if (!id || !data) return;
    setError(null);
    try {
      await ports.commands.closePosition({ positionId: id, validTo: at });
      refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    }
  };

  if (!id) return <RhPage title={t('rhPostesDetailTitle')}><RhEmpty title={t('rhCommonEmpty')} /></RhPage>;
  if (isLoading) return <RhPage title={t('rhPostesDetailTitle')}><RhLoading /></RhPage>;
  if (loadError) return <RhPage title={t('rhPostesDetailTitle')}><RhError error={loadError} /></RhPage>;
  if (!data) return <RhPage title={t('rhPostesDetailTitle')}><RhEmpty title={t('rhCommonEmpty')} /></RhPage>;

  const { position, job, snapshot, path, supervisors, occupancy, assignments } = data;
  const dimension = snapshot.dimensions.find((item) => item.id === position.dimensionId);

  return (
    <RhPage title={`${position.code} — ${position.title}`}>
      <div className="flex flex-wrap items-center gap-3">
        <RhAtDate value={at} onChange={setAt} />
        {position.status !== 'CLOSED' ? (
          <Button type="button" variant="outline" size="sm" onClick={() => void closePosition()}>
            {t('rhPostesClosePosition')}
          </Button>
        ) : null}
      </div>

      <Section title={t('rhPostesInformation')}>
        <div className="grid gap-3 text-sm md:grid-cols-3">
          <div><span className="text-muted-foreground">{t('rhPostesCode')} :</span> {position.code}</div>
          <div><span className="text-muted-foreground">{t('rhMetiersName')} :</span> {job ? `${job.code} — ${job.name}` : position.jobId}</div>
          <div>
            <span className="text-muted-foreground">{t('rhPostesDimension')} :</span>{' '}
            {dimension ? `${dimension.code} — ${dimension.name}` : position.dimensionId}
          </div>
          <div><span className="text-muted-foreground">{t('rhCommonStartDate')} :</span> {formatDate(position.validFrom)}</div>
          <div><span className="text-muted-foreground">{t('rhCommonEndDate')} :</span> {formatDate(position.validTo)}</div>
          <div>
            <span className="text-muted-foreground">{t('rhCommonStatus')} :</span>{' '}
            <Badge variant={occupancy.vacant ? 'outline' : 'secondary'}>
              {occupancy.vacant ? t('rhPostesVacant') : t('rhPostesOccupied')}
            </Badge>
          </div>
        </div>
        {path.length > 0 ? (
          <p className="mt-3 text-sm text-muted-foreground">
            {t('rhPostesPath')} : {path.map((item) => item.code).join(' / ')}
          </p>
        ) : null}
        {supervisors.length > 0 ? (
          <p className="mt-1 text-sm text-muted-foreground">
            {t('rhPostesSupervisors')} : {supervisors.map((item) => `${item.code} — ${item.title}`).join(' → ')}
          </p>
        ) : null}
      </Section>

      <Section title={t('rhPostesOccupantsAt', { date: formatDate(at) })}>
        {occupancy.occupants.length === 0 ? (
          <RhEmpty title={t('rhCommonEmpty')} />
        ) : (
          <ul className="space-y-2">
            {occupancy.occupants.map((occupant) => (
              <li key={occupant.assignment.id} className="flex flex-wrap items-center gap-2 rounded-lg border border-border px-3 py-2 text-sm">
                <Badge variant={occupant.assignment.kind === 'primary' ? 'default' : 'secondary'}>{occupant.assignment.kind}</Badge>
                <span className="font-medium">{personDisplayName(occupant.person)}</span>
                <span className="text-muted-foreground">
                  {formatDate(occupant.assignment.startDate)} → {formatDate(occupant.assignment.endDate)} · {formatFte(occupant.assignment.fte)}
                </span>
              </li>
            ))}
          </ul>
        )}
      </Section>

      <Section title={t('rhPostesAssignments')} count={assignments.length}>
        <div className="mb-4 flex justify-end">
          <Dialog>
            <DialogTrigger asChild>
              <Button type="button">{t('rhPostesNewAssignment')}</Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-lg">
              <form onSubmit={submitAssignment}>
                <DialogHeader>
                  <DialogTitle>{t('rhPostesNewAssignment')}</DialogTitle>
                  <DialogDescription>{t('rhPostesNewAssignmentDescription')}</DialogDescription>
                </DialogHeader>
                <div className="grid gap-4 py-4">
                  <RhField label={t('rhEmploisPerson')} htmlFor="assign-employment" required>
                    <NativeSelect id="assign-employment" value={form.employmentId} onChange={(e) => setForm({ ...form, employmentId: e.target.value })} required wrapperClassName="w-full">
                      <NativeSelectOption value="">{t('rhCommonChoose')}</NativeSelectOption>
                      {data.employments.items.map((employment) => (
                        <NativeSelectOption key={employment.id} value={employment.id}>
                          {employmentLabel(employment.id)} — {employment.contractType}
                        </NativeSelectOption>
                      ))}
                    </NativeSelect>
                  </RhField>
                  <div className="grid grid-cols-3 gap-4">
                    <RhField label={t('rhCommonKind')} htmlFor="assign-kind" required>
                      <NativeSelect id="assign-kind" value={form.kind} onChange={(e) => setForm({ ...form, kind: e.target.value as Assignment['kind'] })} wrapperClassName="w-full">
                        {ASSIGNMENT_KINDS.map((kind) => (
                          <NativeSelectOption key={kind} value={kind}>{kind}</NativeSelectOption>
                        ))}
                      </NativeSelect>
                    </RhField>
                    <RhField label={t('rhCommonStartDate')} htmlFor="assign-start" required>
                      <Input id="assign-start" type="date" value={form.startDate} onChange={(e) => setForm({ ...form, startDate: e.target.value })} required />
                    </RhField>
                    <RhField label={t('rhAssignmentsFte')} htmlFor="assign-fte" required>
                      <Input id="assign-fte" type="number" min="0.01" max="1" step="0.05" value={form.fte} onChange={(e) => setForm({ ...form, fte: e.target.value })} required />
                    </RhField>
                  </div>
                  <RhField label={t('rhCommonEndDate')} htmlFor="assign-end">
                    <Input id="assign-end" type="date" value={form.endDate} onChange={(e) => setForm({ ...form, endDate: e.target.value })} />
                  </RhField>
                  {error ? <p className="text-sm text-destructive">{error}</p> : null}
                </div>
                <DialogFooter>
                  <DialogTrigger asChild>
                    <Button type="button" variant="outline">{t('rhCommonCancel')}</Button>
                  </DialogTrigger>
                  <Button type="submit">{t('rhCommonSave')}</Button>
                </DialogFooter>
              </form>
            </DialogContent>
          </Dialog>
        </div>

        {assignments.length === 0 ? (
          <RhEmpty title={t('rhCommonEmpty')} />
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>{t('rhEmploisPerson')}</TableHead>
                <TableHead>{t('rhCommonKind')}</TableHead>
                <TableHead>{t('rhCommonStartDate')}</TableHead>
                <TableHead>{t('rhCommonEndDate')}</TableHead>
                <TableHead>{t('rhAssignmentsFte')}</TableHead>
                <TableHead>{t('rhCommonStatus')}</TableHead>
                <TableHead />
              </TableRow>
            </TableHeader>
            <TableBody>
              {assignments.map((assignment) => {
                const inEffect = isAssignmentInEffectAt(assignment, at);
                return (
                  <TableRow key={assignment.id}>
                    <TableCell>{employmentLabel(assignment.employmentId)}</TableCell>
                    <TableCell><Badge variant={assignment.kind === 'primary' ? 'default' : 'secondary'}>{assignment.kind}</Badge></TableCell>
                    <TableCell>{formatDate(assignment.startDate)}</TableCell>
                    <TableCell>{formatDate(assignment.endDate)}</TableCell>
                    <TableCell>{formatFte(assignment.fte)}</TableCell>
                    <TableCell>
                      <Badge variant={inEffect ? 'secondary' : 'outline'}>{inEffect ? t('rhCommonActive') : assignment.status}</Badge>
                    </TableCell>
                    <TableCell>
                      {assignment.status !== 'ENDED' && assignment.status !== 'CANCELLED' ? (
                        <Button type="button" variant="ghost" size="sm" onClick={() => { setClosingId(assignment.id); setCloseEndDate(todayDateOnly()); setError(null); }}>
                          {t('rhCommonClose')}
                        </Button>
                      ) : null}
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        )}
      </Section>

      <Dialog open={closingId !== null} onOpenChange={(open) => { if (!open) setClosingId(null); }}>
        <DialogContent className="sm:max-w-md">
          <form onSubmit={submitClose}>
            <DialogHeader>
              <DialogTitle>{t('rhAssignmentsClose')}</DialogTitle>
              <DialogDescription>{t('rhAssignmentsCloseDescription')}</DialogDescription>
            </DialogHeader>
            <div className="grid gap-4 py-4">
              <RhField label={t('rhCommonEndDate')} htmlFor="close-end" required>
                <Input id="close-end" type="date" value={closeEndDate} onChange={(e) => setCloseEndDate(e.target.value)} required />
              </RhField>
              {error ? <p className="text-sm text-destructive">{error}</p> : null}
            </div>
            <DialogFooter>
              <DialogClose asChild>
                <Button type="button" variant="outline">{t('rhCommonCancel')}</Button>
              </DialogClose>
              <Button type="submit">{t('rhCommonConfirm')}</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </RhPage>
  );
}
