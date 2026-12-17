import { useState, useEffect, Suspense, lazy, useRef, Fragment } from 'react'
import { BrowserRouter as Router, Routes, Route, useNavigate, useSearchParams } from 'react-router-dom'
import { useAuthStore } from './stores/auth.store'
import { initializeMessagingAuth } from './stores/messages.store'
import { useNotificationsRealtime } from './hooks/useNotificationsRealtime'
import { usePostsRealtime } from './hooks/usePostsRealtime'
import { testSupabaseConnection } from './utils/test-connection'
import ToastContainer from './components/ui/ToastContainer'
import ConfirmDialog from './components/ui/ConfirmDialog'
import LanguageSwitcher from './components/ui/LanguageSwitcher'
import Layout from './components/layout/Layout'
import ForumView from './components/forum/ForumView'
import PostView from './components/forum/PostView'
import { useTranslation } from 'react-i18next'
import { useLandingContent } from './hooks/useSiteContent'
import LandingFooter from './components/layout/LandingFooter'
import { useActiveLanguage } from './hooks/useActiveLanguage'
import { renderLandingText } from './utils/renderRemy'
import SeoHead from './components/seo/SeoHead'
import OrgJsonLd from './components/seo/OrgJsonLd'
import './App.css'

// Lazy load heavy components
const MessagesPage = lazy(() => import('./components/messaging/MessagesPage'))
const AdminDashboard = lazy(() => import('./components/admin/AdminDashboard'))
const ModerationQueue = lazy(() => import('./components/admin/ModerationQueue'))
const TherapistDirectoryPage = lazy(() => import('./components/therapist/TherapistDirectoryPage'))
const UserProfile = lazy(() => import('./components/user/UserProfile'))
const ResetPassword = lazy(() => import('./components/auth/ResetPassword'))
const ForgotPassword = lazy(() => import('./components/auth/ForgotPassword'))
const ConfirmEmail = lazy(() => import('./components/auth/ConfirmEmail'))
const CommunityGuidelinesPage = lazy(() => import('./components/static/CommunityGuidelinesPage'))
const StaticDocumentPage = lazy(() => import('./components/static/StaticDocumentPage'))
const WelcomePage = lazy(() => import('./components/auth/WelcomePage'))
const PublicProfile = lazy(() => import('./components/user/PublicProfile'))

// Personal HIN identity (vorname.nachname@hin.ch). Client-side hint only —
// the signup trigger re-checks the address server-side before verifying.
export const HIN_PERSONAL_EMAIL_RE = /^[a-z]+(-[a-z]+)*(\.[a-z]+(-[a-z]+)*)+@hin\.ch$/i



/* TEST: soft gradient transitions between the landing's colour bands
   instead of hard edges. Set to false to go back to hard edges. */
const SOFT_TRANSITIONS = true

// Smootherstep easing: no visible start/end of the colour change.
const ease = (x: number) => x * x * x * (x * (x * 6 - 15) + 10)
const mix = (a: string, b: string, k: number) =>
  `color-mix(in oklab, ${b} ${(k * 100).toFixed(1)}%, ${a})`

/**
 * A soft, optionally tilted transition band between two colour sections.
 * The gradient runs at `tilt` degrees off horizontal; its colour change is
 * placed so the top edge stays pure `from` and the bottom edge pure `to`
 * across the full width (needs tan(tilt) < height / width — the band is tall
 * enough for the small tilts used here). Stops follow smootherstep. `bright`
 * routes contrasting pairs (blue ↔ yellow / rose) through light tints of
 * both colours instead of a grey midpoint.
 */
