import React from 'react';
import { useTranslation } from 'react-i18next';
import { MapPin, UserRound } from 'lucide-react';
import { type DirectoryEmployee } from '../data/directory-data';

/** Barre de synthèse : salutation, dimension, manager et statut — version RH de la « greeting bar ». */
export function FicheSynthese({ employee }: { employee: DirectoryEmployee }) {
  const { t } = useTranslation();

  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 px-4 py-2.5 text-sm">
      <span className="font-medium text-foreground">{t('rhFicheHello', { name: employee.firstName })}</span>

      {employee.dimension !== '—' ? (
        <span className="inline-flex items-center gap-1.5 text-muted-foreground">
          <MapPin className="h-3.5 w-3.5" />
          {employee.dimension}
        </span>
      ) : null}

      {employee.manager ? (
        <span className="inline-flex items-center gap-1.5 text-muted-foreground">
          <UserRound className="h-3.5 w-3.5" />
          {t('rhFicheManager')} : {employee.manager}
        </span>
      ) : null}

      <span className="ml-auto inline-flex items-center gap-1.5 text-xs text-muted-foreground">
        <span
          className={`h-2 w-2 rounded-full ${
            employee.status === 'available' ? 'bg-success-500' : 'bg-muted-foreground'
          }`}
        />
        {employee.statusLabel}
      </span>
    </div>
  );
}
