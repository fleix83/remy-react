import React, { useState, useEffect } from 'react'
import { useTranslation } from 'react-i18next'
import { useActiveLanguage } from '../../hooks/useActiveLanguage'
import { intlLocale } from '../../utils/dateFormat'
import { usePermissions } from '../../hooks/usePermissions'
import { ModerationService } from '../../services/moderation.service'
import UserAvatar from '../user/UserAvatar'
import UserName from '../user/UserName'
import DesignationsTab from './DesignationsTab'
import TherapistsTab from './TherapistsTab'
import CategoriesTab from './CategoriesTab'
import CmsTab from './CmsTab'
import SeoTab from './SeoTab'
import CreateUserForm from './CreateUserForm'
import AdminEmailForm from './AdminEmailForm'
import type { User } from '../../types/database.types'
import { toast } from '../../stores/toast.store'
import { confirmDialog } from '../../stores/confirm.store'
import { useAuthStore } from '../../stores/auth.store'

interface ModerationStats {
  totalUsers: number
  bannedUsers: number
  moderators: number
  admins: number
  totalPosts: number
  totalComments: number
}

type TabId = 'overview' | 'users' | 'therapists' | 'designations' | 'categories' | 'cms' | 'seo'

// Outline icon paths (24x24, stroke) matching the app's icon style
const TAB_ICONS: Record<TabId, string> = {
  overview: 'M3.75 6A2.25 2.25 0 016 3.75h2.25A2.25 2.25 0 0110.5 6v2.25a2.25 2.25 0 01-2.25 2.25H6A2.25 2.25 0 013.75 8.25V6zM3.75 15.75A2.25 2.25 0 016 13.5h2.25a2.25 2.25 0 012.25 2.25V18a2.25 2.25 0 01-2.25 2.25H6A2.25 2.25 0 013.75 18v-2.25zM13.5 6a2.25 2.25 0 012.25-2.25H18A2.25 2.25 0 0120.25 6v2.25A2.25 2.25 0 0118 10.5h-2.25A2.25 2.25 0 0113.5 8.25V6zM13.5 15.75a2.25 2.25 0 012.25-2.25H18a2.25 2.25 0 012.25 2.25V18A2.25 2.25 0 0118 20.25h-2.25a2.25 2.25 0 01-2.25-2.25v-2.25z',
  users: 'M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197m13.5-9a2.25 2.25 0 11-4.5 0 2.25 2.25 0 014.5 0z',
  therapists: 'M15 9h3.75M15 12h3.75M15 15h3.75M4.5 19.5h15a2.25 2.25 0 002.25-2.25V6.75A2.25 2.25 0 0019.5 4.5h-15a2.25 2.25 0 00-2.25 2.25v10.5A2.25 2.25 0 004.5 19.5zm6-10.125a1.875 1.875 0 11-3.75 0 1.875 1.875 0 013.75 0zm1.294 6.336a6.721 6.721 0 01-3.17.789 6.721 6.721 0 01-3.168-.789 3.376 3.376 0 016.338 0z',
  designations: 'M7 7h.01M7 3h5c.512 0 1.024.195 1.414.586l7 7a2 2 0 010 2.828l-7 7a2 2 0 01-2.828 0l-7-7A1.994 1.994 0 013 12V7a4 4 0 014-4z',
  categories: 'M3 7v10a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-6l-2-2H5a2 2 0 00-2 2z',
  cms: 'M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z',
  seo: 'M21 21l-5.197-5.197m0 0A7.5 7.5 0 105.196 5.196a7.5 7.5 0 0010.607 10.607z',
}

