import { useState, useEffect, useLayoutEffect, Suspense, lazy, useRef, Fragment } from 'react'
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



// Confetti rain above the desktop login/register screens (design canvas
// option C, 90 squares, seed 22): theme-colour squares in a 1440×300 band,
// bigger and more opaque at the top edge, thinning out in a funnel toward
// the centred REMY title. Rendered by .landing-auth-confetti (App.css).
const AUTH_CONFETTI_SQUARES = [
  { x: 895, y: 10, s: 17, c: '#4785ff', o: 0.91, r: -12 },
  { x: 1292, y: 28, s: 18, c: '#edd3ff', o: 0.82, r: -44 },
  { x: 155, y: -4, s: 17, c: '#ffeb99', o: 0.94, r: -31 },
  { x: 795, y: 10, s: 19, c: '#98ffc7', o: 0.91, r: 15 },
  { x: 1115, y: -5, s: 20, c: '#c5d0ff', o: 0.94, r: -45 },
  { x: 69, y: 51, s: 14, c: '#4785ff', o: 0.71, r: -21 },
  { x: 1176, y: -5, s: 18, c: '#4785ff', o: 0.94, r: -19 },
  { x: 426, y: -3, s: 18, c: '#c5d0ff', o: 0.94, r: -34 },
  { x: 4, y: 19, s: 14, c: '#98ffc7', o: 0.83, r: 11 },
  { x: 54, y: -5, s: 19, c: '#95c7ff', o: 0.94, r: 29 },
  { x: 288, y: 30, s: 18, c: '#ffeb99', o: 0.84, r: 36 },
  { x: 604, y: 5, s: 17, c: '#c5d0ff', o: 0.92, r: 20 },
  { x: 755, y: 102, s: 17, c: '#4785ff', o: 0.73, r: -13 },
  { x: 1089, y: -4, s: 16, c: '#c5d0ff', o: 0.94, r: 26 },
  { x: 690, y: 209, s: 10, c: '#4785ff', o: 0.51, r: -44 },
  { x: 886, y: 78, s: 15, c: '#c5d0ff', o: 0.76, r: -18 },
  { x: 203, y: 110, s: 10, c: '#ffeb99', o: 0.56, r: -32 },
  { x: 1375, y: 14, s: 18, c: '#ff6b6b', o: 0.86, r: -17 },
  { x: 1018, y: 34, s: 17, c: '#95c7ff', o: 0.84, r: 37 },
  { x: 617, y: 247, s: 9, c: '#c5d0ff', o: 0.41, r: 15 },
  { x: 125, y: 41, s: 13, c: '#ffc8c8', o: 0.77, r: -23 },
  { x: 701, y: 90, s: 17, c: '#ffeb99', o: 0.75, r: -3 },
  { x: 319, y: -8, s: 19, c: '#95c7ff', o: 0.95, r: 9 },
  { x: 616, y: 203, s: 11, c: '#edd3ff', o: 0.5, r: 13 },
  { x: 1436, y: 18, s: 19, c: '#4785ff', o: 0.83, r: -15 },
  { x: 717, y: 79, s: 17, c: '#edd3ff', o: 0.78, r: 14 },
  { x: 1019, y: 45, s: 16, c: '#95c7ff', o: 0.81, r: -7 },
  { x: 704, y: 161, s: 14, c: '#95c7ff', o: 0.61, r: 11 },
  { x: 685, y: 192, s: 13, c: '#98ffc7', o: 0.55, r: 36 },
  { x: 448, y: 122, s: 12, c: '#ffc8c8', o: 0.62, r: -40 },
  { x: 1323, y: -5, s: 17, c: '#98ffc7', o: 0.94, r: -15 },
  { x: 1419, y: 42, s: 12, c: '#4785ff', o: 0.73, r: -16 },
  { x: 177, y: 0, s: 19, c: '#edd3ff', o: 0.92, r: -43 },
  { x: 767, y: 57, s: 15, c: '#ffc8c8', o: 0.82, r: -43 },
  { x: 614, y: 88, s: 16, c: '#ffc8c8', o: 0.74, r: -31 },
  { x: 362, y: 91, s: 11, c: '#c5d0ff', o: 0.68, r: 1 },
  { x: 299, y: -6, s: 16, c: '#98ffc7', o: 0.94, r: -23 },
  { x: 247, y: 96, s: 14, c: '#c5d0ff', o: 0.62, r: 32 },
  { x: 118, y: 110, s: 8, c: '#4785ff', o: 0.51, r: 37 },
  { x: 1279, y: 145, s: 7, c: '#4785ff', o: 0.41, r: -40 },
  { x: 838, y: 207, s: 9, c: '#edd3ff', o: 0.48, r: 26 },
  { x: 1266, y: 87, s: 14, c: '#95c7ff', o: 0.62, r: 17 },
  { x: 395, y: 168, s: 13, c: '#edd3ff', o: 0.48, r: 13 },
  { x: 1074, y: 78, s: 16, c: '#95c7ff', o: 0.71, r: -12 },
  { x: 882, y: 130, s: 12, c: '#edd3ff', o: 0.64, r: 6 },
  { x: 1295, y: -7, s: 19, c: '#98ffc7', o: 0.95, r: 2 },
  { x: 472, y: 95, s: 16, c: '#4785ff', o: 0.7, r: -36 },
  { x: 486, y: -4, s: 21, c: '#4785ff', o: 0.94, r: -5 },
  { x: 872, y: 23, s: 16, c: '#ffc8c8', o: 0.88, r: -44 },
  { x: 1208, y: 70, s: 16, c: '#ffc8c8', o: 0.7, r: -1 },
  { x: 82, y: 12, s: 19, c: '#95c7ff', o: 0.87, r: 34 },
  { x: 947, y: 59, s: 14, c: '#c5d0ff', o: 0.79, r: 25 },
  { x: 107, y: -8, s: 19, c: '#ffc8c8', o: 0.95, r: 32 },
  { x: 121, y: 6, s: 20, c: '#edd3ff', o: 0.9, r: 40 },
  { x: 498, y: 10, s: 20, c: '#98ffc7', o: 0.91, r: 4 },
  { x: 178, y: 44, s: 16, c: '#4785ff', o: 0.77, r: -6 },
  { x: 543, y: 10, s: 19, c: '#95c7ff', o: 0.91, r: -25 },
  { x: 282, y: 23, s: 18, c: '#ffeb99', o: 0.86, r: -33 },
  { x: 562, y: 19, s: 20, c: '#ff6b6b', o: 0.89, r: -15 },
  { x: 1272, y: 140, s: 7, c: '#95c7ff', o: 0.43, r: -33 },
  { x: 1248, y: -6, s: 19, c: '#edd3ff', o: 0.94, r: 27 },
  { x: 441, y: 178, s: 12, c: '#edd3ff', o: 0.48, r: 11 },
  { x: 485, y: 183, s: 12, c: '#c5d0ff', o: 0.49, r: 6 },
  { x: 799, y: 114, s: 13, c: '#ffc8c8', o: 0.69, r: -37 },
  { x: 290, y: 130, s: 12, c: '#95c7ff', o: 0.54, r: -27 },
  { x: 1323, y: 113, s: 12, c: '#4785ff', o: 0.5, r: 28 },
  { x: 1319, y: 17, s: 15, c: '#95c7ff', o: 0.86, r: 7 },
  { x: 1060, y: 85, s: 12, c: '#ff6b6b', o: 0.7, r: 6 },
  { x: 1225, y: 44, s: 17, c: '#ff6b6b', o: 0.78, r: 10 },
  { x: 341, y: 2, s: 18, c: '#edd3ff', o: 0.92, r: 32 },
  { x: 23, y: -8, s: 18, c: '#edd3ff', o: 0.95, r: 17 },
  { x: 744, y: 43, s: 20, c: '#4785ff', o: 0.85, r: -5 },
  { x: 357, y: 144, s: 9, c: '#ffeb99', o: 0.53, r: -37 },
  { x: 995, y: 10, s: 16, c: '#4785ff', o: 0.91, r: 42 },
  { x: 166, y: 92, s: 12, c: '#4785ff', o: 0.6, r: 12 },
  { x: 1133, y: 56, s: 19, c: '#98ffc7', o: 0.76, r: -32 },
  { x: 740, y: 230, s: 8, c: '#98ffc7', o: 0.48, r: 42 },
  { x: 1347, y: 121, s: 12, c: '#ff6b6b', o: 0.44, r: -34 },
  { x: 276, y: 64, s: 15, c: '#ffeb99', o: 0.73, r: -21 },
  { x: 1188, y: -5, s: 19, c: '#4785ff', o: 0.94, r: -23 },
  { x: 1221, y: 10, s: 17, c: '#4785ff', o: 0.89, r: -45 },
  { x: 355, y: -2, s: 21, c: '#98ffc7', o: 0.93, r: -41 },
  { x: 1239, y: -6, s: 19, c: '#4785ff', o: 0.94, r: -11 },
  { x: 829, y: 177, s: 14, c: '#4785ff', o: 0.55, r: 32 },
  { x: 463, y: 132, s: 11, c: '#ff6b6b', o: 0.6, r: -10 },
  { x: 895, y: -2, s: 21, c: '#edd3ff', o: 0.94, r: -1 },
  { x: 659, y: 211, s: 12, c: '#98ffc7', o: 0.5, r: -14 },
  { x: 658, y: 134, s: 16, c: '#4785ff', o: 0.66, r: -2 },
  { x: 486, y: -6, s: 18, c: '#95c7ff', o: 0.94, r: -34 },
  { x: 60, y: -5, s: 19, c: '#ffeb99', o: 0.94, r: -40 },
]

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
              <Route path="/admin" element={<Layout onCreatePost={handleCreatePost}><AdminDashboard /></Layout>} />
              <Route path="/admin/moderation" element={<Layout onCreatePost={handleCreatePost} background="#f8f5e6"><ModerationQueue /></Layout>} />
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
  {
    key: 'anonym',
    bg: { src: '/images/sunflower/anonym_bg.png', w: 96, h: 93 },
    icon: { src: '/assets/icon-masks.svg', w: 47, h: 54 },
  },
  {
    key: 'moderiert',
    bg: { src: '/images/sunflower/moderiert_bg.png', w: 89, h: 98 },
    icon: { src: '/assets/icon-flag.svg', w: 46, h: 49 },
  },
  {
    key: 'schweiz',
    bg: { src: '/images/sunflower/schweiz_bg.png', w: 85, h: 93 },
    icon: { src: '/assets/icon-bookmark.svg', w: 34, h: 53 },
  },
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
  const taglineRef = useRef<HTMLHeadingElement>(null)
  // Right inset (px from viewport's right edge) that lines the CTA's right edge
  // up with the tagline's rendered right edge. Measured at runtime because the
  // Gaegu tagline renders at different widths per device/font-load — a fixed
  // formula drifts on real phones. `null` until measured (CSS fallback applies).
  const [ctaInset, setCtaInset] = useState<number | null>(null)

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

  // Per-language tagline tuning so the two `\n` lines never wrap further on
  // mobile. Font size is untouched; only tracking/word-spacing is eased, and
  // French gets a narrow no-break space before its "?" (also the correct FR
  // typography) so the "?" can't drop to its own line.
  const taglineSpacing =
    lang === 'fr'
      ? { letterSpacing: '0.025em', wordSpacing: '0.1em' }
      : lang === 'it'
        ? { letterSpacing: '0.008em', wordSpacing: '0em' }
        : { letterSpacing: '0.04em', wordSpacing: '0.1em' }
  const taglineText =
    lang === 'fr'
      ? landing.hero.taglineMobile.replace(/ ([?!:;»])/g, ' $1')
      : landing.hero.taglineMobile


  useLayoutEffect(() => {
    const el = taglineRef.current
    if (!el) return
    const measure = () => {
      const node = taglineRef.current
      if (!node) return
      const range = document.createRange()
      range.selectNodeContents(node)
      const rects = range.getClientRects()
      if (!rects.length) return
      let right = 0
      for (const r of rects) right = Math.max(right, r.right)
      // Below the desktop breakpoint only; desktop uses its own CTA layout.
      if (window.innerWidth >= 768) { setCtaInset(null); return }
      setCtaInset(Math.max(16, Math.round(window.innerWidth - right)))
    }
    measure()
    window.addEventListener('resize', measure)
    const ro = new ResizeObserver(measure)
    ro.observe(el)
    document.fonts?.ready.then(measure).catch(() => {})
    return () => {
      window.removeEventListener('resize', measure)
      ro.disconnect()
    }
  }, [showLoginForm, showRegisterForm, landing.hero.taglineMobile])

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
  // Mobile: the measured tagline edge both CTA buttons line up with (see the
  // layout effect above); set on the root so the hero and the about CTA share it.
  const rootStyle: React.CSSProperties = {
    height: '100vh',
    overflowY: 'auto',
    overflowX: 'hidden',
    /* Containing block for the mobile lang switcher (absolute), so it
       scrolls away with the hero instead of pinning to the viewport. */
    position: 'relative',
    ...(ctaInset != null ? ({ ['--cta-inset']: `${ctaInset}px` } as React.CSSProperties) : null),
  }
  const proNote = landing.about.notes?.[1]
  const swissNote = landing.about.notes?.[0]

  return (
    <div className="landing-page" style={rootStyle}>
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

        {(showLoginForm || registerScreen) && (
          <svg
            className="landing-auth-confetti"
            viewBox="0 0 1440 300"
            preserveAspectRatio="xMidYMin slice"
            aria-hidden="true"
          >
            {AUTH_CONFETTI_SQUARES.map((q, i) => (
              <rect
                key={i}
                x={q.x}
                y={q.y}
                width={q.s}
                height={q.s}
                rx={2}
                fill={q.c}
                opacity={q.o}
                transform={`rotate(${q.r} ${q.x + q.s / 2} ${q.y + q.s / 2})`}
              />
            ))}
          </svg>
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
                src="/images/sunflower/hero_head.svg"
                alt=""
                width={241}
                height={304}
                decoding="async"
                fetchPriority="high"
              />
              <div className="sf-hero-copy">
                <h1
                  ref={taglineRef}
                  className="landing-tagline"
                  style={{ letterSpacing: taglineSpacing.letterSpacing, wordSpacing: taglineSpacing.wordSpacing }}
                >
                  {taglineText.split('\n').map((line, i, arr) => (
                    <Fragment key={i}>{line}{i < arr.length - 1 ? <br /> : null}</Fragment>
                  ))}
                </h1>

                {/* Swirl (left) + yellow CTA; on mobile the button's right
                    edge lands on the tagline's measured right edge. */}
                <div className="sf-cta-row">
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

    {/* About: intro, the three promises, register CTA, the professionals' note */}
    <section className="sf-about" aria-label={landing.about.title || undefined}>
      <div className="sf-intro">
        {landing.about.paragraphs.slice(0, 2).map((text, i) => (
          <p key={i}>{renderLandingText(text, `about-${i}`)}</p>
        ))}
      </div>

      {landing.about.checklist?.length > 0 && (
        <ul className="sf-features">
          {landing.about.checklist.map((item, i) => {
            const f = SF_FEATURES[i % SF_FEATURES.length]
            return (
              <li key={i} className={`sf-feature sf-feature--${f.key}`}>
                <span className="sf-feature-icon" aria-hidden="true">
                  <img className="sf-feature-bg" src={f.bg.src} alt="" width={f.bg.w} height={f.bg.h} loading="lazy" decoding="async" />
                  <img className="sf-feature-glyph" src={f.icon.src} alt="" width={f.icon.w} height={f.icon.h} loading="lazy" decoding="async" />
                </span>
                <span className="sf-feature-text">{item}</span>
              </li>
            )
          })}
        </ul>
      )}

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

      {proNote && (
        <div className="sf-pro">
          <img className="sf-niere" src="/images/sunflower/niere.svg" alt="" width={224} height={334} loading="lazy" decoding="async" />
          <div className="sf-pro-text">
            <p className="sf-body">{renderLandingText(proNote, 'about-pro')}</p>
            {/* Desktop only: register with the therapist checkbox pre-ticked. */}
            <button type="button" className="landing-cta sf-pro-cta" onClick={() => handleRegisterClick(true)}>
              {landing.about.cta?.button || landing.hero.registerSubmit}
            </button>
          </div>
        </div>
      )}

      {/* Desktop only: "Wer steht hinter Remy?" */}
      {landing.about.story?.text && (
        <div className="sf-story">
          {landing.about.story.title && <h2 className="sf-story-title">{landing.about.story.title}</h2>}
          <p className="sf-body">{renderLandingText(landing.about.story.text, 'about-story')}</p>
        </div>
      )}
    </section>
    </div>

    {/* Swiss band: flat blue, white cross, the "für die Schweiz" note */}
    {swissNote && (
      <section className="sf-swiss">
        <div className="sf-swiss-inner">
          <img className="sf-kreuz" src="/images/sunflower/kreuz.svg" alt="" width={80} height={80} loading="lazy" decoding="async" />
          <p className="sf-body">{renderLandingText(swissNote, 'about-swiss')}</p>
        </div>
      </section>
    )}

    <LandingFooter variant="sunflower" />
  </div>
  )
}

export default App
