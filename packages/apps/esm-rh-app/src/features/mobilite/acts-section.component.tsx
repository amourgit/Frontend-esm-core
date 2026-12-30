import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { useTranslation } from 'react-i18next';
import { Button, Section } from '@egen/ui-kit';
import { NativeSelect, NativeSelectOption } from '@egen/ui-kit/components/ui/native-select';
import type { ActTemplate, IssuedAct } from '../../domain/mobilite/acts';

/** Seul l'acte part à l'impression : la page défile et ne s'imprimerait qu'en partie. */
const PRINT_CSS =
  '#rh-act-print { display: none; } @media print { html, body { height: auto !important; overflow: visible !important; }' +
  ' body > *:not(#rh-act-print) { display: none !important; } #rh-act-print { display: block !important; color: #111;' +
  ' background: #fff; font: 12pt/1.6 Georgia, serif; white-space: pre-wrap; } @page { size: A4; margin: 22mm; } }';

export function ActsSection({
  acts,
  templates,
  canIssue,
  busy,
  onIssue,
}: {
  acts: IssuedAct[];
  templates: ActTemplate[];
  canIssue: boolean;
  busy: boolean;
  onIssue: (templateId: string) => void;
}) {
  const { t } = useTranslation();
  const [templateId, setTemplateId] = useState('');
  const [printed, setPrinted] = useState<IssuedAct | null>(null);

  useEffect(() => {
    if (!printed) return;
    const done = () => setPrinted(null);
    window.addEventListener('afterprint', done);
    const frame = window.requestAnimationFrame(() => window.print());
    return () => {
      window.cancelAnimationFrame(frame);
      window.removeEventListener('afterprint', done);
    };
  }, [printed]);

  return (
    <Section title={t('rhMobActs')} count={acts.length}>
      <ul className="flex flex-col gap-3 text-sm">
        {acts.map((act) => (
          <li key={act.id} className="rounded-md border border-border p-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <strong>{act.title}</strong>
              <Button type="button" size="sm" variant="outline" onClick={() => setPrinted({ ...act })}>
                {t('rhMobPrint')}
              </Button>
            </div>
            <p className="mt-2 whitespace-pre-wrap text-muted-foreground">{act.body}</p>
            <p className="mt-2 text-xs text-muted-foreground">
              {t('rhMobIssuedOn')} {act.issuedOn}
            </p>
          </li>
        ))}
      </ul>
      {canIssue ? (
        <div className="mt-3 flex flex-wrap gap-2">
          <NativeSelect
            value={templateId}
            onChange={(e) => setTemplateId(e.target.value)}
            aria-label={t('rhMobTemplate')}
            wrapperClassName="w-72"
          >
            <NativeSelectOption value="">{t('rhMobTemplate')}</NativeSelectOption>
            {templates.map((template) => (
              <NativeSelectOption key={template.id} value={template.id}>
                {template.name}
              </NativeSelectOption>
            ))}
          </NativeSelect>
          <Button type="button" size="sm" disabled={!templateId || busy} onClick={() => onIssue(templateId)}>
            {t('rhMobIssue')}
          </Button>
        </div>
      ) : null}
      {printed
        ? createPortal(
            <div id="rh-act-print">
              <style>{PRINT_CSS}</style>
              <h1>{printed.title}</h1>
              {printed.body}
            </div>,
            document.body,
          )
        : null}
    </Section>
  );
}
