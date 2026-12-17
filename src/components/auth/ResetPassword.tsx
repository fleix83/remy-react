import React, { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuthStore } from '../../stores/auth.store'
import { useTranslation } from 'react-i18next'
import AuthScreen, { AuthNotice, AuthBackLink } from './AuthScreen'
import { authStyles } from './authStyles'

const ResetPassword: React.FC = () => {
  const navigate = useNavigate()
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const { updatePassword } = useAuthStore()
  const { t } = useTranslation('auth')

  useEffect(() => {
    // Check if we have a valid session/token from the email link
    // Supabase automatically handles the token from the URL
  }, [])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setMessage('')
    setError('')

    // Validation
    if (newPassword.length < 6) {
      setError(t('reset.tooShort'))
      setLoading(false)
      return
    }

    if (newPassword !== confirmPassword) {
      setError(t('reset.mismatch'))
      setLoading(false)
      return
    }

    try {
      await updatePassword(newPassword)
      setMessage(t('reset.success'))

      // Redirect to login after 3 seconds
      setTimeout(() => {
        navigate('/?login=true')
      }, 3000)
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : t('errorGeneric')

      // Translate common Supabase errors to German
      if (errorMessage.includes('New password should be different')) {
        setError(t('reset.sameAsOld'))
      } else if (errorMessage.includes('Invalid token')) {
        setError(t('reset.invalidToken'))
      } else {
        setError(errorMessage)
      }
    } finally {
      setLoading(false)
    }
  }

  return (
    <AuthScreen subtitle={t('reset.title')}>
      <form onSubmit={handleSubmit} className="flex w-full flex-col items-center" style={{ gap: 16 }}>
        <div style={authStyles.field}>
          <label htmlFor="new-password" style={authStyles.label}>{t('reset.newPassword')}</label>
          <input
            id="new-password"
            name="newPassword"
            type="password"
            autoComplete="new-password"
            required
            minLength={6}
            className={authStyles.inputClass}
            style={authStyles.input}
            placeholder="••••••••"
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
          />
        </div>

        <div style={authStyles.field}>
          <label htmlFor="confirm-password" style={authStyles.label}>{t('reset.confirmPassword')}</label>
          <input
            id="confirm-password"
            name="confirmPassword"
            type="password"
            autoComplete="new-password"
            required
            minLength={6}
            className={authStyles.inputClass}
            style={authStyles.input}
            placeholder="••••••••"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
          />
        </div>

        {error && <AuthNotice error>{error}</AuthNotice>}
        {message && <AuthNotice>{message}</AuthNotice>}

        <button type="submit" disabled={loading} className="disabled:opacity-50 hover:opacity-90" style={authStyles.submit}>
          {loading ? t('common:loading') : t('reset.submit')}
        </button>

        <AuthBackLink onClick={() => navigate('/?login=true')}>{t('backToLogin')}</AuthBackLink>
      </form>
    </AuthScreen>
  )
}

export default ResetPassword
