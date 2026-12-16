import React from 'react'
import { Link } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { DocumentsService } from '../../services/documents.service'
import SeoHead from '../seo/SeoHead'
import type { SeoPageId } from '../../types/seo-content.types'
import LandingFooter from '../layout/LandingFooter'

const documentsService = new DocumentsService()

interface StaticDocumentPageProps {
  /** documents.slug to load (anon-readable when published — RLS 013). */
  slug: string
  /** Which 'seo' CMS entry provides meta defaults for this page. */
  page: SeoPageId
}

/**
 * Public CMS-backed static page (Impressum, Datenschutz, About). Reachable
 * logged-out: routed before the auth catch-all in App.tsx. Content is edited
 * in the admin CMS "Seiten" section.
 */
const StaticDocumentPage: React.FC<StaticDocumentPageProps> = ({ slug, page }) => {
  const { data: doc, isFetched } = useQuery({
    queryKey: ['document', slug],
    queryFn: () => documentsService.getDocumentBySlug(slug),
    staleTime: 60 * 60 * 1000,
  })
  const notFound = isFetched && !doc
  // "Über Remy": white page, black type, black REMY wordmark on top.
  const about = slug === 'about'

  return (
    <div className={`flex min-h-screen flex-col ${about ? 'bg-white text-black' : 'bg-[var(--bg-body)]'}`}>
      <SeoHead page={page} titleOverride={notFound ? 'Seite nicht gefunden' : doc?.title} noindex={notFound} />
      <header className="mx-auto w-full max-w-3xl px-6 pt-8 text-left">
        {about && (
          <Link to="/" aria-label="Remy" className="mb-5 block w-fit">
            <img
              src="/images/remy-wordmark.png"
              alt="REMY"
              className="block h-auto w-[96px]"
              style={{ filter: 'brightness(0)' }}
            />
          </Link>
        )}
        <Link to="/" className={`text-sm font-semibold ${about ? 'text-black' : 'text-[var(--primary)]'} transition-opacity hover:opacity-70`}>
          ← Remy
        </Link>
      </header>
      <main className="mx-auto w-full max-w-3xl flex-1 px-6 py-10 text-left">
        {!isFetched ? (
          <div className="flex items-center justify-center py-24">
            <div className={`h-8 w-8 animate-spin rounded-full border-2 ${about ? 'border-black' : 'border-[var(--primary)]'} border-t-transparent`} />
          </div>
        ) : !doc ? (
          <>
            <h1 className="mb-4 text-3xl font-bold text-[var(--type)]">Seite nicht gefunden</h1>
            <p className="text-slate-500">
              Diese Seite existiert nicht (mehr). <Link to="/" className="text-[var(--primary)] underline">Zur Startseite</Link>
            </p>
          </>
        ) : (
          <article>
            <h1 className={`mb-6 text-3xl font-bold ${about ? 'text-black' : 'text-[var(--type)]'}`}>{doc.title}</h1>
            {doc.lead_text && <p className={`mb-8 text-lg leading-relaxed ${about ? 'text-black' : 'text-slate-600'}`}>{doc.lead_text}</p>}
            {doc.sections.map((section) => (
              <section key={section.number} className="mb-8">
                <h2 className={`mb-3 text-xl font-bold ${about ? 'text-black' : 'text-[var(--type)]'}`}>{section.title}</h2>
                <p className={`whitespace-pre-line leading-relaxed ${about ? 'text-black' : 'text-slate-700'}`}>{section.content}</p>
              </section>
            ))}
          </article>
        )}
      </main>
      <LandingFooter />
    </div>
  )
}

export default StaticDocumentPage
