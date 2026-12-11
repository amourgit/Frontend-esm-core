import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from '@egen/ui-kit/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@egen/ui-kit/components/ui/card';
import { type AdminModel, exportConfiguration } from './model';

const SettingsPanel: React.FC<{ model: AdminModel }> = ({ model }) => {
  const { t } = useTranslation();
  const [exported, setExported] = useState('');

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <Card>
        <CardHeader>
          <CardTitle>{t('systemSettings', 'System settings')}</CardTitle>
          <CardDescription>
            {t('systemSettingsHelp', 'They come from the application configuration, under "system".')}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-sm">
            {Object.entries(model.system ?? {}).map(([key, value]) => (
              <React.Fragment key={key}>
                <dt className="text-muted-foreground">{key}</dt>
                <dd className="break-all font-mono">
                  {typeof value === 'object' ? JSON.stringify(value) : String(value)}
                </dd>
              </React.Fragment>
            ))}
          </dl>
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle>{t('export', 'Apply to everyone')}</CardTitle>
          <CardDescription>
            {t('exportHelp', 'Copy this configuration into the deployment so that every user gets these changes.')}
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-3">
          <Button variant="outline" onClick={() => setExported(exportConfiguration(model))}>
            {t('generate', 'Generate the configuration')}
          </Button>
          {exported && (
            <textarea
              readOnly
              aria-label={t('export', 'Apply to everyone')}
              className="h-72 w-full rounded-lg border border-border bg-transparent p-3 font-mono text-xs"
              value={exported}
              onFocus={(e) => e.target.select()}
            />
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default SettingsPanel;
