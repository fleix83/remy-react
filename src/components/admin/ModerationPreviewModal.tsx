import React from 'react'
import { sanitizeHtml } from '../../lib/sanitize'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { useActiveLanguage } from '../../hooks/useActiveLanguage'
import { intlLocale } from '../../utils/dateFormat'
import UserAvatar from '../user/UserAvatar'
import type { ModerationQueueItem } from '../../types/database.types'
import { getPostDisplayTitle } from '../../utils/text.utils'

interface ModerationPreviewModalProps {
  isOpen: boolean
  item: ModerationQueueItem | null
  onClose: () => void
  onApprove: (item: ModerationQueueItem) => void
  onReject: (item: ModerationQueueItem) => void
  onDelete: (item: ModerationQueueItem) => void
  onMessage: (item: ModerationQueueItem) => void
  isProcessing: boolean
  postTitles: Record<number, string>
  categories: Record<number, string>
}

// Same plain white card as the queue.
const cardTint: Record<string, string> = {
  post: 'bg-white border border-black/15',
  comment: 'bg-white border border-black/15',
  therapist: 'bg-white border border-black/15'
}

const badgeTint: Record<string, string> = {
  post: 'bg-black',
  comment: 'bg-black',
  therapist: 'bg-black'
}

const ModerationPreviewModal: React.FC<ModerationPreviewModalProps> = ({
  isOpen,
  item,
  onClose,
  onApprove,
  onReject,
  onDelete,
  onMessage,
  isProcessing,
  postTitles,
  categories
}) => {
  const { t } = useTranslation('moderation')
  const lang = useActiveLanguage()

  if (!isOpen || !item) return null

  const formatDate = (dateString: string | null) => {
    if (!dateString) return ''
    return new Date(dateString).toLocaleDateString(intlLocale(lang), {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    })
  }

  const truncateTitle = (title: string, maxLength: number = 50) => {
    return title.length > maxLength ? title.substring(0, maxLength) + '...' : title
  }

  return (
    <div className="fixed inset-0 bg-white flex items-center justify-center z-50 overflow-x-hidden">
      <div className="w-full h-full overflow-y-auto overflow-x-hidden hide-scrollbar-desktop">
        {/* Modal Header */}
        <div className="sticky top-0 bg-white px-4 md:px-6 pb-2" style={{ paddingTop: '35px' }}>
          <button
            onClick={onClose}
            className="absolute text-black/60 hover:text-black md:text-black md:hover:text-black/70 p-1 top-[35px] right-[25px] md:top-[50px] md:right-[50px]"
          >
            <svg className="w-6 h-6 md:w-7 md:h-7" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Content */}
        <div className="py-6 px-4 max-w-6xl lg:max-w-[78rem] mx-auto">
          {/* Post Card Style Content */}
          <div className={`${cardTint[item.content_type]} p-6 relative`} style={{borderRadius: '8px'}}>
            {/* Content Type Badge - Overlapping */}
            <span
              className={`absolute -top-2 left-4 z-10 inline-flex items-center px-2 py-0.5 rounded-lg font-medium text-white ${badgeTint[item.content_type]}`}
              style={{fontSize: '0.65rem'}}
            >
              {t(`contentType.${item.content_type}`)}
            </span>
            {/* Header with Canton */}
            <div className="flex items-start justify-end mb-4">
              {/* Canton Flag and Abbreviation */}
              {item.canton && (
                <div className="flex items-center space-x-2">
                  <img
                    src={`/kantone/${item.canton.toLowerCase()}.png`}
                    alt={`${item.canton} flag`}
                    className="w-4 h-auto object-cover"
                    loading="lazy"
                    decoding="async"
                    width={16}
                    height={11}
                    onError={(e) => {
                      (e.target as HTMLImageElement).style.display = 'none'
                    }}
                  />
                  <span className="text-black/60 text-xs font-medium">
                    {item.canton}
                  </span>
                </div>
              )}
            </div>

            {/* Category Badge - Above User Block */}
            {(item as any).category_id && (
              <div className="mb-2 flex justify-start">
                <span className="inline-flex items-center px-2 py-0.5 font-medium bg-black text-white" style={{fontSize: '0.65rem', borderRadius: '3px'}}>
                  {categories[(item as any).category_id] || t('preview.categoryFallback')}
                </span>
              </div>
            )}

            {/* User Info */}
            <div className="flex items-start space-x-3 mb-4">
              {item.users && (
                <UserAvatar
                  user={item.users}
                  size="small"
                  className="flex-shrink-0"
                />
              )}
              <div className="flex-1 min-w-0">
                <p className="font-medium text-black text-xs text-left leading-none">{item.users?.username}</p>
                <p className="text-xs text-black/60 text-left leading-none mt-0.5" style={{fontSize: '0.65rem'}}>{formatDate(item.created_at)}</p>
              </div>
            </div>

            {/* Content Display */}
            <div className="mb-4">
              {item.content_type === 'post' ? (
                // For Posts: Show title (auto-generated for Rant posts) and full content
                <div>
                  <h1 className="text-base md:text-xl font-semibold text-black mb-4 leading-tight text-left">
                    {getPostDisplayTitle(item.title, item.content || '', item.category_id || 1)}
                  </h1>
                  <div className="prose prose-gray max-w-none text-black leading-relaxed text-left text-sm md:text-[15px]">
                    <div dangerouslySetInnerHTML={{ __html: sanitizeHtml(item.content) }} />
                  </div>
                </div>
              ) : item.content_type === 'therapist' ? (
                // For Therapists: name + designation
                <div>
                  <Link
                    to={`/therapeuten/${item.id}`}
                    className="text-base md:text-xl font-semibold leading-tight text-left block mb-1 text-black hover:underline"
                  >
                    {item.first_name} {item.last_name}
                  </Link>
                  {item.designation && (
                    <div className="text-sm text-black/70 text-left">
                      {item.designation}
                    </div>
                  )}
                </div>
              ) : (
                // For Comments: post reference + full content
                <div>
                  {item.post_id && (
                    <div className="text-xs text-black/60 mb-4 text-left">
                      {t('preview.replyTo')} <Link
                        to={`/post/${item.post_id}`}
                        className="text-black hover:underline"
                      >
                        {postTitles[item.post_id] ? truncateTitle(postTitles[item.post_id]) : t('preview.postFallback', { id: item.post_id })}
                      </Link>
                    </div>
                  )}
                  <div className="prose prose-gray max-w-none text-black leading-relaxed text-left text-sm md:text-[15px] border-l-2 border-black/40 pl-4">
                    <div dangerouslySetInnerHTML={{ __html: sanitizeHtml(item.content) }} />
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Action Buttons - profile-post style */}
          <div className="mt-6 flex items-center justify-center gap-6">
            {item.content_type === 'therapist' ? (
              // Therapists are approved/dismissed from the queue card; only delete here
              <button
                onClick={() => onDelete(item)}
                disabled={isProcessing}
                className="flex items-center gap-1.5 text-xs font-medium text-red-500 hover:text-red-700 disabled:opacity-50"
                title={t('preview.delete')}
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                </svg>
                {t('preview.delete')}
              </button>
            ) : (
              <>
                <button
                  onClick={() => onMessage(item)}
                  disabled={isProcessing}
                  className="flex items-center gap-1.5 text-xs font-medium text-black/60 hover:text-black disabled:opacity-50"
                  title={t('actions.sendMessageTitle')}
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
                  </svg>
                  {t('preview.message')}
                </button>

                <button
                  onClick={() => onDelete(item)}
                  disabled={isProcessing}
                  className="flex items-center gap-1.5 text-xs font-medium text-red-500 hover:text-red-700 disabled:opacity-50"
                  title={t('preview.delete')}
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                  </svg>
                  {t('preview.delete')}
                </button>

                <button
                  onClick={() => onReject(item)}
                  disabled={isProcessing}
                  className="text-xs font-medium text-red-500 hover:text-red-700 disabled:opacity-50"
                  title={t('preview.reject')}
                >
                  {t('preview.reject')}
                </button>

                <button
                  onClick={() => onApprove(item)}
                  disabled={isProcessing}
                  className="rounded-full bg-black hover:bg-black/80 text-white px-5 py-2 text-xs font-medium disabled:opacity-50"
                  title={t('preview.publish')}
                >
                  {isProcessing ? t('processing') : t('preview.publish')}
                </button>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

export default ModerationPreviewModal
