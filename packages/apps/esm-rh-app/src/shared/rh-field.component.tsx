import React from 'react';
import { Label } from '@egen/ui-kit';

/** Rangée « libellé + champ » pour les formulaires RH. */
export function RhField({
  label,
  htmlFor,
  required,
  children,
}: {
  label: string;
  htmlFor?: string;
  required?: boolean;
  children: React.ReactNode;
}) {
  return (
    <div className="grid gap-1.5">
      <Label htmlFor={htmlFor}>
        {label}
        {required ? ' *' : ''}
      </Label>
      {children}
    </div>
  );
}
