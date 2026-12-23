import React from 'react';
import { useTranslation } from 'react-i18next';
import { ErrorState } from '@egen/ui-kit';
import { isRhApiError } from '../domain/errors';

export function RhLoading({ label }: { label?: string }) {
  const { t } = useTranslation();
  return <div className="p-6 text-sm text-muted-foreground">{label ?? t('rhCommonLoading')}</div>;
}

export function RhError({ error }: { error: unknown }) {
  const { t } = useTranslation();
  const title = isRhApiError(error) && error.code === 'FORBIDDEN' ? t('rhCommonForbidden') : t('rhCommonError');
  return <ErrorState error={error} headerTitle={title} />;
}

export function RhEmpty({ title, description }: { title: string; description?: string }) {
  return (
    <div className="rounded-xl border border-dashed border-border bg-card/60 p-8 text-center">
      <p className="text-base font-semibold">{title}</p>
      {description ? <p className="mt-2 text-sm text-muted-foreground">{description}</p> : null}
    </div>
  );
}

export function RhForbidden() {
  const { t } = useTranslation();
  return <RhEmpty title={t('rhCommonForbidden')} description={t('rhCommonForbiddenDescription')} />;
}
