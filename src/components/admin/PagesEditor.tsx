import React, { useEffect, useState } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { DocumentsService } from '../../services/documents.service'
import type { Document, DocumentExample, DocumentSection } from '../../types/database.types'
import { CmsField, CmsSection, CmsSaveBar, cmsInputClass } from './CmsField'
import { draftsEqual } from '../../utils/draftsEqual'

const documentsService = new DocumentsService()

/** The static pages editable here (slug → admin label). */
const PAGE_SLUGS: ReadonlyArray<readonly [string, string]> = [
  ['impressum', 'Impressum'],
  ['datenschutz', 'Datenschutz'],
  ['about', 'Über Remy'],
  ['therapists', 'Therapeut:innen'],
  ['community-guidelines', 'Community-Richtlinien'],
]

/** Pages whose sections carry good / bad examples (shown on the public page). */
const SLUGS_WITH_EXAMPLES = new Set(['community-guidelines'])

const EXAMPLE_GROUPS: ReadonlyArray<readonly [DocumentExample['type'], string, string]> = [
  ['positive', 'Positive Beispiele', 'Positives Beispiel'],
  ['negative', 'Negative Beispiele', 'Negatives Beispiel'],
]

interface PageDraft {
  title: string
  lead_text: string
  sections: DocumentSection[]
}

const toDraft = (doc: Document): PageDraft => ({
  title: doc.title,
  lead_text: doc.lead_text ?? '',
  sections: doc.sections,
})

/** Admin editor for the public static pages (documents table, German only for now). */
const PagesEditor: React.FC = () => {
  const [slug, setSlug] = useState<string>(PAGE_SLUGS[0][0])
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-1 border-b border-black/15">
        {PAGE_SLUGS.map(([s, label]) => (
          <button
            key={s}
            type="button"
            onClick={() => setSlug(s)}
            className={`-mb-px rounded-t-md px-4 py-2 text-sm ${
              slug === s
                ? 'border border-b-0 border-black/15 bg-white font-semibold text-black'
                : 'text-black/50 hover:text-black'
            }`}
          >
            {label}
          </button>
        ))}
      </div>
      <PageEditorBody key={slug} slug={slug} />
    </div>
  )
}

