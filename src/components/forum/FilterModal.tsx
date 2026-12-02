import React, { useState, useEffect } from 'react'
import { TherapistsService } from '../../services/therapists.service'
import { DesignationsService } from '../../services/designations.service'
import { useCategories } from '../../hooks/usePosts'
import { getDesignationLabel, therapistDesignationLabel } from '../../utils/designationHelpers'
import { getCategoryName } from '../../utils/categoryHelpers'
import { useActiveLanguage } from '../../hooks/useActiveLanguage'
import { useTranslation } from 'react-i18next'
import { DayPicker, type DateRange } from 'react-day-picker'
import { format, parseISO } from 'date-fns'
import { dateFnsLocale } from '../../utils/dateFormat'
import type { Designation, Therapist } from '../../types/database.types'

// Filter pill colours (mobile filter panel).
const PILL = 'bg-[#4870c0] hover:bg-[#3d62ad] text-white'

// Small ♂ / ♀ glyphs for the gender segments.
const MaleIcon = () => (
  <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <circle cx="10" cy="14" r="6" />
    <path d="M14.5 9.5L20 4M15 4h5v5" />
  </svg>
)
const FemaleIcon = () => (
  <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <circle cx="12" cy="9" r="6" />
    <path d="M12 15v7M9 19h6" />
  </svg>
)

interface PostFilters {
  category?: number
  cantons?: string[]
  therapist?: string
  designations?: number[]
  gender?: 'm' | 'f' | 'both'
  dateFrom?: string
  dateTo?: string
}

interface FilterModalProps {
  isOpen: boolean
  onClose: () => void
  filters: PostFilters
  onFiltersChange: (filters: PostFilters) => void
  defaultCantonActive?: boolean
  defaultCantonLabel?: string
  onShowAllCantons?: () => void
}

interface FilterState {
  category?: number
  cantons?: string[]
  therapist?: string
  designations?: number[]
  gender?: 'm' | 'f' | 'both'
  dateFrom?: string
  dateTo?: string
}

const CANTONS = [
  { name: 'Aargau', code: 'AG' },
  { name: 'Appenzell Ausserrhoden', code: 'AR' },
  { name: 'Appenzell Innerrhoden', code: 'AI' },
  { name: 'Basel-Landschaft', code: 'BL' },
  { name: 'Basel-Stadt', code: 'BS' },
  { name: 'Bern', code: 'BE' },
  { name: 'Freiburg', code: 'FR' },
  { name: 'Genf', code: 'GE' },
  { name: 'Glarus', code: 'GL' },
  { name: 'Graubünden', code: 'GR' },
  { name: 'Jura', code: 'JU' },
  { name: 'Luzern', code: 'LU' },
  { name: 'Neuenburg', code: 'NE' },
  { name: 'Nidwalden', code: 'NW' },
  { name: 'Obwalden', code: 'OW' },
  { name: 'Schaffhausen', code: 'SH' },
  { name: 'Schwyz', code: 'SZ' },
  { name: 'Solothurn', code: 'SO' },
  { name: 'St. Gallen', code: 'SG' },
  { name: 'Tessin', code: 'TI' },
  { name: 'Thurgau', code: 'TG' },
  { name: 'Uri', code: 'UR' },
  { name: 'Waadt', code: 'VD' },
  { name: 'Wallis', code: 'VS' },
  { name: 'Zug', code: 'ZG' },
  { name: 'Zürich', code: 'ZH' }
]

