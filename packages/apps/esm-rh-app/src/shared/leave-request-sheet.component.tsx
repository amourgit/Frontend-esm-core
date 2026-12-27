import { listAll } from './list-all';
import { todayDateOnly } from '../domain/dates';
import { isAssignmentInEffectAt , personDisplayName } from '../domain/hr';
import type { DateOnly } from '../domain/dates';
import React, { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import useSWR, { useSWRConfig } from 'swr';
import {
  RequestForm,
  type RequesterProfile,
  type RequestFormSchema,
  type RequestFormValues,
} from '@egen/ui-kit/components/forms/request-form';
import { Sheet, SheetContent } from '@egen/ui-kit';
import type { Employment, Person } from '../domain/hr';
import { scheduledWorkDay, type ResolveContext } from '../domain/temps/resolve';
import { countLeaveDays, type Holiday, type LeaveType } from '../domain/leave';
import { useRhAccess, useRhPorts } from './rh-data.context';
import { useEmploymentLabel } from './use-employment-label';
import { RhLoading } from './rh-page-state';

interface LeaveRequestSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Emploi présélectionné (Mon espace, fiche) ; sinon l'utilisateur choisit. */
  defaultEmploymentId?: string;
}

interface SheetData {
  planning: ResolveContext;
  employments: Employment[];
  persons: Person[];
  leaveTypes: LeaveType[];
  holidays: Holiday[];
  /** Affectations en cours, proposées si un type de congé les suit. */
  seats: Array<{ id: string; employmentId: string; title: string }>;
}

const SHEET_CONTAINER = '.egen-modals-container';

/**
 * « Demander un congé » — panneau latéral glissable (`Sheet`) accueillant le
 * formulaire universel de demande RH (`RequestForm`), configuré pour le congé.
 * Remplaçant drop-in de `LeaveRequestDialog` (mêmes props).
 */
