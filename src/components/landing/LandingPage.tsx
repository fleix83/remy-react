import { useState, Fragment } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { useAuthStore } from '../../stores/auth.store'
import { useLandingContent, useFooterContent } from '../../hooks/useSiteContent'
import { renderLandingText } from '../../utils/renderRemy'
import LanguageSwitcher from '../ui/LanguageSwitcher'
import SeoHead from '../seo/SeoHead'
import OrgJsonLd from '../seo/OrgJsonLd'
import './landing.css'

// Personal HIN identity (vorname.nachname@hin.ch). Client-side hint only —
// the signup trigger re-checks the address server-side before verifying.
const HIN_PERSONAL_EMAIL_RE = /^[a-z]+(-[a-z]+)*(\.[a-z]+(-[a-z]+)*)+@hin\.ch$/i

const FIGURES = [
  { src: '/images/figuren/remy-figur-1-traurig.svg', w: 70 },
  { src: '/images/figuren/remy-figur-2-sitzend.svg', w: 74 },
  { src: '/images/figuren/remy-figur-3-paar-herz.svg', w: 112 },
  { src: '/images/figuren/remy-figur-4-gehend.svg', w: 74 },
  { src: '/images/figuren/remy-figur-5-tanzend.svg', w: 78 },
]

// One line icon per promise, in CMS order: anonym / moderiert / Schweiz.
const FEATURE_ICONS = [
  // mask
  <path key="a" d="M4 6c5 2 11 2 16 0v6c0 4-3.5 7-8 7s-8-3-8-7V6Zm4.5 6h2m3 0h2" />,
  // shield with check
  <path key="m" d="M12 3 5 6v5c0 4.5 2.9 8 7 10 4.1-2 7-5.5 7-10V6l-7-3Zm-3 9 2 2 4-4" />,
  // Swiss cross
  <path key="s" d="M10 4h4v6h6v4h-6v6h-4v-6H4v-4h6V4Z" />,
]

type Screen = 'welcome' | 'login' | 'register' | 'registered'

const lines = (text: string) =>
  text.split('\n').map((line, i, arr) => (
    <Fragment key={i}>{line}{i < arr.length - 1 ? <br /> : null}</Fragment>
  ))

/**
 * Public landing page ("reduced" design): the forum's own look — pale blue
 * header wash on white, blue pills, Nunito — with the forum logo top-left.
 * All copy comes from the landing CMS document. The login / register /
 * "check your inbox" screens share the same header.
 */
