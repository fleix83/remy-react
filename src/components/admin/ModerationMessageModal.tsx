import React, { useState, useEffect } from 'react'
import { useTranslation } from 'react-i18next'
import UserAvatar from '../user/UserAvatar'
import type { ModerationQueueItem } from '../../types/database.types'
import { toast } from '../../stores/toast.store'

interface ModerationMessageModalProps {
  isOpen: boolean
  item: ModerationQueueItem | null
  actionType: 'approve' | 'reject' | 'message' | null
  onClose: () => void
  onConfirm: (message?: string) => void
  isProcessing: boolean
}

const ModerationMessageModal: React.FC<ModerationMessageModalProps> = ({
  isOpen,
  item,
  actionType,
  onClose,
  onConfirm,
  isProcessing
}) => {
  const { t } = useTranslation('moderation')
  const [message, setMessage] = useState('')
  const [sendMessage, setSendMessage] = useState(false)

  // Reset state whenever the modal opens for a new item/action
  useEffect(() => {
    if (isOpen) {
      setMessage('')
      setSendMessage(false)
    }
  }, [isOpen, item, actionType])

  if (!isOpen || !item || !actionType) return null

  const isPost = item.content_type === 'post'

  const getTitle = () => {
    switch (actionType) {
      case 'approve':
        return t(isPost ? 'messageModal.title.approvePost' : 'messageModal.title.approveComment')
      case 'reject':
        return t(isPost ? 'messageModal.title.rejectPost' : 'messageModal.title.rejectComment')
      case 'message':
        return t('messageModal.title.message', { username: item.users?.username || t('messageModal.userFallback') })
      default:
        return t('messageModal.title.fallback')
    }
  }

  const getDescription = () => {
    switch (actionType) {
      case 'approve':
        return t(isPost ? 'messageModal.description.approvePost' : 'messageModal.description.approveComment')
      case 'reject':
        return t(isPost ? 'messageModal.description.rejectPost' : 'messageModal.description.rejectComment')
      case 'message':
        return t('messageModal.description.message')
      default:
        return ''
    }
  }

  const getActionButton = () => {
    switch (actionType) {
      case 'approve':
        return { text: t('messageModal.button.publish'), color: 'bg-black hover:bg-black/80' }
      case 'reject':
        return { text: t('messageModal.button.reject'), color: 'bg-red-500 hover:bg-red-600' }
      case 'message':
        return { text: t('messageModal.button.sendMessage'), color: 'bg-black hover:bg-black/80' }
      default:
        return { text: t('messageModal.button.confirm'), color: 'bg-black hover:bg-black/80' }
    }
  }

  const handleSubmit = () => {
    if (actionType === 'message' && !message.trim()) {
      toast.info(t('messageModal.validation.messageRequired'))
      return
    }

    if (actionType === 'reject' && sendMessage && !message.trim()) {
      toast.info(t('messageModal.validation.rejectMessageRequired'))
      return
    }

    // For approve/reject: send message only if requested
    // For message: always send the message
    const finalMessage = (actionType === 'message' || sendMessage) ? message.trim() : undefined
    onConfirm(finalMessage)
  }

  const handleClose = () => {
    setMessage('')
    setSendMessage(false)
    onClose()
  }

  const action = getActionButton()

  return (
    <div className="fixed inset-0 bg-black/50 md:bg-white flex items-center justify-center p-4 z-50">
      <div className="bg-black/[0.03] rounded-lg max-w-md w-full relative" style={{ paddingTop: '35px', paddingLeft: '24px', paddingRight: '24px', paddingBottom: '24px' }}>
        <button
          onClick={handleClose}
          disabled={isProcessing}
          className="absolute text-black/60 hover:text-black md:text-black md:hover:text-black/70 p-1 disabled:opacity-50"
          style={{ top: '25px', right: '25px' }}
        >
          <svg className="w-6 h-6 md:w-7 md:h-7" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>
        <h3 className="text-lg font-semibold text-black mb-2 text-left pr-10">
          {getTitle()}
        </h3>

        <p className="text-sm text-black/70 mb-4 text-left">
          {getDescription()}
        </p>

        {/* Content Preview */}
        <div className="bg-white p-3 rounded-lg mb-4 text-left">
          <div className="text-xs text-black/60 mb-1">
            {item.content_type === 'post' ? t('messageModal.preview.postLabel') : t('messageModal.preview.commentLabel')}
          </div>
          <div className="text-sm text-black">
            {item.content_type === 'post'
              ? item.title || t('messageModal.preview.noTitle')
              : (item.content || '').replace(/<[^>]*>/g, '').substring(0, 100) + '...'
            }
          </div>
          <div className="flex items-center mt-2">
            {item.users && (
              <div className="mr-2">
                <UserAvatar
                  user={item.users}
                  size="small"
                />
              </div>
            )}
            <div className="text-xs text-black/60">
              {t('messageModal.preview.by', { username: item.users?.username || t('messageModal.preview.unknownUser') })}
            </div>
          </div>
        </div>

        {/* Message Option for Approve/Reject */}
        {(actionType === 'approve' || actionType === 'reject') && (
          <div className="mb-4 text-left">
            <label className="flex items-center space-x-2 cursor-pointer">
              <input
                type="checkbox"
                checked={sendMessage}
                onChange={(e) => setSendMessage(e.target.checked)}
                className="w-4 h-4 accent-black bg-white border-black/25 rounded"
              />
              <span className="text-sm text-black">
                {t('messageModal.sendToUser')}
              </span>
            </label>
          </div>
        )}

        {/* Message Input */}
        {(actionType === 'message' || sendMessage) && (
          <div className="mb-4 text-left">
            <label className="block text-sm font-medium text-black mb-2">
              {actionType === 'reject' ? t('messageModal.reasonLabel') : t('messageModal.messageLabel')}
            </label>
            <textarea
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              className="w-full px-3 py-2 bg-white border border-black/25 rounded-lg focus:outline-none focus:border-black"
              rows={3}
              placeholder={
                actionType === 'reject'
                  ? t('messageModal.rejectPlaceholder')
                  : t('messageModal.messagePlaceholder')
              }
            />
          </div>
        )}

        <div className="flex items-center justify-end gap-4 mt-6">
          <button
            onClick={handleClose}
            disabled={isProcessing}
            className="text-sm font-medium text-black/60 hover:text-black disabled:opacity-50"
          >
            {t('common:actions.cancel')}
          </button>

          <button
            onClick={handleSubmit}
            disabled={isProcessing}
            className={`rounded-full px-5 py-2 text-sm font-medium text-white disabled:opacity-50 ${action.color}`}
          >
            {isProcessing ? t('processing') : action.text}
          </button>
        </div>
      </div>
    </div>
  )
}

export default ModerationMessageModal
