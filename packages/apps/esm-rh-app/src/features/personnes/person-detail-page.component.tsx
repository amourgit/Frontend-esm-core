import React, { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useParams } from 'react-router-dom';
import useSWR, { useSWRConfig } from 'swr';
import { Badge, Button, Checkbox, Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, Input, Section, Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@egen/ui-kit';
import { NativeSelect, NativeSelectOption } from '@egen/ui-kit/components/ui/native-select';
import type { Assignment, Employment, Mandate, Person } from '../../domain/hr';
import { buildPersonTimeline, isAssignmentInEffectAt, isEmploymentInEffectAt, isMandateInEffectAt, personDisplayName } from '../../domain/hr';
import type { DimensionSnapshot } from '../../domain/dimensions';
import { todayDateOnly, type DateOnly } from '../../domain/dates';
import { useRhPorts } from '../../shared/rh-data.context';
import { RhAtDate } from '../../shared/rh-at-date.component';
import { RhField } from '../../shared/rh-field.component';
import { RhTimeline } from '../../shared/rh-timeline.component';
import { formatDate, formatFte } from '../../shared/format';
import { RhPage } from '../../shared/rh-page.component';
import { RhEmpty, RhError, RhLoading } from '../../shared/rh-page-state';

interface PersonDetail {
  person: Person;
  employments: Employment[];
  assignments: Record<string, Assignment[]>;
  mandates: Record<string, Mandate[]>;
  positionTitles: Record<string, string>;
  positionDimensions: Record<string, string>;
  dimensionNames: Record<string, string>;
  snapshot: DimensionSnapshot;
}

const CONTRACT_TYPES = ['CDI', 'CDD', 'STAGE', 'INTERIM', 'CONTRACTOR'] as const;
const MANDATE_TYPES = ['member', 'president', 'secretary', 'responsible', 'representative'] as const;

interface EmploymentForm {
  contractType: Employment['contractType'];
  legalEmployerDimensionId: string;
  startDate: string;
  endDate: string;
  weeklyHours: string;
  positionTitle: string;
}

interface MandateForm {
  employmentId: string;
  dimensionId: string;
  type: Mandate['type'];
  title: string;
  startDate: string;
  endDate: string;
}

const EMPTY_EMPLOYMENT: EmploymentForm = {
  contractType: 'CDI',
  legalEmployerDimensionId: '',
  startDate: '',
  endDate: '',
  weeklyHours: '40',
  positionTitle: '',
};

export default function PersonDetailPage() {
  const { t } = useTranslation();
  const { id } = useParams<{ id: string }>();
  const ports = useRhPorts();
  const { mutate } = useSWRConfig();
  const [employmentForm, setEmploymentForm] = useState<EmploymentForm>(EMPTY_EMPLOYMENT);
  const [employmentOpen, setEmploymentOpen] = useState(false);
  const [mandateForm, setMandateForm] = useState<MandateForm>({ employmentId: '', dimensionId: '', type: 'member', title: '', startDate: '', endDate: '' });
  const [mandateOpen, setMandateOpen] = useState(false);
  const [endingId, setEndingId] = useState<string | null>(null);
  const [endDate, setEndDate] = useState('');
  const [at, setAt] = useState<DateOnly>(todayDateOnly());
  const [showHistory, setShowHistory] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const { data, error: loadError, isLoading } = useSWR<PersonDetail>(
    id ? ['rh/person-detail', id] : null,
    async () => {
      const person = await ports.repositories.persons.get(id!);
      const employments = await ports.repositories.employments.listByPerson(person.id);
      const assignmentEntries = await Promise.all(
        employments.map(async (employment) => [
          employment.id,
          await ports.repositories.assignments.listByEmployment(employment.id),
        ] as const),
      );
      const mandateEntries = await Promise.all(
        employments.map(async (employment) => [
          employment.id,
          await ports.repositories.mandates.listByEmployment(employment.id),
        ] as const),
      );
      const snapshot = await ports.repositories.dimensions.snapshot();
      const dimensionNames = Object.fromEntries(
        snapshot.dimensions.map((dimension) => [dimension.id, `${dimension.code} — ${dimension.name}`]),
      );
      const allAssignments = assignmentEntries.flatMap(([, list]) => list);
      const positionTitles: Record<string, string> = {};
      const positionDimensions: Record<string, string> = {};
      await Promise.all(
        [...new Set(allAssignments.map((assignment) => assignment.positionId))].map(async (positionId) => {
          const position = await ports.repositories.positions.get(positionId);
          positionTitles[positionId] = `${position.code} — ${position.title}`;
          positionDimensions[positionId] = position.dimensionId;
        }),
      );
      return {
        person,
        employments,
        assignments: Object.fromEntries(assignmentEntries),
        mandates: Object.fromEntries(mandateEntries),
        positionTitles,
        positionDimensions,
        dimensionNames,
        snapshot,
      };
    },
  );

  const refresh = () => mutate((key) => Array.isArray(key) && key[0] === 'rh/person-detail');

  const timeline = useMemo(() => {
    if (!data) return [];
    return buildPersonTimeline(
      data.employments,
      Object.values(data.assignments).flat(),
      Object.values(data.mandates).flat(),
    );
  }, [data]);

  const legalEmployers = useMemo(
    () => (data?.snapshot.dimensions ?? []).filter((dimension) => dimension.isLegalEmployer),
    [data],
  );

  const visibleEmployments = useMemo(() => {
    if (!data) return [];
    if (showHistory) return data.employments;
    return data.employments.filter((employment) => isEmploymentInEffectAt(employment, at));
  }, [data, at, showHistory]);

  const visibleAssignments = (employmentId: string): Assignment[] => {
    const list = data?.assignments[employmentId] ?? [];
    return showHistory ? list : list.filter((assignment) => isAssignmentInEffectAt(assignment, at));
  };

  const visibleMandates = (employmentId: string): Mandate[] => {
    const list = data?.mandates[employmentId] ?? [];
    return showHistory ? list : list.filter((mandate) => isMandateInEffectAt(mandate, at));
  };

  const submitEmployment = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!id) return;
    setError(null);
    try {
      await ports.commands.createEmployment({
        personId: id,
        legalEmployerDimensionId: employmentForm.legalEmployerDimensionId,
        contractType: employmentForm.contractType,
        startDate: employmentForm.startDate,
        endDate: employmentForm.endDate || null,
        weeklyHours: employmentForm.weeklyHours ? Number(employmentForm.weeklyHours) : undefined,
        positionTitle: employmentForm.positionTitle || undefined,
      });
      setEmploymentForm(EMPTY_EMPLOYMENT);
      setEmploymentOpen(false);
      refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    }
  };

  const submitMandate = async (event: React.FormEvent) => {
    event.preventDefault();
    setError(null);
    try {
      await ports.commands.createMandate({
        employmentId: mandateForm.employmentId,
        dimensionId: mandateForm.dimensionId,
        type: mandateForm.type,
        title: mandateForm.title || undefined,
        startDate: mandateForm.startDate,
        endDate: mandateForm.endDate || null,
      });
      setMandateForm({ ...mandateForm, title: '', endDate: '' });
      setMandateOpen(false);
      refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    }
  };

  const submitEndEmployment = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!endingId || !endDate) return;
    setError(null);
    try {
      await ports.commands.endEmployment({ employmentId: endingId, endDate });
      setEndingId(null);
      refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    }
  };

  if (!id) return <RhPage title={t('rhPersonnesDetailTitle')}><RhEmpty title={t('rhCommonEmpty')} /></RhPage>;
  if (loadError) return <RhPage title={t('rhPersonnesDetailTitle')}><RhError error={loadError} /></RhPage>;
  if (isLoading) return <RhPage title={t('rhPersonnesDetailTitle')}><RhLoading /></RhPage>;
  if (!data) return <RhPage title={t('rhPersonnesDetailTitle')}><RhEmpty title={t('rhCommonEmpty')} /></RhPage>;

  return (
    <RhPage title={personDisplayName(data.person)}>
      <Section title={t('rhPersonnesInformation')}>
        <div className="grid gap-3 text-sm md:grid-cols-3">
          <div><span className="text-muted-foreground">{t('rhPersonnesMatricule')} :</span> {data.person.matricule ?? '—'}</div>
          <div><span className="text-muted-foreground">{t('rhCommonEmail')} :</span> {data.person.email ?? '—'}</div>
          <div><span className="text-muted-foreground">{t('rhCommonStatus')} :</span> <Badge variant="secondary">{data.person.status}</Badge></div>
        </div>
      </Section>

      <div className="flex flex-wrap items-center gap-4">
        <RhAtDate value={at} onChange={setAt} />
        <label className="flex items-center gap-2 text-sm">
          <Checkbox checked={showHistory} onCheckedChange={(checked) => setShowHistory(checked === true)} />
          {t('rhPersonnesShowHistory')}
        </label>
      </div>

      <Section title={t('rhPersonnesTimeline')}>
        <RhTimeline entries={timeline} />
      </Section>

      <Section
        title={t('rhPersonnesEmployments')}
        count={visibleEmployments.length}
        actions={
          <Button type="button" size="sm" onClick={() => { setEmploymentForm({ ...EMPTY_EMPLOYMENT, startDate: new Date().toISOString().slice(0, 10) }); setError(null); setEmploymentOpen(true); }}>
            {t('rhEmploisNew')}
          </Button>
        }
      >
        {visibleEmployments.length === 0 ? <RhEmpty title={t('rhCommonEmpty')} /> : (
          <div className="space-y-4">
            {visibleEmployments.map((employment) => (
              <div key={employment.id} className="rounded-lg border border-border p-4">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge>{employment.contractType}</Badge>
                  <Badge variant="outline">{employment.status}</Badge>
                  <span className="text-sm text-muted-foreground">
                    {data.dimensionNames[employment.legalEmployerDimensionId] ?? employment.legalEmployerDimensionId}
                  </span>
                  {employment.status === 'ACTIVE' || employment.status === 'SCHEDULED' ? (
                    <Button type="button" variant="ghost" size="sm" className="ml-auto" onClick={() => { setEndingId(employment.id); setEndDate(new Date().toISOString().slice(0, 10)); setError(null); }}>
                      {t('rhEmploisEnd')}
                    </Button>
                  ) : null}
                </div>
                <p className="mt-2 text-sm">
                  {employment.positionTitle ? `${employment.positionTitle} · ` : ''}
                  {formatDate(employment.startDate)} → {formatDate(employment.endDate)} · {t('rhCommonWeeklyHours')}: {employment.weeklyHours ?? '—'}
                </p>

                <div className="mt-4">
                  <h3 className="mb-2 text-sm font-semibold">{t('rhPersonnesAssignments')}</h3>
                  {visibleAssignments(employment.id).length === 0 ? (
                    <RhEmpty title={t('rhCommonEmpty')} />
                  ) : (
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>{t('rhAssignmentsPosition')}</TableHead>
                          <TableHead>{t('rhEquipeDimension')}</TableHead>
                          <TableHead>{t('rhCommonKind')}</TableHead>
                          <TableHead>{t('rhCommonStartDate')}</TableHead>
                          <TableHead>{t('rhCommonEndDate')}</TableHead>
                          <TableHead>{t('rhAssignmentsFte')}</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {visibleAssignments(employment.id).map((assignment) => (
                          <TableRow key={assignment.id}>
                            <TableCell>{data.positionTitles[assignment.positionId] ?? assignment.positionId}</TableCell>
                            <TableCell className="max-w-52 truncate">
                              {data.dimensionNames[data.positionDimensions[assignment.positionId] ?? ''] ?? '—'}
                            </TableCell>
                            <TableCell><Badge variant={assignment.kind === 'primary' ? 'default' : 'secondary'}>{assignment.kind}</Badge></TableCell>
                            <TableCell>{formatDate(assignment.startDate)}</TableCell>
                            <TableCell>{formatDate(assignment.endDate)}</TableCell>
                            <TableCell>{formatFte(assignment.fte)}</TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  )}
                </div>

                <div className="mt-4">
                  <div className="mb-2 flex items-center justify-between">
                    <h3 className="text-sm font-semibold">{t('rhPersonnesMandates')}</h3>
                    <Button type="button" variant="ghost" size="sm" onClick={() => { setMandateForm({ ...mandateForm, employmentId: employment.id, startDate: new Date().toISOString().slice(0, 10) }); setError(null); setMandateOpen(true); }}>
                      {t('rhMandatesNew')}
                    </Button>
                  </div>
                  {visibleMandates(employment.id).length === 0 ? (
                    <RhEmpty title={t('rhCommonEmpty')} />
                  ) : (
                    <ul className="space-y-2">
                      {visibleMandates(employment.id).map((mandate: Mandate) => (
                        <li key={mandate.id} className="flex flex-wrap items-center gap-2 rounded-md border border-border px-3 py-2 text-sm">
                          <Badge variant="outline">{mandate.type}</Badge>
                          {mandate.title ?? data.dimensionNames[mandate.dimensionId] ?? mandate.dimensionId} — {formatDate(mandate.startDate)} → {formatDate(mandate.endDate)}
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </Section>

      <Dialog open={employmentOpen} onOpenChange={setEmploymentOpen}>
        <DialogContent className="sm:max-w-lg">
          <form onSubmit={submitEmployment}>
            <DialogHeader>
              <DialogTitle>{t('rhEmploisNew')}</DialogTitle>
              <DialogDescription>{t('rhEmploisNewDescription')}</DialogDescription>
            </DialogHeader>
            <div className="grid gap-4 py-4">
              <div className="grid grid-cols-2 gap-4">
                <RhField label={t('rhCommonContractType')} htmlFor="emp-type" required>
                  <NativeSelect id="emp-type" value={employmentForm.contractType} onChange={(e) => setEmploymentForm({ ...employmentForm, contractType: e.target.value as Employment['contractType'] })} wrapperClassName="w-full">
                    {CONTRACT_TYPES.map((type) => (
                      <NativeSelectOption key={type} value={type}>{type}</NativeSelectOption>
                    ))}
                  </NativeSelect>
                </RhField>
                <RhField label={t('rhEmploisEmployer')} htmlFor="emp-employer" required>
                  <NativeSelect id="emp-employer" value={employmentForm.legalEmployerDimensionId} onChange={(e) => setEmploymentForm({ ...employmentForm, legalEmployerDimensionId: e.target.value })} required wrapperClassName="w-full">
                    <NativeSelectOption value="">{t('rhCommonChoose')}</NativeSelectOption>
                    {legalEmployers.map((dimension) => (
                      <NativeSelectOption key={dimension.id} value={dimension.id}>{dimension.code} — {dimension.name}</NativeSelectOption>
                    ))}
                  </NativeSelect>
                </RhField>
              </div>
              <div className="grid grid-cols-3 gap-4">
                <RhField label={t('rhCommonStartDate')} htmlFor="emp-start" required>
                  <Input id="emp-start" type="date" value={employmentForm.startDate} onChange={(e) => setEmploymentForm({ ...employmentForm, startDate: e.target.value })} required />
                </RhField>
                <RhField label={t('rhCommonEndDate')} htmlFor="emp-end">
                  <Input id="emp-end" type="date" value={employmentForm.endDate} onChange={(e) => setEmploymentForm({ ...employmentForm, endDate: e.target.value })} />
                </RhField>
                <RhField label={t('rhCommonWeeklyHours')} htmlFor="emp-hours">
                  <Input id="emp-hours" type="number" min="1" step="0.5" value={employmentForm.weeklyHours} onChange={(e) => setEmploymentForm({ ...employmentForm, weeklyHours: e.target.value })} />
                </RhField>
              </div>
              <RhField label={t('rhEmploisPositionTitle')} htmlFor="emp-title">
                <Input id="emp-title" value={employmentForm.positionTitle} onChange={(e) => setEmploymentForm({ ...employmentForm, positionTitle: e.target.value })} />
              </RhField>
              {error ? <p className="text-sm text-destructive">{error}</p> : null}
            </div>
            <DialogFooter>
              <DialogClose asChild>
                <Button type="button" variant="outline">{t('rhCommonCancel')}</Button>
              </DialogClose>
              <Button type="submit">{t('rhCommonSave')}</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={mandateOpen} onOpenChange={setMandateOpen}>
        <DialogContent className="sm:max-w-lg">
          <form onSubmit={submitMandate}>
            <DialogHeader>
              <DialogTitle>{t('rhMandatesNew')}</DialogTitle>
              <DialogDescription>{t('rhMandatesNewDescription')}</DialogDescription>
            </DialogHeader>
            <div className="grid gap-4 py-4">
              <RhField label={t('rhEmploisPerson')} htmlFor="mand-employment" required>
                <NativeSelect id="mand-employment" value={mandateForm.employmentId} onChange={(e) => setMandateForm({ ...mandateForm, employmentId: e.target.value })} required wrapperClassName="w-full">
                  <NativeSelectOption value="">{t('rhCommonChoose')}</NativeSelectOption>
                  {data.employments.map((employment) => (
                    <NativeSelectOption key={employment.id} value={employment.id}>
                      {employment.contractType} — {formatDate(employment.startDate)}
                    </NativeSelectOption>
                  ))}
                </NativeSelect>
              </RhField>
              <div className="grid grid-cols-2 gap-4">
                <RhField label={t('rhCommonKind')} htmlFor="mand-type" required>
                  <NativeSelect id="mand-type" value={mandateForm.type} onChange={(e) => setMandateForm({ ...mandateForm, type: e.target.value as Mandate['type'] })} wrapperClassName="w-full">
                    {MANDATE_TYPES.map((type) => (
                      <NativeSelectOption key={type} value={type}>{type}</NativeSelectOption>
                    ))}
                  </NativeSelect>
                </RhField>
                <RhField label={t('rhMandatesDimension')} htmlFor="mand-dimension" required>
                  <NativeSelect id="mand-dimension" value={mandateForm.dimensionId} onChange={(e) => setMandateForm({ ...mandateForm, dimensionId: e.target.value })} required wrapperClassName="w-full">
                    <NativeSelectOption value="">{t('rhCommonChoose')}</NativeSelectOption>
                    {(data?.snapshot.dimensions ?? []).map((dimension) => (
                      <NativeSelectOption key={dimension.id} value={dimension.id}>{dimension.code} — {dimension.name}</NativeSelectOption>
                    ))}
                  </NativeSelect>
                </RhField>
              </div>
              <RhField label={t('rhMandatesTitle')} htmlFor="mand-title">
                <Input id="mand-title" value={mandateForm.title} onChange={(e) => setMandateForm({ ...mandateForm, title: e.target.value })} />
              </RhField>
              <div className="grid grid-cols-2 gap-4">
                <RhField label={t('rhCommonStartDate')} htmlFor="mand-start" required>
                  <Input id="mand-start" type="date" value={mandateForm.startDate} onChange={(e) => setMandateForm({ ...mandateForm, startDate: e.target.value })} required />
                </RhField>
                <RhField label={t('rhCommonEndDate')} htmlFor="mand-end">
                  <Input id="mand-end" type="date" value={mandateForm.endDate} onChange={(e) => setMandateForm({ ...mandateForm, endDate: e.target.value })} />
                </RhField>
              </div>
              {error ? <p className="text-sm text-destructive">{error}</p> : null}
            </div>
            <DialogFooter>
              <DialogClose asChild>
                <Button type="button" variant="outline">{t('rhCommonCancel')}</Button>
              </DialogClose>
              <Button type="submit">{t('rhCommonSave')}</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={endingId !== null} onOpenChange={(open) => { if (!open) setEndingId(null); }}>
        <DialogContent className="sm:max-w-md">
          <form onSubmit={submitEndEmployment}>
            <DialogHeader>
              <DialogTitle>{t('rhEmploisEnd')}</DialogTitle>
              <DialogDescription>{t('rhEmploisEndDescription')}</DialogDescription>
            </DialogHeader>
            <div className="grid gap-4 py-4">
              <RhField label={t('rhCommonEndDate')} htmlFor="emp-end-date" required>
                <Input id="emp-end-date" type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} required />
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
