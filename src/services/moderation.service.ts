import { supabase } from '../lib/supabase'
import type { User } from '../types/database.types'

export class ModerationService {
  // User Management
  async getUsers(limit = 50, offset = 0): Promise<User[]> {
    const { data, error } = await supabase
      .from('users')
      .select('*')
      .range(offset, offset + limit - 1)
      .order('created_at', { ascending: false })

    if (error) throw error
    return data || []
  }

  /** Number of submitted (non-draft, active) posts per user id — admin overview. */
  async getPostCountsByUser(): Promise<Map<string, number>> {
    const { data, error } = await supabase
      .from('posts')
      .select('user_id')
      .eq('is_active', true)
      .eq('is_draft', false)
      .limit(20000)
    if (error) throw error
    const counts = new Map<string, number>()
    for (const row of data ?? []) counts.set(row.user_id, (counts.get(row.user_id) ?? 0) + 1)
    return counts
  }

  async getUsersByRole(role: 'user' | 'moderator' | 'admin'): Promise<User[]> {
    const { data, error } = await supabase
      .from('users')
      .select('*')
      .eq('role', role)
      .order('created_at', { ascending: false })

    if (error) throw error
    return data || []
  }

  /** Placeholder author of kept post shells (migration 037) — never listed or deletable. */
  static readonly DELETED_USER_ID = '00000000-0000-4000-8000-00000000de1e'

  /** Calls the `admin-users` edge function; errors carry the function's code. */
  private async invokeAdminUsers<T>(body: Record<string, unknown>, fallback: string): Promise<T> {
    const { data, error } = await supabase.functions.invoke('admin-users', { body })
    if (error) {
      let code = fallback
      const ctx = (error as { context?: Response }).context
      if (ctx && typeof ctx.json === 'function') {
        try {
          const payload = await ctx.json()
          if (payload?.error) code = payload.error
        } catch { /* non-JSON error body */ }
      }
      throw new Error(code)
    }
    return data as T
  }

  /**
   * Admin only: create a user via the `admin-users` edge function.
   * With a password the account is confirmed right away; without one the
   * user gets an e-mail invitation to set their own password. Throws an
   * Error whose message is the function's error code (e.g. 'email_taken').
   */
  async createUser(input: { email: string; username: string; password?: string }): Promise<{ id: string; invited: boolean }> {
    return this.invokeAdminUsers<{ id: string; invited: boolean }>(
      { action: 'create', ...input, redirectTo: `${window.location.origin}/reset-password` },
      'create_failed',
    )
  }

  /** Admin only: mark / unmark an account as verified therapist (migration 038). */
  async setTherapistVerified(userId: string, verified: boolean): Promise<void> {
    const { error } = await supabase.rpc('admin_set_therapist_verified', { target: userId, verified })
    if (error) throw error
  }

  /** Admin only: how much content a user has (for the delete confirmation). */
  async getUserContentCounts(userId: string): Promise<{ posts: number; comments: number; messages: number }> {
    const { data, error } = await supabase.rpc('admin_user_content_counts', { target: userId })
    if (error) throw error
    return data as { posts: number; comments: number; messages: number }
  }

  /**
   * Admin only: delete a user via the `admin-users` edge function. Their posts
   * are deleted, or kept as empty shells when others commented; their comments
   * are blanked; messages are deleted (migration 037).
   */
  async deleteUser(userId: string): Promise<void> {
    await this.invokeAdminUsers({ action: 'delete', userId }, 'delete_failed')
  }

  /** Admin only: current login e-mail of an account (and a pending new one). */
  async getUserEmail(userId: string): Promise<{ email: string | null; newEmail: string | null }> {
    return this.invokeAdminUsers({ action: 'get_email', userId }, 'email_failed')
  }

  /**
   * Admin only: set a new login e-mail directly (confirmed, no mail sent).
   * For users who lost access to their mailbox and cannot log in.
   */
  async setUserEmail(userId: string, email: string): Promise<void> {
    await this.invokeAdminUsers({ action: 'set_email', userId, email }, 'email_failed')
  }

  async updateUserRole(userId: string, newRole: 'user' | 'moderator' | 'admin'): Promise<void> {
    const { error } = await supabase
      .rpc('update_user_role', {
        target_user_id: userId,
        new_role: newRole
      })

    if (error) throw error
  }

  async banUser(userId: string, _reason?: string): Promise<void> {
    const { error } = await supabase
      .rpc('toggle_user_ban', {
        target_user_id: userId,
        ban_status: true
      })

    if (error) throw error
  }

  async unbanUser(userId: string): Promise<void> {
    const { error } = await supabase
      .rpc('toggle_user_ban', {
        target_user_id: userId,
        ban_status: false
      })

    if (error) throw error
  }

  // Content Moderation
  async deletePost(postId: number, _reason?: string): Promise<void> {
    // First delete all comments associated with the post
    await supabase
      .from('comments')
      .delete()
      .eq('post_id', postId)

    // Then delete the post
    const { error } = await supabase
      .from('posts')
      .delete()
      .eq('id', postId)

    if (error) throw error
  }

  async deleteComment(commentId: number, _reason?: string): Promise<void> {
    const { error } = await supabase
      .from('comments')
      .delete()
      .eq('id', commentId)

    if (error) throw error
  }

  async editPost(postId: number, updates: { title?: string; content?: string }, _reason?: string): Promise<void> {
    const { error } = await supabase
      .from('posts')
      .update({
        ...updates,
        updated_at: new Date().toISOString()
      })
      .eq('id', postId)

    if (error) throw error
  }

  async editComment(commentId: number, content: string, _reason?: string): Promise<void> {
    const { error } = await supabase
      .from('comments')
      .update({
        content,
        updated_at: new Date().toISOString()
      })
      .eq('id', commentId)

    if (error) throw error
  }

  // Reports and Flagging (for future implementation)
  async getReportedContent(): Promise<any[]> {
    // This would require a reports table to be implemented
    return []
  }

  // Check user permissions
  async checkUserPermissions(userId: string): Promise<{ 
    role: 'user' | 'moderator' | 'admin'
    canModerate: boolean
    canAdmin: boolean
    isBanned: boolean
  }> {
    const { data, error } = await supabase
      .from('users')
      .select('role, is_banned')
      .eq('id', userId)
      .single()

    if (error) throw error

    const role = data.role as 'user' | 'moderator' | 'admin'

    return {
      role,
      canModerate: role === 'moderator' || role === 'admin',
      canAdmin: role === 'admin',
      isBanned: data.is_banned ?? false
    }
  }

  // Get moderation statistics
  async getModerationStats(): Promise<{
    totalUsers: number
    bannedUsers: number
    moderators: number
    admins: number
    totalPosts: number
    totalComments: number
  }> {
    const [usersResult, bannedResult, moderatorsResult, adminsResult, postsResult, commentsResult] = await Promise.all([
      supabase.from('users').select('id', { count: 'exact', head: true }),
      supabase.from('users').select('id', { count: 'exact', head: true }).eq('is_banned', true),
      supabase.from('users').select('id', { count: 'exact', head: true }).eq('role', 'moderator'),
      supabase.from('users').select('id', { count: 'exact', head: true }).eq('role', 'admin'),
      supabase.from('posts').select('id', { count: 'exact', head: true }),
      supabase.from('comments').select('id', { count: 'exact', head: true })
    ])

    return {
      totalUsers: usersResult.count || 0,
      bannedUsers: bannedResult.count || 0,
      moderators: moderatorsResult.count || 0,
      admins: adminsResult.count || 0,
      totalPosts: postsResult.count || 0,
      totalComments: commentsResult.count || 0
    }
  }
}