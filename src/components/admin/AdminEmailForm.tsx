import React, { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { ModerationService } from '../../services/moderation.service'
import { cmsInputClass } from './CmsField'
import { toast } from '../../stores/toast.store'
import { confirmDialog } from '../../stores/confirm.store'

interface AdminEmailFormProps {
  userId: string
  username: string
  isTherapist: boolean
  onDone: (changed: boolean) => void
}

const moderationService = new ModerationService()

/**
 * Admin-only recovery: set a user's login e-mail directly (confirmed, no mail).
 * Meant for users who lost access to their mailbox and cannot log in.
 */
const AdminEmailForm: React.FC<AdminEmailFormProps> = ({ userId, username, isTherapist, onDone }) => {
  const { t } = useTranslation('admin')
  const [current, setCurrent] = useState<string | null | undefined>(undefined)
  const [email, setEmail] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let alive = true
    moderationService.getUserEmail(userId)
      .then((r) => { if (alive) setCurrent(r.email) })
      .catch(() => { if (alive) setCurrent(null) })
    return () => { alive = false }
  }, [userId])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    const target = email.trim()
    const ok = await confirmDialog({
      message: t('users.email.confirm', { name: username, email: target })
        + (isTherapist ? `\n\n${t('users.email.therapistWarning')}` : ''),
      confirmLabel: t('users.email.confirmLabel'),
    })
    if (!ok) return
    setSaving(true)
    try {
      await moderationService.setUserEmail(userId, target)
      toast.success(t('users.email.changed'))
      onDone(true)
    } catch (err) {
      const code = err instanceof Error ? err.message : 'email_failed'
      setError(t(`users.email.err_${code}`, { defaultValue: t('users.email.err_email_failed') }))
    } finally {
      setSaving(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="px-6 py-5 text-left">
      <h3 className="text-sm font-bold text-black">{t('users.email.title', { name: username })}</h3>
      <p className="mt-1 text-sm text-black/70">
        {t('users.email.current')}{' '}
        <span className="font-semibold text-black">
          {current === undefined ? '…' : current ?? t('users.email.unknown')}
        </span>
      </p>
      <p className="mt-2 max-w-2xl text-xs leading-relaxed text-black/60">{t('users.email.hint')}</p>
      <div className="mt-4 flex flex-wrap items-center gap-3">
        <input
          type="email"
          required
          autoComplete="off"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder={t('users.email.newPlaceholder')}
          aria-label={t('users.email.newPlaceholder')}
          className={`${cmsInputClass} max-w-sm`}
        />
        <button
          type="submit"
          disabled={saving}
          className="rounded-lg bg-black px-4 py-2 text-sm font-semibold text-white hover:bg-black/80 disabled:opacity-50"
        >
          {t('users.email.save')}
        </button>
        <button type="button" onClick={() => onDone(false)} className="text-sm font-medium text-black underline underline-offset-2">
          {t('users.new.cancel')}
        </button>
      </div>
      {error && <p role="alert" className="mt-3 text-sm font-medium text-red-700">{error}</p>}
    </form>
  )
}

export default AdminEmailForm
