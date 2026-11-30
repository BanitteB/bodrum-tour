import { useState, useEffect, useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import { ChevronRight, PlayCircle, Check } from 'lucide-react'
import HowToPlay from '../ui/HowToPlay'
import LanguageSelector from '../ui/LanguageSelector'
import BrandLogo from '../ui/BrandLogo'
import { fetchAppConfig } from '../../lib/api'
import { unlockArrivalSound } from '../../lib/arrivalSound'
import { CITIES, DEFAULT_CITY } from '../../lib/cities'

const NAVY = '#14284a'
const ORANGE = '#e2703f'
const CREAM = '#f3ede4'

export default function WelcomeScreen({ onStart, tours = [], initialName = '', initialCity = DEFAULT_CITY }) {
  const { t, i18n } = useTranslation()
  const [teamName, setTeamName] = useState(initialName)
  const [touched, setTouched] = useState(false)
  const [appCfg, setAppCfg] = useState(null)
  const [showHowTo, setShowHowTo] = useState(false)

  const lang = (i18n.language || 'en').split('-')[0]

  useEffect(() => {
    fetchAppConfig('welcome').then(setAppCfg).catch(() => {})
  }, [])

  const cfg = appCfg?.[lang] || appCfg?.en || {}

  const counts = useMemo(() => {
    const c = {}
    tours.forEach(tour => { const k = tour.city || DEFAULT_CITY; c[k] = (c[k] || 0) + 1 })
    return c
  }, [tours])

  const firstAvailable = CITIES.find(c => counts[c.id])?.id ?? DEFAULT_CITY
  const [city, setCity] = useState(counts[initialCity] ? initialCity : firstAvailable)
  // Tours load async: if the remembered city has no tours, fall back once they arrive.
  useEffect(() => {
    if (tours.length && !counts[city]) setCity(firstAvailable)
  }, [tours.length]) // eslint-disable-line react-hooks/exhaustive-deps

  const isValid = teamName.trim().length >= 1

  const handleSubmit = (e) => {
    e.preventDefault()
    setTouched(true)
    unlockArrivalSound() // iOS: audio must be unlocked inside a user tap
    if (isValid) onStart(teamName.trim(), city)
  }

  return (
    <div className="relative min-h-screen flex flex-col overflow-hidden" style={{ background: CREAM }}>
      {/* Navy hero with the badge */}
      <div className="relative pt-safe pb-10 rounded-b-[2rem] shadow-lg" style={{ background: NAVY }}>
        <div className="px-4 pt-4 flex justify-end animate-fade-in">
          <LanguageSelector />
        </div>
        <div className="flex flex-col items-center px-6 mt-4">
          <div className="animate-scale-in">
            <BrandLogo size={190} />
          </div>
          <p className="mt-6 text-center text-white text-xl font-bold leading-snug max-w-[300px] animate-slide-up"
            style={{ animationDelay: '0.15s' }}>
            {cfg.slogan || t('home_slogan')}
          </p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="relative flex-1 flex flex-col px-5 pt-7 pb-6">
        {/* City picker */}
        <div className="animate-slide-up" style={{ animationDelay: '0.25s' }}>
          <div className="text-xs font-bold tracking-[0.2em] uppercase mb-3 ml-1" style={{ color: NAVY, opacity: 0.6 }}>
            {t('home_choose_city')}
          </div>
          <div className="grid grid-cols-2 gap-3">
            {CITIES.map(c => {
              const n = counts[c.id] || 0
              const available = n > 0
              const active = city === c.id
              return (
                <button key={c.id} type="button" disabled={!available}
                  onClick={() => setCity(c.id)}
                  className="relative text-left rounded-2xl p-4 bg-white transition-all active:scale-95 disabled:active:scale-100"
                  style={{
                    border: `2px solid ${active ? ORANGE : 'transparent'}`,
                    boxShadow: active ? `0 6px 20px ${ORANGE}33` : '0 2px 8px rgba(20,40,74,0.08)',
                    opacity: available ? 1 : 0.55,
                  }}>
                  {active && (
                    <span className="absolute top-3 right-3 w-5 h-5 rounded-full flex items-center justify-center"
                      style={{ background: ORANGE }}>
                      <Check className="w-3.5 h-3.5 text-white" strokeWidth={3} />
                    </span>
                  )}
                  <div className="text-2xl mb-2">{c.flag}</div>
                  <div className="font-bold text-lg leading-tight" style={{ color: NAVY }}>{c.name}</div>
                  <div className="text-xs mt-0.5" style={{ color: NAVY, opacity: 0.55 }}>{t(c.countryKey)}</div>
                  <div className="text-xs font-semibold mt-2" style={{ color: available ? '#3a6fb5' : NAVY }}>
                    {available ? t('home_tours_count', { count: n }) : t('home_coming_soon')}
                  </div>
                </button>
              )
            })}
          </div>
        </div>

        {/* Team name + start */}
        <div className="mt-7 animate-slide-up" style={{ animationDelay: '0.35s' }}>
          <label className="block text-xs font-bold tracking-[0.2em] uppercase mb-2 ml-1" style={{ color: NAVY, opacity: 0.6 }}>
            {t('welcome_form_label')}
          </label>
          <input
            type="text"
            value={teamName}
            onChange={e => setTeamName(e.target.value)}
            onBlur={() => setTouched(true)}
            placeholder={t('welcome_form_placeholder')}
            maxLength={30}
            autoComplete="off"
            className="w-full px-4 py-3.5 rounded-xl bg-white text-base border-2 border-transparent focus:outline-none transition-all"
            style={{ color: NAVY, boxShadow: '0 2px 8px rgba(20,40,74,0.08)' }}
            onFocus={e => { e.target.style.borderColor = '#3a6fb5' }}
            onBlurCapture={e => { e.target.style.borderColor = 'transparent' }}
          />
          {touched && !isValid && (
            <p className="text-red-600 text-xs mt-1.5 ml-1">{t('welcome_form_error')}</p>
          )}

          <button type="submit"
            className="w-full mt-4 py-4 rounded-xl font-bold text-white text-base tracking-wide flex items-center justify-center gap-2 active:scale-95 transition-transform"
            style={{ background: ORANGE, boxShadow: `0 6px 20px ${ORANGE}55` }}>
            {t('welcome_form_submit')}
            <ChevronRight className="w-5 h-5" />
          </button>

          <button type="button" onClick={() => setShowHowTo(true)}
            className="w-full mt-3 py-3 rounded-xl font-semibold text-sm flex items-center justify-center gap-2 active:scale-95 transition-transform"
            style={{ color: NAVY, background: 'rgba(20,40,74,0.06)', border: '1px solid rgba(20,40,74,0.15)' }}>
            <PlayCircle className="w-5 h-5" />
            {t('howto_button')}
          </button>
        </div>

      </form>
      <HowToPlay open={showHowTo} onClose={() => setShowHowTo(false)} />
    </div>
  )
}
