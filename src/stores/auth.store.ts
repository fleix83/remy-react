import { create } from 'zustand'
import { supabase } from '../lib/supabase'
import i18n, { SUPPORTED_LNGS } from '../i18n'
import type { User, Session } from '@supabase/supabase-js'
import type { User as UserProfile } from '../types/database.types'

interface AuthState {
  user: User | null
  userProfile: UserProfile | null
  session: Session | null
  loading: boolean
  authUnsubscribe: (() => void) | null

  // Actions
  initialize: () => Promise<void>
  login: (email: string, password: string) => Promise<void>
  register: (email: string, password: string, isTherapist?: boolean) => Promise<{ requiresConfirmation: boolean; message: string } | void>
  logout: () => Promise<void>
  updateProfile: (updates: Partial<UserProfile>) => Promise<void>
  resetPassword: (email: string) => Promise<void>
  updatePassword: (newPassword: string) => Promise<void>
  verifyCurrentPassword: (password: string) => Promise<void>
  changeEmail: (newEmail: string, currentPassword: string) => Promise<void>
  changePassword: (currentPassword: string, newPassword: string) => Promise<void>
  loadUserProfile: () => Promise<void>
  completeOnboarding: (username: string) => Promise<void>
  checkUsernameAvailable: (username: string) => Promise<boolean>
  refreshSession: () => Promise<void>
}

