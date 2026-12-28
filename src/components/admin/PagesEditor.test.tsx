// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { render, screen, cleanup } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import type { Document } from '../../types/database.types'

// vi.hoisted so these are initialized before the vi.mock factory below runs
// (vi.mock calls are hoisted to the top of the file; plain `vi.fn()` consts
// declared after them would still be in the temporal dead zone when the
// factory executes on import — see StaticDocumentPage.test.tsx for the same note).
const getDocumentBySlug = vi.hoisted(() => vi.fn())
const updateDocument = vi.hoisted(() => vi.fn())
vi.mock('../../services/documents.service', () => ({
  DocumentsService: class {
    getDocumentBySlug = getDocumentBySlug
    updateDocument = updateDocument
  },
}))

import PagesEditor from './PagesEditor'
import { draftsEqual } from '../../utils/draftsEqual'

const DOC: Document = {
  id: 'doc-1', slug: 'impressum', title: 'Impressum',
  lead_text: 'Lead', published: true, locale: 'de', created_at: '', updated_at: '',
  sections: [{ number: 1, title: 'Kontakt', content: 'Adresse folgt', examples: [] }],
}

function renderEditor() {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(
    <QueryClientProvider client={qc}>
      <PagesEditor />
    </QueryClientProvider>
  )
}

beforeEach(() => {
  getDocumentBySlug.mockReset()
  updateDocument.mockReset()
  getDocumentBySlug.mockResolvedValue(DOC)
})

afterEach(cleanup)

describe('PagesEditor', () => {
  it('loads the selected document into editable fields', async () => {
    renderEditor()
    expect(await screen.findByDisplayValue('Impressum')).toBeTruthy()
    expect(screen.getByDisplayValue('Kontakt')).toBeTruthy()
    expect(screen.getByDisplayValue('Adresse folgt')).toBeTruthy()
  })

  it('saves edited fields through updateDocument', async () => {
    updateDocument.mockResolvedValue(DOC)
    renderEditor()
    const title = await screen.findByDisplayValue('Impressum')
    await userEvent.clear(title)
    await userEvent.type(title, 'Impressum NEU')
    await userEvent.click(screen.getByRole('button', { name: 'Speichern' }))
    expect(updateDocument).toHaveBeenCalledWith(
      'doc-1',
      expect.objectContaining({ title: 'Impressum NEU' })
    )
  })

  it('reorders sections and saves them renumbered', async () => {
    getDocumentBySlug.mockResolvedValue({
      ...DOC,
      sections: [
        { number: 1, title: 'Erster', content: 'A', examples: [] },
        { number: 2, title: 'Zweiter', content: 'B', examples: [] },
      ],
    })
    updateDocument.mockResolvedValue(DOC)
    renderEditor()
    await screen.findByDisplayValue('Erster')
    expect((screen.getByRole('button', { name: 'Abschnitt 1 nach oben' }) as HTMLButtonElement).disabled).toBe(true)
    await userEvent.click(screen.getByRole('button', { name: 'Abschnitt 2 nach oben' }))
    await userEvent.click(screen.getByRole('button', { name: 'Speichern' }))
    expect(updateDocument).toHaveBeenCalledWith('doc-1', expect.objectContaining({
      sections: [
        expect.objectContaining({ number: 1, title: 'Zweiter' }),
        expect.objectContaining({ number: 2, title: 'Erster' }),
      ],
    }))
  })

  it('edits the community guidelines including their examples', async () => {
    getDocumentBySlug.mockImplementation(async (slug: string) =>
      slug === 'community-guidelines'
        ? {
            ...DOC, id: 'doc-g', slug, title: 'Richtlinien',
            sections: [{
              number: 1, title: 'Respekt', content: 'Text',
              examples: [{ type: 'positive', text: 'Gut so' }, { type: 'negative', text: 'So nicht' }],
            }],
          }
        : DOC
    )
    updateDocument.mockResolvedValue(DOC)
    renderEditor()
    await userEvent.click(await screen.findByRole('button', { name: 'Community-Richtlinien' }))
    const positive = await screen.findByDisplayValue('Gut so')
    await userEvent.type(positive, '!')
    await userEvent.click(screen.getByRole('button', { name: 'Negatives Beispiel entfernen' }))
    await userEvent.click(screen.getByRole('button', { name: '+ Negatives Beispiel hinzufügen' }))
    await userEvent.click(screen.getByRole('button', { name: 'Speichern' }))
    expect(updateDocument).toHaveBeenCalledWith('doc-g', expect.objectContaining({
      sections: [expect.objectContaining({
        examples: [{ type: 'positive', text: 'Gut so!' }, { type: 'negative', text: '' }],
      })],
    }))
  })

  it('shows no example fields on plain pages', async () => {
    renderEditor()
    await screen.findByDisplayValue('Impressum')
    expect(screen.queryByText('Positive Beispiele')).toBeNull()
  })
})

describe('draftsEqual', () => {
  it('ignores object key order (Postgres jsonb reorders keys on write)', () => {
    const a = { title: 'T', sections: [{ number: 1, title: 'S', content: 'C', examples: [] }] }
    const b = { sections: [{ examples: [], content: 'C', title: 'S', number: 1 }], title: 'T' }
    expect(draftsEqual(a, b)).toBe(true)
    expect(draftsEqual(a, { ...b, title: 'X' })).toBe(false)
  })
})