const AdminDashboard: React.FC = () => {
  const { t } = useTranslation('admin')
  const lang = useActiveLanguage()
  const permissions = usePermissions()
  const [stats, setStats] = useState<ModerationStats | null>(null)
  const [users, setUsers] = useState<User[]>([])
  const [postCounts, setPostCounts] = useState<Map<string, number>>(new Map())
  const [loading, setLoading] = useState(true)
  const [activeTab, setActiveTab] = useState<TabId>('overview')
  const [showCreateUser, setShowCreateUser] = useState(false)
  const [emailEditUserId, setEmailEditUserId] = useState<string | null>(null)
  const currentUserId = useAuthStore((s) => s.user?.id)
  const moderationService = new ModerationService()

  useEffect(() => {
    if (permissions.canModerate) {
      loadDashboardData()
    }
  }, [permissions.canModerate])

  const loadDashboardData = async () => {
    try {
      setLoading(true)
      const [statsData, usersData, counts] = await Promise.all([
        moderationService.getModerationStats(),
        moderationService.getUsers(50, 0),
        moderationService.getPostCountsByUser().catch((e) => {
          console.error('Error loading post counts:', e)
          return new Map<string, number>()
        })
      ])
      setPostCounts(counts)
      
      setStats(statsData)
      // The "Gelöschter User" placeholder (migration 037) is not a real account.
      setUsers(usersData.filter((u) => u.id !== ModerationService.DELETED_USER_ID))
    } catch (error) {
      console.error('Error loading dashboard data:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleUserRoleChange = async (userId: string, newRole: 'user' | 'moderator' | 'admin') => {
    try {
      await moderationService.updateUserRole(userId, newRole)
      await loadDashboardData() // Reload data
      toast.success(t('users.roleChangeSuccess'))
    } catch (error) {
      console.error('Error changing user role:', error)
      toast.error(t('users.roleChangeError'))
    }
  }

  const handleBanUser = async (userId: string, shouldBan: boolean) => {
    try {
      if (shouldBan) {
        await moderationService.banUser(userId)
      } else {
        await moderationService.unbanUser(userId)
      }
      await loadDashboardData() // Reload data
      toast.success(shouldBan ? t('users.bannedToast') : t('users.unbannedToast'))
    } catch (error) {
      console.error('Error banning/unbanning user:', error)
      toast.error(t('users.banError'))
    }
  }

  const handleTherapistToggle = async (user: User) => {
    const verified = !user.therapist_verified_at
    try {
      await moderationService.setTherapistVerified(user.id, verified)
      setUsers((prev) => prev.map((u) => (
        u.id === user.id ? { ...u, therapist_verified_at: verified ? new Date().toISOString() : null } : u
      )))
      toast.success(verified ? t('users.therapistMarked') : t('users.therapistUnmarked'))
    } catch (error) {
      console.error('Error toggling therapist verification:', error)
      toast.error(t('users.therapistToggleError'))
    }
  }

  const handleDeleteUser = async (user: User) => {
    let counts
    try {
      counts = await moderationService.getUserContentCounts(user.id)
    } catch (error) {
      console.error('Error counting user content:', error)
      toast.error(t('users.remove.countsError'))
      return
    }
    const confirmed = await confirmDialog({
      message: t('users.remove.deleteConfirm', { name: user.username, ...counts }),
      confirmLabel: t('users.remove.deleteConfirmLabel'),
      danger: true,
    })
    if (!confirmed) return
    try {
      await moderationService.deleteUser(user.id)
      setUsers((prev) => prev.filter((u) => u.id !== user.id))
      toast.success(t('users.remove.deleted'))
      loadDashboardData()
    } catch (error) {
      const code = error instanceof Error ? error.message : 'delete_failed'
      toast.error(t(`users.remove.err_${code}`, { defaultValue: t('users.remove.err_delete_failed') }))
    }
  }

  // Redirect if no permissions
  if (!permissions.canModerate) {
    return (
      <div className="min-h-screen bg-white flex items-center justify-center px-4">
        <div className="max-w-sm rounded-lg border border-black/15 bg-white px-8 py-10 text-center">
          <h1 className="text-2xl font-bold text-black mb-2">{t('dashboard.accessDeniedTitle')}</h1>
          <p className="text-black/60">{t('dashboard.accessDeniedBody')}</p>
        </div>
      </div>
    )
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-white flex items-center justify-center">
        <div className="h-12 w-12 animate-spin rounded-full border-2 border-black border-t-transparent"></div>
      </div>
    )
  }

  const tabs: { id: TabId }[] = [
    { id: 'overview' },
    { id: 'users' },
    ...(permissions.isAdmin ? [{ id: 'therapists' as TabId }] : []),
    ...(permissions.isAdmin ? [{ id: 'designations' as TabId }] : []),
    ...(permissions.isAdmin ? [{ id: 'categories' as TabId }] : []),
    ...(permissions.isAdmin ? [{ id: 'cms' as TabId }] : []),
    ...(permissions.isAdmin ? [{ id: 'seo' as TabId }] : []),
  ]

  return (
    <div className="min-h-screen bg-white">
      <div className="max-w-7xl mx-auto py-8 px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="mb-6">
          <h1 className="text-left text-3xl font-bold text-black">
            {permissions.isAdmin ? t('dashboard.titleAdmin') : t('dashboard.titleModerator')}
          </h1>
        </div>

        {/* Navigation Tabs — segmented control */}
        <div className="mb-[80px] text-left">
          <nav className="inline-flex flex-wrap gap-1 rounded-lg border border-black/15 bg-white p-1.5">
            {tabs.map((tab) => {
              const isActive = activeTab === tab.id
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  aria-current={isActive ? 'page' : undefined}
                  className={`flex items-center gap-2 rounded-md px-4 py-2 text-sm font-semibold focus:outline-none focus-visible:ring-2 focus-visible:ring-black ${
                    isActive
                      ? 'bg-black text-white'
                      : 'text-black/60 hover:bg-black/5 hover:text-black'
                  }`}
                >
                  <svg className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24" aria-hidden="true">
                    <path strokeLinecap="round" strokeLinejoin="round" d={TAB_ICONS[tab.id]} />
                  </svg>
                  {t(`tabs.${tab.id}`)}
                </button>
              )
            })}
          </nav>
        </div>

        {/* Overview Tab */}
        {activeTab === 'overview' && stats && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {([
              { key: 'totalUsers', label: t('stats.totalUsers'), value: stats.totalUsers },
              { key: 'bannedUsers', label: t('stats.bannedUsers'), value: stats.bannedUsers },
              { key: 'totalPosts', label: t('stats.totalPosts'), value: stats.totalPosts },
              { key: 'totalComments', label: t('stats.totalComments'), value: stats.totalComments },
              { key: 'moderators', label: t('stats.moderators'), value: stats.moderators },
              { key: 'admins', label: t('stats.admins'), value: stats.admins },
            ]).map((stat) => (
              <div
                key={stat.key}
                className="rounded-lg border border-black/15 bg-white p-5"
              >
                <div className="text-left">
                  <p className="text-sm font-medium text-black/60">{stat.label}</p>
                  <p className="mt-1.5 text-3xl font-bold tabular-nums text-black">{stat.value}</p>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Users Tab */}
        {activeTab === 'users' && (
          <div className="overflow-hidden rounded-lg border border-black/15 bg-white">
            <div className="flex items-center justify-between border-b border-black/15 px-6 py-4">
              <div className="flex items-center gap-3">
                <h2 className="text-base font-bold text-black">{t('users.title')}</h2>
                <span className="rounded-full bg-black/5 px-2.5 py-0.5 text-xs font-semibold text-black">{users.length}</span>
              </div>
              {permissions.isAdmin && !showCreateUser && (
                <button
                  type="button"
                  onClick={() => setShowCreateUser(true)}
                  className="rounded-lg bg-black px-4 py-2 text-sm font-semibold text-white hover:bg-black/80"
                >
                  + {t('users.new.create')}
                </button>
              )}
            </div>
            {permissions.isAdmin && showCreateUser && (
              <CreateUserForm
                onCreated={() => { setShowCreateUser(false); loadDashboardData() }}
                onCancel={() => setShowCreateUser(false)}
              />
            )}
            <div className="overflow-x-auto">
              <table className="min-w-full">
                <thead>
                  <tr className="border-b border-black/15 bg-black/[0.03]">
                    <th className="w-56 px-4 py-3 text-left text-xs font-semibold text-black/60 uppercase tracking-wider">{t('users.colUser')}</th>
                    <th className="w-24 px-4 py-3 text-center text-xs font-semibold text-black/60 uppercase tracking-wider">{t('users.colPosts')}</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-black/60 uppercase tracking-wider">{t('users.colRole')}</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-black/60 uppercase tracking-wider">{t('users.colStatus')}</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-black/60 uppercase tracking-wider">{t('users.colRegistered')}</th>
                    {permissions.isAdmin && (
                      <th className="px-4 py-3 text-left text-xs font-semibold text-black/60 uppercase tracking-wider">{t('users.colActions')}</th>
                    )}
                  </tr>
                </thead>
                <tbody className="divide-y divide-black/10">
                  {users.map((user) => (
                    <React.Fragment key={user.id}>
                    <tr className="bg-white hover:bg-black/[0.03]">
                      <td className="px-4 py-4 whitespace-nowrap text-left">
                        <div className="flex items-center">
                          <div className="mr-3">
                            <UserAvatar
                              user={user}
                              size="small"
                            />
                          </div>
                          <div>
                            <UserName as="div" user={user} className="text-sm font-medium text-black" />
                            <div className="text-sm text-black/60">ID: {user.id.slice(0, 8)}...</div>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-4 whitespace-nowrap text-center text-sm font-semibold tabular-nums text-black">
                        {postCounts.get(user.id) ?? 0}
                      </td>
                      <td className="px-4 py-4 whitespace-nowrap">
                        <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
                          user.role === 'admin'
                            ? 'bg-black/5 text-black'
                            : user.role === 'moderator'
                            ? 'bg-black/5 text-black'
                            : 'bg-black/5 text-black'
                        }`}>
                          {user.role === 'admin' ? t('users.roleAdmin') : user.role === 'moderator' ? t('users.roleModerator') : t('users.roleUser')}
                        </span>
                        {user.therapist_verified_at && (
                          <span className="ml-1 inline-flex px-2 py-1 text-xs font-semibold rounded-full bg-black/5 text-black">
                            {t('users.roleTherapist')}
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-4 whitespace-nowrap">
                        <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
                          user.is_banned ? 'bg-red-100 text-red-800' : 'bg-black/5 text-black'
                        }`}>
                          {user.is_banned ? t('users.statusBanned') : t('users.statusActive')}
                        </span>
                      </td>
                      <td className="px-4 py-4 whitespace-nowrap text-sm text-black/70">
                        {user.created_at ? new Date(user.created_at).toLocaleDateString(intlLocale(lang)) : t('users.registeredUnknown')}
                      </td>
                      {permissions.isAdmin && (
                        <td className="px-4 py-4 whitespace-nowrap text-sm">
                          <div className="flex items-center gap-2">
                            {!user.is_banned ? (
                              <button
                                onClick={() => handleBanUser(user.id, true)}
                                className="rounded-lg bg-red-50 px-2.5 py-1 text-xs font-semibold text-red-700 hover:bg-red-100"
                              >
                                {t('users.ban')}
                              </button>
                            ) : (
                              <button
                                onClick={() => handleBanUser(user.id, false)}
                                className="rounded-lg bg-black/5 px-2.5 py-1 text-xs font-semibold text-black hover:bg-black/10"
                              >
                                {t('users.unban')}
                              </button>
                            )}
                            <select
                              value={user.role || 'user'}
                              onChange={(e) => handleUserRoleChange(user.id, e.target.value as 'user' | 'moderator' | 'admin')}
                              className="rounded-lg border border-black/25 bg-white px-2 py-1 text-sm text-black focus:outline-none focus-visible:ring-2 focus-visible:ring-black"
                            >
                              <option value="user">{t('users.roleUser')}</option>
                              <option value="moderator">{t('users.roleModerator')}</option>
                              <option value="admin">{t('users.roleAdmin')}</option>
                            </select>
                            <label
                              className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-2 py-1 text-xs font-semibold text-black hover:bg-black/5"
                              title={t('users.therapistToggleTitle')}
                            >
                              <input
                                type="checkbox"
                                checked={!!user.therapist_verified_at}
                                onChange={() => handleTherapistToggle(user)}
                                className="h-4 w-4 cursor-pointer rounded border-black/25 accent-black"
                              />
                              {t('users.roleTherapist')}
                            </label>
                            <button
                              type="button"
                              onClick={() => setEmailEditUserId(emailEditUserId === user.id ? null : user.id)}
                              className={`${user.id === currentUserId ? 'ml-auto ' : ''}rounded-lg p-1.5 text-black hover:bg-black/5`}
                              title={t('users.email.action')}
                              aria-label={`${t('users.email.action')}: ${user.username}`}
                              aria-expanded={emailEditUserId === user.id}
                            >
                              <svg className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth={1.8} viewBox="0 0 24 24" aria-hidden="true">
                                <path strokeLinecap="round" strokeLinejoin="round" d="M21.75 6.75v10.5a2.25 2.25 0 01-2.25 2.25h-15a2.25 2.25 0 01-2.25-2.25V6.75m19.5 0A2.25 2.25 0 0019.5 4.5h-15a2.25 2.25 0 00-2.25 2.25m19.5 0v.243a2.25 2.25 0 01-1.07 1.916l-7.5 4.615a2.25 2.25 0 01-2.36 0L3.32 8.91a2.25 2.25 0 01-1.07-1.916V6.75" />
                              </svg>
                            </button>
                            {user.id !== currentUserId && (
                              <button
                                type="button"
                                onClick={() => handleDeleteUser(user)}
                                className="rounded-lg p-1.5 text-black hover:bg-red-50 hover:text-red-700"
                                title={t('users.remove.delete')}
                                aria-label={`${t('users.remove.delete')}: ${user.username}`}
                              >
                                <svg className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth={1.8} viewBox="0 0 24 24" aria-hidden="true">
                                  <path strokeLinecap="round" strokeLinejoin="round" d="M14.74 9l-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 01-2.244 2.077H8.084a2.25 2.25 0 01-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 00-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 013.478-.397m7.5 0v-.916c0-1.18-.91-2.164-2.09-2.201a51.964 51.964 0 00-3.32 0c-1.18.037-2.09 1.022-2.09 2.201v.916m7.5 0a48.667 48.667 0 00-7.5 0" />
                                </svg>
                              </button>
                            )}
                          </div>
                        </td>
                      )}
                    </tr>
                    {permissions.isAdmin && emailEditUserId === user.id && (
                      <tr className="bg-black/[0.03]">
                        <td colSpan={6}>
                          <AdminEmailForm
                            userId={user.id}
                            username={user.username}
                            isTherapist={!!user.therapist_verified_at}
                            onDone={(changed) => {
                              setEmailEditUserId(null)
                              if (changed) loadDashboardData()
                            }}
                          />
                        </td>
                      </tr>
                    )}
                    </React.Fragment>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Therapists Tab */}
        {activeTab === 'therapists' && permissions.isAdmin && (
          <TherapistsTab />
        )}

        {/* Designations Tab */}
        {activeTab === 'designations' && permissions.isAdmin && (
          <DesignationsTab />
        )}

        {/* Categories Tab */}
        {activeTab === 'categories' && permissions.isAdmin && (
          <CategoriesTab />
        )}

        {/* CMS Tab */}
        {activeTab === 'cms' && permissions.isAdmin && (
          <CmsTab />
        )}

        {/* SEO Tab */}
        {activeTab === 'seo' && permissions.isAdmin && (
          <SeoTab />
        )}
      </div>
    </div>
  )
}

export default AdminDashboard