import { listAll } from '../../shared/list-all';
import React from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import useSWR from 'swr';
import { Button, Section, Table, TableBody, TableCell, TableRow } from '@egen/ui-kit';
import { useRhPorts } from '../../shared/rh-data.context';

/** Postes en attente de ma validation ; la décision se prend sur la fiche, après lecture. */
export function PosteApprovalsSection({ me }: { me: string }) {
  const { t } = useTranslation();
  const ports = useRhPorts();
  const navigate = useNavigate();
  const { data } = useSWR(['rh/poste-approvals', me], async () => {
    const [profiles, positions] = await Promise.all([
      ports.commands.listPosteApprovals(me),
      listAll((page) => ports.repositories.positions.list(page)),
    ]);
    return { profiles, positions: positions.items };
  });

  if (!data || data.profiles.length === 0) return null;

  return (
    <Section title={t('rhPosteApprovalsTitle')} count={data.profiles.length}>
      <Table>
        <TableBody>
          {data.profiles.map((profile) => (
            <TableRow key={profile.positionId}>
              <TableCell className="font-medium">
                {data.positions.find((p) => p.id === profile.positionId)?.title ?? profile.positionId}
              </TableCell>
              <TableCell>{profile.approval?.steps[profile.approval.currentStep]?.label}</TableCell>
              <TableCell className="text-right">
                <Button type="button" size="sm" onClick={() => navigate(`/rh/postes/${profile.positionId}`)}>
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
