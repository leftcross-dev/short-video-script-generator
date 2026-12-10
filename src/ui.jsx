import { useState, useEffect, useRef } from "react";
import { Copy, Check, Loader2, Sparkles, AlertCircle } from "lucide-react";
import { MODELS, CUSTOM_MODEL, LANGUAGES } from "./config";

/* -------------------------------------------------------------------------- */
/*  Small UI building blocks shared by every feature                          */
/* -------------------------------------------------------------------------- */

export const inputCls =
  "w-full rounded-lg border border-[#CBD5CF] bg-white px-3.5 py-2.5 text-[15px] text-[#14211E] placeholder:text-[#8A9A94] focus:border-[#1B7F68] focus:outline-none focus:ring-2 focus:ring-[#1B7F68]/25";

export function Field({ label, hint, children }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-sm font-semibold text-[#14211E]">{label}</span>
      {children}
      {hint && <span className="mt-1.5 block text-xs text-[#5E706A]">{hint}</span>}
    </label>
  );
}

export function ModelSelect({ value, onChange, customValue, onCustomChange }) {
  return (
    <div className="space-y-2">
      <Field label="Model">
        <select className={inputCls} value={value} onChange={(e) => onChange(e.target.value)}>
          {MODELS.map((m) => (
            <option key={m.id} value={m.id}>
              {m.label}
            </option>
          ))}
          <option value={CUSTOM_MODEL}>Custom model ID…</option>
        </select>
      </Field>
      {value === CUSTOM_MODEL && (
        <input
          className={inputCls}
          placeholder="e.g. mistralai/mistral-small"
          value={customValue}
          onChange={(e) => onCustomChange(e.target.value)}
        />
      )}
    </div>
  );
}

export function LanguageSelect({ value, onChange }) {
  return (
    <Field label="Output language">
      <select className={inputCls} value={value} onChange={(e) => onChange(e.target.value)}>
        {Object.entries(LANGUAGES).map(([code, l]) => (
          <option key={code} value={code}>
            {l.label}
          </option>
        ))}
      </select>
    </Field>
  );
}

export function CopyButton({ text, label = "Copy", small = false }) {
  const [copied, setCopied] = useState(false);
  const timer = useRef(null);

  useEffect(() => () => clearTimeout(timer.current), []);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const ta = document.createElement("textarea");
      ta.value = text;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      document.body.removeChild(ta);
    }
    setCopied(true);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setCopied(false), 1600);
  };

  return (
    <button
      type="button"
      onClick={copy}
      className={`inline-flex items-center gap-1.5 rounded-md border border-[#CBD5CF] bg-white font-medium text-[#14211E] transition-colors hover:bg-[#EEF3F0] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1B7F68] ${
        small ? "px-2 py-1 text-xs" : "px-3 py-1.5 text-sm"
      }`}
    >
      {copied ? <Check size={small ? 13 : 15} className="text-[#1B7F68]" /> : <Copy size={small ? 13 : 15} />}
      {copied ? "Copied" : label}
    </button>
  );
}

export function SubmitButton({ loading, disabled, children, loadingText = "Generating…" }) {
  return (
    <button
      type="submit"
      disabled={loading || disabled}
      className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#145C4C] px-5 py-3 text-[15px] font-semibold text-white transition-colors hover:bg-[#0F4A3D] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#145C4C] focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-55"
    >
      {loading ? <Loader2 size={18} className="animate-spin" /> : <Sparkles size={18} />}
      {loading ? loadingText : children}
    </button>
  );
}

export function ErrorBanner({ message }) {
  if (!message) return null;
  return (
    <div
      role="alert"
      className="flex items-start gap-2.5 rounded-lg border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-800"
    >
      <AlertCircle size={18} className="mt-0.5 shrink-0" />
      <span>{message}</span>
    </div>
  );
}

export function Card({ title, subtitle, action, children, className = "" }) {
  return (
    <section className={`rounded-2xl border border-[#D5DDD8] bg-white p-5 sm:p-6 ${className}`}>
      {(title || action) && (
        <header className="mb-4 flex items-start justify-between gap-3">
          <div>
            {title && <h2 className="text-lg font-semibold text-[#14211E]">{title}</h2>}
            {subtitle && <p className="mt-0.5 text-sm text-[#5E706A]">{subtitle}</p>}
          </div>
          {action}
        </header>
      )}
      {children}
    </section>
  );
}

export function EmptyOutput({ children }) {
  return (
    <div className="flex min-h-[220px] items-center justify-center rounded-2xl border border-dashed border-[#B9C6BF] bg-[#EEF3F0]/60 p-8 text-center text-sm text-[#5E706A]">
      <p className="max-w-xs">{children}</p>
    </div>
  );
}