function LandingPage() {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const [screen, setScreen] = useState<Screen>(searchParams.get('login') === 'true' ? 'login' : 'welcome')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [isTherapist, setIsTherapist] = useState(false)
  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState('')

  const { login, register } = useAuthStore()
  const { content: landing } = useLandingContent()
  const { content: footer } = useFooterContent()
  const { t } = useTranslation()
  const { t: tAuth } = useTranslation('auth')

  const go = (next: Screen, asTherapist = false) => {
    setScreen(next)
    setIsTherapist(asTherapist)
    setMessage('')
    window.scrollTo(0, 0)
  }

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setMessage('')
    try {
      await login(email, password)
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'An error occurred')
    } finally {
      setLoading(false)
    }
  }

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault()
    setMessage('')
    const trimmedEmail = email.trim()
    if (isTherapist && !HIN_PERSONAL_EMAIL_RE.test(trimmedEmail.toLowerCase())) {
      setMessage(tAuth('register.therapistEmailInvalid'))
      return
    }
    setLoading(true)
    try {
      const result = await register(trimmedEmail, password, isTherapist)
      if (result?.requiresConfirmation) go('registered')
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'An error occurred')
    } finally {
      setLoading(false)
    }
  }

  const { hero, about, features } = landing
  const promises = features?.length
    ? features
    : (about.checklist ?? []).map((title) => ({ title, lead: '' }))
  const proNote = about.notes?.[1]

  const fields = (passwordAutoComplete: string) => (
    <>
      <label className="rl-field">
        <span>{landing.login.emailLabel}</span>
        <input
          name="email"
          type="email"
          autoComplete="email"
          required
          placeholder="deine@email.com"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
      </label>
      <label className="rl-field">
        <span>{landing.login.passwordLabel}</span>
        <input
          name="password"
          type="password"
          autoComplete={passwordAutoComplete}
          required
          placeholder="••••••••"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />
      </label>
    </>
  )

  return (
    <div className="rl">
      <SeoHead page="landing" path="/" />
      <OrgJsonLd />

      <header className="rl-header">
        <button type="button" className="rl-logo" onClick={() => go('welcome')} aria-label="Remy">
          <span className="rl-wordmark">REMY</span>
          <span className="rl-claim">{t('brandClaim')}</span>
        </button>
        <div className="rl-header-actions">
          {screen !== 'login' && (
            <button type="button" className="rl-chip" onClick={() => go('login')}>
              {hero.loginLinkLabel.replace(/[.\s]+$/, '')}
            </button>
          )}
          <LanguageSwitcher className="rl-chip rl-lang" />
        </div>
      </header>

      {screen === 'welcome' && (
        <main>
          <section className="rl-hero">
            <h1>{lines(hero.taglineMobile)}</h1>
            <p className="rl-lead">{lines(hero.subtitle)}</p>
            <div className="rl-hero-actions">
              <button type="button" className="rl-btn" onClick={() => go('register')}>
                {hero.ctaLabel}
              </button>
              <p className="rl-muted">
                {hero.loginLinkPrefix}
                <button type="button" className="rl-link" onClick={() => go('login')}>
                  {hero.loginLinkLabel}
                </button>
              </p>
            </div>
            <div className="rl-figures" aria-hidden="true">
              {FIGURES.map((f) => (
                <img key={f.src} src={f.src} alt="" width={f.w} height={100} decoding="async" />
              ))}
            </div>
          </section>

          {promises.length > 0 && (
            <ul className="rl-features">
              {promises.map((f, i) => (
                <li key={i}>
                  <svg viewBox="0 0 24 24" aria-hidden="true">{FEATURE_ICONS[i % FEATURE_ICONS.length]}</svg>
                  <h2>{f.title}</h2>
                  {f.lead && <p>{renderLandingText(f.lead, `feature-${i}`)}</p>}
                </li>
              ))}
            </ul>
          )}

          <section className="rl-section">
            <h2>{about.title}</h2>
            <div className="rl-prose">
              {about.paragraphs.slice(0, 2).map((text, i) => (
                <p key={i}>{renderLandingText(text, `about-${i}`)}</p>
              ))}
            </div>
          </section>

          {about.story?.text && (
            <section className="rl-section">
              <h2>{about.story.title}</h2>
              <div className="rl-prose">
                <p>{renderLandingText(about.story.text, 'about-story')}</p>
              </div>
            </section>
          )}

          {proNote && (
            <section className="rl-card">
              <p>{renderLandingText(proNote, 'about-pro')}</p>
              {about.proLink && (
                <button type="button" className="rl-link" onClick={() => go('register', true)}>
                  {about.proLink}
                </button>
              )}
            </section>
          )}

          {about.cta?.text && (
            <section className="rl-cta">
              <p>{renderLandingText(about.cta.text, 'about-cta')}</p>
              <button type="button" className="rl-btn" onClick={() => go('register')}>
                {about.cta.button}
              </button>
            </section>
          )}
        </main>
      )}

      {screen === 'login' && (
        <main className="rl-auth">
          <h1>{landing.login.subtitle}</h1>
          <form onSubmit={handleLogin}>
            {fields('current-password')}
            <p className="rl-muted rl-small">
              {landing.login.forgotPrefix}
              <button type="button" className="rl-link" onClick={() => navigate('/forgot-password')}>
                {landing.login.forgotLabel}
              </button>
            </p>
            {message && <p className="rl-error" role="alert">{message}</p>}
            <button type="submit" className="rl-btn" disabled={loading}>
              {loading ? '…' : landing.login.submit}
            </button>
            <p className="rl-muted">
              {landing.login.registerPrefix}
              <button type="button" className="rl-link" onClick={() => go('register')}>
                {landing.login.registerLabel}
              </button>
            </p>
          </form>
        </main>
      )}

      {screen === 'register' && (
        <main className="rl-auth">
          <h1>{hero.registerPrompt}</h1>
          <form onSubmit={handleRegister}>
            {fields('new-password')}
            <label className="rl-check">
              <input
                type="checkbox"
                name="isTherapist"
                checked={isTherapist}
                onChange={(e) => setIsTherapist(e.target.checked)}
              />
              {tAuth('register.therapistCheckbox')}
            </label>
            {isTherapist && (
              <p className="rl-muted rl-small">
                {tAuth('register.therapistHint')}
                <br />
                <strong>{tAuth('register.therapistAnonymityWarning')}</strong>
              </p>
            )}
            {message && <p className="rl-error" role="alert">{message}</p>}
            <button type="submit" className="rl-btn" disabled={loading}>
              {loading ? '…' : hero.registerSubmit}
            </button>
            <p className="rl-muted">
              {hero.loginLinkPrefix}
              <button type="button" className="rl-link" onClick={() => go('login')}>
                {hero.loginLinkLabel}
              </button>
            </p>
          </form>
        </main>
      )}

      {screen === 'registered' && (
        <main className="rl-auth" role="status">
          <h1>{landing.registrationComplete.title}</h1>
          <p>{landing.registrationComplete.body}</p>
          <p className="rl-muted">{landing.registrationComplete.hint}</p>
          <button type="button" className="rl-btn" onClick={() => go('login')}>
            {landing.registrationComplete.loginLabel}
          </button>
        </main>
      )}

      <footer className="rl-footer">
        <div className="rl-footer-inner">
          <div className="rl-footer-brand">
            <span className="rl-logo">
              <span className="rl-wordmark">REMY</span>
              <span className="rl-claim">{t('brandClaim')}</span>
            </span>
            <p>{about.paragraphs[2]}</p>
          </div>
          <nav>
            <a href={footer.aboutHref}>{footer.aboutLabel}</a>
            <a href={footer.impressumHref}>{footer.impressumLabel}</a>
            <a href={footer.datenschutzHref}>{footer.datenschutzLabel}</a>
          </nav>
        </div>
      </footer>
    </div>
  )
}

export default LandingPage
