import { listAll } from '../../shared/list-all';
import { StatusName } from '../../shared/status-name';
import { ContractTypeOptions, useContractTypes } from '../../shared/contract-types';
import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { proposalStatus, type Proposal } from '../../domain/recrutement/proposal';
import { Link } from 'react-router-dom';
import useSWR, { useSWRConfig } from 'swr';
import {
  Badge,
  Button,
  Input,
  Section,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@egen/ui-kit';
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '../../shared/rh-dialog';
import { NativeSelect, NativeSelectOption } from '@egen/ui-kit/components/ui/native-select';
import type { ApplicationStage, JobApplication, JobOpening } from '../../domain/recruitment';
import type { PositionListItem } from '../../data/ports';
import type { Employment, JobFunction, PositionEmployment, PersonGender } from '../../domain/hr';
import { todayDateOnly } from '../../domain/dates';
import { useRhAccess, useRhPorts, useRhRole } from '../../shared/rh-data.context';
import { RhField } from '../../shared/rh-field.component';
import { formatDate } from '../../shared/format';
import { RhPage } from '../../shared/rh-page.component';
import { RhEmpty, RhError, RhForbidden, RhLoading } from '../../shared/rh-page-state';

interface RecrutementData {
  openings: JobOpening[];
  applications: JobApplication[];
  positions: PositionListItem[];
  positionFunctions: PositionEmployment[];
  jobFunctions: JobFunction[];
  dimensions: { id: string; code: string; name: string }[];
  legalEmployers: { id: string; code: string; name: string }[];
  proposals: Proposal[];
}

const NEXT_STAGE: Partial<Record<ApplicationStage, ApplicationStage>> = {
  APPLIED: 'SCREENING',
  SCREENING: 'INTERVIEW',
  INTERVIEW: 'OFFER',
};

export default function RecrutementPage() {
  const { t } = useTranslation();
  const ports = useRhPorts();
  const access = useRhAccess();
  const role = useRhRole();
  const { contractTypes } = useContractTypes();
  const { mutate } = useSWRConfig();
  const [selectedOpening, setSelectedOpening] = useState('');
  const [openingForm, setOpeningForm] = useState({
    code: '',
    title: '',
    positionId: '',
    openings: '1',
    targetStartDate: '',
  });
  const [appForm, setAppForm] = useState({ firstName: '', lastName: '', email: '', phone: '' });
  const [hireForm, setHireForm] = useState({
    applicationId: '',
    legalEmployerDimensionId: '',
    contractType: 'CDI' as Employment['contractType'],
    startDate: '',
    weeklyHours: '40',
    gender: '' as PersonGender | '',
    endDate: '',
    termReason: '',
    fte: '1',
    functionId: '',
  });
  const [hireOpen, setHireOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const allowed = access.can('view', 'talents') || access.can('view', 'rh');

  const {
    data,
    error: loadError,
    isLoading,
  } = useSWR<RecrutementData>(allowed ? ['rh/recrutement', role] : null, async () => {
    const [openings, applications, positions, positionFunctions, jobFunctions, snapshot] = await Promise.all([
      listAll((page) => ports.repositories.openings.list(page)),
      listAll((page) => ports.repositories.applications.list(page)),
      listAll((page) => ports.repositories.positions.list(page)),
      listAll((page) => ports.repositories.positionEmployments.list(page)),
      listAll((page) => ports.repositories.jobFunctions.list(page)),
      ports.repositories.dimensions.snapshot(),
    ]);
    const dimensions = snapshot.dimensions.map((dimension) => ({
      id: dimension.id,
      code: dimension.code,
      name: dimension.name,
    }));
    const legalEmployers = dimensions.filter(
      (dimension) => snapshot.dimensions.find((item) => item.id === dimension.id)?.isLegalEmployer,
    );
    return {
      openings: openings.items,
      applications: applications.items,
      positions: positions.items,
      positionFunctions: positionFunctions.items,
      jobFunctions: jobFunctions.items,
      dimensions,
      legalEmployers,
      proposals: access.can('update', 'recrutement') ? (await ports.commands.getEvaluationBoard()).proposals : [],
    };
  });

  const refresh = () => void mutate((key) => Array.isArray(key) && String(key[0]).startsWith('rh/'));

  const dimensionName = (id: string) => {
    const dim = data?.dimensions.find((item) => item.id === id);
    return dim ? `${dim.code} — ${dim.name}` : id;
  };

  const positionOf = (opening: JobOpening) => data?.positions.find((item) => item.id === opening.positionId);
  // Emploi principal du poste (position_employment), pour affichage seul.
  const primaryFunctionOf = (positionId: string) => {
    const link = (data?.positionFunctions ?? []).find(
      (item) => item.positionId === positionId && item.primary && item.validTo === null,
    );
    if (!link) return '';
    const fn = data?.jobFunctions.find((item) => item.id === link.functionId);
    return fn ? `${fn.code} — ${fn.name}` : link.functionId;
  };
  const positionLabel = (position: PositionListItem) => {
    const fn = primaryFunctionOf(position.id);
    return `${position.code} — ${position.title}${fn ? ` · ${fn}` : ''}${position.occupancy.vacant ? ` (${t('rhPostesVacant')})` : ` (${t('rhPostesOccupied')})`}`;
  };

  // Embauche : terme exigé pour un contrat à durée limitée, emploi exercé si le poste en a plusieurs.
  const limited = Boolean(contractTypes.find((type) => type.code === hireForm.contractType)?.maxMonths);
  const hireOpening = data?.openings.find(
    (opening) => opening.id === data.applications.find((a) => a.id === hireForm.applicationId)?.openingId,
  );
  const hireFunctions = (data?.positionFunctions ?? []).filter(
    (link) => link.positionId === hireOpening?.positionId && link.validTo === null,
  );
  const functionLabel = (link: PositionEmployment) =>
    data?.jobFunctions.find((fn) => fn.id === link.functionId)?.name ?? link.functionId;

  const run = async (action: () => Promise<unknown>, close?: () => void) => {
    setError(null);
    try {
      await action();
      close?.();
      refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    }
  };

  const visibleApplications =
    data?.applications.filter((application) => !selectedOpening || application.openingId === selectedOpening) ?? [];
  const openingTitle = (openingId: string) => data?.openings.find((item) => item.id === openingId)?.title ?? openingId;

  if (!allowed)
    return (
      <RhPage title={t('rhRecrutementTitle')}>
        <RhForbidden />
      </RhPage>
    );
  if (isLoading)
    return (
      <RhPage title={t('rhRecrutementTitle')}>
        <RhLoading />
      </RhPage>
    );
  if (loadError)
    return (
      <RhPage title={t('rhRecrutementTitle')}>
        <RhError error={loadError} />
      </RhPage>
    );
  if (!data)
    return (
      <RhPage title={t('rhRecrutementTitle')}>
        <RhEmpty title={t('rhCommonEmpty')} />
      </RhPage>
    );

  return (
    <RhPage
      title={t('rhRecrutementTitle')}
      actions={
        <>
          <Button asChild variant="outline">
            <Link to="/rh/recrutement/besoins">{t('rhNeeds')}</Link>
          </Button>
          <Button asChild variant="outline">
            <Link to="/rh/recrutement/suivi">{t('rhTracking')}</Link>
          </Button>
        </>
      }
    >
      <Section title={t('rhRecrutementOpenings')} count={data.openings.length}>
        <div className="mb-4 flex flex-wrap items-end gap-3">
          <RhField label={t('rhRecrutementNewOpening')} htmlFor="op-code">
            <div className="flex flex-wrap gap-2">
              <Input
                id="op-code"
                placeholder={t('rhLeaveTypeCode')}
                value={openingForm.code}
                onChange={(e) => setOpeningForm({ ...openingForm, code: e.target.value })}
                className="w-32"
              />
              <Input
                placeholder={t('rhRecrutementOpeningTitle')}
                value={openingForm.title}
                onChange={(e) => setOpeningForm({ ...openingForm, title: e.target.value })}
                className="w-64"
              />
              <NativeSelect
                value={openingForm.positionId}
                onChange={(e) => setOpeningForm({ ...openingForm, positionId: e.target.value })}
                aria-label={t('rhRecrutementPosition')}
                wrapperClassName="w-72"
                required
              >
                <NativeSelectOption value="">{t('rhRecrutementPosition')}</NativeSelectOption>
                {data.positions.map((position) => (
                  <NativeSelectOption key={position.id} value={position.id}>
                    {positionLabel(position)}
                  </NativeSelectOption>
                ))}
              </NativeSelect>
              <Input
                type="number"
                min={1}
                value={openingForm.openings}
                onChange={(e) => setOpeningForm({ ...openingForm, openings: e.target.value })}
                aria-label={t('rhRecrutementOpeningsCount')}
                className="w-20"
              />
              <Input
                type="date"
                value={openingForm.targetStartDate}
                onChange={(e) => setOpeningForm({ ...openingForm, targetStartDate: e.target.value })}
                aria-label={t('rhRecrutementTargetStart')}
                className="w-40"
              />
              <Button
                type="button"
                size="sm"
                onClick={() =>
                  void run(() =>
                    ports.commands.createOpening({
                      code: openingForm.code,
                      title: openingForm.title || undefined,
                      positionId: openingForm.positionId,
                      openings: Number(openingForm.openings) || 1,
                      targetStartDate: openingForm.targetStartDate || undefined,
                    }),
                  )
                }
              >
                +
              </Button>
            </div>
          </RhField>
        </div>
        {data.openings.length === 0 ? (
          <RhEmpty title={t('rhCommonEmpty')} />
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>{t('rhLeaveTypeCode')}</TableHead>
                <TableHead>{t('rhRecrutementOpeningTitle')}</TableHead>
                <TableHead>{t('rhRecrutementPosition')}</TableHead>
                <TableHead>{t('rhPostesDimension')}</TableHead>
                <TableHead>{t('rhRecrutementFunction')}</TableHead>
                <TableHead>{t('rhRecrutementOpeningsCount')}</TableHead>
                <TableHead>{t('rhRecrutementTargetStart')}</TableHead>
                <TableHead>{t('rhCommonStatus')}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {data.openings.map((opening) => (
                <TableRow key={opening.id}>
                  <TableCell className="font-medium">{opening.code}</TableCell>
                  <TableCell>
                    <button
                      type="button"
                      className="text-primary underline-offset-4 hover:underline"
                      onClick={() => setSelectedOpening(selectedOpening === opening.id ? '' : opening.id)}
                    >
                      {opening.title}
                    </button>
                  </TableCell>
                  <TableCell>
                    {positionOf(opening) ? `${positionOf(opening)!.code} — ${positionOf(opening)!.title}` : '—'}
                  </TableCell>
                  <TableCell>{positionOf(opening) ? dimensionName(positionOf(opening)!.dimensionId) : '—'}</TableCell>
                  <TableCell>{positionOf(opening) ? primaryFunctionOf(positionOf(opening)!.id) || '—' : '—'}</TableCell>
                  <TableCell>{opening.openings}</TableCell>
                  <TableCell>{opening.targetStartDate ? formatDate(opening.targetStartDate) : '—'}</TableCell>
                  <TableCell>
                    <Badge variant={opening.status === 'OPEN' ? 'secondary' : 'outline'}>
                      <StatusName code={opening.status} />
                    </Badge>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </Section>

      <Section
        title={t('rhRecrutementApplications')}
        count={visibleApplications.length}
        actions={
          selectedOpening ? (
            <div className="flex gap-2">
              <Input
                placeholder={t('rhPersonnesFirstName')}
                value={appForm.firstName}
                onChange={(e) => setAppForm({ ...appForm, firstName: e.target.value })}
                className="w-32"
              />
              <Input
                placeholder={t('rhPersonnesLastName')}
                value={appForm.lastName}
                onChange={(e) => setAppForm({ ...appForm, lastName: e.target.value })}
                className="w-32"
              />
              <Input
                placeholder={t('rhCommonEmail')}
                value={appForm.email}
                onChange={(e) => setAppForm({ ...appForm, email: e.target.value })}
                className="w-48"
              />
              <Button
                type="button"
                size="sm"
                onClick={() =>
                  void run(
                    () =>
                      ports.commands.createApplication({
                        openingId: selectedOpening,
                        firstName: appForm.firstName,
                        lastName: appForm.lastName,
                        email: appForm.email || undefined,
                        phone: appForm.phone || undefined,
                      }),
                    () => setAppForm({ firstName: '', lastName: '', email: '', phone: '' }),
                  )
                }
              >
                {t('rhRecrutementAddCandidate')}
              </Button>
            </div>
          ) : undefined
        }
      >
        {visibleApplications.length === 0 ? (
          <RhEmpty title={t('rhCommonEmpty')} />
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>{t('rhRecrutementCandidate')}</TableHead>
                <TableHead>{t('rhRecrutementOpening')}</TableHead>
                <TableHead>{t('rhCommonStatus')}</TableHead>
                <TableHead>{t('rhRecrutementInterviews')}</TableHead>
                <TableHead>{t('rhCommonActions')}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {visibleApplications.map((application) => {
                const next = NEXT_STAGE[application.stage];
                const terminal =
                  application.stage === 'HIRED' ||
                  application.stage === 'REJECTED' ||
                  application.stage === 'WITHDRAWN';
                return (
                  <TableRow key={application.id}>
                    <TableCell className="font-medium">
                      {application.firstName} {application.lastName}
                    </TableCell>
                    <TableCell>{openingTitle(application.openingId)}</TableCell>
                    <TableCell>
                      <Badge
                        variant={
                          application.stage === 'HIRED'
                            ? 'secondary'
                            : application.stage === 'REJECTED'
                              ? 'destructive'
                              : 'outline'
                        }
                      >
                        <StatusName code={application.stage} />
                      </Badge>
                    </TableCell>
                    <TableCell>{application.interviews.length}</TableCell>
                    <TableCell>
                      <div className="flex flex-wrap gap-2">
                        {next ? (
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            onClick={() =>
                              void run(() =>
                                ports.commands.advanceApplication({ applicationId: application.id, stage: next }),
                              )
                            }
                          >
                            {t('rhRecrutementAdvance')} → <StatusName code={next} />
                          </Button>
                        ) : null}
                        {!terminal ? (
                          <>
                            <Button
                              type="button"
                              size="sm"
                              variant="ghost"
                              onClick={() =>
                                void run(() =>
                                  ports.commands.addInterview({
                                    applicationId: application.id,
                                    at: `${todayDateOnly()}T14:00`,
                                    kind: 'entretien',
                                  }),
                                )
                              }
                            >
                              {t('rhRecrutementAddInterview')}
                            </Button>
                            <Button
                              type="button"
                              size="sm"
                              variant="ghost"
                              onClick={() =>
                                void run(() =>
                                  ports.commands.advanceApplication({
                                    applicationId: application.id,
                                    stage: 'REJECTED',
                                    rejectionReason: 'non retenu',
                                  }),
                                )
                              }
                            >
                              {t('rhValidationsReject')}
                            </Button>
                            {application.stage === 'OFFER' ? (
                              <Button
                                type="button"
                                size="sm"
                                onClick={() => {
                                  // Les conditions acceptées pré-remplissent l'embauche.
                                  const accepted = data.proposals.find(
                                    (p) =>
                                      p.applicationKey === `EXTERNAL:${application.id}` &&
                                      proposalStatus(p, todayDateOnly()) === 'ACCEPTED',
                                  )?.terms;
                                  setHireForm({
                                    applicationId: application.id,
                                    legalEmployerDimensionId: '',
                                    contractType: accepted?.contractType ?? 'CDI',
                                    startDate: accepted?.startDate ?? todayDateOnly(),
                                    weeklyHours: '40',
                                    gender: '',
                                    endDate: accepted?.endDate ?? '',
                                    termReason: accepted?.termReason ?? '',
                                    fte: String(accepted?.fte ?? 1),
                                    functionId: '',
                                  });
                                  setHireOpen(true);
                                }}
                              >
                                {t('rhRecrutementHire')}
                              </Button>
                            ) : null}
                          </>
                        ) : null}
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        )}
        {error ? <p className="mt-3 text-sm text-destructive">{error}</p> : null}
      </Section>

      <Dialog open={hireOpen} onOpenChange={setHireOpen}>
        <DialogContent className="sm:max-w-lg">
          <form
            onSubmit={(event) => {
              event.preventDefault();
              void run(
                () =>
                  ports.commands.hireApplication({
                    applicationId: hireForm.applicationId,
                    legalEmployerDimensionId: hireForm.legalEmployerDimensionId,
                    contractType: hireForm.contractType,
                    startDate: hireForm.startDate,
                    weeklyHours: Number(hireForm.weeklyHours) || undefined,
                    gender: hireForm.gender || undefined,
                    endDate: hireForm.contractType === 'CDI' ? undefined : hireForm.endDate || undefined,
                    termReason: limited && !hireForm.endDate ? hireForm.termReason || undefined : undefined,
                    fte: Number(hireForm.fte) || undefined,
                    functionId: hireForm.functionId || undefined,
                  }),
                () => setHireOpen(false),
              );
            }}
          >
            <DialogHeader>
              <DialogTitle>{t('rhRecrutementHire')}</DialogTitle>
              <DialogDescription>{t('rhRecrutementHireDescription')}</DialogDescription>
            </DialogHeader>
            <div className="grid gap-4 py-4">
              <RhField label={t('rhEmploisEmployer')} htmlFor="hire-employer" required>
                <NativeSelect
                  id="hire-employer"
                  value={hireForm.legalEmployerDimensionId}
                  onChange={(e) => setHireForm({ ...hireForm, legalEmployerDimensionId: e.target.value })}
                  required
                >
                  <NativeSelectOption value="">{t('rhCommonChoose')}</NativeSelectOption>
                  {data.legalEmployers.map((d) => (
                    <NativeSelectOption key={d.id} value={d.id}>
                      {d.code} — {d.name}
                    </NativeSelectOption>
                  ))}
                </NativeSelect>
              </RhField>
              <div className="grid grid-cols-2 gap-4">
                <RhField label={t('rhCommonContractType')} htmlFor="hire-type" required>
                  <NativeSelect
                    id="hire-type"
                    value={hireForm.contractType}
                    onChange={(e) =>
                      setHireForm({ ...hireForm, contractType: e.target.value as Employment['contractType'] })
                    }
                  >
                    <ContractTypeOptions />
                  </NativeSelect>
                </RhField>
                <RhField label={t('rhCommonStartDate')} htmlFor="hire-start" required>
                  <Input
                    id="hire-start"
                    type="date"
                    value={hireForm.startDate}
                    onChange={(e) => setHireForm({ ...hireForm, startDate: e.target.value })}
                    required
                  />
                </RhField>
                {hireForm.contractType !== 'CDI' ? (
                  <RhField label={t('rhCommonEndDate')} htmlFor="hire-end">
                    <Input
                      id="hire-end"
                      type="date"
                      min={hireForm.startDate}
                      value={hireForm.endDate}
                      onChange={(e) => setHireForm({ ...hireForm, endDate: e.target.value })}
                    />
                  </RhField>
                ) : null}
                {limited && !hireForm.endDate ? (
                  <RhField label={t('rhRecrutementTermReason')} htmlFor="hire-term-reason" required>
                    <Input
                      id="hire-term-reason"
                      value={hireForm.termReason}
                      onChange={(e) => setHireForm({ ...hireForm, termReason: e.target.value })}
                      required
                    />
                  </RhField>
                ) : null}
                <RhField label={t('rhAssignmentsFte')} htmlFor="hire-fte" required>
                  <Input
                    id="hire-fte"
                    type="number"
                    min="0.05"
                    max="1"
                    step="0.05"
                    value={hireForm.fte}
                    onChange={(e) => setHireForm({ ...hireForm, fte: e.target.value })}
                    required
                  />
                </RhField>
                {hireFunctions.length > 1 ? (
                  <RhField label={t('rhRecrutementFunction')} htmlFor="hire-function" required>
                    <NativeSelect
                      id="hire-function"
                      value={hireForm.functionId}
                      onChange={(e) => setHireForm({ ...hireForm, functionId: e.target.value })}
                      required
                    >
                      <NativeSelectOption value="">{t('rhCommonChoose')}</NativeSelectOption>
                      {hireFunctions.map((link) => (
                        <NativeSelectOption key={link.functionId} value={link.functionId}>
                          {functionLabel(link)}
                        </NativeSelectOption>
                      ))}
                    </NativeSelect>
                  </RhField>
                ) : null}
                <RhField label={t('rhPersonnesGender')} htmlFor="hire-gender">
                  <NativeSelect
                    id="hire-gender"
                    value={hireForm.gender}
                    onChange={(e) => setHireForm({ ...hireForm, gender: e.target.value as PersonGender | '' })}
                  >
                    <NativeSelectOption value="">{t('rhCommonChoose')}</NativeSelectOption>
                    <NativeSelectOption value="F">{t('rhGender_F')}</NativeSelectOption>
                    <NativeSelectOption value="M">{t('rhGender_M')}</NativeSelectOption>
                    <NativeSelectOption value="OTHER">{t('rhGender_OTHER')}</NativeSelectOption>
                  </NativeSelect>
                </RhField>
              </div>
              {error ? <p className="text-sm text-destructive">{error}</p> : null}
            </div>
            <DialogFooter>
              <DialogClose asChild>
                <Button type="button" variant="outline">
                  {t('rhCommonCancel')}
                </Button>
              </DialogClose>
              <Button type="submit">{t('rhCommonConfirm')}</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </RhPage>
  );
}