const blend = (
  from: string,
  to: string,
  opts: { tilt?: number; bright?: boolean; className?: string } = {},
) => {
  if (!SOFT_TRANSITIONS) return null
  const tilt = opts.tilt ?? 0
  const rad = (Math.abs(tilt) * Math.PI) / 180
  const start = `(100vw * ${Math.sin(rad).toFixed(4)})`
  const end = `(var(--blend-h) * ${Math.cos(rad).toFixed(4)})`
  // light tint of the target colour (a blend of both would go grey)
  const light = `color-mix(in oklab, ${to} 35%, #ffffff)`
  const colorAt = (p: number) => {
    if (!opts.bright) return mix(from, to, ease(p))
    return p <= 0.5 ? mix(from, light, ease(p * 2)) : mix(light, to, ease((p - 0.5) * 2))
  }
  const N = 16
  const stops = Array.from({ length: N + 1 }, (_, i) => {
    const p = i / N
    return `${colorAt(p)} calc(${start} + (${end} - ${start}) * ${p.toFixed(4)})`
  })
  return (
    <div
      className={opts.className ? `sf-blend ${opts.className}` : 'sf-blend'}
      aria-hidden="true"
      style={{ backgroundImage: `linear-gradient(${180 + tilt}deg, ${from} 0, ${stops.join(', ')}, ${to} 100%)` }}
    />
  )
}

function App() {
  const [showCreatePostDialog, setShowCreatePostDialog] = useState(false)
  const { user, userProfile, loading, completeOnboarding, checkUsernameAvailable } = useAuthStore()
  
  // Set up real-time subscriptions
  useNotificationsRealtime()
  usePostsRealtime()
  
  
  // Test connection on startup
  useEffect(() => {
    testSupabaseConnection()
  }, [])

  // Messaging subscriptions app-wide so unread badges update in realtime
  // outside the Messages page too
  useEffect(() => {
    initializeMessagingAuth()
  }, [])

  const handleCreatePost = () => {
    setShowCreatePostDialog(true)
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Loading...</p>
        </div>
      </div>
    )
  }

  return (
    <Router basename="/">
          <ToastContainer />
          <ConfirmDialog />
          <Suspense fallback={
            <div className="min-h-screen bg-gray-50 flex items-center justify-center">
              <div className="text-center">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600 mx-auto"></div>
                <p className="mt-4 text-gray-600">Loading...</p>
              </div>
            </div>
          }>
            <Routes>
          {/* Public routes (no auth required) */}
          <Route path="/reset-password" element={<ResetPassword />} />
          <Route path="/forgot-password" element={<ForgotPassword />} />
          <Route path="/auth/callback" element={<ConfirmEmail />} />
          <Route path="/community-guidelines" element={<CommunityGuidelinesPage />} />
          <Route path="/impressum" element={<StaticDocumentPage slug="impressum" page="impressum" />} />
          <Route path="/datenschutz" element={<StaticDocumentPage slug="datenschutz" page="datenschutz" />} />
          <Route path="/about" element={<StaticDocumentPage slug="about" page="about" />} />
          <Route path="/auth/confirm" element={
            <WelcomePage
              onComplete={completeOnboarding}
              checkUsernameAvailable={checkUsernameAvailable}
            />
          } />

          {/* Auth-protected routes */}
          {!user ? (
            <Route path="*" element={<AuthForm />} />
          ) : !userProfile?.onboarding_complete ? (
            // New user - show welcome page for onboarding
            <>
              {/* Allow access to community guidelines during onboarding */}
              <Route path="/community-guidelines" element={<CommunityGuidelinesPage />} />
              <Route path="*" element={
                <WelcomePage
                  onComplete={completeOnboarding}
                  checkUsernameAvailable={checkUsernameAvailable}
                />
              } />
            </>
          ) : (
            <>
              {/* PostView, TherapistDirectoryPage, and CommunityGuidelinesPage without Layout to avoid double navigation */}
              <Route path="/post/:id" element={<PostView />} />
              <Route path="/user/:id" element={<PublicProfile />} />
              <Route path="/therapists" element={<TherapistDirectoryPage />} />
              <Route path="/community-guidelines" element={<CommunityGuidelinesPage />} />

              {/* All other routes use Layout */}
              <Route
                path="/"
                element={
                  <Layout onCreatePost={handleCreatePost}>
                    <ForumView
                      showCreatePostDialog={showCreatePostDialog}
                      onCreatePostDialogClose={() => setShowCreatePostDialog(false)}
                      onCreatePost={handleCreatePost}
                    />
                  </Layout>
                }
              />
              <Route path="/messages" element={<Layout onCreatePost={handleCreatePost} background="linear-gradient(180deg, #e6eeff 0%, #ffffff 380px)"><MessagesPage /></Layout>} />
              <Route path="/profile" element={<UserProfile />} />
              <Route path="/admin" element={<Layout onCreatePost={handleCreatePost} background="#ffffff"><AdminDashboard /></Layout>} />
              <Route path="/admin/moderation" element={<Layout onCreatePost={handleCreatePost} background="#ffffff"><ModerationQueue /></Layout>} />
            </>
          )}
            </Routes>
          </Suspense>
      </Router>
  )
}

