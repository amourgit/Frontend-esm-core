import React from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import useSWR from 'swr';
import { Button, Section, Table, TableBody, TableCell, TableRow } from '@egen/ui-kit';
import { useRhPorts, useRhRole } from '../../shared/rh-data.context';
import { useEmploymentLabel } from '../../shared/use-employment-label';

/** Étapes de mobilité qui m'attendent ; la décision se prend sur le dossier, après lecture. */
export function MovementApprovalsSection({ me }: { me: string }) {
  const { t } = useTranslation();
  const ports = useRhPorts();
  const role = useRhRole();
  const navigate = useNavigate();
  const employmentLabel = useEmploymentLabel();
  const { data } = useSWR(['rh/movement-approvals', me, role], () => ports.repositories.mobility.pendingFor(me));

  if (!data?.length) return null;

  return (
    <Section title={t('rhMobApprovals')} count={data.length}>
      <Table>
        <TableBody>
          {data.map(({ movement, step }) => (
            <TableRow key={movement.id}>
              <TableCell className="font-medium">{movement.reference}</TableCell>
              <TableCell>{employmentLabel(movement.employmentId)}</TableCell>
              <TableCell>{step.label}</TableCell>
              <TableCell className="text-right">
                <Button type="button" size="sm" onClick={() => navigate(`/rh/mobilite/${movement.id}`)}>
                  {t('rhCommonOpen')}
                </Button>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </Section>
  );
}
