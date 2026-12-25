/** @category RequestForm */
import React, { useState } from 'react';
import classNames from 'classnames';
import { ChevronDownIcon } from 'lucide-react';
import { Badge } from '../../ui/badge';
import type {
  RequestFieldRenderState,
  RequestFormField,
  RequestFormLabels,
  RequestFormSection,
} from './request-form.types';
import type { RequestFormSectionState, UseRequestFormReturn } from './use-request-form.hook';
import { RequestFormFieldView } from './request-form-field.component';
import styles from './request-form.module.css';

interface RequestFormSectionViewProps {
  state: RequestFormSectionState;
  form: UseRequestFormReturn;
  labels: RequestFormLabels;
  readOnly?: boolean;
  renderField?: (field: RequestFormField, state: RequestFieldRenderState) => React.ReactNode;
}

const SECTION_LEVEL_ORDER = ['M', 'C', 'O', 'A', 'D', 'R', 'X'] as const;

function sectionBadgeLevel(section: RequestFormSection, fields: RequestFormSectionState['fields']): string | null {
  if (section.level) return section.level;
  // Niveau le plus « exigeant » parmi les champs visibles.
  for (const code of SECTION_LEVEL_ORDER) {
    if (fields.some(({ field }) => (field.level ?? 'O') === code)) return code;
  }
  return null;
}

export function RequestFormSectionView({ state, form, labels, readOnly = false, renderField }: RequestFormSectionViewProps) {
  const { section, fields } = state;
  const [collapsed, setCollapsed] = useState(section.defaultCollapsed ?? false);
  const badgeLevel = sectionBadgeLevel(section, fields);
  const collapsible = section.collapsible ?? false;

  return (
    <section className={styles.sectionCard} data-section-id={section.id}>
      <header className={styles.sectionHeader}>
        <div className="flex min-w-0 flex-1 flex-col gap-0.5">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-base font-semibold tracking-tight">{section.title}</h3>
            {badgeLevel && badgeLevel !== 'O' && (
              <Badge variant="outline" data-level={badgeLevel} className={styles.levelBadge}>
                {labels.levels[badgeLevel as keyof typeof labels.levels]}
              </Badge>
            )}
          </div>
          {section.description && (
            <p className="text-sm text-muted-foreground">{section.description}</p>
          )}
        </div>
        {collapsible && (
          <button
            type="button"
            className={styles.collapseButton}
            aria-expanded={!collapsed}
            onClick={() => setCollapsed((c) => !c)}
          >
            <ChevronDownIcon className={classNames('size-4 transition-transform', collapsed && '-rotate-90')} />
          </button>
        )}
      </header>

      {!collapsed && (
        <div
          className={classNames(
            styles.fieldsGrid,
            section.columns === 1 && styles.fieldsGridSingle,
          )}
        >
          {fields.map(({ field, state: fieldState }) =>
            renderField ? (
              renderField(field, {
                ...fieldState,
                setValue: (value) => form.setValue(field.key, value),
                touch: () => form.touch(field.key),
              })
            ) : (
              <RequestFormFieldView
                key={field.key}
                field={field}
                state={fieldState}
                onChange={form.setValue}
                onTouch={form.touch}
                labels={labels}
                readOnly={readOnly}
              />
            ),
          )}
        </div>
      )}
    </section>
  );
}
