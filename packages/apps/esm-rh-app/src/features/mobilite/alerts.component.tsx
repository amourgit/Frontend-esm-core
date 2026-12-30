import React from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import useSWR from 'swr';
import { Button, Section } from '@egen/ui-kit';
import { useRhAccess, useRhPorts, useRhRole } from '../../shared/rh-data.context';
import { useAction } from './parts.component';

/** Notifications non lues et échéances. */
export function MobilityAlerts() {
  const { t } = useTranslation();
  const ports = useRhPorts();
  const role = useRhRole();
  const access = useRhAccess();
  const me = access.subject().employmentId ?? '';
  const { data, mutate } = useSWR(['rh/mobilite/alerts', me, role], async () => {
    const [notes, due, cases] = await Promise.all([
      ports.repositories.mobility.notifications(me),
      ports.repositories.mobility.reminders(),
      ports.repositories.mobility.list(),
    ]);
    return { notes: notes.filter((n) => !n.readAt), due, cases };
  });
  const { run, busy, alert } = useAction(() => mutate());

  if (!data || (!data.notes.length && !data.due.length)) return null;
  const link = (caseId?: string) => (caseId ? `/rh/mobilite/${caseId}` : '/rh/mobilite/appels');
  const reference = (caseId?: string) => data.cases.find((c) => c.id === caseId)?.reference ?? t('rhMobCalls');

  return (
    <>
      {alert}
      {data.notes.length ? (
        <Section title={t('rhMobNotifications')} count={data.notes.length}>
          <ul className="flex flex-col gap-2 text-sm">
            {data.notes.slice(0, 10).map((note) => (
              <li key={note.id} className="flex flex-wrap items-center justify-between gap-2">
                <Link className="text-primary underline-offset-4 hover:underline" to={link(note.caseId)}>
                  {note.message}
                </Link>
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  disabled={busy}
                  onClick={() => void run(() => ports.commands.markNotificationRead({ notificationId: note.id }))}
                >
                  {t('rhMobMarkRead')}
                </Button>
              </li>
            ))}
          </ul>
        </Section>
      ) : null}
      {data.due.length ? (
        <Section title={t('rhMobReminders')} count={data.due.length}>
          <ul className="flex flex-col gap-2 text-sm">
            {data.due.map((item) => (
              <li
                key={`${item.kind}-${item.caseId ?? item.postingId}`}
                className="flex flex-wrap items-center justify-between gap-2"
              >
                <span>
                  {t(`rhMobDue_${item.kind}`)}, {item.date} :{' '}
                  <Link className="text-primary underline-offset-4 hover:underline" to={link(item.caseId)}>
                    {reference(item.caseId)}
                  </Link>
                </span>
                {item.caseId && item.recipient && access.can('update', 'mobilite') ? (
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    disabled={busy}
                    onClick={() => void run(() => ports.commands.remindMovement({ caseId: item.caseId! }))}
                  >
                    {t('rhMobRemind')}
                  </Button>
                ) : null}
              </li>
            ))}
          </ul>
        </Section>
      ) : null}
    </>
  );
}
