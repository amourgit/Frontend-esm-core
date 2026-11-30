import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  Check,
  Download,
  FileJson,
  Link2,
  Moon,
  Paintbrush,
  RotateCcw,
  Sun,
  TriangleAlert,
  Upload,
} from 'lucide-react';
import { CardModal } from '@egen-civitas/esm-framework';
import { getTheme, getThemeMode, setThemeMode, type ThemeMode } from '@egen-civitas/esm-theme';
import { baseThemeDocument } from './local-theme';
import { mergeThemeDocuments, validateThemeOverride } from './theme-override';
import {
  applyThemeOverride,
  exportActiveThemeOverride,
  exportBaseThemeDocument,
  getStoredThemeOverrideRaw,
  hasThemeOverride,
  resetThemeOverride,
} from './live-theme-override';
import { fetchThemeJson } from './theme-remote';

interface ThemeModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

type Feedback = { kind: 'success' | 'error'; text: string } | null;

const buttonClass =
  'inline-flex items-center gap-1.5 rounded-lg border border-border bg-muted/50 px-3 py-1.5 text-xs font-medium text-foreground transition-colors hover:bg-accent/50 disabled:opacity-50';

const initialMode = (): ThemeMode => {
  const mode = getThemeMode();
  if (mode) return mode;
  return document.documentElement.classList.contains('dark') ? 'dark' : 'light';
};

