import { listAll } from '../../../shared/list-all';
import { AssignmentHint } from '../../../shared/assignment-hint.component';
import React from 'react';
import { useTranslation } from 'react-i18next';
import useSWR from 'swr';
import { leaveBalancesAt, type LeaveBalance, type LeaveType } from '../../../domain/leave';
import { todayDateOnly } from '../../../domain/dates';
import { useRhPorts, useRhRole } from '../../../shared/rh-data.context';
import { RhEmpty, RhLoading } from '../../../shared/rh-page-state';
import { FicheSection } from './fiche-section.component';

interface SoldesData {
  balances: LeaveBalance[];
  leaveTypes: LeaveType[];
}

/** Soldes de congés de la personne, calculés par le domaine (`leaveBalancesAt`). */
export function useFicheLeaveBalances(personId: string) {
  const ports = useRhPorts();
  const role = useRhRole();
  return useSWR<SoldesData>(['rh/fiche-soldes', role, personId], async () => {
    const [allocations, requests, employments, leaveTypes] = await Promise.all([
      listAll((page) => ports.repositories.leaveAllocations.list(page)),
      listAll((page) => ports.repositories.leaveRequests.list(page)),
      listAll((page) => ports.repositories.employments.list(page)),
      listAll((page) => ports.repositories.leaveTypes.list(page)),
    ]);
    const employmentIds = new Set(employments.items.filter((e) => e.personId === personId).map((e) => e.id));
    return {
      balances: leaveBalancesAt(allocations.items, requests.items, employments.items, todayDateOnly(), leaveTypes.items).filter((b) =>
        employmentIds.has(b.employmentId),
      ),
      leaveTypes: leaveTypes.items,
    };
  });
}

export function FicheSoldes({ personId }: { personId: string }) {
  const { t } = useTranslation();
  const { data, isLoading } = useFicheLeaveBalances(personId);

  return (
    <FicheSection title={t('rhFicheLeaveBalances')} seeAllTo="/rh/conges">
      {isLoading || !data ? (
        <RhLoading />
      ) : data.balances.length === 0 ? (
        <RhEmpty title={t('rhCommonEmpty')} />
      ) : (
        <ul className="flex flex-col gap-2">
          {data.balances.map((balance) => {
            const type = data.leaveTypes.find((item) => item.id === balance.leaveTypeId);
            return (
              <li
                key={`${balance.employmentId}:${balance.leaveTypeId}`}
                className="flex items-center justify-between gap-3 px-3 py-2"
              >
                <span className="truncate text-sm text-foreground">{type?.name ?? balance.leaveTypeId}<AssignmentHint assignmentId={balance.assignmentId} /></span>
                <span className="shrink-0 text-sm font-semibold text-foreground">
                  {balance.remaining}
                  <span className="ml-1 text-xs font-normal text-muted-foreground">j</span>
                </span>
              </li>
            );
          })}
        </ul>
      )}
    </FicheSection>
  );
}
