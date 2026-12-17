import React, { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuthStore } from '../../stores/auth.store'
import { useTranslation } from 'react-i18next'
import AuthScreen, { AuthNotice, AuthBackLink } from './AuthScreen'
import { authStyles } from './authStyles'

const ForgotPassword: React.FC = () => {
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState('')
  const [isError, setIsError] = useState(false)
  const { resetPassword } = useAuthStore()
  const { t } = useTranslation('auth')

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setMessage('')
    setIsError(false)

    try {
      await resetPassword(email)
      setMessage(t('forgot.success'))
    } catch (error) {
      setIsError(true)
      setMessage(error instanceof Error ? error.message : t('errorGeneric'))
    } finally {
      setLoading(false)
    }
  }

  return (
    <AuthScreen subtitle={t('forgot.title')}>
      <form onSubmit={handleSubmit} className="flex w-full flex-col items-center" style={{ gap: 16 }}>
        <div style={authStyles.field}>
          <label htmlFor="reset-email" style={authStyles.label}>{t('emailLabel')}</label>
          <input
            id="reset-email"
            name="email"
            type="email"
            autoComplete="email"
            required
            className={authStyles.inputClass}
            style={authStyles.input}
            placeholder={t('emailPlaceholder')}
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </div>

        {message && <AuthNotice error={isError}>{message}</AuthNotice>}

        <button type="submit" disabled={loading} className="disabled:opacity-50 hover:opacity-90" style={authStyles.submit}>
          {loading ? t('common:loading') : t('forgot.submit')}
        </button>

        <AuthBackLink onClick={() => navigate('/?login=true')}>{t('backToLogin')}</AuthBackLink>
      </form>
    </AuthScreen>
  )
}

export default ForgotPassword
