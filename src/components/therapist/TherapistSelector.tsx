import React, { useState, useEffect, useRef } from 'react'
import { useTranslation } from 'react-i18next'
import { TherapistsService } from '../../services/therapists.service'
import TherapistCreateModal from './TherapistCreateModal'
import type { Therapist, TherapistWithDesignation } from '../../types/database.types'
import { useAuthStore } from '../../stores/auth.store'
import { SWISS_CANTONS } from '../../constants/switzerland.constants'
import { therapistDesignationLabel } from '../../utils/designationHelpers'

interface TherapistSelectorProps {
  selectedTherapist: Therapist | null
  onTherapistSelect: (therapist: Therapist | null) => void
  canton?: string
  disabled?: boolean
  /** Strict filters (directory page): only entries in these cantons /
   *  with these designations. Empty or omitted = no restriction. */
  cantonFilter?: string[]
  designationFilter?: number[]
  /** Rendered between the search field and the results list (filter rows),
   *  so the open list never covers them. */
  children?: React.ReactNode
  /** Extra classes for the search field (e.g. a roomier field on the directory page) */
  inputClassName?: string
  /** Directory page: results as a plain in-page list (no floating box, no
   *  border) that stays visible while nothing is selected. */
  inline?: boolean
}

const TherapistSelector: React.FC<TherapistSelectorProps> = ({
  selectedTherapist,
  onTherapistSelect,
  canton = '',
  disabled = false,
  cantonFilter,
  designationFilter,
  children,
  inputClassName = '',
  inline = false
}) => {
  const { t } = useTranslation('therapist')
  const [searchTerm, setSearchTerm] = useState('')
  const [therapists, setTherapists] = useState<TherapistWithDesignation[]>([])
  const [filteredTherapists, setFilteredTherapists] = useState<TherapistWithDesignation[]>([])
  const [isDropdownOpen, setIsDropdownOpen] = useState(false)
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const [selectedIndex, setSelectedIndex] = useState(-1)
  const [postCounts, setPostCounts] = useState<Map<number, number> | null>(null)

  const therapistsService = new TherapistsService()
  const searchInputRef = useRef<HTMLInputElement>(null)
  const dropdownRef = useRef<HTMLDivElement>(null)
  const blurTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const cantonKey = (cantonFilter ?? []).join(',')
  const designationKey = (designationFilter ?? []).join(',')
  const { userProfile } = useAuthStore()

  const isModeratorOrAdmin = userProfile?.role === 'moderator' || userProfile?.role === 'admin'

  // Load therapists on mount
  useEffect(() => {
    loadTherapists()
  }, [])

  // Directory list: number of experience reports next to each name
  useEffect(() => {
    if (!inline) return
    therapistsService.getPostCounts().then(setPostCounts).catch(console.error)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [inline])

  // Filter therapists based on search term and canton
  useEffect(() => {
    let filtered = therapists

    // Filter by canton if provided
    if (canton) {
      filtered = filtered.filter(t => t.canton === canton || !t.canton)
    }

    // Strict canton / designation filters
    if (cantonFilter && cantonFilter.length > 0) {
      filtered = filtered.filter(t => !!t.canton && cantonFilter.includes(t.canton))
    }
    if (designationFilter && designationFilter.length > 0) {
      filtered = filtered.filter(t => t.designation_id != null && designationFilter.includes(t.designation_id))
    }

    // Filter by search term
    if (searchTerm.trim()) {
      const term = searchTerm.toLowerCase()
      filtered = filtered.filter(therapist => {
        // Search in name, institution, and designation fields
        const matchesBasicFields =
          therapist.first_name.toLowerCase().includes(term) ||
          therapist.last_name.toLowerCase().includes(term) ||
          (therapist.institution && therapist.institution.toLowerCase().includes(term)) ||
          (therapist.full_title && therapist.full_title.toLowerCase().includes(term))

        // Search in canton code and name
        const matchesCanton = therapist.canton && (
          therapist.canton.toLowerCase().includes(term) ||
          SWISS_CANTONS.find(c => c.code === therapist.canton)?.name.toLowerCase().includes(term)
        )

        return matchesBasicFields || matchesCanton
      })
    }

    setFilteredTherapists(filtered)
    setSelectedIndex(-1)
    // eslint-disable-next-line react-hooks/exhaustive-deps -- keyed by cantonKey/designationKey
  }, [therapists, searchTerm, canton, cantonKey, designationKey])

  // Changing a filter shows the matching entries right away
  useEffect(() => {
    if ((cantonKey || designationKey) && !disabled) {
      searchInputRef.current?.focus()
      setIsDropdownOpen(true)
    }
  }, [cantonKey, designationKey, disabled])

  // Update search term when therapist is selected
  useEffect(() => {
    if (selectedTherapist) {
      setSearchTerm(therapistsService.formatTherapistDisplay(selectedTherapist))
      setIsDropdownOpen(false)
    }
  }, [selectedTherapist])

  const loadTherapists = async () => {
    try {
      setIsLoading(true)
      console.log('🔧 TherapistSelector: Loading therapists...')
      const data = await therapistsService.getTherapists()
      console.log('✅ TherapistSelector: Loaded therapists:', data)
      setTherapists(data)
    } catch (error) {
      console.error('❌ TherapistSelector: Error loading therapists:', error)
    } finally {
      setIsLoading(false)
    }
  }

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value
    setSearchTerm(value)
    
    // Clear selection if input is cleared or changed
    if (selectedTherapist && value !== therapistsService.formatTherapistDisplay(selectedTherapist)) {
      onTherapistSelect(null)
    }
    
    setIsDropdownOpen(true)
  }

  const handleInputFocus = () => {
    if (blurTimer.current) clearTimeout(blurTimer.current)
    setIsDropdownOpen(true)
  }

  const handleInputBlur = () => {
    // Delay closing to allow for option selection
    blurTimer.current = setTimeout(() => {
      setIsDropdownOpen(false)
    }, 200)
  }

  const handleTherapistSelect = (therapist: Therapist) => {
    onTherapistSelect(therapist)
    setSearchTerm(therapistsService.formatTherapistDisplay(therapist))
    setIsDropdownOpen(false)
  }

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (!isDropdownOpen) return

    switch (e.key) {
      case 'ArrowDown':
        e.preventDefault()
        setSelectedIndex(prev => 
          prev < filteredTherapists.length - 1 ? prev + 1 : prev
        )
        break
      case 'ArrowUp':
        e.preventDefault()
        setSelectedIndex(prev => prev > 0 ? prev - 1 : -1)
        break
      case 'Enter':
        e.preventDefault()
        if (selectedIndex >= 0 && selectedIndex < filteredTherapists.length) {
          handleTherapistSelect(filteredTherapists[selectedIndex])
        }
        break
      case 'Escape':
        setIsDropdownOpen(false)
        setSelectedIndex(-1)
        break
    }
  }

  const handleCreateNewTherapist = () => {
    setShowCreateModal(true)
    setIsDropdownOpen(false)
  }

  const handleTherapistCreated = (newTherapist: Therapist) => {
    console.log('🔧 TherapistSelector: Handling newly created therapist:', newTherapist)
    
    // Add to therapists list
    setTherapists(prev => {
      const updated = [newTherapist, ...prev]
      console.log('✅ TherapistSelector: Updated therapists list:', updated)
      return updated
    })
    
    // Auto-select the newly created therapist
    onTherapistSelect(newTherapist)
    setSearchTerm(therapistsService.formatTherapistDisplay(newTherapist))
    
    // Also reload the therapists from the database to ensure consistency
    setTimeout(() => {
      console.log('🔄 TherapistSelector: Reloading therapists from database...')
      loadTherapists()
    }, 1000)
  }

  const clearSelection = () => {
    onTherapistSelect(null)
    setSearchTerm('')
    searchInputRef.current?.focus()
  }

  return (
    <div className="relative">
      {/* Search Input */}
      <div className="relative">
        <input
          ref={searchInputRef}
          type="text"
          value={searchTerm}
          onChange={handleInputChange}
          onFocus={handleInputFocus}
          onBlur={handleInputBlur}
          onClick={handleInputFocus}
          onKeyDown={handleKeyDown}
          placeholder={t('selector.searchPlaceholder')}
          disabled={disabled}
          className={`w-full px-3 py-2 pr-10 border border-gray-300 rounded-lg bg-white focus:outline-none focus:border-[var(--primary)] disabled:bg-gray-100 disabled:text-gray-500 ${inputClassName}`}
        />
        
        {/* Clear button */}
        {selectedTherapist && !disabled && (
          <button
            type="button"
            onClick={clearSelection}
            className="absolute inset-y-0 right-0 pr-3 flex items-center text-gray-400 hover:text-gray-600"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        )}
        
        {/* Loading indicator */}
        {isLoading && (
          <div className="absolute inset-y-0 right-0 pr-3 flex items-center">
            <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-primary-600"></div>
          </div>
        )}
      </div>

      {children}

      {/* Dropdown */}
      {(inline ? !selectedTherapist || isDropdownOpen : isDropdownOpen) && !disabled && (
        <div
          ref={dropdownRef}
          className={inline
            ? 'w-full mt-8 bg-white max-h-[560px] overflow-y-auto'
            : 'absolute z-10 w-full mt-1 bg-white border border-gray-300 rounded-md shadow-lg max-h-60 overflow-y-auto'}
        >
          {/* Create new therapist option */}
          <div
            onClick={handleCreateNewTherapist}
            className={`${inline ? 'px-0' : 'px-4 border-b border-gray-200'} py-3 cursor-pointer hover:bg-primary-50 flex items-center space-x-2 text-primary-600 font-medium`}
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
            </svg>
            <span>{t('selector.addEntry')}</span>
          </div>

          {/* Therapist options */}
          {filteredTherapists.length === 0 && searchTerm ? (
            <div className={`${inline ? 'px-0' : 'px-4'} py-3 text-gray-500 text-sm text-left`}>
              {t('selector.noResults', { term: searchTerm })}
              {therapists.length > 0 && (
                <div className="text-xs mt-1">
                  {t('selector.totalAvailable', { count: therapists.length })}
                </div>
              )}
            </div>
          ) : filteredTherapists.length === 0 && therapists.length === 0 ? (
            <div className={`${inline ? 'px-0' : 'px-4'} py-3 text-gray-500 text-sm text-left`}>
              {t('selector.noneYet')}
            </div>
          ) : filteredTherapists.length === 0 ? (
            <div className={`${inline ? 'px-0' : 'px-4'} py-3 text-gray-500 text-sm text-left`}>
              {t('selector.noneForCanton')}
              {therapists.length > 0 && (
                <div className="text-xs mt-1">
                  {t('selector.totalAvailable', { count: therapists.length })}
                </div>
              )}
            </div>
          ) : (
            filteredTherapists.map((therapist, index) => {
              // Institution-only entries use the institution as their name
              const personName = therapistsService.formatTherapistName(therapist)
              return (
              <div
                key={therapist.id}
                onClick={() => handleTherapistSelect(therapist)}
                className={`${inline ? 'px-0 py-4 hover:bg-transparent hover:opacity-70' : 'px-4 py-3 hover:bg-gray-50'} cursor-pointer text-left ${
                  index === selectedIndex ? 'bg-primary-50' : ''
                } ${selectedTherapist?.id === therapist.id ? 'bg-primary-100' : ''}`}
              >
                <div className="flex items-center gap-2">
                  <div className="font-semibold text-[var(--primary)]">
                    {personName || therapist.institution}
                  </div>
                  {inline && (postCounts?.get(therapist.id) ?? 0) > 0 && (
                    <span
                      className="order-last ml-auto inline-flex items-center gap-1.5 text-sm font-medium text-[var(--primary)] flex-shrink-0"
                      title={t('selector.postCount', { count: postCounts!.get(therapist.id) })}
                    >
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={1.8} aria-hidden="true">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M21 15a2 2 0 01-2 2H7l-4 4V5a2 2 0 012-2h14a2 2 0 012 2z" />
                      </svg>
                      <span className="sr-only">{t('selector.postCount', { count: postCounts!.get(therapist.id) })}</span>
                      <span aria-hidden="true">{postCounts!.get(therapist.id)}</span>
                    </span>
                  )}
                  {isModeratorOrAdmin && therapist.needs_review && !therapist.user_id && (
                    <svg
                      className="w-4 h-4 flex-shrink-0"
                      fill="none"
                      stroke="#856404"
                      viewBox="0 0 24 24"
                      aria-label={t('selector.underReview')}
                    >
                      <title>{t('selector.underReview')}</title>
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 21v-4m0 0V5a2 2 0 012-2h6.5l1 1H21l-3 6 3 6h-8.5l-1-1H5a2 2 0 00-2 2zm9-13.5V9" />
                    </svg>
                  )}
                </div>
                <div className="text-sm text-gray-600 mt-1">
                  {therapistDesignationLabel(therapist)}
                  {personName && therapist.institution && ` • ${therapist.institution}`}
                  {therapist.canton && ` • ${therapist.canton}`}
                </div>
              </div>
              )
            })
          )}
        </div>
      )}

      {/* Create Therapist Modal */}
      <TherapistCreateModal
        isOpen={showCreateModal}
        onClose={() => setShowCreateModal(false)}
        onTherapistCreated={handleTherapistCreated}
        preselectedCanton={canton}
      />
    </div>
  )
}

export default TherapistSelector