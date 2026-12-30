import { listAll } from '../../shared/list-all';
import { StatusName } from '../../shared/status-name';
import { ReferenceName, ReferenceOptions } from '../../shared/references';
import { StepHint } from '../../shared/step-hint.component';
import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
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
import { NativeSelect, NativeSelectOption } from '@egen/ui-kit/components/ui/native-select';
import type { ExpenseClaim, RelationCase, WorkIncident } from '../../domain/admin';
import type { DateOnly } from '../../domain/dates';
import type { Assignment, Employment, Person } from '../../domain/hr';
import { personDisplayName } from '../../domain/hr';
import { useRhAccess, useRhPorts, useRhRole } from '../../shared/rh-data.context';
import { formatDate } from '../../shared/format';
import { RhPage } from '../../shared/rh-page.component';
import { RhEmpty, RhError, RhForbidden, RhLoading } from '../../shared/rh-page-state';
import { useEmploymentLabel } from '../../shared/use-employment-label';

interface RecordsData {
  expenseClaims: ExpenseClaim[];
  cases: RelationCase[];
  incidents: WorkIncident[];
  employments: Employment[];
  persons: Person[];
  assignments: Assignment[];
}

const NEXT_CASE_STATUS: Record<string, string | null> = {
  OPEN: 'IN_REVIEW',
  IN_REVIEW: 'RESOLVED',
  RESOLVED: 'CLOSED',
};

export type RecordsDomain = 'frais' | 'relations';

const TITLE_KEYS: Record<RecordsDomain, string> = {
  frais: 'rhExpensesTitle',
  relations: 'navRelations',
};

