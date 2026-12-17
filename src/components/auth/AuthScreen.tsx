import React from 'react'
import LandingFooter from '../layout/LandingFooter'

/**
 * Shared frame for the stand-alone auth pages (forgot / reset password),
 * matching the landing's login screen: pale blue #e2ecff, the hand-drawn
 * REMY wordmark, blue-outlined fields and a pill button.
 */
interface AuthScreenProps {
  subtitle: string
  children: React.ReactNode
}

const AuthScreen: React.FC<AuthScreenProps> = ({ subtitle, children }) => (
  <>
    <div
      className="min-h-screen flex flex-col items-center justify-center px-6 py-16"
      style={{ backgroundColor: '#e2ecff' }}
    >
      <div className="text-center" style={{ marginBottom: 40 }}>
        <h1
          style={{
            fontFamily: "'Gaegu', 'Gaegu Accents', cursive", fontWeight: 'bold', fontSize: 60,
            color: 'var(--primary)', lineHeight: 0.9, marginBottom: 8,
          }}
        >
          REMY
        </h1>
        <p style={{ fontFamily: "'Nunito Sans', sans-serif", fontSize: 18, color: '#144220' }}>{subtitle}</p>
      </div>
      {children}
    </div>
    <LandingFooter />
  </>
)

/** Success / error notice in the auth column. */
export const AuthNotice: React.FC<{ error?: boolean; children: React.ReactNode }> = ({ error, children }) => (
  <div
    role={error ? 'alert' : 'status'}
    className={`rounded-xl px-4 py-3 text-left text-sm leading-relaxed ${
      error ? 'bg-red-50 border border-red-200 text-red-700' : 'bg-white border border-[#5482ff]/40 text-[#144220]'
    }`}
    style={{ width: '75vw', maxWidth: 340 }}
  >
    {children}
  </div>
)

/** "Zurück zum Login" link line, same size as the login screen's register line. */
export const AuthBackLink: React.FC<{ onClick: () => void; children: React.ReactNode }> = ({ onClick, children }) => (
  <div className="text-center" style={{ marginTop: 8 }}>
    <button
      type="button"
      onClick={onClick}
      style={{
        fontFamily: "'Nunito Sans', sans-serif", fontSize: 15, fontWeight: 700, color: 'var(--primary)',
        textDecoration: 'underline', background: 'none', border: 'none', cursor: 'pointer', padding: 0,
      }}
    >
      {children}
    </button>
  </div>
)

export default AuthScreen
