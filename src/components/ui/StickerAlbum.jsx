import { useTranslation } from 'react-i18next'

// Sticker collection: one sticker per stop; collected ones are in colour.
export default function StickerAlbum({ missions, progress, accentColor = '#38bdf8', compact = false }) {
  const { t } = useTranslation()
  const withSticker = missions.filter(m => m.sticker)
  if (withSticker.length === 0) return null
  const got = withSticker.filter(m => progress?.missions?.[m.id]?.status === 'completed').length

  return (
    <div className="rounded-2xl px-4 py-3" style={{ background: 'rgba(255,255,255,0.04)', border: `1px solid ${accentColor}33` }}>
      <div className="flex items-center justify-between mb-2">
        <span className="text-white/80 text-sm font-bold">📒 {t('kid_album')}</span>
        <span className="text-xs font-bold" style={{ color: accentColor }}>{got} / {withSticker.length}</span>
      </div>
      <div className={`flex flex-wrap gap-1.5 ${compact ? '' : 'justify-center'}`}>
        {withSticker.map(m => {
          const has = progress?.missions?.[m.id]?.status === 'completed'
          return (
            <div key={m.id} title={m.title}
              className="w-10 h-10 rounded-xl flex items-center justify-center text-2xl"
              style={has
                ? { background: 'rgba(255,255,255,0.1)', boxShadow: `0 0 8px ${accentColor}55` }
                : { background: 'rgba(255,255,255,0.03)', border: '1px dashed rgba(255,255,255,0.15)', filter: 'grayscale(1)', opacity: 0.25 }}>
              {m.sticker}
            </div>
          )
        })}
      </div>
    </div>
  )
}