export default function RecordsPage({ domain }: { domain: RecordsDomain }) {
  const { t } = useTranslation();
  const employmentLabel = useEmploymentLabel();
  const ports = useRhPorts();
  const access = useRhAccess();
  const role = useRhRole();
  const { mutate } = useSWRConfig();
  const subject = access.subject();
  const [expenseForm, setExpenseForm] = useState({ employmentId: '', kind: '', label: '', amount: '', incurredAt: '' });
  const [submitForm, setSubmitForm] = useState<Record<string, string>>({});
  const [caseForm, setCaseForm] = useState({ personId: '', kind: 'GRIEVANCE', subject: '', confidential: false });
  const [incidentForm, setIncidentForm] = useState({
    employmentId: '',
    kind: 'ACCIDENT' as WorkIncident['kind'],
    occurredAt: '',
    description: '',
  });
  const [incidentStatus, setIncidentStatus] = useState<Record<string, WorkIncident['status']>>({});
  const [error, setError] = useState<string | null>(null);
  const allowed = access.can('view', domain) || access.can('view', 'rh');

  const {
    data,
    error: loadError,
    isLoading,
  } = useSWR<RecordsData>(allowed ? ['rh/records', role] : null, async () => {
    const [expenseClaims, cases, incidents, employments, persons, assignments] = await Promise.all([
      listAll((page) => ports.repositories.expenseClaims.list(page)),
      listAll((page) => ports.repositories.relationCases.list(page)),
      listAll((page) => ports.repositories.workIncidents.list(page)),
      listAll((page) => ports.repositories.employments.list(page)),
      listAll((page) => ports.repositories.persons.list(page)),
      listAll((page) => ports.repositories.assignments.list(page)),
    ]);
    return {
      expenseClaims: expenseClaims.items,
      cases: cases.items,
      incidents: incidents.items,
      employments: employments.items,
      persons: persons.items,
      assignments: assignments.items,
    };
  });

  const refresh = () => void mutate((key) => Array.isArray(key) && String(key[0]).startsWith('rh/'));

  const personLabel = (personId: string) => {
    const person = data?.persons.find((item) => item.id === personId);
    return person ? personDisplayName(person) : personId;
  };
  const assignmentLabel = (assignmentId: string) => {
    const assignment = data?.assignments.find((item) => item.id === assignmentId);
    const employment = assignment ? data?.employments.find((e) => e.id === assignment.employmentId) : undefined;
    return employment ? `${employmentLabel(employment.id)} — ${assignment?.kind ?? ''}` : assignmentId;
  };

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

  if (!allowed)
    return (
      <RhPage title={t(TITLE_KEYS[domain])}>
        <RhForbidden />
      </RhPage>
    );
  if (isLoading)
    return (
      <RhPage title={t(TITLE_KEYS[domain])}>
        <RhLoading />
      </RhPage>
    );
  if (loadError)
    return (
      <RhPage title={t(TITLE_KEYS[domain])}>
        <RhError error={loadError} />
      </RhPage>
    );
  if (!data)
    return (
      <RhPage title={t(TITLE_KEYS[domain])}>
        <RhEmpty title={t('rhCommonEmpty')} />
      </RhPage>
    );

  const employmentOptions = data.employments.map((employment) => (
    <NativeSelectOption key={employment.id} value={employment.id}>
      {employmentLabel(employment.id)}
    </NativeSelectOption>
  ));
  const personOptions = data.persons
    .filter((person) => data.employments.some((e) => e.personId === person.id))
    .map((person) => (
    <NativeSelectOption key={person.id} value={person.id}>
      {personDisplayName(person)}
    </NativeSelectOption>
  ));
  const assignmentsFor = (employmentId: string) =>
    data.assignments.filter((assignment) => assignment.employmentId === employmentId);

  return (
    <RhPage title={t(TITLE_KEYS[domain])}>
      {domain === 'frais' ? (
        <Section
          title={t('rhExpensesTitle')}
          count={data.expenseClaims.length}
          actions={
            <div className="flex flex-wrap items-end gap-2">
              <NativeSelect
                value={expenseForm.employmentId}
                onChange={(e) => setExpenseForm({ ...expenseForm, employmentId: e.target.value })}
                aria-label={t('rhLeaveRequestEmployment')}
                wrapperClassName="w-48"
              >
                <NativeSelectOption value="">{t('rhLeaveRequestEmployment')}</NativeSelectOption>
                {employmentOptions}
              </NativeSelect>
              <Input
                placeholder={t('rhExpensesKind')}
                value={expenseForm.kind}
                onChange={(e) => setExpenseForm({ ...expenseForm, kind: e.target.value })}
                className="w-32"
              />
              <Input
                placeholder={t('rhExpensesLabel')}
                value={expenseForm.label}
                onChange={(e) => setExpenseForm({ ...expenseForm, label: e.target.value })}
                className="w-48"
              />
              <Input
                type="number"
                min={0}
                placeholder={t('rhExpensesAmount')}
                value={expenseForm.amount}
                onChange={(e) => setExpenseForm({ ...expenseForm, amount: e.target.value })}
                className="w-28"
              />
              <Input
                type="date"
                value={expenseForm.incurredAt}
                onChange={(e) => setExpenseForm({ ...expenseForm, incurredAt: e.target.value })}
                aria-label={t('rhExpensesIncurredAt')}
                className="w-36"
              />
              <Button
                type="button"
                size="sm"
                onClick={() =>
                  void run(
                    () =>
                      ports.commands.createExpenseClaim({
                        employmentId: expenseForm.employmentId,
                        kind: expenseForm.kind,
                        label: expenseForm.label,
                        amount: Number(expenseForm.amount),
                        incurredAt: expenseForm.incurredAt as DateOnly,
                      }),
                    () => setExpenseForm({ employmentId: '', kind: '', label: '', amount: '', incurredAt: '' }),
                  )
                }
              >
                {t('rhCommonAdd')}
              </Button>
            </div>
          }
        >
          {data.expenseClaims.length === 0 ? (
            <RhEmpty title={t('rhCommonEmpty')} />
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>{t('rhLeaveRequestEmployment')}</TableHead>
                  <TableHead>{t('rhExpensesLabel')}</TableHead>
                  <TableHead>{t('rhExpensesAmount')}</TableHead>
                  <TableHead>{t('rhExpensesIncurredAt')}</TableHead>
                  <TableHead>{t('rhCommonStatus')}</TableHead>
                  <TableHead>{t('rhCommonActions')}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.expenseClaims.map((claim) => (
                  <TableRow key={claim.id}>
                    <TableCell className="font-medium">
                      {employmentLabel(claim.employmentId)}
                      <StepHint request={claim} />
                    </TableCell>
                    <TableCell>
                      {claim.label}
                      <span className="block text-xs text-muted-foreground">{claim.kind}</span>
                    </TableCell>
                    <TableCell>
                      {claim.amount.toLocaleString('fr-FR')} {claim.currency}
                    </TableCell>
                    <TableCell>{formatDate(claim.incurredAt)}</TableCell>
                    <TableCell>
                      <Badge
                        variant={
                          claim.status === 'PAID'
                            ? 'secondary'
                            : claim.status === 'REJECTED'
                              ? 'destructive'
                              : 'outline'
                        }
                      >
                        <StatusName code={claim.status} />
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <div className="flex flex-wrap items-center gap-2">
                        {claim.status === 'DRAFT' ? (
                          <NativeSelect
                            value={submitForm[claim.id] ?? ''}
                            onChange={(e) => setSubmitForm({ ...submitForm, [claim.id]: e.target.value })}
                            aria-label={t('rhExpensesImpute')}
                            wrapperClassName="w-44"
                          >
                            <NativeSelectOption value="">{t('rhExpensesImpute')}</NativeSelectOption>
                            {assignmentsFor(claim.employmentId).map((assignment) => (
                              <NativeSelectOption key={assignment.id} value={assignment.id}>
                                {assignmentLabel(assignment.id)}
                              </NativeSelectOption>
                            ))}
                          </NativeSelect>
                        ) : null}
                        {claim.status === 'DRAFT' && submitForm[claim.id] ? (
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            onClick={() =>
                              void run(() =>
                                ports.commands.submitExpenseClaim({
                                  claimId: claim.id,
                                  assignmentId: submitForm[claim.id],
                                }),
                              )
                            }
                          >
                            {t('rhExpensesSubmit')}
                          </Button>
                        ) : null}
                        {claim.status === 'SUBMITTED' ? (
                          <>
                            <Button
                              type="button"
                              size="sm"
                              variant="outline"
                              onClick={() =>
                                void run(() =>
                                  ports.commands.decideExpenseClaim({
                                    claimId: claim.id,
                                    decision: 'approve',
                                    actorEmploymentId: subject.employmentId,
                                  }),
                                )
                              }
                            >
                              {t('rhValidationsApprove')}
                            </Button>
                            <Button
                              type="button"
                              size="sm"
                              variant="ghost"
                              onClick={() =>
                                void run(() =>
                                  ports.commands.decideExpenseClaim({
                                    claimId: claim.id,
                                    decision: 'reject',
                                    actorEmploymentId: subject.employmentId,
                                  }),
                                )
                              }
                            >
                              {t('rhValidationsReject')}
                            </Button>
                          </>
                        ) : null}
                        {claim.status === 'APPROVED' ? (
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            onClick={() =>
                              void run(() =>
                                ports.commands.decideExpenseClaim({
                                  claimId: claim.id,
                                  decision: 'pay',
                                  actorEmploymentId: subject.employmentId,
                                }),
                              )
                            }
                          >
                            {t('rhExpensesPay')}
                          </Button>
                        ) : null}
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </Section>
      ) : null}
      {domain === 'relations' ? (
        <Section
          title={t('rhRelationsTitle')}
          count={data.cases.length}
          actions={
            <div className="flex flex-wrap items-end gap-2">
              <NativeSelect
                value={caseForm.personId}
                onChange={(e) => setCaseForm({ ...caseForm, personId: e.target.value })}
                aria-label={t('rhPersonnesTitle')}
                wrapperClassName="w-48"
              >
                <NativeSelectOption value="">{t('rhPersonnesTitle')}</NativeSelectOption>
                {personOptions}
              </NativeSelect>
              <NativeSelect
                value={caseForm.kind}
                onChange={(e) => setCaseForm({ ...caseForm, kind: e.target.value })}
                aria-label={t('rhRelationsKind')}
                wrapperClassName="w-40"
              >
                <ReferenceOptions list="caseKind" />
              </NativeSelect>
              <Input
                placeholder={t('rhRelationsSubject')}
                value={caseForm.subject}
                onChange={(e) => setCaseForm({ ...caseForm, subject: e.target.value })}
                className="w-56"
              />
              <label className="flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={caseForm.confidential}
                  onChange={(e) => setCaseForm({ ...caseForm, confidential: e.target.checked })}
                />
                {t('rhRelationsConfidential')}
              </label>
              <Button
                type="button"
                size="sm"
                onClick={() =>
                  void run(
                    () =>
                      ports.commands.createRelationCase({
                        personId: caseForm.personId,
                        kind: caseForm.kind,
                        subject: caseForm.subject,
                        confidential: caseForm.confidential,
                      }),
                    () => setCaseForm({ ...caseForm, subject: '' }),
                  )
                }
              >
                {t('rhCommonAdd')}
              </Button>
            </div>
          }
        >
          {data.cases.length === 0 ? (
            <RhEmpty title={t('rhCommonEmpty')} />
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>{t('rhPersonnesTitle')}</TableHead>
                  <TableHead>{t('rhRelationsSubject')}</TableHead>
                  <TableHead>{t('rhRelationsKind')}</TableHead>
                  <TableHead>{t('rhCommonStatus')}</TableHead>
                  <TableHead>{t('rhRelationsConfidential')}</TableHead>
                  <TableHead>{t('rhCommonActions')}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.cases.map((relationCase) => {
                  const next = NEXT_CASE_STATUS[relationCase.status];
                  return (
                    <TableRow key={relationCase.id}>
                      <TableCell className="font-medium">{personLabel(relationCase.personId)}</TableCell>
                      <TableCell>{relationCase.subject}</TableCell>
                      <TableCell>
                        <Badge variant="outline">
                          <ReferenceName list="caseKind" code={relationCase.kind} />
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <Badge variant={relationCase.status === 'CLOSED' ? 'secondary' : 'outline'}>
                          <StatusName code={relationCase.status} />
                        </Badge>
                      </TableCell>
                      <TableCell>{relationCase.confidential ? t('rhCommonYes') : '—'}</TableCell>
                      <TableCell>
                        {next ? (
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            onClick={() =>
                              void run(() =>
                                ports.commands.transitionRelationCase({
                                  caseId: relationCase.id,
                                  status: next as typeof relationCase.status,
                                }),
                              )
                            }
                          >
                            <StatusName code={next} />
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
      ) : null}
      {domain === 'relations' ? (
        <Section
          title={t('rhIncidentsTitle')}
          description={t('rhIncidentsDescription')}
          count={data.incidents.length}
          actions={
            <div className="flex flex-wrap items-end gap-2">
              <NativeSelect
                value={incidentForm.employmentId}
                onChange={(e) => setIncidentForm({ ...incidentForm, employmentId: e.target.value })}
                aria-label={t('rhLeaveRequestEmployment')}
                wrapperClassName="w-48"
              >
                <NativeSelectOption value="">{t('rhLeaveRequestEmployment')}</NativeSelectOption>
                {employmentOptions}
              </NativeSelect>
              <NativeSelect
                value={incidentForm.kind}
                onChange={(e) => setIncidentForm({ ...incidentForm, kind: e.target.value as WorkIncident['kind'] })}
                aria-label={t('rhIncidentsKind')}
                wrapperClassName="w-44"
              >
                <NativeSelectOption value="ACCIDENT">{t('rhIncidentsKindAccident')}</NativeSelectOption>
                <NativeSelectOption value="OCCUPATIONAL_DISEASE">{t('rhIncidentsKindDisease')}</NativeSelectOption>
              </NativeSelect>
              <Input
                type="date"
                value={incidentForm.occurredAt}
                onChange={(e) => setIncidentForm({ ...incidentForm, occurredAt: e.target.value })}
                aria-label={t('rhIncidentsOccurredAt')}
                className="w-36"
              />
              <Input
                placeholder={t('rhIncidentsDescription')}
                value={incidentForm.description}
                onChange={(e) => setIncidentForm({ ...incidentForm, description: e.target.value })}
                className="w-64"
              />
              <Button
                type="button"
                size="sm"
                onClick={() =>
                  void run(
                    () =>
                      ports.commands.declareWorkIncident({
                        employmentId: incidentForm.employmentId,
                        kind: incidentForm.kind,
                        occurredAt: incidentForm.occurredAt as DateOnly,
                        description: incidentForm.description,
                      }),
                    () => setIncidentForm({ employmentId: '', kind: 'ACCIDENT', occurredAt: '', description: '' }),
                  )
                }
              >
                {t('rhCommonAdd')}
              </Button>
            </div>
          }
        >
          {data.incidents.length === 0 ? (
            <RhEmpty title={t('rhCommonEmpty')} />
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>{t('rhLeaveRequestEmployment')}</TableHead>
                  <TableHead>{t('rhIncidentsKind')}</TableHead>
                  <TableHead>{t('rhIncidentsOccurredAt')}</TableHead>
                  <TableHead>{t('rhIncidentsCnssDue')}</TableHead>
                  <TableHead>{t('rhCommonStatus')}</TableHead>
                  <TableHead>{t('rhCommonActions')}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.incidents.map((incident) => (
                  <TableRow key={incident.id}>
                    <TableCell className="font-medium">{employmentLabel(incident.employmentId)}</TableCell>
                    <TableCell>
                      <Badge variant="outline">
                        {incident.kind === 'ACCIDENT' ? t('rhIncidentsKindAccident') : t('rhIncidentsKindDisease')}
                      </Badge>
                    </TableCell>
                    <TableCell>{formatDate(incident.occurredAt)}</TableCell>
                    <TableCell>{formatDate(incident.declarationDueAt)}</TableCell>
                    <TableCell>
                      <NativeSelect
                        value={incidentStatus[incident.id] ?? incident.status}
                        onChange={(e) => {
                          const status = e.target.value as WorkIncident['status'];
                          setIncidentStatus({ ...incidentStatus, [incident.id]: status });
                          void run(() => ports.commands.updateWorkIncident({ incidentId: incident.id, status }));
                        }}
                        aria-label={t('rhCommonStatus')}
                        wrapperClassName="w-44"
                      >
                        {(['DECLARED', 'UNDER_INVESTIGATION', 'CLOSED'] as const).map((status) => (
                          <NativeSelectOption key={status} value={status}>
                            <StatusName code={status} />
                          </NativeSelectOption>
                        ))}
                      </NativeSelect>
                    </TableCell>
                    <TableCell>
                      {incident.cnssDeclaredAt ? (
                        <span className="text-xs">
                          {t('rhIncidentsCnssDeclared')}: {formatDate(incident.cnssDeclaredAt)}
                        </span>
                      ) : (
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          onClick={() =>
                            void run(() =>
                              ports.commands.updateWorkIncident({
                                incidentId: incident.id,
                                cnssDeclaredAt: new Date().toISOString().slice(0, 10) as DateOnly,
                              }),
                            )
                          }
                        >
                          {t('rhIncidentsCnssDeclare')}
                        </Button>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </Section>
      ) : null}

      {error ? <p className="text-sm text-destructive">{error}</p> : null}
    </RhPage>
  );
}
