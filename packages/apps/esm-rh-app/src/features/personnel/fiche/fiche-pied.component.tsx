import React from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';

/** Pied de fiche : mention légale à gauche, retour à l'annuaire à droite. */
export function FichePied() {
  const { t } = useTranslation();

  return (
    <div className="flex flex-wrap items-center justify-between gap-2 border-t border-foreground/70 px-1 pt-4 text-xs text-muted-foreground">
      <span>
        © {new Date().getFullYear()} EGEN — {t('navRh')}
      </span>
      <Link
        to="/rh/personnes"
        className="inline-flex items-center gap-1.5 font-medium transition-colors hover:text-foreground"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        {t('rhFicheBack')}
      </Link>
    </div>
  );
}
