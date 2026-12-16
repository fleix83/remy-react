import React, { useState, useEffect } from 'react'
import { useQuery } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import TherapistSelector from './TherapistSelector'
import TherapistCreateModal from './TherapistCreateModal'
import type { TherapistWithDesignation, PostWithRelations } from '../../types/database.types'
import { getDesignationLabel } from '../../utils/designationHelpers'
import { intlLocale } from '../../utils/dateFormat'
import { PostsService } from '../../services/posts.service'
import { TherapistsService } from '../../services/therapists.service'
import { useAuthStore } from '../../stores/auth.store'
import { useActiveLanguage } from '../../hooks/useActiveLanguage'
import UserAvatar from '../user/UserAvatar'
import UserName, { TherapistBadge } from '../user/UserName'
import MobileSlideMenu from '../layout/MobileSlideMenu'
import LandingFooter from '../layout/LandingFooter'
import { SWISS_CANTONS } from '../../constants/switzerland.constants'
import { DesignationsService } from '../../services/designations.service'
import { DocumentsService } from '../../services/documents.service'
import type { Designation } from '../../types/database.types'

const TherapistDirectoryPage: React.FC = () => {
  const { t } = useTranslation('therapist')
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const [selectedTherapist, setSelectedTherapist] = useState<TherapistWithDesignation | null>(null)
  const [therapistPosts, setTherapistPosts] = useState<PostWithRelations[]>([])
  const [isLoadingPosts, setIsLoadingPosts] = useState(false)
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false)
  const [showEditModal, setShowEditModal] = useState(false)
  const [cantonFilter, setCantonFilter] = useState<string[]>([])
  const [designationFilter, setDesignationFilter] = useState<number[]>([])
  const [designations, setDesignations] = useState<Designation[]>([])

  useEffect(() => {
    new DesignationsService().getActiveDesignations().then(setDesignations).catch(console.error)
  }, [])

  // Page title, lead and optional sections are CMS-editable (Admin → CMS →
  // Seiten → Therapeut:innen). The documents table is German-only, so other
  // languages keep the translated i18n strings.
  const { data: pageDoc } = useQuery({
    queryKey: ['document', 'therapists'],
    queryFn: () => new DocumentsService().getDocumentBySlug('therapists'),
    staleTime: 5 * 60 * 1000,
  })

  const toggle = <T,>(list: T[], value: T) =>
    list.includes(value) ? list.filter(v => v !== value) : [...list, value]

  const postsService = new PostsService()
  const therapistsService = new TherapistsService()
  const { user, userProfile, logout } = useAuthStore()
  const lang = useActiveLanguage()
  const cmsDoc = lang === 'de' ? pageDoc : null

  const isModeratorOrAdmin = userProfile?.role === 'moderator' || userProfile?.role === 'admin'
  // Verified therapists may edit the directory entry linked to their account.
  const isOwner = !!selectedTherapist?.user_id && selectedTherapist.user_id === user?.id
  const canEdit = isModeratorOrAdmin || isOwner

  // Load therapist from URL parameter
  useEffect(() => {
    const therapistId = searchParams.get('therapist')
    if (therapistId) {
      loadTherapistFromUrl(parseInt(therapistId))
    }
  }, [searchParams])

  useEffect(() => {
    if (selectedTherapist) {
      loadTherapistPosts()
    } else {
      setTherapistPosts([])
    }
  }, [selectedTherapist])

  const loadTherapistFromUrl = async (therapistId: number) => {
    try {
      const therapist = await therapistsService.getTherapist(therapistId)
      if (therapist) {
        setSelectedTherapist(therapist)
      }
    } catch (error) {
      console.error('Error loading therapist from URL:', error)
    }
  }

  const loadTherapistPosts = async () => {
    if (!selectedTherapist) return

    try {
      setIsLoadingPosts(true)
      const posts = await postsService.getPosts({
        therapist: selectedTherapist.id.toString()
      })
      setTherapistPosts(posts)
    } catch (error) {
      console.error('Error loading therapist posts:', error)
    } finally {
      setIsLoadingPosts(false)
    }
  }

  const handleTherapistSelect = (therapist: TherapistWithDesignation | null) => {
    setSelectedTherapist(therapist)
  }

  const handleTherapistUpdated = (updatedTherapist: TherapistWithDesignation) => {
    setSelectedTherapist(updatedTherapist)
    setShowEditModal(false)
  }

  const handleSignOut = async () => {
    await logout()
  }

  // Institution-only entries have no personal name; fall back to the institution
  const therapistName = selectedTherapist
    ? therapistsService.formatTherapistName(selectedTherapist).trim()
    : ''
  const displayName = therapistName || selectedTherapist?.institution || ''

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString(intlLocale(lang), {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric'
    })
  }

  return (
    <div className="min-h-screen relative z-10" style={{ backgroundColor: '#faeeee' }}>
      {/* Header bar - matching PostView */}
      <div
        className="w-full flex items-start justify-center relative"
        style={{
          height: '265px',
          background: 'linear-gradient(180deg, hsla(221, 100%, 95%, 1) 0%, transparent 100%)'
        }}
      >
        <div className="max-w-6xl w-full mx-auto px-4 md:px-0 flex justify-between items-center" style={{ marginTop: '30px' }}>
          {/* Invisible spacer to balance the avatar and center the back button */}
          <div className="w-6 h-6"></div>

          <button
            onClick={() => navigate('/')}
            className="inline-flex items-center font-medium hover:opacity-80 transition-opacity"
            style={{ color: 'var(--primary)' }}
          >
            <svg className="w-5 h-5 mr-2" fill="none" viewBox="0 0 24 24" style={{ stroke: 'var(--primary)' }}>
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
            </svg>
            {t('directory.backToForum')}
          </button>

          {user && userProfile && (
            <button
              onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
              className="md:hidden relative p-1 rounded-full transition-colors mr-2.5"
            >
              <UserAvatar
                user={userProfile}
                size="small"
              />
            </button>
          )}
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-4 md:px-0 relative z-20" style={{ paddingTop: '30px', paddingBottom: '120px', marginTop: '-150px' }}>
        {/* Title */}
        <h1 className="text-2xl md:text-3xl font-bold mb-6 text-left" style={{ color: 'var(--primary)' }}>
          {cmsDoc?.title || t('directory.title')}
        </h1>

        {/* Lead text */}
        <p className="text-gray-700 leading-relaxed mb-12 text-base md:text-lg text-left whitespace-pre-line max-w-3xl">
          {cmsDoc?.lead_text || t('directory.lead')}
        </p>

        {/* Optional CMS sections */}
        {cmsDoc && cmsDoc.sections.length > 0 && (
          <div className="mb-12 space-y-8 text-left max-w-3xl">
            {cmsDoc.sections.map((section, i) => (
              <div key={i}>
                {section.title && <h2 className="text-lg font-semibold text-gray-900 mb-1">{section.title}</h2>}
                {section.content && <p className="text-gray-700 leading-relaxed whitespace-pre-line">{section.content}</p>}
              </div>
            ))}
          </div>
        )}

        {/* White container for search and results */}
        <div className="bg-white rounded-lg shadow-sm p-6 md:p-12">
          <TherapistSelector
            selectedTherapist={selectedTherapist}
            onTherapistSelect={handleTherapistSelect}
            cantonFilter={cantonFilter}
            designationFilter={designationFilter}
            inputClassName="!px-5 !py-4 text-base md:text-lg"
            inline
          >
            {/* Canton filter — same flag chips as the forum */}
            <div className="flex flex-wrap items-center gap-x-2 gap-y-2.5 mt-10 text-left">
              <button
                type="button"
                onClick={() => setCantonFilter([])}
                className={`inline-flex items-center px-2.5 py-1 rounded-md text-sm font-medium transition-colors ${
                  cantonFilter.length === 0 ? 'bg-[var(--primary)] text-white' : 'text-gray-600 hover:bg-[#e6efff]'
                }`}
              >
                {t('directory.allCantons')}
              </button>
              {SWISS_CANTONS.filter(c => c.code !== '').map(c => {
                const active = cantonFilter.includes(c.code)
                return (
                  <button
                    key={c.code}
                    type="button"
                    onClick={() => setCantonFilter(prev => toggle(prev, c.code))}
                    aria-pressed={active}
                    title={t(`common:cantons.${c.code}`)}
                    className={`inline-flex items-center gap-1 px-1.5 py-1 rounded-md text-sm transition-colors ${
                      active ? 'bg-[var(--primary)] text-white' : 'text-gray-600 hover:bg-[#e6efff]'
                    }`}
                  >
                    <img
                      src={`/kantone/${c.code.toLowerCase()}.png`}
                      alt=""
                      className="w-4 h-4 object-contain"
                      loading="lazy"
                      decoding="async"
                      width={16}
                      height={16}
                    />
                    {c.code}
                  </button>
                )
              })}
            </div>

            {/* Designation filter — horizontal pills */}
            <div className="flex flex-wrap items-center gap-3 mt-8 text-left">
              <button
                type="button"
                onClick={() => setDesignationFilter([])}
                className={`inline-flex items-center px-3 py-1.5 rounded-lg text-sm font-medium whitespace-nowrap transition-colors ${
                  designationFilter.length === 0 ? 'bg-[var(--primary)] text-white' : 'bg-[#e6efff] text-gray-700 hover:bg-[#d6e4ff]'
                }`}
              >
                {t('directory.allDesignations')}
              </button>
              {designations.map(d => {
                const active = designationFilter.includes(d.id)
                return (
                  <button
                    key={d.id}
                    type="button"
                    onClick={() => setDesignationFilter(prev => toggle(prev, d.id))}
                    aria-pressed={active}
                    className={`inline-flex items-center px-3 py-1.5 rounded-lg text-sm font-medium whitespace-nowrap transition-colors ${
                      active ? 'bg-[var(--primary)] text-white' : 'bg-[#e6efff] text-gray-700 hover:bg-[#d6e4ff]'
                    }`}
                  >
                    {getDesignationLabel(d, lang)}
                  </button>
                )
              })}
            </div>
          </TherapistSelector>

          {selectedTherapist && (
            <div className="mt-12 pt-10 border-t border-gray-100 relative">
              {/* Edit button - top right corner (moderator/admin or linked owner) */}
              {canEdit && (
                <button
                  onClick={() => setShowEditModal(true)}
                  className="absolute right-0 text-gray-600 hover:text-gray-800 transition-colors flex items-center gap-1 text-sm"
                  style={{ top: '-10px' }}
                  title={t('directory.editTitle')}
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                  </svg>
                  <span>{t('directory.edit')}</span>
                </button>
              )}

              {/* Review flag banner - visible only to moderators/admins */}
              {isModeratorOrAdmin && selectedTherapist.needs_review && !selectedTherapist.user_id && (
                <div
                  className="mb-4 px-3 py-2 rounded text-sm font-medium text-left flex items-center gap-2"
                  style={{
                    backgroundColor: '#fff9de',
                    border: '1px solid #fff0b5',
                    color: '#856404'
                  }}
                >
                  <svg className="w-4 h-4 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 21v-4m0 0V5a2 2 0 012-2h6.5l1 1H21l-3 6 3 6h-8.5l-1-1H5a2 2 0 00-2 2zm9-13.5V9" />
                  </svg>
                  <span>{t('directory.underReview')}</span>
                </div>
              )}

              {/* Therapist name with canton flag */}
              <div className="flex items-center gap-2 mb-4">
                <h3 className="text-xl font-bold text-[var(--primary)] text-left">
                  {displayName}
                </h3>
                {selectedTherapist.canton && (
                  <img
                    src={`/kantone/${selectedTherapist.canton.toLowerCase()}.png`}
                    alt={`${selectedTherapist.canton} flag`}
                    className="w-4 h-auto object-cover"
                    loading="lazy"
                    decoding="async"
                    width={16}
                    height={11}
                    onError={(e) => {
                      (e.target as HTMLImageElement).style.display = 'none'
                    }}
                  />
                )}
                {selectedTherapist.user_id && (
                  <span
                    className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium"
                    style={{ backgroundColor: '#eef3ff', color: '#4785ff' }}
                    title={t('directory.verifiedProfile')}
                  >
                    <TherapistBadge size={14} />
                    {t('directory.verifiedProfile')}
                  </span>
                )}
              </div>

              <div className="space-y-3 text-left mb-10">
                {/* Curated designation (UI language) + verbatim professional title */}
                {selectedTherapist.designations && (
                  <p className="text-gray-700 font-medium">
                    {getDesignationLabel(selectedTherapist.designations, lang)}
                  </p>
                )}
                {selectedTherapist.full_title && (
                  <p className="text-gray-600 text-sm">
                    {selectedTherapist.full_title}
                  </p>
                )}

                {/* Institution shown as a line only for a named person;
                    institution-only entries already use it as the title */}
                {therapistName && selectedTherapist.institution && (
                  <p className="text-gray-700">
                    {selectedTherapist.institution}
                  </p>
                )}

                {/* City */}
                {selectedTherapist.city && (
                  <p className="text-gray-700 mt-2">
                    <strong>{t('directory.city')}</strong> {selectedTherapist.city}
                  </p>
                )}

                {/* Languages */}
                {selectedTherapist.languages && (
                  <p className="text-gray-700 mt-2">
                    <strong>{t('directory.languages')}</strong> {selectedTherapist.languages}
                  </p>
                )}

                {/* Focus areas (multi-line text, owner-editable) */}
                {selectedTherapist.specialty && (
                  <div className="text-gray-700 mt-3">
                    <strong>{t('directory.specialty')}</strong>
                    <p className="whitespace-pre-wrap mt-0.5">{selectedTherapist.specialty}</p>
                  </div>
                )}

                {/* Services */}
                {selectedTherapist.services && (
                  <div className="text-gray-700 mt-3">
                    <strong>{t('directory.services')}</strong>
                    <p className="whitespace-pre-wrap mt-0.5">{selectedTherapist.services}</p>
                  </div>
                )}
              </div>

              {/* Posts Container */}
              <div className="mt-12 pt-10 border-t border-gray-200">
                <h4 className="text-lg font-bold text-gray-900 mb-6 text-left">
                  {t('directory.postsAbout', { name: displayName })}
                </h4>

                {isLoadingPosts ? (
                  <div className="flex justify-center py-8">
                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-[var(--primary)]"></div>
                  </div>
                ) : therapistPosts.length > 0 ? (
                  <div className="space-y-4">
                    {therapistPosts.map((post) => {
                      // Access comment count safely - posts service adds it as { count: number }
                      const commentCount = (post.comments?.[0] as { count?: number } | undefined)?.count || (post as { comment_count?: number }).comment_count || 0

                      return (
                        <Link
                          key={post.id}
                          to={`/post/${post.id}`}
                          className="block p-4 bg-gray-50 hover:bg-gray-100 rounded-lg transition-colors text-left"
                        >
                          <div className="flex items-start justify-between">
                            <div className="flex-1">
                              <h5 className="font-semibold text-[#fa8072] hover:text-[#e9685b] mb-2">
                                {post.title}
                              </h5>
                              <div className="flex items-center gap-4 text-sm text-gray-600 mb-2">
                                <UserName user={post.users} fallback={t('directory.anonymous')} />
                                <span>•</span>
                                <span>{post.created_at ? formatDate(post.created_at) : t('directory.unknownDate')}</span>
                              </div>

                              {/* Tags */}
                              {post.content && (
                                <div className="flex flex-wrap gap-1 mt-2">
                                  <span
                                    className="inline-flex items-center px-2 py-0.5 rounded-lg"
                                    style={{
                                      fontSize: '0.65rem',
                                      color: 'grey',
                                      background: '#fbfffc'
                                    }}
                                  >
                                    Minimalismus
                                  </span>
                                </div>
                              )}
                            </div>

                            {/* Comment count with icon */}
                            <div className="relative flex items-center ml-4">
                              <div className="relative bg-white rounded-full p-1.5">
                                <svg className="w-4 h-4 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2}>
                                  <path strokeLinecap="round" strokeLinejoin="round" d="M21 15a2 2 0 01-2 2H7l-4 4V5a2 2 0 012-2h14a2 2 0 012 2z" />
                                </svg>
                              </div>
                              {commentCount > 0 && (
                                <div className="absolute -top-1 -right-1 bg-red-400 text-white font-bold rounded-full w-4 h-4 flex items-center justify-center min-w-[1rem]" style={{fontSize: '0.6rem'}}>
                                  {commentCount > 99 ? '99+' : commentCount}
                                </div>
                              )}
                            </div>
                          </div>
                        </Link>
                      )
                    })}
                  </div>
                ) : (
                  <p className="text-gray-500 text-left py-4">
                    {t('directory.noPosts')}
                  </p>
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Mobile Slide-in Menu */}
      <MobileSlideMenu
        isOpen={isMobileMenuOpen}
        onClose={() => setIsMobileMenuOpen(false)}
        userRole={userProfile?.role || undefined}
        onLogout={handleSignOut}
      />

      {/* Edit Therapist Modal */}
      <TherapistCreateModal
        isOpen={showEditModal}
        onClose={() => setShowEditModal(false)}
        onTherapistCreated={handleTherapistUpdated}
        therapist={selectedTherapist}
      />
      <LandingFooter />
    </div>
  )
}

export default TherapistDirectoryPage