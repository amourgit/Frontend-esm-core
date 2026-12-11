import React from 'react';
import { useTranslation } from 'react-i18next';
import {
  MorphSelect,
  MorphSelectContent,
  MorphSelectItem,
  MorphSelectTrigger,
  MorphSelectValue,
} from '@egen/ui-kit/internal';
import { getDimensionContextStore } from '@egen-civitas/esm-dimensions';
import { useConfig, useStore } from '@egen-civitas/esm-react-utils';
import { type DimensionsConfig } from './config-schema';
import { selectorLevels } from './levels';
import { chooseInstance } from './runtime';
import styles from './dimension-selectors.module.css';

interface Props {
  /** `topbar` : champs compacts ; `menu` : sections titrées du panneau latéral. */
  variant: 'topbar' | 'menu';
  onChosen?: () => void;
}

/** Sélecteurs génériques : un groupe par template, dans l'ordre calculé par la hiérarchie. */
export const DimensionSelectors: React.FC<Props> = ({ variant, onChosen }) => {
  const { t } = useTranslation();
  const config = useConfig<DimensionsConfig>();
  const context = useStore(getDimensionContextStore());

  if (config?.system?.showSelectors === false) return null;

  return (
    <div className={variant === 'topbar' ? styles.selectors : 'flex w-full flex-col gap-4 px-4 pb-4 pt-6'}>
      {context.templates
        .filter((template) => template.selector)
        .map((template) => {
          const levels = selectorLevels(context, template.id);
          if (levels.length === 0) return null;
          const fields = levels.map((level) => (
            <MorphSelect
              key={level.parent?.id ?? template.id}
              value={level.value}
              onValueChange={(id: string) => {
                chooseInstance(template.id, id);
                onChosen?.();
              }}
              className={variant === 'menu' ? 'w-full' : level.parent ? styles.selectorNested : styles.selector}
            >
              <MorphSelectTrigger>
                <MorphSelectValue placeholder={template.name} />
              </MorphSelectTrigger>
              <MorphSelectContent>
                {level.options.map((option) => {
                  const label =
                    option.id === level.parent?.id ? t('allOf', 'All of {{name}}', { name: option.name }) : option.name;
                  return (
                    <MorphSelectItem key={option.id} value={option.id} label={label}>
                      {label}
                    </MorphSelectItem>
                  );
                })}
              </MorphSelectContent>
            </MorphSelect>
          ));
          return variant === 'topbar' ? (
            <React.Fragment key={template.id}>{fields}</React.Fragment>
          ) : (
            <section key={template.id} className="flex w-full flex-col gap-2" aria-label={template.name}>
              <h3 className="text-base font-medium text-primary">{template.name}</h3>
              {fields}
            </section>
          );
        })}
    </div>
  );
};
