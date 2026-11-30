import { useEffect, useState } from 'react'
import { CheckCircle2, Star, ChevronRight, MapPin } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { MascotFace } from './Mascot'

export default function SuccessOverlay({ mission, nextMission, isFinal = false, score, totalScore, onDismiss }) {
  const { t } = useTranslation()
  const [visible, setVisible] = useState(false)

  useEffect(() => {
    // Slight delay so the challenge completion animation plays first
    const t = setTimeout(() => setVisible(true), 120)
    return () => clearTimeout(t)
  }, [])

  return (
    <div
      className="absolute inset-0 z-50 flex items-end justify-center transition-opacity duration-300"
      style={{
        background: visible ? 'rgba(0,0,0,0.75)' : 'rgba(0,0,0,0)',
        backdropFilter: visible ? 'blur(6px)' : 'none',
      }}
    >
      <div
        className="w-full max-w-[430px] rounded-t-3xl overflow-hidden transition-transform duration-400"
        style={{
          transform: visible ? 'translateY(0)' : 'translateY(100%)',
          background: 'linear-gradient(160deg, #041a3d 0%, #072b5c 50%, #0e7490 100%)',
          border: '1px solid rgba(255,255,255,0.1)',
          borderBottom: 'none',
          paddingBottom: 'max(1.5rem, env(safe-area-inset-bottom))',
        }}
      >
        {/* Drag handle */}
        <div className="pt-3 pb-1 flex justify-center">
          <div className="w-10 h-1 rounded-full" style={{ background: 'rgba(255,255,255,0.2)' }} />
        </div>

        <div className="px-6 pt-4 pb-6">
          {/* Animated checkmark */}
          <div className="flex justify-center mb-5">
            <div className="relative">
              {/* Glow ring */}
              <div
                className="absolute inset-0 rounded-full animate-ping"
                style={{ background: 'rgba(34, 197, 94, 0.2)', animationDuration: '1.5s' }}
              />
              <div
                className="relative w-20 h-20 rounded-full flex items-center justify-center shadow-xl"
                style={{
                  background: 'linear-gradient(135deg, #16a34a, #22c55e)',
                  boxShadow: '0 8px 32px rgba(34,197,94,0.4)',
                }}
              >
                <CheckCircle2 className="w-10 h-10 text-white animate-checkmark" />
              </div>
            </div>
          </div>

          {/* Title */}
          <div className="text-center mb-5">
            <div className="text-green-400 text-xs font-semibold tracking-[0.25em] uppercase mb-1">
              {t('success_complete')}
            </div>
            <h2 className="font-display text-white text-2xl font-bold">{mission.title}</h2>
          </div>

          {mission.sticker && (
            <div className="flex flex-col items-center mb-4 animate-scale-in" style={{ animationDelay: '0.3s' }}>
              <div className="w-24 h-24 rounded-3xl flex items-center justify-center text-6xl animate-bounce-soft"
                style={{ background: 'rgba(255,255,255,0.1)', border: '2px solid rgba(251,191,36,0.5)', boxShadow: '0 0 30px rgba(251,191,36,0.35)' }}>
                {mission.sticker}
              </div>
              <div className="mt-2 text-amber-300 text-sm font-black tracking-wide">{t('kid_sticker_new')}</div>
            </div>
          )}

          {mission.mascot && (
            <div className="flex items-center gap-3 mb-4 px-3 py-2.5 rounded-2xl" style={{ background: '#fff8ef' }}>
              <MascotFace size={44} />
              <p className="text-slate-800 text-sm font-semibold leading-snug">{t('kid_mascot_cheer', { name: mission.mascot })}</p>
            </div>
          )}

          {/* Score earned */}
          <div
            className="flex items-center justify-between px-5 py-4 rounded-2xl mb-4"
            style={{ background: 'rgba(251,191,36,0.1)', border: '1px solid rgba(251,191,36,0.2)' }}
          >
            <div className="flex items-center gap-2">
              <Star className="w-5 h-5 text-amber-400 fill-amber-400" />
              <span className="text-white font-semibold">{t('success_points_earned')}</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-amber-400 text-2xl font-black">+{score}</span>
            </div>
          </div>

          {/* Total score */}
          <div className="text-center text-white/40 text-sm mb-6">
            {t('success_total_score')}: <span className="text-white font-bold">{totalScore}</span> pts
          </div>

          {/* Bottom panel: tour finished, next-stop preview, or "pick your next stop" */}
          {isFinal ? (
            <div
              className="rounded-2xl p-4 mb-4 text-center"
              style={{ background: 'rgba(251,191,36,0.1)', border: '1px solid rgba(251,191,36,0.2)' }}
            >
              <div className="text-2xl mb-1">🎉</div>
              <div className="text-amber-400 font-semibold">{t('success_final')}</div>
              <div className="text-white/50 text-sm">{t('success_final_message')}</div>
            </div>
          ) : nextMission ? (
            <div
              className="rounded-2xl p-4 mb-4"
              style={{
                background: `linear-gradient(135deg, ${nextMission.gradient[0]}55, ${nextMission.gradient[1]}44)`,
                border: `1px solid ${nextMission.accentColor}33`,
              }}
            >
              <div className="text-white/50 text-xs tracking-wider uppercase mb-2">{t('success_up_next')}</div>
              <div className="flex items-center gap-3">
                <div
                  className="w-10 h-10 rounded-xl flex items-center justify-center text-xl flex-shrink-0"
                  style={{ background: 'rgba(255,255,255,0.12)' }}
                >
                  {nextMission.emoji}
                </div>
                <div className="flex-1">
                  <div className="text-white font-semibold text-sm">{nextMission.title}</div>
                  <div className="flex items-center gap-1 mt-0.5">
                    <MapPin className="w-3 h-3" style={{ color: nextMission.accentColor }} />
                    <span className="text-white/50 text-xs">{nextMission.location}</span>
                  </div>
                </div>
                <span className="text-white/30 text-xs">{nextMission.points} pts</span>
              </div>
            </div>
          ) : (
            <div
              className="rounded-2xl p-4 mb-4 text-center"
              style={{ background: 'rgba(56,189,248,0.1)', border: '1px solid rgba(56,189,248,0.2)' }}
            >
              <div className="text-2xl mb-1">🧭</div>
              <div className="text-sky-300 font-semibold">{t('success_pick_next')}</div>
              <div className="text-white/50 text-sm">{t('success_pick_next_message')}</div>
            </div>
          )}

          {/* Continue button */}
          <button
            onClick={onDismiss}
            className="w-full py-5 rounded-2xl font-bold text-white text-lg flex items-center justify-center gap-2 active:scale-95 transition-transform cta-pulse"
            style={{
              background: isFinal
                ? 'linear-gradient(135deg, #d97706, #f59e0b)'
                : nextMission
                  ? `linear-gradient(135deg, ${nextMission.gradient[0]}, ${nextMission.gradient[1]})`
                  : 'linear-gradient(135deg, #0284c7, #38bdf8)',
              boxShadow: '0 4px 20px rgba(0,0,0,0.3)',
            }}
          >
            {isFinal ? (
              <>{t('success_results')} 🏆</>
            ) : (
              <>{nextMission ? t('success_continue_next') : t('success_continue')} <ChevronRight className="w-6 h-6" /></>
            )}
          </button>
        </div>
      </div>
    </div>
  )
}
