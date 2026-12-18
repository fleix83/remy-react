import React, { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useAuthStore } from '../../stores/auth.store'

/**
 * Login data: change e-mail and password. Both re-check the current password
 * first, so an open session alone cannot take the account over.
 */
const inputClass =
  'w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[var(--primary)] focus:border-transparent text-left'
const labelClass = 'block text-sm font-medium text-gray-700 mb-2 text-left'
const primaryBtn =
  'bg-[var(--primary)] hover:opacity-90 text-white px-4 py-2 rounded-lg font-medium transition-opacity duration-200 disabled:opacity-50 disabled:cursor-not-allowed'
const linkBtn = 'text-sm font-semibold text-[var(--primary)] underline underline-offset-2'

type Notice = { type: 'success' | 'error'; text: string } | null

const NoticeBox: React.FC<{ notice: Notice }> = ({ notice }) =>
  notice ? (
    <div
      role={notice.type === 'error' ? 'alert' : 'status'}
      className={`mt-4 p-3 rounded-lg text-sm text-left ${
        notice.type === 'success'
          ? 'bg-blue-50 border border-blue-200 text-blue-900'
          : 'bg-red-50 border border-red-200 text-red-700'
      }`}
    >
      {notice.text}
    </div>
  ) : null

const AccountSettings: React.FC = () => {
  const { t } = useTranslation('profile')
  const { user, userProfile, changeEmail, changePassword } = useAuthStore()

  // E-mail
  const [emailOpen, setEmailOpen] = useState(false)
  const [newEmail, setNewEmail] = useState('')
  const [emailPassword, setEmailPassword] = useState('')
  const [emailSaving, setEmailSaving] = useState(false)
  const [emailNotice, setEmailNotice] = useState<Notice>(null)

  // Password
  const [pwOpen, setPwOpen] = useState(false)
  const [currentPw, setCurrentPw] = useState('')
  const [newPw, setNewPw] = useState('')
  const [confirmPw, setConfirmPw] = useState('')
  const [pwSaving, setPwSaving] = useState(false)
  const [pwNotice, setPwNotice] = useState<Notice>(null)

  if (!user) return null

  const errorText = (err: unknown) => {
    const code = err instanceof Error ? err.message : 'generic'
    return t(`account.err_${code}`, { defaultValue: t('account.err_generic') })
  }

  const handleEmail = async (e: React.FormEvent) => {
    e.preventDefault()
    setEmailNotice(null)
    setEmailSaving(true)
    try {
      const target = newEmail.trim()
      await changeEmail(target, emailPassword)
      setEmailNotice({ type: 'success', text: t('account.emailSent', { email: target }) })
      setEmailOpen(false)
      setNewEmail('')
      setEmailPassword('')
    } catch (err) {
      setEmailNotice({ type: 'error', text: errorText(err) })
    } finally {
      setEmailSaving(false)
    }
  }

  const handlePassword = async (e: React.FormEvent) => {
    e.preventDefault()
    setPwNotice(null)
    if (newPw !== confirmPw) {
      setPwNotice({ type: 'error', text: t('account.err_mismatch') })
      return
    }
    setPwSaving(true)
    try {
      await changePassword(currentPw, newPw)
      setPwNotice({ type: 'success', text: t('account.passwordChanged') })
      setPwOpen(false)
      setCurrentPw('')
      setNewPw('')
      setConfirmPw('')
    } catch (err) {
      setPwNotice({ type: 'error', text: errorText(err) })
    } finally {
      setPwSaving(false)
    }
  }

  const pendingEmail = user.new_email

  return (
    <div className="bg-white shadow-sm" style={{ borderRadius: '28px' }}>
      <div className="p-6">
        <h2 className="text-xl font-semibold text-gray-900 text-left mb-6">{t('account.title')}</h2>

        {/* E-mail */}
        <section className="text-left">
          <div className="flex flex-wrap items-baseline justify-between gap-3">
            <div>
              <span className={labelClass}>{t('account.email')}</span>
              <p className="text-gray-900 break-all">{user.email}</p>
              {pendingEmail && (
                <p className="mt-1 text-sm text-gray-600">{t('account.emailPending', { email: pendingEmail })}</p>
              )}
            </div>
            {!emailOpen && (
              <button type="button" className={linkBtn} onClick={() => { setEmailOpen(true); setEmailNotice(null) }}>
                {t('account.changeEmail')}
              </button>
            )}
          </div>

          {emailOpen && (
            <form onSubmit={handleEmail} className="mt-5 space-y-4">
              <div>
                <label htmlFor="acc-new-email" className={labelClass}>{t('account.newEmail')}</label>
                <input id="acc-new-email" type="email" required autoComplete="email" value={newEmail}
                  onChange={(e) => setNewEmail(e.target.value)} className={inputClass} />
              </div>
              <div>
                <label htmlFor="acc-email-pw" className={labelClass}>{t('account.currentPassword')}</label>
                <input id="acc-email-pw" type="password" required autoComplete="current-password" value={emailPassword}
                  onChange={(e) => setEmailPassword(e.target.value)} className={inputClass} />
              </div>
              <p className="text-sm text-gray-600">{t('account.emailHint')}</p>
              {userProfile?.therapist_verified_at && (
                <p className="text-sm text-amber-800 bg-amber-50 border border-amber-200 rounded-lg p-3">
                  {t('account.therapistWarning')}
                </p>
              )}
              <div className="flex items-center gap-4">
                <button type="submit" disabled={emailSaving} className={primaryBtn}>
                  {emailSaving ? t('settings.saving') : t('account.sendConfirmation')}
                </button>
                <button type="button" className={linkBtn}
                  onClick={() => { setEmailOpen(false); setNewEmail(''); setEmailPassword(''); setEmailNotice(null) }}>
                  {t('common:actions.cancel')}
                </button>
              </div>
            </form>
          )}
          <NoticeBox notice={emailNotice} />
        </section>

        {/* Password */}
        <section className="text-left border-t mt-6 pt-6">
          <div className="flex flex-wrap items-baseline justify-between gap-3">
            <div>
              <span className={labelClass}>{t('account.password')}</span>
              <p className="text-gray-900 tracking-widest" aria-hidden="true">••••••••</p>
            </div>
            {!pwOpen && (
              <button type="button" className={linkBtn} onClick={() => { setPwOpen(true); setPwNotice(null) }}>
                {t('account.changePassword')}
              </button>
            )}
          </div>

          {pwOpen && (
            <form onSubmit={handlePassword} className="mt-5 space-y-4">
              <div>
                <label htmlFor="acc-cur-pw" className={labelClass}>{t('account.currentPassword')}</label>
                <input id="acc-cur-pw" type="password" required autoComplete="current-password" value={currentPw}
                  onChange={(e) => setCurrentPw(e.target.value)} className={inputClass} />
              </div>
              <div>
                <label htmlFor="acc-new-pw" className={labelClass}>{t('account.newPassword')}</label>
                <input id="acc-new-pw" type="password" required minLength={8} autoComplete="new-password" value={newPw}
                  onChange={(e) => setNewPw(e.target.value)} className={inputClass} />
                <p className="mt-1.5 text-xs text-gray-500">{t('account.passwordRule')}</p>
              </div>
              <div>
                <label htmlFor="acc-confirm-pw" className={labelClass}>{t('account.confirmPassword')}</label>
                <input id="acc-confirm-pw" type="password" required minLength={8} autoComplete="new-password" value={confirmPw}
                  onChange={(e) => setConfirmPw(e.target.value)} className={inputClass} />
              </div>
              <div className="flex items-center gap-4">
                <button type="submit" disabled={pwSaving} className={primaryBtn}>
                  {pwSaving ? t('settings.saving') : t('account.savePassword')}
                </button>
                <button type="button" className={linkBtn}
                  onClick={() => { setPwOpen(false); setCurrentPw(''); setNewPw(''); setConfirmPw(''); setPwNotice(null) }}>
                  {t('common:actions.cancel')}
                </button>
              </div>
            </form>
          )}
          <NoticeBox notice={pwNotice} />
        </section>
      </div>
    </div>
  )
}

export default AccountSettings
