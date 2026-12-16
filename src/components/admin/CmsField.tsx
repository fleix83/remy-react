import React from 'react'

// Plain black-and-white fields: roomy, solid border, no glow on focus.
export const cmsInputClass =
  'w-full rounded-md border border-black/25 bg-white px-4 py-3 text-left text-base leading-relaxed text-black ' +
  'placeholder:text-black/40 focus:border-black focus:outline-none'
const inputClass = cmsInputClass

interface CmsFieldProps {
  label: string
  value: string
  onChange: (value: string) => void
  multiline?: boolean
  rows?: number
  hint?: string
}

/** Labelled text input / textarea used throughout the CMS editors. */
export const CmsField: React.FC<CmsFieldProps> = ({
  label,
  value,
  onChange,
  multiline = false,
  rows = 3,
  hint,
}) => (
  <label className="block text-left">
    <span className="mb-2 block text-xs font-semibold uppercase tracking-wide text-black/60">
      {label}
    </span>
    {multiline ? (
      <textarea
        value={value}
        rows={rows}
        onChange={(e) => onChange(e.target.value)}
        // Grows with its content (field-sizing), never shorter than `rows`.
        style={{ minHeight: `${Math.max(rows, 4) * 1.75 + 1.5}rem` }}
        className={`${inputClass} resize-y [field-sizing:content]`}
      />
    ) : (
      <input type="text" value={value} onChange={(e) => onChange(e.target.value)} className={inputClass} />
    )}
    {hint && <span className="mt-2 block text-xs text-black/50">{hint}</span>}
  </label>
)

/** Titled group of fields. */
export const CmsSection: React.FC<{ title: string; children: React.ReactNode }> = ({ title, children }) => (
  <section className="rounded-lg border border-black/15 bg-white p-6 text-left md:p-8">
    <h3 className="mb-6 text-sm font-bold uppercase tracking-wide text-black">{title}</h3>
    <div className="space-y-6">{children}</div>
  </section>
)

interface CmsSaveBarProps {
  dirty: boolean
  isSaving: boolean
  saved: boolean
  error: string | null
  onSave: () => void
  onDiscard: () => void
  onLoadDefaults: () => void
}

/** Sticky action bar: save / discard / load-defaults with status feedback. */
export const CmsSaveBar: React.FC<CmsSaveBarProps> = ({
  dirty,
  isSaving,
  saved,
  error,
  onSave,
  onDiscard,
  onLoadDefaults,
}) => (
  <div className="sticky bottom-0 z-10 flex flex-wrap items-center gap-3 border-t border-black/15 bg-white py-4">
    <button
      type="button"
      onClick={onSave}
      disabled={!dirty || isSaving}
      className="inline-flex items-center gap-1 rounded-md bg-black px-5 py-2.5 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:bg-black/30"
    >
      {isSaving ? 'Speichern…' : 'Speichern'}
    </button>
    <button
      type="button"
      onClick={onDiscard}
      disabled={!dirty || isSaving}
      className="rounded-md px-3 py-2.5 text-sm font-semibold text-black/60 hover:text-black disabled:text-black/30"
    >
      Änderungen verwerfen
    </button>
    <button
      type="button"
      onClick={onLoadDefaults}
      disabled={isSaving}
      className="rounded-md px-3 py-2.5 text-sm font-semibold text-black/60 hover:text-black disabled:text-black/30"
    >
      Standardtext laden
    </button>
    <div className="ml-auto text-sm">
      {error ? (
        <span className="text-red-600">{error}</span>
      ) : isSaving ? null : saved && !dirty ? (
        <span className="text-black">Gespeichert ✓</span>
      ) : dirty ? (
        <span className="text-black/50">Ungespeicherte Änderungen</span>
      ) : null}
    </div>
  </div>
)

const CMS_EDIT_LANGS: ReadonlyArray<readonly [string, string]> = [
  ['de', 'Deutsch'], ['fr', 'Français'], ['it', 'Italiano'], ['en', 'English'],
]

/** Language tabs for the per-language CMS editors. */
export const CmsLanguageTabs: React.FC<{ value: string; onChange: (lng: string) => void }> = ({ value, onChange }) => (
  <div className="flex flex-wrap gap-1 border-b border-black/15">
    {CMS_EDIT_LANGS.map(([code, label]) => (
      <button
        key={code}
        type="button"
        onClick={() => onChange(code)}
        className={`-mb-px rounded-t-md px-4 py-2 text-sm ${
          value === code
            ? 'border border-b-0 border-black/15 bg-white font-semibold text-black'
            : 'text-black/50 hover:text-black'
        }`}
      >
        {label}
      </button>
    ))}
  </div>
)
