import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import useSWR from 'swr';
import { Badge, Button, Section } from '@egen/ui-kit';
import { NativeSelect, NativeSelectOption } from '@egen/ui-kit/components/ui/native-select';
import { todayDateOnly } from '../../domain/dates';
import { EvaluationSection } from './evaluation-section.component';
import { DeliberationSection } from './deliberation-section.component';
import { ProposalSection } from './proposal-section.component';
import type { Channel } from '../../domain/recrutement/channels';
import {
  recruitmentApplications,
  recruitmentOffers,
  SYSTEM_STAGES,
  type RecruitmentApplication,
  type SystemStage,
} from '../../domain/recrutement/trunk';
import { formatDate } from '../../shared/format';
import { listAll } from '../../shared/list-all';
import { useRhAccess, useRhPorts, useRhRole } from '../../shared/rh-data.context';
import { RhPage } from '../../shared/rh-page.component';
import { RhEmpty, RhError, RhForbidden, RhLoading } from '../../shared/rh-page-state';
import { useEmploymentLabel } from '../../shared/use-employment-label';

export default function SuiviPage() {
  const { t } = useTranslation();
  const ports = useRhPorts();
  const access = useRhAccess();
  const role = useRhRole();
  const employmentLabel = useEmploymentLabel();
  const [offerKey, setOfferKey] = useState('');
  const [channel, setChannel] = useState<Channel | ''>('');
  const [stage, setStage] = useState<SystemStage | ''>('');
  const allowed = access.can('view', 'recrutement');
  const { data, error, mutate } = useSWR(allowed ? ['rh/recrutement/suivi', role] : null, async () => {
    const [openings, applications, postingViews, movements, employments] = await Promise.all([
      listAll((page) => ports.repositories.openings.list(page)),
      listAll((page) => ports.repositories.applications.list(page)),
      ports.repositories.mobility.postings(),
      ports.repositories.mobility.list(),
      listAll((page) => ports.repositories.employments.list(page)),
    ]);
    const board = access.can('update', 'recrutement') ? await ports.commands.getEvaluationBoard() : undefined;
    const sources = {
      openings: openings.items,
      applications: applications.items,
      postings: postingViews.map((view) => view.posting),
      candidacies: postingViews.flatMap((view) => view.candidacies),
      movements,
      today: todayDateOnly(),
      decisions: board?.decisions ?? [],
      proposals: board?.proposals ?? [],
    };
    return {
      offers: recruitmentOffers(sources),
      applications: recruitmentApplications(sources),
      evaluatorIds: employments.items.filter((e) => e.status === 'ACTIVE').map((e) => e.id),
    };
  });
  const title = t('rhTracking');

  if (!allowed || error || !data)
    return (
      <RhPage title={title}>{!allowed ? <RhForbidden /> : error ? <RhError error={error} /> : <RhLoading />}</RhPage>
    );

  const offers = data.offers.filter((o) => !channel || o.channel === channel);
  const scoped = data.applications.filter(
    (a) => (!channel || a.channel === channel) && (!offerKey || a.offerKey === offerKey),
  );
  const shown = scoped.filter((a) => !stage || a.stage === stage);
  const nameOf = (a: RecruitmentApplication) => a.name ?? employmentLabel(a.employmentId!);

  return (
    <RhPage
      title={title}
      actions={
        <Button asChild variant="outline">
          <Link to="/rh/recrutement/besoins">{t('rhNeeds')}</Link>
        </Button>
      }
    >
      <Section title={t('rhTrackingFilters')}>
        <div className="flex flex-wrap items-center gap-2">
          <NativeSelect
            aria-label={t('rhNeedStrategy')}
            value={channel}
            onChange={(e) => {
              setChannel(e.target.value as Channel | '');
              setOfferKey('');
            }}
          >
            <NativeSelectOption value="">{t('rhStrategy_PARALLEL')}</NativeSelectOption>
            <NativeSelectOption value="INTERNAL">{t('rhStrategy_INTERNAL')}</NativeSelectOption>
            <NativeSelectOption value="EXTERNAL">{t('rhStrategy_EXTERNAL')}</NativeSelectOption>
          </NativeSelect>
          <NativeSelect
            aria-label={t('rhTrackingOffer')}
            value={offerKey}
            onChange={(e) => setOfferKey(e.target.value)}
          >
            <NativeSelectOption value="">{t('rhTrackingAllOffers')}</NativeSelectOption>
            {offers.map((offer) => (
              <NativeSelectOption key={offer.key} value={offer.key}>
                {offer.reference} — {offer.title}
              </NativeSelectOption>
            ))}
          </NativeSelect>
        </div>
        <div className="mt-3 flex flex-wrap gap-2">
          {SYSTEM_STAGES.map((item) => (
            <Button
              key={item}
              type="button"
              size="sm"
              variant={stage === item ? 'default' : 'outline'}
              aria-pressed={stage === item}
              onClick={() => setStage(stage === item ? '' : item)}
            >
              {t(`rhStage_${item}`)} · {scoped.filter((a) => a.stage === item).length}
            </Button>
          ))}
        </div>
      </Section>

      {offerKey && access.can('update', 'recrutement') ? (
        <React.Fragment key={offerKey}>
          <EvaluationSection
            offerKey={offerKey}
            applications={data.applications}
            evaluatorIds={data.evaluatorIds}
            nameOf={nameOf}
          />
          <DeliberationSection
            offerKey={offerKey}
            applications={data.applications}
            memberOptions={data.evaluatorIds}
            nameOf={nameOf}
            onDecided={() => void mutate()}
          />
          {offerKey.startsWith('EXTERNAL:') ? (
            <ProposalSection
              offerKey={offerKey}
              applications={data.applications}
              nameOf={nameOf}
              onChanged={() => void mutate()}
            />
          ) : null}
        </React.Fragment>
      ) : null}

      <Section title={t('rhRecrutementApplications')} count={shown.length}>
        {!shown.length ? <RhEmpty title={t('rhCommonEmpty')} /> : null}
        <ul>
          {shown.map((application) => {
            const offer = data.offers.find((o) => o.key === application.offerKey);
            return (
              <li key={application.key} className="flex flex-wrap items-center gap-2 border-b py-2 last:border-b-0">
                <span className="min-w-52 font-medium">{nameOf(application)}</span>
                <Badge variant="outline">{t(`rhStrategy_${application.channel}`)}</Badge>
                <Badge variant="secondary">{t(`rhStage_${application.stage}`)}</Badge>
                <span className="text-sm text-muted-foreground">
                  {offer?.reference} — {offer?.title} · {formatDate(application.appliedOn)}
                </span>
                {/* Les actions restent sur l'écran de la voie. */}
                <Link
                  className="ml-auto text-sm text-primary underline-offset-4 hover:underline"
                  to={application.channel === 'INTERNAL' ? '/rh/mobilite/appels' : '/rh/recrutement'}
                >
                  {t('rhTrackingOpen')}
                </Link>
              </li>
            );
          })}
        </ul>
      </Section>
    </RhPage>
  );
}