/** Une valeur ressemble à une couleur CSS (hex, rgb/hsl/oklch, nom) — pas une longueur ni un nombre. */
const looksLikeColor = (value: string): boolean =>
  /^(#|rgba?\(|hsla?\(|oklch\(|oklab\(|color\(|[a-zA-Z]+$)/.test(value.trim()) &&
  !/(px|rem|em|%|deg|s\b|ms\b)/.test(value);

interface TokenEntry {
  name: string;
  value: string;
  color: boolean;
}

/**
 * Modal « Apparence » ouvert depuis le toggle de la TopBar : bascule clair/sombre,
 * tokens du thème courant (document effectif : base + surcharge persistée) et
 * laboratoire de surcharge JSON à chaud (coller / importer / URL / exporter / reset).
 */
const ThemeModal: React.FC<ThemeModalProps> = ({ open, onOpenChange }) => {
  const { t } = useTranslation();
  const [mode, setMode] = useState<ThemeMode>(initialMode);
  const [text, setText] = useState('');
  const [url, setUrl] = useState('');
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<Feedback>(null);
  const [overrideActive, setOverrideActive] = useState(false);
  const [docVersion, setDocVersion] = useState(0);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    let unsubscribe: (() => void) | undefined;
    try {
      unsubscribe = getTheme().subscribe((e) => {
        if (e.type === 'mode') setMode(e.mode);
      });
    } catch {
      // Runtime pas prêt — l'état initial (classe `dark` sur <html>) suffit.
    }
    return () => unsubscribe?.();
  }, []);

  useEffect(() => {
    if (!open) return;
    setMode(initialMode());
    setOverrideActive(hasThemeOverride());
    setFeedback(null);
    setText(getStoredThemeOverrideRaw() ?? JSON.stringify(baseThemeDocument, null, 2));
  }, [open]);

  // Document effectif pour l'affichage : surcharge persistée fusionnée sur la base
  // (la cascade CSS fait la même chose à l'écran). Recalculé à chaque application/reset.
  const effectiveDoc = useMemo(() => {
    const raw = getStoredThemeOverrideRaw();
    const checked = raw ? validateThemeOverride(raw) : null;
    return checked?.ok ? mergeThemeDocuments(baseThemeDocument, checked.document) : baseThemeDocument;
  }, [docVersion, open]);
  const tokens: TokenEntry[] = useMemo(() => {
    const section = (effectiveDoc as Record<string, Record<string, unknown>>)[mode] ?? {};
    return Object.entries(section)
      .filter(([, v]) => typeof v === 'string')
      .map(([name, value]) => ({ name, value: value as string, color: looksLikeColor(value as string) }))
      .sort((a, b) => a.name.localeCompare(b.name));
  }, [effectiveDoc, mode]);

  const themeName = (effectiveDoc.meta as { name?: string } | undefined)?.name ?? 'theme';

  const apply = (raw: string) => {
    const result = applyThemeOverride(raw);
    if (result.ok) {
      setFeedback({
        kind: 'success',
        text: t('themeOverrideApplied', 'Surcharge appliquée — persistée, survit au rechargement.'),
      });
      setOverrideActive(true);
      setDocVersion((v) => v + 1);
    } else {
      setFeedback({
        kind: 'error',
        text: 'error' in result ? result.error : t('themeOverrideInvalid', 'Document invalide.'),
      });
    }
  };

  const loadFile = (file: File | undefined) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const raw = String(reader.result ?? '');
      setText(raw);
      apply(raw);
    };
    reader.readAsText(file);
  };

  const loadUrl = async () => {
    const target = url.trim();
    if (!target) return;
    setBusy(true);
    setFeedback(null);
    try {
      const data = await fetchThemeJson(target);
      const raw = JSON.stringify(data, null, 2);
      setText(raw);
      apply(raw);
    } catch {
      setFeedback({
        kind: 'error',
        text: t(
          'themeOverrideUrlError',
          'URL inaccessible (CORS, réseau ou JSON invalide). Collez le contenu ou importez le fichier.',
        ),
      });
    } finally {
      setBusy(false);
    }
  };

  const reset = () => {
    resetThemeOverride();
    setOverrideActive(false);
    setText(JSON.stringify(baseThemeDocument, null, 2));
    setDocVersion((v) => v + 1);
    setFeedback({ kind: 'success', text: t('themeOverrideReset', 'Surcharge retirée — thème de base rétabli.') });
  };

  const chooseMode = (next: ThemeMode) => {
    setThemeMode(next);
    setMode(next);
  };

  return (
    <CardModal
      open={open}
      onOpenChange={onOpenChange}
      cardVariant="plus"
      animation="zoom"
      showCloseButton={false}
      style={{ width: '100%', maxWidth: '36rem' }}
      cardProps={{
        contentStyle: { padding: 0 },
        // Verre dépoli : fond quasi transparent + flou d'arrière-plan.
        // Bordure en tirets (variant plus) recolorée en --foreground.
        style: {
          background: 'color-mix(in srgb, var(--card) 30%, transparent)',
          backdropFilter: 'blur(12px)',
          WebkitBackdropFilter: 'blur(12px)',
          borderColor: 'var(--foreground)',
        },
      }}
    >
      <div className="flex max-h-[85vh] flex-col gap-4 overflow-y-auto p-4">
        {/* En-tête : nom du thème + état de la surcharge */}
        <div className="flex items-center justify-between gap-2">
          <h2 className="flex items-center gap-2 text-sm font-semibold text-foreground">
            <Paintbrush className="size-4 text-primary" aria-hidden="true" />
            {t('themeModalTitle', 'Apparence')}
            <span className="font-normal text-muted-foreground">· {themeName}</span>
          </h2>
          <span
            className={`rounded-full px-2 py-0.5 text-[10px] font-medium ${
              overrideActive ? 'bg-primary/10 text-primary' : 'bg-muted text-muted-foreground'
            }`}
          >
            {overrideActive
              ? t('themeOverrideActive', 'Surcharge active')
              : t('themeOverrideInactive', 'Thème de base')}
          </span>
        </div>

        {/* Bascule clair / sombre */}
        <div className="grid grid-cols-2 gap-2" role="group" aria-label={t('themeMode', 'Mode')}>
          {(['light', 'dark'] as const).map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => chooseMode(m)}
              aria-pressed={mode === m}
              className={`flex items-center justify-center gap-2 rounded-xl border px-3 py-2 text-sm font-medium transition-colors ${
                mode === m
                  ? 'border-primary bg-primary/10 text-primary'
                  : 'border-border bg-muted/50 text-foreground hover:bg-accent/50'
              }`}
            >
              {m === 'light' ? (
                <Sun className="size-4" aria-hidden="true" />
              ) : (
                <Moon className="size-4" aria-hidden="true" />
              )}
              {m === 'light' ? t('themeModeLight', 'Clair') : t('themeModeDark', 'Sombre')}
            </button>
          ))}
        </div>

        {/* Tokens du thème courant (mode actif) */}
        <div>
          <h3 className="mb-2 text-xs font-medium uppercase tracking-wide text-muted-foreground">
            {t('themeTokensTitle', 'Tokens — mode {{mode}}', {
              mode: mode === 'light' ? t('themeModeLight', 'clair') : t('themeModeDark', 'sombre'),
            })}
          </h3>
          <div className="grid max-h-44 grid-cols-2 gap-1 overflow-y-auto rounded-xl border border-border p-2 sm:grid-cols-3">
            {tokens.map((token) => (
              <div
                key={token.name}
                className="flex min-w-0 items-center gap-2 rounded-md px-1.5 py-1"
                title={`${token.name}: ${token.value}`}
              >
                <span
                  className="size-5 shrink-0 rounded-md border border-border"
                  style={token.color ? { background: token.value } : undefined}
                  aria-hidden="true"
                />
                <span className="min-w-0">
                  <span className="block truncate text-[10px] font-medium text-foreground">{token.name}</span>
                  <span className="block truncate font-mono text-[9px] text-muted-foreground">{token.value}</span>
                </span>
              </div>
            ))}
            {tokens.length === 0 && (
              <p className="col-span-full py-2 text-center text-xs text-muted-foreground">
                {t('themeTokensEmpty', 'Aucun token')}
              </p>
            )}
          </div>
        </div>

        {/* Laboratoire de surcharge */}
        <div>
          <h3 className="mb-2 text-xs font-medium uppercase tracking-wide text-muted-foreground">
            {t('themeOverrideSection', 'Surcharge JSON')}
          </h3>
          <textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            spellCheck={false}
            rows={8}
            className="w-full resize-y rounded-lg border border-border bg-muted/30 p-3 font-mono text-xs leading-relaxed text-foreground focus:border-primary focus:outline-none"
            aria-label={t('themeOverrideJson', 'Document de thème JSON')}
          />

          <div className="mt-2 flex flex-wrap items-center gap-2">
            <button type="button" className={buttonClass} onClick={() => apply(text)} disabled={busy}>
              <Check className="size-3.5" aria-hidden="true" />
              {t('themeOverrideApply', 'Appliquer')}
            </button>
            <button type="button" className={buttonClass} onClick={() => fileRef.current?.click()}>
              <Upload className="size-3.5" aria-hidden="true" />
              {t('themeOverrideImport', 'Importer')}
            </button>
            <input
              ref={fileRef}
              type="file"
              accept="application/json,.json"
              className="hidden"
              onChange={(e) => {
                loadFile(e.target.files?.[0]);
                e.target.value = '';
              }}
            />
            <button type="button" className={buttonClass} onClick={exportActiveThemeOverride}>
              <Download className="size-3.5" aria-hidden="true" />
              {t('themeOverrideExport', 'Exporter')}
            </button>
            <button type="button" className={buttonClass} onClick={exportBaseThemeDocument}>
              <FileJson className="size-3.5" aria-hidden="true" />
              {t('themeOverrideExportBase', 'Base')}
            </button>
            <button type="button" className={buttonClass} onClick={reset} disabled={!overrideActive}>
              <RotateCcw className="size-3.5" aria-hidden="true" />
              {t('themeOverrideResetButton', 'Réinitialiser')}
            </button>
          </div>

          <div className="mt-2 flex items-center gap-2">
            <input
              type="url"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder={t('themeOverrideUrlPlaceholder', 'https://…/theme.json')}
              className="min-w-0 flex-1 rounded-lg border border-border bg-muted/30 px-3 py-1.5 text-xs text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none"
            />
            <button type="button" className={buttonClass} onClick={loadUrl} disabled={busy || !url.trim()}>
              <Link2 className="size-3.5" aria-hidden="true" />
              {t('themeOverrideLoadUrl', 'Charger')}
            </button>
          </div>
        </div>

        {feedback && (
          <p
            role="status"
            className={`flex items-start gap-1.5 rounded-lg px-3 py-2 text-xs ${
              feedback.kind === 'success' ? 'bg-primary/10 text-primary' : 'bg-destructive/10 text-destructive'
            }`}
          >
            {feedback.kind === 'error' ? (
              <TriangleAlert className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
            ) : (
              <Check className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
            )}
            {feedback.text}
          </p>
        )}
      </div>
    </CardModal>
  );
};

export default ThemeModal;