// The three promises under the intro (CMS about.checklist, in order): a blue
// line icon on its own hand-painted yellow blob. Sizes are the artwork's
// rendered size on the 430px mockup (the blobs are 1.4x PNGs).
const SF_FEATURES = [
  { key: 'anonym', icon: { src: '/images/dark/icon_anonym.svg', w: 57, h: 60 } },
  { key: 'moderiert', icon: { src: '/images/dark/icon_flag.svg', w: 57, h: 55 } },
  { key: 'schweiz', icon: { src: '/images/dark/icon_suisse.svg', w: 57, h: 57 } },
] as const

function AuthForm() {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [showRegisterForm, setShowRegisterForm] = useState(false)
  const [showLoginForm, setShowLoginForm] = useState(searchParams.get('login') === 'true')
  const [message, setMessage] = useState('')
  const [isError, setIsError] = useState(false)
  const [isTherapist, setIsTherapist] = useState(false)
  const [registrationComplete, setRegistrationComplete] = useState(false)
  const formRef = useRef<HTMLFormElement>(null)

  const { login, register } = useAuthStore()
  const { content: landing } = useLandingContent()
  const { t } = useTranslation()
  const { t: tAuth } = useTranslation('auth')
  const lang = useActiveLanguage()
  // The figures animation is a different artboard per breakpoint (2 figures at
  // 363×314 on mobile, 4 at 1734×678 on desktop), so the <iframe> src has to
  // switch in JS — CSS can't pick it, and rendering both would download ~110 KB
  // of animation twice.
  // The register view is its own login-style screen (REMY title, subtitle,
  // labelled fields, no figures) at every width — same layout as the login.
  const registerScreen = showRegisterForm && !registrationComplete
  // "Check your inbox" screen after a successful sign-up — replaces the hero
  // (logo, tagline, figures) entirely, like the register screen does.
  const registeredScreen = showRegisterForm && registrationComplete

  // Per-language tagline word spacing so the two `\n` lines never wrap
  // further on mobile (tracking is a flat -2% in CSS), and French gets a
  // narrow no-break space before its "?" (also the correct FR typography) so
  // the "?" can't drop to its own line.
  const taglineSpacing = { wordSpacing: lang === 'it' ? '0em' : '0.1em' }
  const taglineText =
    lang === 'fr'
      ? landing.hero.taglineMobile.replace(/ ([?!:;»])/g, ' $1')
      : landing.hero.taglineMobile



  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setMessage(''); setIsError(false)

    const trimmedEmail = email.trim()
    if (isTherapist && !HIN_PERSONAL_EMAIL_RE.test(trimmedEmail.toLowerCase())) {
      setMessage(tAuth('register.therapistEmailInvalid'))
      setIsError(true)
      setLoading(false)
      return
    }

    try {
      const result = await register(trimmedEmail, password, isTherapist)

      // Handle email confirmation required
      if (result?.requiresConfirmation) {
        setMessage('Registrierung erfolgreich! Bitte überprüfe deine E-Mails und klicke auf den Bestätigungslink.')
        setRegistrationComplete(true)
      } else {
        setMessage('Registrierung erfolgreich!')
      }
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'An error occurred')
      setIsError(true)
    } finally {
      setLoading(false)
    }
  }

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setMessage(''); setIsError(false)

    try {
      await login(email, password)
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'An error occurred')
      setIsError(true)
    } finally {
      setLoading(false)
    }
  }

  // `asTherapist` pre-ticks the form's therapist checkbox (the professionals'
  // note CTA); every other entry point opens it unticked.
  const handleRegisterClick = (asTherapist = false) => {
    setIsTherapist(asTherapist)
    setShowRegisterForm(true)
    setShowLoginForm(false)
    setRegistrationComplete(false)
    setMessage(''); setIsError(false)
    setTimeout(() => {
      formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' })
    }, 0)
  }

  const handleLoginClick = () => {
    setShowLoginForm(true)
    setShowRegisterForm(false)
    setRegistrationComplete(false)
    setMessage(''); setIsError(false)
  }

  // Welcome state: no login / register / "check your inbox" screen open.
  const welcomeScreen = !showLoginForm && !registerScreen && !registeredScreen
  const rootStyle: React.CSSProperties = {
    height: '100vh',
    overflowY: 'auto',
    overflowX: 'hidden',
    /* Containing block for the mobile lang switcher (absolute), so it
       scrolls away with the hero instead of pinning to the viewport. */
    position: 'relative',
  }
  // The three promises (blob + line icon + copy). Rendered twice: in the
  // about flow on mobile, and as a white band under the hero on desktop.
  const renderFeatures = (variant: string) =>
    landing.about.checklist?.length > 0 && (
      <ul className={`sf-features ${variant}`}>
        {landing.about.checklist.map((item, i) => {
          const f = SF_FEATURES[i % SF_FEATURES.length]
          return (
            <li key={i} className={`sf-feature sf-feature--${f.key}`}>
              <span className="sf-feature-icon" aria-hidden="true">
                <img className="sf-feature-img" src={f.icon.src} alt="" width={f.icon.w} height={f.icon.h} loading="lazy" decoding="async" />
              </span>
              <span className="sf-feature-text">{item}</span>
            </li>
          )
        })}
      </ul>
    )

  const proNote = landing.about.notes?.[1]
  const swissNote = landing.about.notes?.[0]

  return (
    <div className={SOFT_TRANSITIONS ? 'landing-page sf-soft' : 'landing-page'} style={rootStyle}>
      <SeoHead page="landing" path="/" />
      <OrgJsonLd />
      {/* Language switcher — lets anonymous visitors override browser detection.
          Positioned via .landing-lang-switcher (desktop top-right, fixed;
          mobile top-right, absolute so it scrolls away with the hero). */}
      <LanguageSwitcher className="landing-lang-switcher" />

      {/* Hero + about share one continuous blue → white wash (.sf-wash), per
          design/Landing Sunflower Mobile.png; the Swiss band and the yellow
          footer follow as flat colour blocks. */}
      <div className="sf-wash">
      <div className={`landing-hero${welcomeScreen ? ' landing-hero--welcome' : ''}`}>

      {/* Top-right nav - desktop only via CSS */}
      {welcomeScreen && (
        <div className="landing-topnav">
          <button
            type="button"
            className="landing-topnav-link"
            onClick={() => document.querySelector('.sf-about')?.scrollIntoView({ behavior: 'smooth' })}
          >
            Wer oder was ist Remy?
          </button>
          <button
            type="button"
            className="landing-topnav-link"
            onClick={handleLoginClick}
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4" />
              <polyline points="10 17 15 12 10 7" />
              <line x1="15" y1="12" x2="3" y2="12" />
            </svg>
            Login
          </button>
        </div>
      )}


      <div className="landing-hero-inner">
        {/* Welcome hero: wordmark, hand-drawn head, tagline, swirl + CTA, login
            link. Mobile stacks them; desktop pairs the head with the copy. */}
        {welcomeScreen && (
          <div className="sf-hero">
            <div className="landing-logo-wrap">
              <img
                className="landing-logo"
                src={`/images/remy-wordmark.png`}
                alt="REMY"
                width={322}
                height={91}
                decoding="async"
                fetchPriority="high"
              />
              <div className="landing-logo-claim">
                {t('brandClaim').split('\n').map((line, i, arr) => (
                  <Fragment key={i}>{line}{i < arr.length - 1 ? <br /> : null}</Fragment>
                ))}
              </div>
            </div>

            <div className="sf-hero-main">
              <img
                className="sf-head"
                src="/images/sunflower/hero_head_herz.svg"
                alt=""
                width={283}
                height={371}
                decoding="async"
                fetchPriority="high"
              />
              <div className="sf-hero-copy">
                <h1
                  className="landing-tagline"
                  style={{ wordSpacing: taglineSpacing.wordSpacing }}
                >
                  {taglineText.split('\n').map((line, i, arr) => (
                    <Fragment key={i}>{line}{i < arr.length - 1 ? <br /> : null}</Fragment>
                  ))}
                </h1>

                {/* Yellow CTA, centred under the tagline (mobile);
                    left-aligned beside the head on desktop. */}
                <div className="sf-cta-row sf-cta-row--hero">
                  <img className="sf-swirl" src={`/images/swirl.png`} alt="" width={212} height={113} decoding="async" />
                  <button type="button" className="landing-cta" onClick={() => handleRegisterClick()}>
                    {landing.hero.ctaLabel}
                  </button>
                </div>

                <p className="sf-login-link">
                  {landing.hero.loginLinkPrefix}
                  <button type="button" onClick={handleLoginClick}>{landing.hero.loginLinkLabel}</button>
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Register screen — mirrors the login screen: REMY title + subtitle,
            labelled fields, no top-bar logo, no figures (all widths). */}
        {registerScreen && (
          <div className="landing-auth-screen" style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            height: '100%',
            padding: '0 24px'
          }}>
            <div style={{ textAlign: 'center', marginBottom: '40px' }}>
              <h2 style={{ fontFamily: 'Gaegu, "Gaegu Accents", cursive', fontWeight: 'bold', fontSize: '60px', color: 'var(--primary)', lineHeight: '0.9', marginBottom: '8px' }}>
                {landing.login.title}
              </h2>
              <p style={{ fontFamily: '"Nunito Sans", sans-serif', fontSize: '18px', color: '#144220' }}>
                {landing.hero.registerPrompt}
              </p>
            </div>

            <form ref={formRef} onSubmit={handleRegister} style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              width: '100%',
              gap: '16px'
            }}>
              <div style={{ width: '75vw', maxWidth: '340px' }}>
                <label htmlFor="email" style={{ display: 'block', fontSize: '13px', fontWeight: 500, marginBottom: '4px', color: '#144220', textAlign: 'left' }}>
                  {landing.login.emailLabel}
                </label>
                <input
                  id="email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  required
                  className="px-4 py-3 rounded-xl focus:outline-none focus:ring-2 bg-white"
                  style={{ width: '100%', fontSize: '16px', border: '1.5px solid rgb(84, 130, 255)' }}
                  placeholder="deine@email.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </div>

              <div style={{ width: '75vw', maxWidth: '340px' }}>
                <label htmlFor="password" style={{ display: 'block', fontSize: '13px', fontWeight: 500, marginBottom: '4px', color: '#144220', textAlign: 'left' }}>
                  {landing.login.passwordLabel}
                </label>
                <input
                  id="password"
                  name="password"
                  type="password"
                  autoComplete="new-password"
                  required
                  className="px-4 py-3 rounded-xl focus:outline-none focus:ring-2 bg-white"
                  style={{ width: '100%', fontSize: '16px', border: '1.5px solid rgb(84, 130, 255)' }}
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
              </div>

              <div style={{ width: '75vw', maxWidth: '340px', textAlign: 'left' }}>
                <label style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                  fontFamily: '"Nunito Sans", sans-serif',
                  fontSize: '14px',
                  fontWeight: 500,
                  color: '#144220',
                  cursor: 'pointer'
                }}>
                  <input
                    type="checkbox"
                    name="isTherapist"
                    checked={isTherapist}
                    onChange={(e) => setIsTherapist(e.target.checked)}
                    style={{ width: '16px', height: '16px', accentColor: 'rgb(84, 130, 255)', cursor: 'pointer' }}
                  />
                  {tAuth('register.therapistCheckbox')}
                </label>
                {isTherapist && (
                  <p style={{
                    fontFamily: '"Nunito Sans", sans-serif',
                    fontSize: '12px',
                    color: '#144220',
                    marginTop: '4px',
                    lineHeight: 1.4
                  }}>
                    {tAuth('register.therapistHint')}
                    <br />
                    <strong>{tAuth('register.therapistAnonymityWarning')}</strong>
                  </p>
                )}
              </div>

              {message && (
                <div
                  className={`rounded-lg p-3 text-sm ${
                    isError
                      ? 'bg-red-50 border border-red-200 text-red-700'
                      : 'bg-green-50 border border-green-200 text-green-700'
                  }`}
                  style={{ width: '75vw', maxWidth: '340px' }}
                >
                  {message}
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                style={{
                  width: '75vw',
                  maxWidth: '340px',
                  padding: '14px 28px',
                  backgroundColor: 'rgb(84, 130, 255)',
                  color: 'white',
                  fontFamily: '"Nunito Sans", sans-serif',
                  fontSize: '20px',
                  fontWeight: 600,
                  borderRadius: '25px',
                  border: 'none',
                  cursor: 'pointer',
                  transition: '0.2s',
                  opacity: loading ? 0.5 : 1,
                  marginTop: '8px'
                }}
              >
                {loading ? 'Loading...' : landing.hero.registerSubmit}
              </button>

              <div style={{ textAlign: 'center', marginTop: '8px' }}>
                <span style={{ fontFamily: '"Nunito Sans", sans-serif', fontSize: '15px', color: '#8a9ab5' }}>
                  {landing.hero.loginLinkPrefix}
                </span>
                <button
                  type="button"
                  onClick={handleLoginClick}
                  style={{ fontFamily: '"Nunito Sans", sans-serif', fontSize: '15px', color: '#5482ff', textDecoration: 'underline', background: 'none', border: 'none', cursor: 'pointer', padding: 0, fontWeight: 700 }}
                >
                  {landing.hero.loginLinkLabel}
                </button>
              </div>
            </form>
          </div>
        )}

        {/* Registration Complete - Email Confirmation Required */}
        {registeredScreen && (
          <div className="landing-registered">
            <div className="landing-registered-card" role="status">
              {/* Hand-drawn-feel checkmark in a soft blue disc */}
              <div className="landing-registered-check" aria-hidden="true">
                <svg viewBox="0 0 64 64" fill="none">
                  <path d="M18 33.5 L28 43 L47 22" stroke="currentColor" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </div>
              <h2 className="landing-registered-title">{landing.registrationComplete.title}</h2>
              <p className="landing-registered-body">{landing.registrationComplete.body}</p>
              <p className="landing-registered-hint">{landing.registrationComplete.hint}</p>
              <button type="button" className="landing-registered-login" onClick={handleLoginClick}>
                {landing.registrationComplete.loginLabel}
              </button>
            </div>
          </div>
        )}

        {/* Login Form */}
        {showLoginForm && (
          <div className="landing-auth-screen" style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            height: '100%',
            padding: '0 24px'
          }}>
            <div style={{ textAlign: 'center', marginBottom: '40px' }}>
              <h2 style={{ fontFamily: 'Gaegu, "Gaegu Accents", cursive', fontWeight: 'bold', fontSize: '60px', color: 'var(--primary)', lineHeight: '0.9', marginBottom: '8px' }}>
                {landing.login.title}
              </h2>
              <p style={{ fontFamily: '"Nunito Sans", sans-serif', fontSize: '18px', color: '#144220' }}>
                {landing.login.subtitle}
              </p>
            </div>

            <form onSubmit={handleLogin} style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              width: '100%',
              gap: '16px'
            }}>
              <div style={{ width: '75vw', maxWidth: '340px' }}>
                <label htmlFor="login-email" style={{ display: 'block', fontSize: '13px', fontWeight: 500, marginBottom: '4px', color: '#144220', textAlign: 'left' }}>
                  {landing.login.emailLabel}
                </label>
                <input
                  id="login-email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  required
                  className="px-4 py-3 rounded-xl focus:outline-none focus:ring-2 bg-white"
                  style={{ width: '100%', fontSize: '16px', border: '1.5px solid rgb(84, 130, 255)' }}
                  placeholder="deine@email.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </div>

              <div style={{ width: '75vw', maxWidth: '340px' }}>
                <label htmlFor="login-password" style={{ display: 'block', fontSize: '13px', fontWeight: 500, marginBottom: '4px', color: '#144220', textAlign: 'left' }}>
                  {landing.login.passwordLabel}
                </label>
                <input
                  id="login-password"
                  name="password"
                  type="password"
                  autoComplete="current-password"
                  required
                  className="px-4 py-3 rounded-xl focus:outline-none focus:ring-2 bg-white"
                  style={{ width: '100%', fontSize: '16px', border: '1.5px solid rgb(84, 130, 255)' }}
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
                <div style={{ marginTop: '6px', textAlign: 'left' }}>
                  <span style={{ fontFamily: '"Nunito Sans", sans-serif', fontSize: '13px', color: '#144220' }}>
                    {landing.login.forgotPrefix}
                  </span>
                  <button
                    type="button"
                    onClick={() => navigate('/forgot-password')}
                    style={{ fontFamily: '"Nunito Sans", sans-serif', fontSize: '13px', color: 'var(--primary)', textDecoration: 'underline', background: 'none', border: 'none', cursor: 'pointer', padding: 0 }}
                  >
                    {landing.login.forgotLabel}
                  </button>
                </div>
              </div>

              {message && (
                <div className={`rounded-lg p-3 text-sm ${
                  isError
                    ? 'bg-red-50 border border-red-200 text-red-700'
                    : 'bg-green-50 border border-green-200 text-green-700'
                }`} style={{ width: '75vw', maxWidth: '340px' }}>
                  {message}
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                style={{
                  width: '75vw',
                  maxWidth: '340px',
                  padding: '14px 28px',
                  backgroundColor: 'rgb(84, 130, 255)',
                  color: 'white',
                  fontFamily: '"Nunito Sans", sans-serif',
                  fontSize: '20px',
                  fontWeight: 600,
                  borderRadius: '25px',
                  border: 'none',
                  cursor: 'pointer',
                  transition: '0.2s',
                  opacity: loading ? 0.5 : 1,
                  marginTop: '8px'
                }}
              >
                {loading ? 'Loading...' : landing.login.submit}
              </button>

              <div style={{ textAlign: 'center', marginTop: '8px' }}>
                <span style={{ fontFamily: '"Nunito Sans", sans-serif', fontSize: '15px', color: '#8a9ab5' }}>
                  {landing.login.registerPrefix}
                </span>
                <button
                  type="button"
                  onClick={() => handleRegisterClick()}
                  style={{ fontFamily: '"Nunito Sans", sans-serif', fontSize: '15px', color: '#5482ff', textDecoration: 'underline', background: 'none', border: 'none', cursor: 'pointer', padding: 0, fontWeight: 700 }}
                >
                  {landing.login.registerLabel}
                </button>
              </div>
            </form>
          </div>
        )}
      </div>
    </div>

    {/* Dark landing (design/landing_dark.png): the hero's wavy edge opens a
        lighter blue band with the intro; the promises + register CTA follow
        on the dark blue, then the yellow professionals' band, the Swiss band
        and the footer. */}
    {welcomeScreen && !SOFT_TRANSITIONS && (
      <svg className="sf-wave" viewBox="0 0 402 56" preserveAspectRatio="none" aria-hidden="true">
        <path d="M0 34 C 60 56, 150 58, 200 44 C 214 40, 206 30, 236 28 C 300 24, 360 20, 402 14 L 402 56 L 0 56 Z" />
      </svg>
    )}
    </div>

    {welcomeScreen && blend('#5068c8', '#5482ff', { tilt: -4, className: 'sf-blend--hero' })}

    <section className="sf-intro-band" aria-label={landing.about.title || undefined}>
      <span className="sf-blob sf-blob--intro" aria-hidden="true" />
      <div className="sf-intro">
        {landing.about.paragraphs.slice(0, 2).map((text, i) => (
          <p key={i}>{renderLandingText(text, `about-${i}`)}</p>
        ))}
      </div>
    </section>

    {blend('#5482ff', '#5068c8', { tilt: 6 })}

    {/* Promises + register CTA on the dark blue */}
    <section className="sf-about">
      {renderFeatures('sf-features--about')}

      {landing.about.cta?.text && (
        <div className="sf-cta">
          <p className="sf-body">{renderLandingText(landing.about.cta.text, 'about-cta')}</p>
          <div className="sf-cta-row sf-cta-row--about">
            <img className="sf-swirl" src={`/images/swirl.png`} alt="" width={212} height={113} loading="lazy" decoding="async" />
            <button type="button" className="landing-cta" onClick={() => handleRegisterClick()}>
              {landing.about.cta.button}
            </button>
          </div>
        </div>
      )}
    </section>

    {blend('#5068c8', '#ffe799', { tilt: -7, bright: true })}

    {/* Professionals: yellow band with dark blobs */}
    {proNote && (
      <section className="sf-pro-band">
        <span className="sf-blob sf-blob--pro-a" aria-hidden="true" />
        <span className="sf-blob sf-blob--pro-b" aria-hidden="true" />
        <span className="sf-blob sf-blob--pro-c" aria-hidden="true" />
        {proNote && (
          <div className="sf-pro">
            <div className="sf-pro-text">
              <p className="sf-body">{renderLandingText(proNote, 'about-pro')}</p>
              {/* Mobile: text link straight to the register form, therapist box ticked. */}
              <button type="button" className="sf-pro-link" onClick={() => handleRegisterClick(true)}>
                {landing.about.proLink}
              </button>
              {/* Desktop only: register with the therapist checkbox pre-ticked. */}
              <button type="button" className="landing-cta sf-pro-cta" onClick={() => handleRegisterClick(true)}>
                {landing.about.cta?.button || landing.hero.registerSubmit}
              </button>
            </div>
          </div>
        )}
      </section>
    )}

    {blend('#ffe799', '#5482ff', { tilt: 5, bright: true })}

    {/* Swiss band: flat blue, white cross, the "für die Schweiz" note */}
    {swissNote && (
      <section className="sf-swiss">
        <div className="sf-swiss-inner">
          <img className="sf-kreuz" src="/images/sunflower/kreuz.svg" alt="" width={80} height={80} loading="lazy" decoding="async" />
          <p className="sf-body">{renderLandingText(swissNote, 'about-swiss')}</p>
        </div>
      </section>
    )}


    {blend('#5482ff', '#f8c7c5', { tilt: -6, bright: true })}

    {/* "Wer steht hinter Remy?": its own band — rose, blue type, large
        soft yellow blobs behind (CSS pseudo-elements) */}
    {landing.about.story?.text && (
      <section className="sf-story-band" aria-labelledby="sf-story-title">
        <div className="sf-story">
          {landing.about.story.title && (
            <h2 id="sf-story-title" className="sf-story-title">{landing.about.story.title}</h2>
          )}
          <p className="sf-body">{renderLandingText(landing.about.story.text, 'about-story')}</p>
        </div>
      </section>
    )}


    {/* Snow photo; the footer follows directly. With soft transitions the
        rose of the story band fades into the top of the photo. */}
    <div className={SOFT_TRANSITIONS ? 'sf-snow-wrap sf-snow-wrap--blend' : 'sf-snow-wrap'}>
    <img
      className="sf-snow"
      src="/images/dark/snow-900.jpg"
      srcSet="/images/dark/snow-900.jpg 900w, /images/dark/snow-2000.jpg 2000w"
      sizes="100vw"
      alt=""
      width={2000}
      height={924}
      loading="lazy"
      decoding="async"
    />
    </div>

    <LandingFooter variant="sunflower" />
  </div>
  )
}

export default App
