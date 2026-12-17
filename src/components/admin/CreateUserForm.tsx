import React, { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { ModerationService } from '../../services/moderation.service'
import { cmsInputClass } from './CmsField'
import { toast } from '../../stores/toast.store'

type Role = 'user' | 'moderator' | 'admin'

interface CreateUserFormProps {
  onCreated: () => void
  onCancel: () => void
}

const moderationService = new ModerationService()

/** Admin-only form: create an account (password = active now, empty = e-mail invite). */
const CreateUserForm: React.FC<CreateUserFormProps> = ({ onCreated, onCancel }) => {
  const { t } = useTranslation('admin')
  const [email, setEmail] = useState('')
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [role, setRole] = useState<Role>('user')
  const [isTherapist, setIsTherapist] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    setSaving(true)
    try {
      const { id, invited } = await moderationService.createUser({
        email: email.trim(),
        username: username.trim(),
        password: password || undefined,
      })
      // Role is set with the admin's own session (the users guard only
      // accepts role changes from an admin JWT).
      if (role !== 'user') {
        try {
          await moderationService.updateUserRole(id, role)
        } catch {
          toast.error(t('users.new.roleFailed'))
        }
      }
      // "Therapeut:in" is not a role but the verified-therapist flag.
      if (isTherapist) {
        try {
          await moderationService.setTherapistVerified(id, true)
        } catch {
          toast.error(t('users.new.therapistFailed'))
        }
      }
      toast.success(invited ? t('users.new.invited') : t('users.new.created'))
      onCreated()
    } catch (err) {
      const code = err instanceof Error ? err.message : 'create_failed'
      setError(t(`users.new.err_${code}`, { defaultValue: t('users.new.err_create_failed') }))
    } finally {
      setSaving(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="border-b border-black/15 px-6 py-6 text-left">
      <h3 className="mb-5 text-base font-bold text-black">{t('users.new.createTitle')}</h3>
      <div className="grid gap-5 md:grid-cols-2">
        <label className="block">
          <span className="mb-1.5 block text-sm font-semibold text-black">{t('users.new.email')}</span>
          <input type="email" required autoComplete="off" value={email} onChange={(e) => setEmail(e.target.value)} className={cmsInputClass} />
        </label>
        <label className="block">
          <span className="mb-1.5 block text-sm font-semibold text-black">{t('users.new.username')}</span>
          <input type="text" required minLength={2} maxLength={50} autoComplete="off" value={username} onChange={(e) => setUsername(e.target.value)} className={cmsInputClass} />
        </label>
        <label className="block">
          <span className="mb-1.5 block text-sm font-semibold text-black">{t('users.new.password')}</span>
          <input type="password" minLength={8} autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} className={cmsInputClass} />
          <span className="mt-1.5 block text-xs leading-relaxed text-black/60">{t('users.new.passwordHint')}</span>
        </label>
        <label className="block">
          <span className="mb-1.5 block text-sm font-semibold text-black">{t('users.new.role')}</span>
          <select value={role} onChange={(e) => setRole(e.target.value as Role)} className={cmsInputClass}>
            <option value="user">{t('users.roleUser')}</option>
            <option value="moderator">{t('users.roleModerator')}</option>
            <option value="admin">{t('users.roleAdmin')}</option>
          </select>
        </label>
        <label className="flex items-start gap-3 md:col-span-2">
          <input
            type="checkbox"
            checked={isTherapist}
            onChange={(e) => setIsTherapist(e.target.checked)}
            className="mt-0.5 h-5 w-5 cursor-pointer rounded border-black/25 accent-black"
          />
          <span>
            <span className="block text-sm font-semibold text-black">{t('users.new.therapist')}</span>
            <span className="mt-0.5 block text-xs leading-relaxed text-black/60">{t('users.new.therapistHint')}</span>
          </span>
        </label>
      </div>

      {error && <p role="alert" className="mt-4 text-sm font-medium text-red-700">{error}</p>}

      <div className="mt-6 flex items-center gap-4">
        <button
          type="submit"
          disabled={saving}
          className="rounded-lg bg-black px-5 py-2.5 text-sm font-semibold text-white hover:bg-black/80 disabled:opacity-50"
        >
          {t('users.new.submit')}
        </button>
        <button type="button" onClick={onCancel} className="text-sm font-medium text-black underline underline-offset-2">
          {t('users.new.cancel')}
        </button>
      </div>
    </form>
  )
}

export default CreateUserForm