const FilterModal: React.FC<FilterModalProps> = ({ isOpen, onClose, filters, onFiltersChange, defaultCantonActive, defaultCantonLabel, onShowAllCantons }) => {
  const lang = useActiveLanguage()
  const { t } = useTranslation('forum')
  const { data: categories = [] } = useCategories()
  const [designations, setDesignations] = useState<Designation[]>([])
  const [therapistSearch, setTherapistSearch] = useState('')
  const [therapistSuggestions, setTherapistSuggestions] = useState<Therapist[]>([])
  const [showTherapistDropdown, setShowTherapistDropdown] = useState(false)
  const [selectedTherapist, setSelectedTherapist] = useState<Therapist | null>(null)
  const [isTherapistExpanded, setIsTherapistExpanded] = useState(false)
  const [showDatePicker, setShowDatePicker] = useState(false)

  // One range picker for start + end (same as the desktop sidebar).
  const dateRange: DateRange | undefined = filters.dateFrom || filters.dateTo
    ? {
        from: filters.dateFrom ? parseISO(filters.dateFrom) : undefined,
        to: filters.dateTo ? parseISO(filters.dateTo) : undefined,
      }
    : undefined
  const handleDateRangeSelect = (range: DateRange | undefined) => {
    onFiltersChange({
      ...filters,
      dateFrom: range?.from ? format(range.from, 'yyyy-MM-dd') : undefined,
      dateTo: range?.to ? format(range.to, 'yyyy-MM-dd') : undefined,
    })
  }
  const dateLabel = filters.dateFrom && filters.dateTo
    ? `${format(parseISO(filters.dateFrom), 'dd.MM.yy')} – ${format(parseISO(filters.dateTo), 'dd.MM.yy')}`
    : filters.dateFrom
      ? t('dateFrom', { date: format(parseISO(filters.dateFrom), 'dd.MM.yy') })
      : t('date')
  // 'both' (desktop: both gender tabs on) reads as "alle" here.
  const genderValue = filters.gender === 'm' || filters.gender === 'f' ? filters.gender : undefined

  // Check if any filters are active
  const hasActiveFilters = Boolean(
    filters.category ||
    (filters.cantons && filters.cantons.length > 0) ||
    filters.therapist ||
    (filters.designations && filters.designations.length > 0) || filters.gender ||
    filters.dateFrom ||
    filters.dateTo
  )

  const therapistsService = new TherapistsService()

  // Load designations on mount
  useEffect(() => {
    loadDesignations()
  }, [])

  // Initialize therapist search if there's a selected therapist
  useEffect(() => {
    if (isOpen) {
      if (filters.therapist) {
        // Find the therapist by ID and set the search text
        loadTherapistById(filters.therapist)
      } else {
        setTherapistSearch('')
        setSelectedTherapist(null)
      }
    }
  }, [isOpen, filters.therapist])

  const loadTherapistById = async (therapistId: string) => {
    try {
      const therapists = await therapistsService.getTherapists()
      const therapist = therapists.find(t => t.id.toString() === therapistId)
      if (therapist) {
        setSelectedTherapist(therapist)
        setTherapistSearch(therapistsService.formatTherapistDisplay(therapist))
      }
    } catch (error) {
      console.error('Error loading therapist:', error)
    }
  }

  const loadDesignations = async () => {
    try {
      const designationsService = new DesignationsService()
      const designations = await designationsService.getActiveDesignations()
      setDesignations(designations)
    } catch (error) {
      console.error('Error loading designations:', error)
    }
  }

  const searchTherapists = async (searchTerm: string) => {
    if (!searchTerm.trim()) {
      setTherapistSuggestions([])
      return
    }
    
    try {
      const therapists = await therapistsService.searchTherapists(searchTerm)
      setTherapistSuggestions(therapists.slice(0, 10)) // Limit to 10 suggestions
    } catch (error) {
      console.error('Error searching therapists:', error)
      setTherapistSuggestions([])
    }
  }

  const handleTherapistSearchChange = (value: string) => {
    setTherapistSearch(value)
    setShowTherapistDropdown(true)
    
    // Clear selection if search is cleared
    if (!value) {
      setSelectedTherapist(null)
      setTherapistSuggestions([])
      handleFilterChange('therapist', undefined)
    } else {
      // Search immediately for better UX
      searchTherapists(value)
    }
  }

  const handleTherapistSelect = (therapist: Therapist) => {
    setSelectedTherapist(therapist)
    setTherapistSearch(therapistsService.formatTherapistDisplay(therapist))
    setShowTherapistDropdown(false)
    // Keep expanded - will shrink only when user clicks outside
    handleFilterChange('therapist', therapist.id.toString())
  }

  const handleFilterChange = (key: keyof FilterState, value: string | number | undefined) => {
    const newFilters = {
      ...filters,
      [key]: value
    }
    onFiltersChange(newFilters) // Apply immediately to parent
  }

  const handleClearFilters = () => {
    setTherapistSearch('')
    setSelectedTherapist(null)
    setShowTherapistDropdown(false)
    setIsTherapistExpanded(false)
    setShowDatePicker(false)

    onFiltersChange({}) // Clear filters immediately
    // Don't close modal - let user see results update
  }


  if (!isOpen) return null

  return (
    // relative + z-10: the panel is pulled up over the mobile life-curve image
    // (margin-top -61px, right under the toolbar) and must paint above it.
    <div className="relative z-10 bg-[#e4edff] rounded-lg mb-4 mx-4 md:mx-0" style={{ borderRadius: '20px', marginTop: '-61px' }}>
        {/* Header */}
        <div className="flex items-center justify-between p-6">
          <div className="flex items-center gap-3">
            <h2 className="text-xl font-semibold text-black">{t('filter')}</h2>
            {hasActiveFilters && (
              <button
                onClick={handleClearFilters}
                className="text-sm text-[#4785ff] hover:opacity-80 underline transition-opacity"
              >
                {t('filterModal.reset')}
              </button>
            )}
          </div>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-white transition-colors"
          >
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Filter Content */}
        <div className="p-6">
          {/* Filter Buttons Grid */}
          <div className={`grid grid-cols-2 gap-4 mb-6 max-w-md mx-auto ${isTherapistExpanded ? 'relative' : ''}`}>
            {/* Kategorien */}
            <div className="relative">
              <select
                value={filters.category || ''}
                onChange={(e) => handleFilterChange('category', e.target.value ? parseInt(e.target.value) : undefined)}
                className={`w-full appearance-none ${PILL} px-3 py-2 rounded-lg font-medium text-center focus:outline-none cursor-pointer text-sm`}
              >
                <option value="">{t('allCategories')}</option>
                {categories.map(category => (
                  <option key={category.id} value={category.id}>
                    {getCategoryName(category, lang)}
                  </option>
                ))}
              </select>
            </div>

            {/* Kantone */}
            <div className="relative">
              {defaultCantonActive ? (
                <div className="w-full px-3 py-2 rounded-lg text-sm text-left bg-[#fff3f3]">
                  <p className="text-gray-600">{t('filterModal.onlyCanton', { canton: defaultCantonLabel })}</p>
                  <button
                    type="button"
                    onClick={onShowAllCantons}
                    className="underline text-[var(--primary)] hover:opacity-80 mt-0.5"
                    style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 0 }}
                  >
                    {t('showAllPosts')}
                  </button>
                </div>
              ) : (
                <select
                  value={filters.cantons?.[0] || ''}
                  onChange={(e) => {
                    const val = e.target.value
                    const newFilters = { ...filters, cantons: val ? [val] : undefined }
                    onFiltersChange(newFilters)
                  }}
                  className={`w-full appearance-none ${PILL} px-3 py-2 rounded-lg font-medium text-center focus:outline-none cursor-pointer text-sm`}
                >
                  <option value="">{t('filterModal.allCantons')}</option>
                  {CANTONS.map(canton => (
                    <option key={canton.code} value={canton.code}>
                      {t(`common:cantons.${canton.code}`)}
                    </option>
                  ))}
                </select>
              )}
            </div>

            {/* Therapeuten */}
            <div className={`relative ${isTherapistExpanded ? 'absolute inset-0 z-40 col-span-2' : ''}`}>
              <input
                type="text"
                placeholder={selectedTherapist ? therapistsService.formatTherapistDisplay(selectedTherapist) : t('filterModal.therapists')}
                value={therapistSearch}
                onChange={(e) => handleTherapistSearchChange(e.target.value)}
                onFocus={() => {
                  setIsTherapistExpanded(true)
                  setShowTherapistDropdown(true)
                  if (therapistSearch && !selectedTherapist) {
                    searchTherapists(therapistSearch)
                  }
                }}
                onBlur={() => {
                  setTimeout(() => {
                    setShowTherapistDropdown(false)
                    // Always shrink when clicking outside, regardless of content
                    setIsTherapistExpanded(false)
                  }, 200)
                }}
                className={`w-full ${PILL} px-3 py-2 rounded-lg font-medium text-center placeholder-white placeholder-opacity-90 focus:outline-none focus:text-left focus:placeholder-transparent text-sm transition-all duration-300 ${isTherapistExpanded ? 'shadow-lg' : ''}`}
              />
              {/* Clear button overlay */}
              {(selectedTherapist || therapistSearch) && (
                <div
                  className="absolute right-0 top-0 bottom-0 rounded-r-lg flex items-center justify-end"
                  style={{
                    width: '100%',
                    background: 'linear-gradient(to right, rgba(72, 112, 192, 0) 0%, rgba(72, 112, 192, 0) 40%, #4870c0 100%)',
                    paddingRight: '15px'
                  }}
                >
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedTherapist(null)
                      setTherapistSearch('')
                      setShowTherapistDropdown(false)
                      setIsTherapistExpanded(false)
                      handleFilterChange('therapist', undefined)
                    }}
                    className="hover:opacity-80 rounded-full p-1 transition-opacity duration-200"
                  >
                    <svg className="w-3 h-3 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                    </svg>
                  </button>
                </div>
              )}
              
              {/* Search icon - only show when no content */}
              {!(selectedTherapist || therapistSearch) && (
                <div className="absolute right-2 top-1/2 transform -translate-y-1/2 pointer-events-none">
                  <svg className="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                  </svg>
                </div>
              )}
              
              {/* Therapist Suggestions Dropdown */}
              {showTherapistDropdown && therapistSuggestions.length > 0 && (
                <div className="absolute z-40 w-full mt-1 bg-white border border-gray-300 rounded-lg shadow-lg max-h-60 overflow-y-auto text-left">
                  {therapistSuggestions.map((therapist) => {
                    // Institution-only entries use the institution as their name
                    const personName = therapistsService.formatTherapistName(therapist)
                    return (
                    <div
                      key={therapist.id}
                      onMouseDown={(e) => e.preventDefault()} // Prevent blur on click
                      onClick={() => handleTherapistSelect(therapist)}
                      className="px-3 py-2 cursor-pointer hover:bg-gray-50 border-b border-gray-100 last:border-b-0"
                    >
                      <div className="font-medium text-gray-900 text-sm">
                        {personName || therapist.institution}
                      </div>
                      <div className="text-xs text-gray-600">
                        {therapistDesignationLabel(therapist, lang)}
                        {personName && therapist.institution && ` • ${therapist.institution}`}
                      </div>
                    </div>
                    )
                  })}
                </div>
              )}
            </div>

            {/* Berufsbezeichnung */}
            <div className="relative">
              <select
                value={filters.designations?.[0] || ''}
                onChange={(e) => {
                  const val = e.target.value
                  onFiltersChange({ ...filters, designations: val ? [parseInt(val)] : undefined })
                }}
                className={`w-full appearance-none ${PILL} px-3 py-2 rounded-lg font-medium text-center focus:outline-none cursor-pointer text-sm`}
              >
                <option value="">{t('allDesignations')}</option>
                {designations.map(designation => (
                  <option key={designation.id} value={designation.id}>
                    {getDesignationLabel(designation, lang)}
                  </option>
                ))}
              </select>
            </div>

            {/* Geschlecht: ♂ m / ♀ f / alle */}
            <div className="flex rounded-lg overflow-hidden text-sm font-medium bg-[#4870c0] text-white" role="group" aria-label={t('filterModal.allGenders')}>
              {([
                { value: 'm' as const, label: t('filterModal.maleShort'), aria: t('men'), Icon: MaleIcon },
                { value: 'f' as const, label: t('filterModal.femaleShort'), aria: t('women'), Icon: FemaleIcon },
                { value: undefined, label: t('filterModal.allShort'), aria: t('filterModal.allGenders'), Icon: null },
              ]).map(g => {
                const active = genderValue === g.value
                return (
                  <button
                    key={g.label}
                    type="button"
                    aria-pressed={active}
                    aria-label={g.aria}
                    onClick={() => onFiltersChange({ ...filters, gender: g.value })}
                    className={`flex-1 inline-flex items-center justify-center gap-1 py-2 transition-colors ${
                      active ? 'bg-white text-[#4870c0]' : 'hover:bg-[#3d62ad]'
                    } ${g.value !== undefined ? 'border-r border-white/30' : ''}`}
                  >
                    {g.Icon && <g.Icon />}
                    {g.label}
                  </button>
                )
              })}
            </div>

            {/* Zeitraum: one button for start + end */}
            <button
              type="button"
              aria-expanded={showDatePicker}
              onClick={() => setShowDatePicker(v => !v)}
              className={`w-full ${PILL} inline-flex items-center justify-center gap-2 px-2 py-2 rounded-lg font-medium text-sm whitespace-nowrap overflow-hidden focus:outline-none`}
            >
              {/* Icon only while no range is set, so "dd.MM.yy – dd.MM.yy" fits */}
              {!(filters.dateFrom || filters.dateTo) && <svg className="w-4 h-4 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2} aria-hidden="true">
                <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
                <line x1="16" y1="2" x2="16" y2="6" />
                <line x1="8" y1="2" x2="8" y2="6" />
                <line x1="3" y1="10" x2="21" y2="10" />
              </svg>}
              {dateLabel}
            </button>

            {showDatePicker && (
              <div className="filter-modal-daypicker col-span-2 bg-white rounded-xl p-2 flex flex-col items-center">
                <DayPicker
                  mode="range"
                  selected={dateRange}
                  onSelect={handleDateRangeSelect}
                  defaultMonth={dateRange?.from}
                  locale={dateFnsLocale(lang)}
                  numberOfMonths={1}
                />
                {/* The range applies live; "Anwenden" confirms and closes. */}
                <div className="flex items-center justify-center gap-4 mt-2 mb-1">
                  {(filters.dateFrom || filters.dateTo) && (
                    <button
                      type="button"
                      onClick={() => { handleDateRangeSelect(undefined); setShowDatePicker(false) }}
                      className="text-sm text-[#4870c0] underline hover:opacity-80"
                    >
                      {t('reset')}
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setShowDatePicker(false)}
                    className="bg-[#ffe799] hover:bg-[#fcdf80] text-[#575757] text-sm font-medium px-3 py-1 rounded-lg"
                  >
                    {t('filterModal.apply')}
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
    </div>
  )
}

export default FilterModal