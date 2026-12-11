import { useCallback, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { type Command } from '@egen-civitas/esm-dimensions';
import { executeCommand } from '../runtime';

/** Exécute une commande et traduit son refus en une phrase que l'administrateur comprend. */
export function useCommand() {
  const { t } = useTranslation();
  const [error, setError] = useState<string | null>(null);

  const run = useCallback(
    async (command: Command): Promise<string | null> => {
      const result = await executeCommand(command);
      if (result.ok === true) {
        setError(null);
        return null;
      }
      const messages = {
        LOCKED: t('errorLocked', 'Administration is locked by the system configuration.'),
        FORBIDDEN: t('errorForbidden', 'You do not have the right to make this change.'),
        NOT_FOUND: t('errorNotFound', 'This item no longer exists.'),
        DUPLICATE_ID: t('errorDuplicate', 'This identifier is already used.'),
        IN_USE: t('errorInUse', 'This item is still used by others.'),
        IMMUTABLE_VERSION: t('errorImmutable', 'A published version cannot change. Create a new one.'),
        INVALID_VERSION: t('errorVersion', 'Invalid version for this operation.'),
        VALIDATION: t('errorValidation', 'The change would make the configuration inconsistent.'),
        PERSIST_FAILED: t('errorPersist', 'The change could not be saved.'),
      };
      const details = result.issues?.map((issue) => [issue.code, issue.detail].filter(Boolean).join(' ')).join(', ');
      const message = details ? `${messages[result.error]} (${details})` : messages[result.error];
      setError(message);
      return message;
    },
    [t],
  );

  return { run, error };
}
