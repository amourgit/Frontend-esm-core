import React from 'react';
import { AlertTriangle, CheckCircle2, Info, X, XCircle } from 'lucide-react';
import styles from './offline-alert.module.css';

// Contenu d'un niveau éphémère de la TopBar (`topbar-transient-slot`).
// État reçu : les `props` du niveau ({ title, description, kind }) + `close()` et `levelId`.
export interface OfflineAlertProps {
  title?: string;
  description?: React.ReactNode;
  kind?: 'info' | 'warning' | 'error' | 'success';
  close?: () => void;
  levelId?: string;
}

const ICONS = {
  info: Info,
  warning: AlertTriangle,
  error: XCircle,
  success: CheckCircle2,
} as const;

const OfflineAlert: React.FC<OfflineAlertProps> = ({ title, description, kind = 'info', close }) => {
  const Icon = ICONS[kind] ?? Info;

  return (
    <div className={styles.alert} data-kind={kind} role="alert">
      <Icon className={styles.icon} size={18} aria-hidden="true" />
      <div className={styles.text}>
        {title && <span className={styles.title}>{title}</span>}
        {description && <span className={styles.description}>{description}</span>}
      </div>
      {close && (
        <button type="button" className={styles.close} onClick={close} aria-label="Fermer">
          <X size={16} aria-hidden="true" />
        </button>
      )}
    </div>
  );
};

export default OfflineAlert;