const PageEditorBody: React.FC<{ slug: string }> = ({ slug }) => {
  const queryClient = useQueryClient()
  const { data: doc, isFetched } = useQuery({
    queryKey: ['document', slug],
    queryFn: () => documentsService.getDocumentBySlug(slug),
  })

  const [draft, setDraft] = useState<PageDraft | null>(null)
  const [isSaving, setIsSaving] = useState(false)
  const [saved, setSaved] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (doc && !draft) setDraft(toDraft(doc))
  }, [doc, draft])

  if (!isFetched || (doc && !draft)) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-black border-t-transparent" />
        <span className="ml-3 text-black/60">Lade Inhalte…</span>
      </div>
    )
  }
  if (!doc || !draft) {
    return <p className="py-8 text-sm text-black/60">Dokument «{slug}» nicht gefunden — wurde die Migration 032 angewendet?</p>
  }

  const dirty = !draftsEqual(draft, toDraft(doc))

  const setSection = (index: number, patch: Partial<DocumentSection>) =>
    setDraft((d) => d && { ...d, sections: d.sections.map((s, i) => (i === index ? { ...s, ...patch } : s)) })

  const setExamples = (index: number, update: (examples: DocumentExample[]) => DocumentExample[]) =>
    setDraft((d) => d && {
      ...d,
      sections: d.sections.map((s, i) => (i === index ? { ...s, examples: update(s.examples ?? []) } : s)),
    })

  const withExamples = SLUGS_WITH_EXAMPLES.has(slug)

  const addSection = () =>
    setDraft((d) => d && {
      ...d,
      sections: [...d.sections, { number: d.sections.length + 1, title: '', content: '', examples: [] }],
    })

  const removeSection = (index: number) =>
    setDraft((d) => d && {
      ...d,
      sections: d.sections.filter((_, i) => i !== index).map((s, i) => ({ ...s, number: i + 1 })),
    })

  /** Swap a section with its neighbour (dir -1 = up, +1 = down) and renumber. */
  const moveSection = (index: number, dir: -1 | 1) =>
    setDraft((d) => {
      if (!d) return d
      const target = index + dir
      if (target < 0 || target >= d.sections.length) return d
      const sections = [...d.sections]
      ;[sections[index], sections[target]] = [sections[target], sections[index]]
      return { ...d, sections: sections.map((s, i) => ({ ...s, number: i + 1 })) }
    })

  const handleSave = async () => {
    setIsSaving(true)
    setError(null)
    try {
      const result = await documentsService.updateDocument(doc.id, {
        title: draft.title,
        lead_text: draft.lead_text || null,
        sections: draft.sections,
      })
      // The service reports a failed write as null instead of throwing.
      if (!result) throw new Error('Speichern fehlgeschlagen. Bitte versuche es erneut.')
      queryClient.invalidateQueries({ queryKey: ['document', slug] })
      setSaved(true)
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <div className="space-y-5 pb-2">
      <CmsSection title="Kopf">
        <CmsField label="Seitentitel" value={draft.title} onChange={(v) => setDraft({ ...draft, title: v })} />
        <CmsField label="Einleitung (optional)" value={draft.lead_text} onChange={(v) => setDraft({ ...draft, lead_text: v })} multiline rows={3} />
      </CmsSection>

      {draft.sections.map((section, i) => (
        <CmsSection key={i} title={`Abschnitt ${i + 1}`}>
          <CmsField label="Überschrift" value={section.title} onChange={(v) => setSection(i, { title: v })} />
          <CmsField label="Text" value={section.content} onChange={(v) => setSection(i, { content: v })} multiline rows={8} />
          {withExamples && EXAMPLE_GROUPS.map(([type, groupLabel, itemLabel]) => (
            <div key={type} className="text-left">
              <span className="mb-2 block text-xs font-semibold uppercase tracking-wide text-black/60">{groupLabel}</span>
              <div className="space-y-2">
                {(section.examples ?? []).map((example, ei) =>
                  example.type !== type ? null : (
                    <div key={ei} className="flex items-start gap-2">
                      <textarea
                        value={example.text}
                        rows={1}
                        aria-label={`${itemLabel}, Abschnitt ${i + 1}`}
                        onChange={(e) =>
                          setExamples(i, (list) => list.map((x, xi) => (xi === ei ? { ...x, text: e.target.value } : x)))
                        }
                        className={`${cmsInputClass} resize-y [field-sizing:content]`}
                      />
                      <button
                        type="button"
                        onClick={() => setExamples(i, (list) => list.filter((_, xi) => xi !== ei))}
                        aria-label={`${itemLabel} entfernen`}
                        className="shrink-0 rounded-md border border-black/25 px-3 py-3 text-sm font-semibold text-black hover:border-black"
                      >
                        Entfernen
                      </button>
                    </div>
                  )
                )}
              </div>
              <button
                type="button"
                onClick={() => setExamples(i, (list) => [...list, { type, text: '' }])}
                className="mt-2 text-sm font-semibold text-black/60 underline underline-offset-4 hover:text-black"
              >
                + {itemLabel} hinzufügen
              </button>
            </div>
          ))}
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => moveSection(i, -1)}
              disabled={i === 0}
              aria-label={`Abschnitt ${i + 1} nach oben`}
              className="rounded-md border border-black/25 px-3 py-1.5 text-sm font-semibold text-black hover:border-black disabled:border-black/10 disabled:text-black/25"
            >
              ↑ Nach oben
            </button>
            <button
              type="button"
              onClick={() => moveSection(i, 1)}
              disabled={i === draft.sections.length - 1}
              aria-label={`Abschnitt ${i + 1} nach unten`}
              className="rounded-md border border-black/25 px-3 py-1.5 text-sm font-semibold text-black hover:border-black disabled:border-black/10 disabled:text-black/25"
            >
              ↓ Nach unten
            </button>
            <button
              type="button"
              onClick={() => removeSection(i)}
              className="ml-auto text-sm font-semibold text-black/60 underline underline-offset-4 hover:text-black"
            >
              Abschnitt entfernen
            </button>
          </div>
        </CmsSection>
      ))}

      <button
        type="button"
        onClick={addSection}
        className="rounded-md border border-black px-5 py-2.5 text-sm font-semibold text-black hover:bg-black hover:text-white"
      >
        + Abschnitt hinzufügen
      </button>

      <CmsSaveBar
        dirty={dirty}
        isSaving={isSaving}
        saved={saved}
        error={error}
        onSave={handleSave}
        onDiscard={() => setDraft(toDraft(doc))}
        onLoadDefaults={() => setDraft(toDraft(doc))}
      />
    </div>
  )
}

export default PagesEditor
