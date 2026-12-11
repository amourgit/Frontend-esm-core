import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Alert, AlertDescription } from '@egen/ui-kit/components/ui/alert';
import { Badge } from '@egen/ui-kit/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@egen/ui-kit/components/ui/tabs';
import AssignmentsPanel from './assignments-panel.component';
import InstancesPanel from './instances-panel.component';
import { useAdminModel } from './model';
import SettingsPanel from './settings-panel.component';
import TemplatesPanel from './templates-panel.component';

const AdminPage: React.FC = () => {
  const { t } = useTranslation();
  const model = useAdminModel();
  const [tab, setTab] = useState('templates');

  if (!model.allowed) {
    return (
      <main className="mx-auto w-full max-w-3xl px-4 py-16">
        <Alert role="alert">
          <AlertDescription>
            {t('forbiddenPage', 'You do not have the right to administer dimensions.')}
          </AlertDescription>
        </Alert>
      </main>
    );
  }

  return (
    <main className="mx-auto flex w-full max-w-6xl flex-col gap-6 px-4 py-8">
      <header className="flex flex-col gap-2">
        <h1 className="text-2xl font-semibold tracking-tight">{t('dimensions', 'Dimensions')}</h1>
        <p className="text-muted-foreground">
          {t(
            'dimensionsIntro',
            'Define the axes of your organisation, then the instances that decide what each user sees.',
          )}
        </p>
        <div className="flex flex-wrap gap-2">
          <Badge variant="secondary">
            {t('templateCount', '{{count}} templates', { count: model.templates.length })}
          </Badge>
          <Badge variant="secondary">
            {t('instanceCount', '{{count}} instances', { count: model.instances.length })}
          </Badge>
          {model.system?.locked && <Badge variant="destructive">{t('lockedBadge', 'Locked')}</Badge>}
        </div>
      </header>
      <Alert>
        <AlertDescription>
          {model.system?.persistence === 'browser'
            ? t('persistBrowser', 'Changes are kept in this browser only. Use "Settings" to apply them to everyone.')
            : t('persistMemory', 'Changes are lost when the page reloads. Use "Settings" to apply them to everyone.')}
        </AlertDescription>
      </Alert>
      {model.registry.issues.length > 0 && (
        <Alert variant="destructive">
          <AlertDescription>
            <ul>
              {model.registry.issues.map((issue, index) => (
                <li key={index} className="font-mono text-xs">
                  {issue.code} · {issue.target} {issue.detail}
                </li>
              ))}
            </ul>
          </AlertDescription>
        </Alert>
      )}
      <Tabs value={tab} onValueChange={setTab}>
        <TabsList>
          <TabsTrigger value="templates">{t('templates', 'Templates')}</TabsTrigger>
          <TabsTrigger value="instances">{t('instances', 'Instances')}</TabsTrigger>
          <TabsTrigger value="assignments">{t('assignments', 'Assignments')}</TabsTrigger>
          <TabsTrigger value="settings">{t('settings', 'Settings')}</TabsTrigger>
        </TabsList>
        <TabsContent value="templates">
          <TemplatesPanel model={model} />
        </TabsContent>
        <TabsContent value="instances">
          <InstancesPanel model={model} />
        </TabsContent>
        <TabsContent value="assignments">
          <AssignmentsPanel model={model} />
        </TabsContent>
        <TabsContent value="settings">
          <SettingsPanel model={model} />
        </TabsContent>
      </Tabs>
    </main>
  );
};

export default AdminPage;
