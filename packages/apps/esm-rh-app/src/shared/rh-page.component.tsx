import React from 'react';
import { HomePictogram, PageHeader, PageHeaderContent } from '@egen/ui-kit';
import { RhRoleSwitcher } from './role-switcher.component';

export function RhPage({
  title,
  subtitle,
  children,
  actions,
}: {
  title: string;
  subtitle?: string;
  children: React.ReactNode;
  actions?: React.ReactNode;
}) {
  return (
    <div className="space-y-6 p-4 md:p-6">
      <PageHeader>
        <PageHeaderContent title={title} subtitle={subtitle} illustration={<HomePictogram size={56} />} />
        <div className="flex items-center gap-3">
          {actions}
          <RhRoleSwitcher />
        </div>
      </PageHeader>
      {children}
    </div>
  );
}
