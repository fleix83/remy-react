import React, { useState, useEffect } from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { useAuthStore } from '../../stores/auth.store'
import { usePermissions } from '../../hooks/usePermissions'
import { DocumentsService } from '../../services/documents.service'
import UserAvatar from '../user/UserAvatar'
import MobileSlideMenu from '../layout/MobileSlideMenu'
import GuidelineSection from '../ui/GuidelineSection'
import type { Document, DocumentSection } from '../../types/database.types'
import { toast } from '../../stores/toast.store'
import SeoHead from '../seo/SeoHead'
import LandingFooter from '../layout/LandingFooter'

const CommunityGuidelinesPage: React.FC = () => {
  const navigate = useNavigate()
  const location = useLocation()
  const { t: tAuth } = useTranslation('auth')
  // Opened from the onboarding username screen (WelcomePage): back leads
  // there, and a closing "read" button continues the onboarding.
  const onboarding = (location.state as { onboarding?: { returnTo: string; username?: string } } | null)?.onboarding
  const backToOnboarding = (guidelinesRead: boolean) =>
    navigate(onboarding!.returnTo, { state: { username: onboarding!.username, guidelinesRead } })
  const { user, userProfile, logout } = useAuthStore()
  const { isAdmin } = usePermissions()
  const [document, setDocument] = useState<Document | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false)
  const [isEditMode, setIsEditMode] = useState(false)
  const [editedDocument, setEditedDocument] = useState<Document | null>(null)
  const [isSaving, setIsSaving] = useState(false)
  const [draggedIndex, setDraggedIndex] = useState<number | null>(null)
  const [dropTargetIndex, setDropTargetIndex] = useState<number | null>(null)

  const documentsService = new DocumentsService()

  useEffect(() => {
    loadDocument()
  }, [])

  const loadDocument = async () => {
    try {
      setIsLoading(true)
      const doc = await documentsService.getDocumentBySlug('community-guidelines')
      setDocument(doc)
    } catch (error) {
      console.error('Error loading community guidelines:', error)
    } finally {
      setIsLoading(false)
    }
  }

  const handleSignOut = async () => {
    await logout()
  }

  const handleEditClick = () => {
    if (document) {
      setEditedDocument(JSON.parse(JSON.stringify(document)))
      setIsEditMode(true)
    }
  }

  const handleSectionChange = (index: number, updatedSection: DocumentSection) => {
    if (editedDocument) {
      const updatedSections = [...editedDocument.sections]
      updatedSections[index] = updatedSection
      setEditedDocument({
        ...editedDocument,
        sections: updatedSections
      })
    }
  }

  const handleSave = async () => {
    if (!editedDocument || !document) return

    setIsSaving(true)
    try {
      const result = await documentsService.updateDocument(document.id, {
        title: editedDocument.title,
        lead_text: editedDocument.lead_text,
        sections: editedDocument.sections
      })

      if (result) {
        setDocument(result)
        setIsEditMode(false)
        toast.success('Guidelines erfolgreich gespeichert!')
      } else {
        toast.error('Speichern fehlgeschlagen. Bitte versuche es erneut.')
      }
    } catch (error) {
      console.error('Error saving document:', error)
      toast.error('Fehler beim Speichern.')
    } finally {
      setIsSaving(false)
    }
  }

  const handleCancel = () => {
    setIsEditMode(false)
    setEditedDocument(null)
  }

  const handleDragStart = (index: number) => {
    console.log('Drag started:', index)
    setDraggedIndex(index)
  }

  const handleDragOver = (e: React.DragEvent, index: number) => {
    e.preventDefault()
    e.dataTransfer.dropEffect = 'move'
    console.log('Drag over:', index, 'dragged:', draggedIndex)
    setDropTargetIndex(index)
  }

  const handleDrop = (dropIndex: number) => {
    console.log('Drop at:', dropIndex, 'dragged:', draggedIndex)

    if (draggedIndex === null || draggedIndex === dropIndex || !editedDocument) {
      console.log('Drop cancelled:', { draggedIndex, dropIndex, hasEditedDocument: !!editedDocument })
      setDropTargetIndex(null)
      return
    }

    console.log('Performing reorder...')
    const newSections = [...editedDocument.sections]
    const draggedSection = newSections[draggedIndex]

    // Remove from original position
    newSections.splice(draggedIndex, 1)
    // Insert at new position
    newSections.splice(dropIndex, 0, draggedSection)

    console.log('Reordered sections:', newSections.map(s => `${s.number}. ${s.title}`))

    setEditedDocument({
      ...editedDocument,
      sections: newSections
    })
    setDraggedIndex(null)
    setDropTargetIndex(null)
  }

  const handleDragEnd = () => {
    console.log('Drag ended')
    setDraggedIndex(null)
    setDropTargetIndex(null)
  }

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-[var(--primary)] mx-auto"></div>
          <p className="mt-4 text-gray-600">Loading...</p>
        </div>
      </div>
    )
  }

  if (!document) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <p className="text-gray-600">Community Guidelines nicht gefunden.</p>
          <button
            onClick={() => navigate(user ? '/' : '/?login=true')}
            className="mt-4 text-[var(--primary)] hover:underline"
          >
            {user ? 'Zurück zum Forum' : 'Login / Registrieren'}
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen relative z-10" style={{ backgroundColor: '#ffffff' }}>
      <SeoHead page="communityGuidelines" />
      {/* Header bar - matching profile page */}
      <div
        className="w-full flex items-start justify-center relative"
        style={{
          height: '200px',
          background: 'linear-gradient(180deg, #e2ecff 0%, #ffffff 100%)'
        }}
      >
        <div className="max-w-6xl w-full mx-auto px-4 md:px-0 flex justify-between items-center" style={{ marginTop: '30px' }}>
          {/* Invisible spacer to balance the avatar and center the back button */}
          <div className="w-6 h-6"></div>

          <button
            onClick={() => (onboarding ? backToOnboarding(false) : navigate(user ? '/' : '/?login=true'))}
            className="inline-flex items-center font-medium hover:opacity-80 transition-opacity"
            style={{ color: 'var(--primary)' }}
          >
            <svg className="w-5 h-5 mr-2" fill="none" viewBox="0 0 24 24" style={{ stroke: 'var(--primary)' }}>
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
            </svg>
            {onboarding ? tAuth('welcome.backToUsername') : user ? 'Zurück zum Forum' : 'Login / Registrieren'}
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

      {/* Content */}
      <div className="max-w-6xl mx-auto px-4 md:px-0 relative z-20" style={{ paddingTop: '30px', paddingBottom: '48px', marginTop: '-100px' }}>
        {/* Edit Mode Controls */}
        {isEditMode && (
          <div className="mb-6 flex gap-3 justify-end">
            <button
              onClick={handleCancel}
              disabled={isSaving}
              className="px-5 py-2 bg-gray-200 text-gray-700 rounded-md font-medium hover:bg-gray-300 disabled:bg-gray-100 disabled:text-gray-400 transition-colors"
            >
              Cancel
            </button>
            <button
              onClick={handleSave}
              disabled={isSaving}
              className="px-6 py-2 bg-blue-600 text-white rounded-md font-medium hover:bg-blue-700 disabled:bg-gray-400 transition-colors"
              style={{ backgroundColor: isSaving ? '#9CA3AF' : '#2563eb' }}
            >
              {isSaving ? 'Saving...' : 'Save Changes'}
            </button>
          </div>
        )}

        {/* Edit Link (Admin Only) */}
        {isAdmin && !isEditMode && (
          <button
            onClick={handleEditClick}
            className="mb-4 text-sm font-medium text-gray-600 hover:text-gray-800 underline transition-colors block text-left"
          >
            Edit
          </button>
        )}

        {/* Title */}
        {isEditMode && editedDocument ? (
          <input
            type="text"
            value={editedDocument.title}
            onChange={(e) => setEditedDocument({ ...editedDocument, title: e.target.value })}
            className="w-full text-2xl font-bold mb-4 px-3 py-2 border border-gray-300 rounded bg-white"
            style={{ color: 'var(--primary)' }}
          />
        ) : (
          <h1 className="text-2xl font-bold mb-4 text-left" style={{ color: 'var(--primary)' }}>
            {document?.title}
          </h1>
        )}

        {/* Lead text */}
        {((isEditMode && editedDocument?.lead_text) || (!isEditMode && document?.lead_text)) && (
          isEditMode && editedDocument ? (
            <textarea
              value={editedDocument.lead_text || ''}
              onChange={(e) => setEditedDocument({ ...editedDocument, lead_text: e.target.value })}
              className="w-full text-gray-700 leading-relaxed mb-8 text-base px-3 py-2 border border-gray-300 rounded bg-white"
              rows={3}
              placeholder="Lead text"
            />
          ) : (
            <p className="text-gray-700 leading-relaxed mb-8 text-[17px] md:text-[19px] text-left">
              {document?.lead_text}
            </p>
          )
        )}

        {/* Sections as accordions */}
        <div className="space-y-4">
          {(editedDocument || document)?.sections.map((section, index) => (
            <GuidelineSection
              key={`section-${section.number}-${index}`}
              section={section}
              index={index}
              isEditMode={isEditMode}
              isDragged={draggedIndex === index}
              isDropTarget={dropTargetIndex === index && draggedIndex !== index}
              onSectionChange={(updated) => handleSectionChange(index, updated)}
              onDragStart={handleDragStart}
              onDragOver={handleDragOver}
              onDrop={handleDrop}
              onDragEnd={handleDragEnd}
            />
          ))}
        </div>

        {/* Onboarding: confirm reading → forum (username already chosen) or
            back to the username form. Right-aligned with the section rows
            (px-2.5 = their p-2 padding + 2px border). */}
        {onboarding && !isEditMode && (
          <div className="mt-12 flex justify-end px-2.5">
            <button
              type="button"
              onClick={() => backToOnboarding(true)}
              className="px-8 py-3 rounded-full text-white font-semibold transition-opacity hover:opacity-90"
              style={{ backgroundColor: '#4785ff' }}
            >
              {tAuth('welcome.guidelinesRead')}
            </button>
          </div>
        )}
      </div>

      {/* Mobile Slide-in Menu */}
      {user && userProfile && (
        <MobileSlideMenu
          isOpen={isMobileMenuOpen}
          onClose={() => setIsMobileMenuOpen(false)}
          userRole={userProfile?.role || undefined}
          onLogout={handleSignOut}
        />
      )}
      {/* White page into the dark footer over a wavy edge, mirroring the
          footer's wavy bottom edge */}
      <div className="h-24 md:h-40" aria-hidden="true" />
      <svg
        className="block w-full"
        style={{ height: 'clamp(40px, 5vw, 80px)', marginBottom: '-1px' }}
        viewBox="0 0 402 56"
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        <path d="M0 34 C 60 56, 150 58, 200 44 C 214 40, 206 30, 236 28 C 300 24, 360 20, 402 14 L 402 56 L 0 56 Z" fill="#3e4663" />
      </svg>
      <LandingFooter />
    </div>
  )
}

export default CommunityGuidelinesPage
