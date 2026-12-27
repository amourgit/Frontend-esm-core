import React, { useMemo } from 'react';
import { ExternalLink, Mail, MapPin, MonitorSmartphone, QrCode } from 'lucide-react';
import { TableauPreview } from '@egen/ui-kit/components/tableau/tableau-preview';
import type { TableauPreviewItem } from '@egen/ui-kit/components/tableau/tableau-preview';
import { playXboxSound } from '@egen/ui-kit/internal';
import { type DirectoryEmployee } from '../data/directory-data';
import { ServiceStatusIcon } from '../service-status-icon.component';
import { useTranslation } from 'react-i18next';

interface EmployeeListViewProps {
  employees: DirectoryEmployee[];
  onSelect: (emp: DirectoryEmployee) => void;
  onOpenQr: (emp: DirectoryEmployee, e: React.MouseEvent) => void;
}

const STATUS_DOT: Record<DirectoryEmployee['status'], string> = {
  available: 'bg-success-500',
  busy: 'bg-destructive',
  meeting: 'bg-primary',
  away: 'bg-warning-500',
  offline: 'bg-muted-foreground',
};

export const EmployeeListView: React.FC<EmployeeListViewProps> = ({ employees, onSelect, onOpenQr }) => {
  const { t } = useTranslation();
  const employeeById = useMemo(() => new Map(employees.map((emp) => [emp.id, emp])), [employees]);

  const items = useMemo<TableauPreviewItem[]>(
    () =>
      employees.map((emp) => ({
        id: emp.id,
        image: emp.avatar,
        imageAlt: emp.fullName,
        name: emp.fullName,
        role: emp.role,
        dimension: emp.dimension,
        extension: emp.extension,
        phone: emp.phone,
        email: emp.email,
      })),
    [employees],
  );

  const openEmployee = (item: TableauPreviewItem) => {
    const emp = employeeById.get(String(item.id));
    if (!emp) return;
    playXboxSound('select');
    onSelect(emp);
  };

  return (
    <div className="w-full rounded-2xl border border-border shadow-xl overflow-hidden">
      <TableauPreview
        items={items}
        layout="table"
        onItemClick={openEmployee}
        columns={[
          {
            key: 'name',
            header: 'Collaborateur',
            width: '22%',
            render: (_value, item) => {
              const emp = employeeById.get(String(item.id));
              if (!emp) return item.name;
              return (
                <span className="flex items-center gap-3 normal-case">
                  <span className="relative shrink-0">
                    <img
                      src={emp.avatar}
                      alt={emp.fullName}
                      referrerPolicy="no-referrer"
                      className="w-8 h-8 rounded-full object-cover ring-1 ring-white/20"
                    />
                    <span
                      className={`absolute bottom-0 right-0 w-2 h-2 rounded-full border border-neutral-900 ${STATUS_DOT[emp.status]}`}
                    />
                  </span>
                  <span className="flex flex-col items-start gap-0.5">
                    <span className="font-bold text-white">{emp.fullName}</span>
                    {emp.badge && (
                      <span className="text-[9px] font-semibold text-warning-500 bg-warning-500/20 px-1.5 py-0.5 rounded-full border border-warning-500/25">
                        {emp.badge}
                      </span>
                    )}
                    {emp.outOfService && (
                      <span className="inline-flex items-center gap-1 text-[9px] font-semibold text-destructive bg-destructive/15 px-1.5 py-0.5 rounded-full border border-destructive/30">
                        <ServiceStatusIcon state="out-of-service" className="w-2.5 h-2.5" />
                        {t('rhOutOfService')}
                      </span>
                    )}
                  </span>
                </span>
              );
            },
          },
          { key: 'role', header: 'Fonction / Titre', width: '20%' },
          {
            key: 'dimension',
            header: 'Dimension',
            width: '14%',
            render: (value) => (
              <span className="flex items-center gap-1.5 normal-case">
                <MapPin className="w-3.5 h-3.5 shrink-0" />
                <span>{value}</span>
              </span>
            ),
          },
          { key: 'extension', header: 'Poste fixe', width: '12%' },
          {
            key: 'phone',
            header: 'Téléphone',
            width: '14%',
            render: (value) => (
              <span className="flex items-center gap-1.5 normal-case">
                <MonitorSmartphone className="w-3.5 h-3.5 shrink-0" />
                <span>{value}</span>
              </span>
            ),
          },
          {
            key: 'email',
            header: 'Email',
            width: '12%',
            render: (value) => (
              <span className="flex items-center gap-1.5 normal-case">
                <Mail className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate max-w-[180px] inline-block">{value}</span>
              </span>
            ),
          },
          {
            key: 'actions',
            header: 'Actions',
            width: '6%',
            align: 'center',
            render: (_value, item) => {
              const emp = employeeById.get(String(item.id));
              if (!emp) return null;
              return (
                <span className="flex items-center justify-center gap-1" onClick={(event) => event.stopPropagation()}>
                  <button
                    type="button"
                    onClick={(event) => {
                      event.stopPropagation();
                      onOpenQr(emp, event);
                    }}
                    className="p-1 rounded text-white/60 hover:text-white hover:bg-white/10"
                    title="vCard & QR Code"
                  >
                    <QrCode className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={(event) => {
                      event.stopPropagation();
                      onSelect(emp);
                    }}
                    className="p-1 rounded text-white/60 hover:text-white hover:bg-white/10"
                    title="Détails"
                  >
                    <ExternalLink className="w-4 h-4" />
                  </button>
                </span>
              );
            },
          },
        ]}
      />
    </div>
  );
};
