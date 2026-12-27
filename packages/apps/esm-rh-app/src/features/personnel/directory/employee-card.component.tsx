import React from 'react';
import { useTranslation } from 'react-i18next';
import { Phone, Mail, MapPin, QrCode, PhoneCall, ExternalLink } from 'lucide-react';
import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { type DirectoryEmployee, getEmployeeUuid } from '../data/directory-data';
import { ServiceStatusIcon } from '../service-status-icon.component';
import { playXboxSound } from '@egen/ui-kit/internal';

interface EmployeeCardProps {
  employee: DirectoryEmployee;
  onSelect: (emp: DirectoryEmployee) => void;
  onOpenQr: (emp: DirectoryEmployee, e: React.MouseEvent) => void;
  onShowNotification?: (msg: string, type?: 'success' | 'info' | 'warning' | 'error') => void;
}

export const EmployeeCard: React.FC<EmployeeCardProps> = ({ employee, onSelect, onOpenQr, onShowNotification }) => {
  const navigate = useNavigate();
  const { t } = useTranslation();
  const getStatusColor = () => {
    switch (employee.status) {
      case 'available':
        return 'bg-success-500 ring-success-500/50';
      case 'busy':
        return 'bg-destructive ring-destructive/50';
      case 'meeting':
        return 'bg-warning-500 ring-warning-500/50';
      case 'away':
        return 'bg-warning-500 ring-warning-500/50';
      default:
        return 'bg-muted-foreground ring-muted-foreground/40';
    }
  };

  const handleEmailClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    playXboxSound('select');
    window.location.href = `mailto:${employee.email}`;
  };

  const handlePhoneClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    playXboxSound('select');
    window.location.href = `tel:${employee.phone}`;
  };

  return (
    <motion.div
      whileHover={{ y: -4, transition: { duration: 0.2 } }}
      onClick={() => {
        playXboxSound('select');
        onSelect(employee);
      }}
      className={`group relative flex h-full flex-col justify-between overflow-hidden transition-colors duration-200 cursor-pointer p-4 ${
        employee.outOfService
          ? 'border border-destructive/25 bg-destructive/15 hover:bg-destructive/20'
          : 'bg-transparent hover:bg-muted/40'
      } text-muted-foreground`}
    >
      {/* Filigrane « hors service » : grande archive entièrement visible en
          arrière-plan — la carte prend la couleur d'erreur du thème diluée. */}
      {employee.outOfService ? (
        <ServiceStatusIcon
          state="out-of-service"
          className="pointer-events-none absolute left-1/2 top-1/2 h-[62%] w-auto -translate-x-1/2 -translate-y-1/2 text-destructive/50"
        />
      ) : null}

      {/* Ligne Haute : Bouton QR Code vCard à gauche + Badge Spécial à droite */}
      <div className="relative flex items-start justify-between w-full mb-2">
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            playXboxSound('select');
            onOpenQr(employee, e);
          }}
          className="p-1 rounded text-muted-foreground hover:text-accent-foreground hover:bg-accent transition-colors"
          title="Afficher la vCard & QR Code"
        >
          <QrCode className="w-4 h-4" />
        </button>

        {/* Badge distinction (MVP, Admin, Business Lead, etc.) */}
        <div className="relative z-10 flex items-center gap-1.5">
          {employee.outOfService ? (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 text-[10px] font-bold rounded-full uppercase tracking-wider bg-destructive/15 text-destructive border border-destructive/30">
              <ServiceStatusIcon state="out-of-service" className="w-3 h-3" />
              {t('rhOutOfService')}
            </span>
          ) : null}
          {employee.badge && (
            <span
              className={`px-2 py-0.5 text-[10px] font-bold rounded-full uppercase tracking-wider ${
                employee.badge === 'MVP'
                  ? 'bg-warning-500/20 text-warning-500 border border-warning-500/25'
                  : employee.badge === 'Business Lead'
                    ? 'bg-success-500/20 text-success-500 border border-success-500/25'
                    : employee.badge === 'Admin'
                      ? 'bg-secondary/20 text-secondary border border-secondary/25'
                      : 'bg-primary/20 text-primary border border-primary/25'
              }`}
            >
              {employee.badge}
            </span>
          )}
        </div>
      </div>

      {/* Centre : Avatar rond avec indicateur d'état + Nom + Titre */}
      <div className="relative flex flex-col items-center text-center mb-3">
        <div className="relative mb-2.5">
          <img
            src={employee.avatar}
            alt={employee.fullName}
            referrerPolicy="no-referrer"
            className="w-20 h-20 rounded-full object-cover shadow-lg ring-2 ring-border group-hover:ring-primary/50 transition-all"
          />
          {/* Pastille présence */}
          <span
            className={`absolute bottom-0 right-0 w-4 h-4 rounded-full border-2 border-border ring-2 ${getStatusColor()}`}
            title={`Statut : ${employee.statusLabel}`}
          />
        </div>

        <h3 className="font-bold text-foreground text-sm tracking-tight line-clamp-1 group-hover:text-primary transition-colors">
          {employee.fullName}
        </h3>
        <p className="text-[11px] font-medium text-muted-foreground line-clamp-1 mt-0.5">{employee.role}</p>
      </div>

      {/* Informations de contact détaillées (Poste fixe, Dimension, Mobile, Email) */}
      <div className="relative w-full space-y-1.5 text-xs text-muted-foreground mb-3 pt-2 border-t border-current/15">
        {/* Poste interne fixe */}
        <div className="flex items-center justify-center gap-1.5 text-[11px]">
          <Phone className="w-3 h-3 text-muted-foreground shrink-0" />
          <span className="font-mono text-muted-foreground">{employee.extension}</span>
        </div>

        {/* Dimension organisationnelle */}
        <div className="flex items-center justify-center gap-1.5 text-[11px] text-primary">
          <MapPin className="w-3 h-3 text-primary shrink-0" />
          <span className="truncate max-w-[190px]">{employee.dimension}</span>
        </div>

        {/* Téléphone mobile */}
        <div className="flex items-center justify-center gap-1.5 text-[11px]">
          <PhoneCall className="w-3 h-3 text-muted-foreground shrink-0" />
          <span className="font-mono text-muted-foreground">{employee.phone}</span>
        </div>

        {/* Email */}
        <div className="flex items-center justify-center gap-1.5 text-[11px] text-muted-foreground hover:text-primary">
          <Mail className="w-3 h-3 text-muted-foreground shrink-0" />
          <span className="truncate max-w-[185px] underline underline-offset-2">{employee.email}</span>
        </div>
      </div>

      {/* Barre d'action basse : Outlook, Teams, Appel direct, Fiche */}
      <div className="relative flex items-center justify-center gap-2 pt-2 border-t border-current/15">
        {/* Bouton Outlook */}
        <button
          type="button"
          onClick={handleEmailClick}
          className="w-7 h-7 rounded flex items-center justify-center bg-info-500 hover:bg-info-500/90 text-(--info-foreground,var(--primary-foreground)) shadow-sm transition-transform active:scale-95"
          title={`Envoyer un email via Outlook à ${employee.fullName}`}
        >
          <span className="font-bold text-[11px]">O</span>
        </button>

        {/* Bouton Teams */}

        {/* Bouton Appel direct */}
        <button
          type="button"
          onClick={handlePhoneClick}
          className="w-7 h-7 rounded flex items-center justify-center bg-muted hover:bg-accent text-muted-foreground shadow-sm transition-transform active:scale-95"
          title={`Appeler ${employee.fullName}`}
        >
          <Phone className="w-3.5 h-3.5" />
        </button>

        {/* Bouton Voir Profil & Page Complète */}
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            playXboxSound('select');
            navigate(`/annuaire/${getEmployeeUuid(employee)}/details`);
          }}
          className="w-7 h-7 rounded flex items-center justify-center bg-muted hover:bg-primary/20 text-muted-foreground hover:text-primary shadow-sm transition-transform active:scale-95"
          title="Ouvrir la page détaillée du collaborateur"
        >
          <ExternalLink className="w-3.5 h-3.5" />
        </button>
      </div>
    </motion.div>
  );
};
