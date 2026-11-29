import { useCallback, useState } from 'react';

export function useCopyToClipboard({ timeout = 2000 }: { timeout?: number } = {}) {
  const [isCopied, setIsCopied] = useState(false);

  const copy = useCallback(
    async (value: string) => {
      if (typeof window === 'undefined' || !navigator.clipboard) return;
      await navigator.clipboard.writeText(value);
      setIsCopied(true);
      setTimeout(() => setIsCopied(false), timeout);
    },
    [timeout],
  );

  return { isCopied, copy, copyToClipboard: copy };
}