export function LeaveRequestSheet({ open, onOpenChange, defaultEmploymentId }: LeaveRequestSheetProps) {
  const { t } = useTranslation();
  const employmentLabel = useEmploymentLabel();
  const ports = useRhPorts();
  const access = useRhAccess();
  const { mutate } = useSWRConfig();
  const [values, setValues] = useState<RequestFormValues>({});

  const { data, isLoading } = useSWR<SheetData>(open ? 'rh/leave-sheet' : null, async () => {
    const [employments, persons, leaveTypes, holidays, assignments, positions] = await Promise.all([
      listAll((page) => ports.repositories.employments.list(page)),
      listAll((page) => ports.repositories.persons.list(page)),
      listAll((page) => ports.repositories.leaveTypes.list({ ...page, active: true })),
      listAll((page) => ports.repositories.holidays.list(page)),
      listAll((page) => ports.repositories.assignments.list(page)),
      listAll((page) => ports.repositories.positions.list(page)),
    ]);
    const planning = await ports.repositories.time.context();
    return { employments: employments.items, persons: persons.items, leaveTypes: leaveTypes.items, holidays: holidays.items, planning,
      seats: assignments.items
        .filter((a) => isAssignmentInEffectAt(a, todayDateOnly()))
        .map((a) => ({ id: a.id, employmentId: a.employmentId, title: positions.items.find((p) => p.id === a.positionId)?.title ?? a.id })),
    };
  });

  const subject = access.subject();
  const subjectPerson = data?.persons.find((person) => person.id === subject.personId);

  const selectedEmploymentId =
    (typeof values.employmentId === 'string' && values.employmentId) || defaultEmploymentId || '';
  const selectedEmployment = data?.employments.find((employment) => employment.id === selectedEmploymentId);

  const requester: RequesterProfile | undefined = subjectPerson
    ? {
        id: subjectPerson.id,
        fullName: personDisplayName(subjectPerson),
        firstName: subjectPerson.firstName,
        lastName: subjectPerson.lastName,
        matricule: subjectPerson.matricule,
        email: subjectPerson.email,
        phone: subjectPerson.phone,
        photoUrl: subjectPerson.photoUrl,
        contractType: selectedEmployment?.contractType,
        hireDate: selectedEmployment?.startDate,
        status: subjectPerson.status,
      }
    : undefined;

  const schema = useMemo<RequestFormSchema | null>(() => {
    if (!data) return null;
    return {
      id: 'leave-request',
      type: 'leave',
      title: t('rhLeaveRequestNew'),
      description: t('rhLeaveRequestNewDescription'),
      sections: [
        {
          id: 'demande',
          title: t('rhRequestSectionRequest'),
          level: 'M',
          fields: [
            {
              key: 'leaveTypeId',
              label: t('rhLeaveTypeName'),
              type: 'select',
              level: 'M',
              placeholder: t('rhCommonChoose'),
              options: data.leaveTypes.map((leaveType) => ({
                value: leaveType.id,
                label: `${leaveType.code} — ${leaveType.name}`,
              })),
            },
            {
              key: 'jobTitle',
              label: t('rhRequestFieldJobTitle'),
              level: 'A',
              auto: (c) => {
                const id = (typeof c.values.employmentId === 'string' && c.values.employmentId) || defaultEmploymentId;
                return data.employments.find((employment) => employment.id === id)?.positionTitle ?? '—';
              },
            },
            {
              key: 'reason',
              label: t('rhLeaveRequestReason'),
              type: 'textarea',
              level: 'M',
              rows: 3,
              placeholder: t('rhRequestReasonPlaceholder'),
              span: 2,
            },
          ],
        },
        {
          id: 'perimetre',
          title: t('rhRequestSectionPeriod'),
          level: 'M',
          fields: [
            ...(!defaultEmploymentId
              ? [
                  {
                    key: 'employmentId',
                    label: t('rhLeaveRequestEmployment'),
                    type: 'select' as const,
                    level: 'M' as const,
                    placeholder: t('rhCommonChoose'),
                    options: data.employments.map((employment) => ({
                      value: employment.id,
                      label: employmentLabel(employment.id),
                    })),
                  },
                ]
              : []),
            ...(data.leaveTypes.some((type) => type.scope === 'ASSIGNMENT')
              ? [
                  {
                    key: 'assignmentId',
                    label: t('rhLeaveAssignment'),
                    type: 'select' as const,
                    level: 'O' as const,
                    options: data.seats
                      .filter((seat) => seat.employmentId === selectedEmploymentId)
                      .map((seat) => ({ value: seat.id, label: seat.title })),
                  },
                ]
              : []),
            { key: 'fromDate', label: t('rhCommonStartDate'), type: 'date', level: 'M' },
            {
              key: 'toDate',
              label: t('rhCommonEndDate'),
              type: 'date',
              level: 'M',
              validation: {
                validate: (value, vals) =>
                  typeof value === 'string' &&
                  typeof vals.fromDate === 'string' &&
                  value < vals.fromDate
                    ? t('rhRequestEndBeforeStart')
                    : null,
              },
            },
            {
              key: 'daysEstimate',
              label: t('rhRequestDaysEstimate'),
              level: 'D',
              derive: (c) => {
                const s = c.values.fromDate;
                const e = c.values.toDate;
                if (typeof s !== 'string' || typeof e !== 'string' || !s || !e) return '—';
                // Même décompte que la validation : repos et fériés du type choisi.
                const type = data.leaveTypes.find((item) => item.id === c.values.leaveTypeId);
                if (!type || e < s) return '—';
                const days = countLeaveDays(s as DateOnly, e as DateOnly, data.holidays, {
                  includeHoliday: type.includeHoliday,
                  halfDay: c.values.halfDay === true,
                  restDays: type.restDays,
                  workDay:
                    type.followSchedule && typeof c.values.employmentId === 'string'
                      ? scheduledWorkDay(c.values.employmentId || selectedEmploymentId, data.planning)
                      : undefined,
                });
                return `${days} j`;
              },
            },
            {
              key: 'halfDay',
              label: t('rhLeaveRequestHalfDay'),
              type: 'checkbox',
              level: 'O',
            },
            {
              key: 'halfDayDate',
              label: t('rhLeaveRequestHalfDayDate'),
              type: 'date',
              level: 'C',
              visibleWhen: { field: 'halfDay', op: 'eq', value: true },
            },
          ],
        },
        {
          id: 'declaration',
          title: t('rhRequestSectionDeclaration'),
          level: 'M',
          fields: [
            {
              key: 'accuracy',
              label: t('rhRequestDeclarationAccuracy'),
              type: 'checkbox',
              level: 'M',
            },
          ],
        },
      ],
    };
  }, [data, defaultEmploymentId, employmentLabel, selectedEmploymentId, t]);

  const submit = async () => {
    await ports.commands.requestLeave({
      employmentId: selectedEmploymentId,
      assignmentId: (values.assignmentId as string) || undefined,
      leaveTypeId: String(values.leaveTypeId ?? ''),
      fromDate: String(values.fromDate ?? ''),
      toDate: String(values.toDate ?? ''),
      halfDay: values.halfDay === true,
      halfDayDate: values.halfDay === true ? ((values.halfDayDate as string) || (values.fromDate as string)) : null,
      reason: typeof values.reason === 'string' && values.reason ? values.reason : undefined,
    });
    void mutate((key) => Array.isArray(key) && ['rh/conges', 'rh/moi', 'rh/validations', 'rh/equipe'].includes(String(key[0])));
    onOpenChange(false);
  };

  const resetAndClose = (next: boolean) => {
    if (!next) setValues({});
    onOpenChange(next);
  };

  return (
    <Sheet open={open} onOpenChange={resetAndClose} side="bottom" height="80vh">
      <SheetContent container={SHEET_CONTAINER}>
        {isLoading || !schema ? (
          <RhLoading />
        ) : (
          <RequestForm
            schema={schema}
            requester={requester}
            values={values}
            onValuesChange={setValues}
            submit={{
              onSubmit: submit,
              onError: () => undefined,
            }}
            labels={{ submit: t('rhCommonSave'), cancel: t('rhCommonCancel') }}
            onCancel={() => resetAndClose(false)}
            className="mx-auto w-full max-w-3xl"
          />
        )}
      </SheetContent>
    </Sheet>
  );
}