export const useAuthStore = create<AuthState>((set, get) => ({
  user: null,
  userProfile: null,
  session: null,
  loading: true,
  authUnsubscribe: null,

  initialize: async () => {
    try {
      // Step 1: Restore session from localStorage
      const { data: { session } } = await supabase.auth.getSession()

      if (session?.user) {
        set({ user: session.user, session })
        await get().loadUserProfile()
      }

      // Step 2: Set up listener for auth state changes
      // This listener will handle login/logout/token refresh
      const { data: { subscription } } = supabase.auth.onAuthStateChange(
        (_event, session) => {
          if (session?.user) {
            set({ user: session.user, session })
            // Avoid awaiting Supabase calls inside onAuthStateChange (deadlock risk)
            queueMicrotask(() => get().loadUserProfile())
          } else {
            set({ user: null, session: null, userProfile: null })
          }
        }
      )

      // Store subscription for cleanup
      if (subscription) {
        set({ authUnsubscribe: () => subscription.unsubscribe() })
      }

    } catch (error) {
      console.error('Auth initialization error:', error)
    } finally {
      // Step 3: Mark loading as complete
      // This only happens after session restoration is attempted
      set({ loading: false })
    }
  },

  login: async (email: string, password: string) => {
    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password
    })
    
    if (error) throw error
    
    if (data.user) {
      set({ user: data.user, session: data.session })
      await get().loadUserProfile()
    }
  },

  register: async (email: string, password: string, isTherapist = false) => {
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        // Username will be set later during onboarding
        // Database trigger will use email prefix as temporary username
        emailRedirectTo: `${import.meta.env.VITE_SITE_URL || window.location.origin}/auth/callback`,
        // Intent only: the signup trigger verifies the HIN address itself and
        // ignores this flag unless the email is a personal *@hin.ch identity.
        data: isTherapist ? { is_therapist: true } : undefined
      }
    })

    if (error) {
      // Translate Supabase error messages to German
      let message = error.message
      if (message.includes('at least 6 characters')) {
        message = 'Das Passwort muss mindestens 6 Zeichen lang sein.'
      } else if (message.includes('already registered')) {
        message = 'Diese E-Mail-Adresse ist bereits registriert.'
      }
      const translatedError = new Error(message)
      throw translatedError
    }

    // Check if email confirmation is required
    if (data?.user && !data.session) {
      return {
        requiresConfirmation: true,
        message: 'Bitte überprüfe deine E-Mails und klicke auf den Bestätigungslink.'
      }
    }

    // Auto-login when confirmations disabled (backward compatibility)
    if (data?.user && data.session) {
      set({ user: data.user, session: data.session })
      await get().loadUserProfile()
    }
  },

  logout: async () => {
    const { error } = await supabase.auth.signOut()
    if (error) throw error

    // Clean up auth subscription
    const { authUnsubscribe } = get()
    if (authUnsubscribe) {
      authUnsubscribe()
      set({ authUnsubscribe: null })
    }

    set({ user: null, session: null, userProfile: null })
  },

  loadUserProfile: async () => {
    const { user } = get()
    if (!user) return
    
    try {
      const { data, error } = await supabase
        .from('users')
        .select('*')
        .eq('id', user.id)
        .single()
      
      if (error) {
        console.error('Error loading user profile:', error)
        return
      }
      
      set({ userProfile: data })

      // Apply the user's saved language the instant their profile loads, so the
      // UI matches their cross-device preference (overrides browser/localStorage
      // detection). Guarded to skip a redundant bundle reload.
      const pref = data?.language_preference
      const current = (i18n.language || '').split('-')[0]
      if (pref && (SUPPORTED_LNGS as readonly string[]).includes(pref) && current !== pref) {
        void i18n.changeLanguage(pref)
      }
    } catch (error) {
      console.error('Error loading user profile:', error)
    }
  },

  updateProfile: async (updates: Partial<UserProfile>) => {
    const { user, userProfile } = get()
    if (!user || !userProfile) throw new Error('User not authenticated')
    
    const { data, error } = await supabase
      .from('users')
      .update({
        ...updates,
        updated_at: new Date().toISOString()
      })
      .eq('id', user.id)
      .select()
      .single()
    
    if (error) throw error
    
    set({ userProfile: data })
  },

  resetPassword: async (email: string) => {
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${import.meta.env.VITE_SITE_URL || window.location.origin}/reset-password`
    })

    if (error) throw error
  },

  updatePassword: async (newPassword: string) => {
    const { error } = await supabase.auth.updateUser({
      password: newPassword
    })

    if (error) throw error
  },

  /**
   * Re-checks the signed-in user's password before a sensitive account change
   * (an open session alone must not be enough to move the account elsewhere).
   * Throws Error('wrong_password') on a mismatch.
   */
  verifyCurrentPassword: async (password: string) => {
    const email = get().user?.email
    if (!email) throw new Error('not_authenticated')
    const { error } = await supabase.auth.signInWithPassword({ email, password })
    if (error) {
      throw new Error(/invalid login credentials/i.test(error.message) ? 'wrong_password' : error.message)
    }
  },

  /**
   * Changes the login e-mail. Supabase sends a confirmation link to the new
   * address; the change only takes effect once it is clicked. With
   * "Secure email change" turned off (see docs/email.md) the old address does
   * not have to confirm, so users who lost access to it can still switch.
   */
  changeEmail: async (newEmail: string, currentPassword: string) => {
    const current = get().user?.email?.toLowerCase()
    const next = newEmail.trim().toLowerCase()
    if (next === current) throw new Error('same_email')
    await get().verifyCurrentPassword(currentPassword)
    const { data, error } = await supabase.auth.updateUser(
      { email: next },
      { emailRedirectTo: `${import.meta.env.VITE_SITE_URL || window.location.origin}/auth/callback` },
    )
    if (error) {
      if (/already.*(registered|exists)|email_exists/i.test(error.message)) throw new Error('email_taken')
      if (/security purposes|rate limit/i.test(error.message)) throw new Error('rate_limited')
      throw error
    }
    if (data.user) set({ user: data.user })
  },

  /** Changes the password after re-checking the current one. */
  changePassword: async (currentPassword: string, newPassword: string) => {
    await get().verifyCurrentPassword(currentPassword)
    const { error } = await supabase.auth.updateUser({ password: newPassword })
    if (error) {
      if (/different from the old/i.test(error.message)) throw new Error('same_password')
      if (/weak|at least/i.test(error.message)) throw new Error('weak_password')
      throw error
    }
  },

  completeOnboarding: async (username: string) => {
    const { user } = get()
    if (!user) throw new Error('Nicht authentifiziert')

    // Update username and mark onboarding complete
    const { error } = await supabase
      .from('users')
      .update({
        username,
        onboarding_complete: true,
        updated_at: new Date().toISOString()
      })
      .eq('id', user.id)

    if (error) {
      // Handle unique constraint violation
      if (error.code === '23505') {
        throw new Error('Dieser Benutzername ist bereits vergeben')
      }
      throw error
    }

    // Reload user profile to get updated data
    await get().loadUserProfile()

    // Verified therapists: match the HIN name against the directory right
    // away (auto-link or moderation claim). Idempotent, failure is non-fatal.
    if (get().userProfile?.therapist_verified_at) {
      try {
        const { therapistClaimsService } = await import('../services/therapist-claims.service')
        await therapistClaimsService.claimOwnProfile()
      } catch (err) {
        console.error('Therapist profile claim failed:', err)
      }
    }
  },

  checkUsernameAvailable: async (username: string): Promise<boolean> => {
    const { user } = get()

    const { data } = await supabase
      .from('users')
      .select('id')
      .eq('username', username)
      .neq('id', user?.id || '') // Exclude current user
      .maybeSingle()

    return !data // true if no user found with this username
  },

  refreshSession: async () => {
    const { data: { session } } = await supabase.auth.getSession()

    if (session?.user) {
      set({ user: session.user, session })
      await get().loadUserProfile()
    }
  }
}))

// Initialize auth on store creation
useAuthStore.getState().initialize()