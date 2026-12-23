import React from 'react';
import { useTranslation } from 'react-i18next';
import { NativeSelect, NativeSelectOption } from '@egen/ui-kit/components/ui/native-select';
import type { RhRole } from '../domain/hr';
import { useRhAccess, useRhPorts, useRhRole } from './rh-data.context';

const ROLE_LABEL_KEYS: Record<RhRole, string> = {
  employee: 'rhRolesEmployee',
  manager: 'rhRolesManager',
  'hr-manager': 'rhRolesHrManager',
  'hr-responsible': 'rhRolesHrResponsible',
  recruiter: 'rhRolesRecruiter',
  trainer: 'rhRolesTrainer',
  auditor: 'rhRolesAuditor',
};

/** Sélecteur de rôle de démonstration : visible uniquement en développement sur la source `demo`. */
export function RhRoleSwitcher() {
  const { t } = useTranslation();
  const access = useRhAccess();
  const { meta } = useRhPorts();
  const role = useRhRole();
  const isDev = typeof window !== 'undefined' && (window as { spaEnv?: string }).spaEnv === 'development';

  if (!isDev || meta.kind !== 'demo') return null;

  return (
    <div className="flex items-center gap-2 text-sm">
      <span className="text-muted-foreground">{t('rhRolesLabel')}</span>
      <NativeSelect
        size="sm"
        aria-label={t('rhRolesLabel')}
        value={role}
        onChange={(event) => access.setRole(event.target.value as RhRole)}
        wrapperClassName="min-w-44"
      >
        {access.roles().map((item) => (
          <NativeSelectOption key={item} value={item}>
            {t(ROLE_LABEL_KEYS[item])}
          </NativeSelectOption>
        ))}
      </NativeSelect>
    </div>
  );
}
