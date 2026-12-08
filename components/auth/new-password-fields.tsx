'use client';

import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { Check, Copy, Eye, EyeOff, Sparkles } from 'lucide-react';
import { generateStrongPassword } from '@/lib/strong-password';

/**
 * The "new password" + "confirm" pair of every password screen (reset, invite,
 * change), with a strong-password suggestion, show/hide and copy.
 *
 * The suggested password lives only in the parent form's state: it is never
 * logged, stored or sent from here. It leaves the page with the form's own
 * submit, or to the clipboard when the user presses copy.
 *
 * Copy comes in through `labels`, so the file is the same in portals with and
 * without i18n; admin-app holds the canonical copy (devya-docs shared-code-policy.md).
 */
export interface NewPasswordLabels {
  password: string;
  confirm: string;
  suggest: string;
  /** Shown after a suggestion filled both fields. */
  suggested: string;
  show: string;
  hide: string;
  copy: string;
  copied: string;
  copyFailed: string;
}

const INPUT =
  'w-full min-w-0 rounded-md border border-white/10 bg-white/[0.03] px-3 py-2.5 text-[15px] text-ink-100 placeholder:text-ink-500 focus:outline-none focus:border-white/30 focus:bg-white/[0.05] ring-focus';
const LABEL = 'block text-xs font-medium text-ink-300';
const ICON_BUTTON =
  'inline-flex h-[42px] w-[42px] shrink-0 items-center justify-center rounded-md border border-white/10 bg-white/[0.03] text-ink-200 hover:bg-white/5 disabled:opacity-50 ring-focus';
const COPIED_MS = 2000;

export function NewPasswordFields({
  password,
  confirm,
  onPasswordChange,
  onConfirmChange,
  labels,
  autoFocus = false,
  children,
}: {
  password: string;
  confirm: string;
  onPasswordChange: (value: string) => void;
  onConfirmChange: (value: string) => void;
  labels: NewPasswordLabels;
  autoFocus?: boolean;
  /** Rendered between the two fields (the password rules). */
  children?: ReactNode;
}) {
  const id = useId();
  const [visible, setVisible] = useState(false);
  const [suggested, setSuggested] = useState(false);
  const [copyState, setCopyState] = useState<'idle' | 'copied' | 'failed'>('idle');
  const timer = useRef<number | undefined>(undefined);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  function suggest() {
    const next = generateStrongPassword();
    onPasswordChange(next);
    onConfirmChange(next);
    setVisible(true);
    setSuggested(true);
    setCopyState('idle');
  }

  async function copy() {
    let ok = true;
    try {
      await navigator.clipboard.writeText(password);
    } catch {
      // Clipboard blocked (insecure origin, denied permission): the password is on screen to copy by hand.
      ok = false;
      setVisible(true);
    }
    setCopyState(ok ? 'copied' : 'failed');
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setCopyState('idle'), COPIED_MS);
  }

  const status =
    copyState === 'copied' ? labels.copied : copyState === 'failed' ? labels.copyFailed : suggested ? labels.suggested : '';
  const type = visible ? 'text' : 'password';
  const inputClass = visible ? `${INPUT} font-mono` : INPUT;

  return (
    <>
      <div>
        <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
          <label htmlFor={`${id}-password`} className={LABEL}>
            {labels.password}
          </label>
          <button
            type="button"
            onClick={suggest}
            data-testid="suggest-password"
            className="inline-flex items-center gap-1.5 rounded-md border border-white/10 bg-white/[0.03] px-2 py-1 text-[11px] font-medium text-ink-200 hover:bg-white/5 ring-focus"
          >
            <Sparkles className="h-3 w-3" aria-hidden />
            {labels.suggest}
          </button>
        </div>
        <div className="flex items-center gap-2">
          <input
            id={`${id}-password`}
            type={type}
            dir="ltr"
            autoComplete="new-password"
            autoFocus={autoFocus}
            required
            spellCheck={false}
            value={password}
            onChange={(e) => {
              setSuggested(false);
              onPasswordChange(e.target.value);
            }}
            className={inputClass}
            placeholder="••••••••••••"
          />
          <button
            type="button"
            onClick={() => setVisible((v) => !v)}
            aria-label={visible ? labels.hide : labels.show}
            title={visible ? labels.hide : labels.show}
            aria-pressed={visible}
            data-testid="toggle-password"
            className={ICON_BUTTON}
          >
            {visible ? <EyeOff className="h-4 w-4" aria-hidden /> : <Eye className="h-4 w-4" aria-hidden />}
          </button>
          <button
            type="button"
            onClick={() => void copy()}
            disabled={password.length === 0}
            aria-label={labels.copy}
            title={labels.copy}
            data-testid="copy-password"
            className={ICON_BUTTON}
          >
            {copyState === 'copied' ? (
              <Check className="h-4 w-4 text-emerald-300" aria-hidden />
            ) : (
              <Copy className="h-4 w-4" aria-hidden />
            )}
          </button>
        </div>
        <p
          role="status"
          aria-live="polite"
          data-testid="password-status"
          className={`text-[11px] ${status ? 'mt-1.5' : ''} ${copyState === 'failed' ? 'text-amber-300' : 'text-emerald-300'}`}
        >
          {status}
        </p>
      </div>
      {children}
      <div>
        <label htmlFor={`${id}-confirm`} className={`${LABEL} mb-1.5`}>
          {labels.confirm}
        </label>
        <input
          id={`${id}-confirm`}
          type={type}
          dir="ltr"
          autoComplete="new-password"
          required
          spellCheck={false}
          value={confirm}
          onChange={(e) => {
            setSuggested(false);
            onConfirmChange(e.target.value);
          }}
          className={inputClass}
          placeholder="••••••••••••"
        />
      </div>
    </>
  );
}
