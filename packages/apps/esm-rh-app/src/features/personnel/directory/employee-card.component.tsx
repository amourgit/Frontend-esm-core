import React from 'react';
import { useTranslation } from 'react-i18next';
import { ExternalLink, Mail, MapPin, Phone, QrCode } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { ResourceCard } from '@egen/ui-kit/components/layout/resource-card';
import { playXboxSound } from '@egen/ui-kit/internal';
import { type DirectoryEmployee, getEmployeeUuid } from '../data/directory-data';
import { ServiceStatusIcon } from '../service-status-icon.component';

interface EmployeeCardProps {
  employee: DirectoryEmployee;
  onSelect: (emp: DirectoryEmployee) => void;
  onOpenQr: (emp: DirectoryEmployee, e: React.MouseEvent) => void;
}

const STATUS_DOT: Record<DirectoryEmployee['status'], string> = {
  available: 'bg-success-500',
  busy: 'bg-destructive',
  meeting: 'bg-warning-500',
  away: 'bg-warning-500',
  offline: 'bg-muted-foreground',
};

const CHIP =
  'inline-flex items-center gap-1 rounded-full border border-white/30 bg-black/60 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white';

const ACTION =
  'grid h-7 w-7 cursor-pointer place-items-center rounded border border-white/30 bg-black/60 text-white transition-colors hover:bg-black/80';

export const EmployeeCard: React.FC<EmployeeCardProps> = ({ employee, onSelect, onOpenQr }) => {
  const navigate = useNavigate();
  const { t } = useTranslation();

  const run = (action: (e: React.MouseEvent) => void) => (e: React.MouseEvent) => {
    playXboxSound('select');
    action(e);
  };

  return (
    <ResourceCard
      image={employee.avatar}
      imageAlt={employee.fullName}
      icon={<MapPin size={18} strokeWidth={1.75} aria-hidden="true" />}
      type={employee.dimension}
      title={employee.fullName}
      description={
        <>
          <span className="block">{employee.role}</span>
          <span className="block">
            {employee.extension} · {employee.phone}
          </span>
          <span className="block">{employee.email}</span>
        </>
      }
      cta={t('rhViewProfile', 'Voir la fiche')}
      actionLabel={`${t('rhViewProfile', 'Voir la fiche')} : ${employee.fullName}`}
      onClick={() => {
        playXboxSound('select');
        onSelect(employee);
      }}
      badges={
        <>
          <span className={CHIP} title={`Statut : ${employee.statusLabel}`}>
            <span className={`h-2 w-2 rounded-full ${STATUS_DOT[employee.status] ?? STATUS_DOT.offline}`} />
            {employee.statusLabel}
          </span>
          {employee.outOfService ? (
            <span className={`${CHIP} !border-destructive !bg-destructive !text-destructive-foreground`}>
              <ServiceStatusIcon state="out-of-service" className="h-3 w-3" />
              {t('rhOutOfService')}
            </span>
          ) : null}
          {employee.badge ? <span className={CHIP}>{employee.badge}</span> : null}
        </>
      }
      actions={
        <>
          <button
            type="button"
            className={ACTION}
            title="Afficher la vCard & QR Code"
            onClick={run((e) => onOpenQr(employee, e))}
          >
            <QrCode className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            className={ACTION}
            title={`Envoyer un email via Outlook à ${employee.fullName}`}
            onClick={run(() => (window.location.href = `mailto:${employee.email}`))}
          >
            <Mail className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            className={ACTION}
            title={`Appeler ${employee.fullName}`}
            onClick={run(() => (window.location.href = `tel:${employee.phone}`))}
          >
            <Phone className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            className={ACTION}
            title="Ouvrir la page détaillée du collaborateur"
            onClick={run(() => navigate(`/annuaire/${getEmployeeUuid(employee)}/details`))}
          >
            <ExternalLink className="h-3.5 w-3.5" />
          </button>
        </>
      }
    />
  );
};
