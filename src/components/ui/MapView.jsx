import { useEffect, useRef } from 'react'
import { MapContainer, TileLayer, Marker, Circle, useMap } from 'react-leaflet'
import L from 'leaflet'
import 'leaflet-rotate' // patches L.Map with rotate/touchRotate options (no-op unless enabled)
import { Sun, Moon, LocateFixed } from 'lucide-react'
import ErrorBoundary from '../ErrorBoundary'
import { useMapTheme } from '../../hooks/useMapTheme'
import { useDeviceHeading } from '../../hooks/useDeviceHeading'

// OpenStreetMap standard tiles (no API key needed). CARTO basemaps started
// returning "API KEY REQUIRED" placeholder tiles, so we switched providers.
// Dark mode is produced by a CSS filter on the tile layer (see index.css).
const TILE_URL = 'https://tile.openstreetmap.org/{z}/{x}/{y}.png'
const TILE_ATTRIBUTION = '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'

// A valid lat/lng must be a finite number in range. Note: 0 is valid
// (equator / prime meridian), so never rely on truthiness for coordinates.
function isValidLatLng(lat, lng) {
  return (
    Number.isFinite(lat) && Number.isFinite(lng) &&
    lat >= -90 && lat <= 90 &&
    lng >= -180 && lng <= 180
  )
}

// Coerce a [lat, lng] pair from loose input; returns null if invalid.
function toLatLng(lat, lng) {
  const a = Number(lat)
  const b = Number(lng)
  return isValidLatLng(a, b) ? [a, b] : null
}

// Initial bearing (degrees, 0 = North, clockwise) from point A to point B.
// Used as a fallback "walk this way" direction when the device compass is
// unavailable (desktop, denied permission, or browsers that block the sensor).
function bearingBetween([lat1, lng1], [lat2, lng2]) {
  const φ1 = lat1 * Math.PI / 180, φ2 = lat2 * Math.PI / 180
  const Δλ = (lng2 - lng1) * Math.PI / 180
  const y = Math.sin(Δλ) * Math.cos(φ2)
  const x = Math.cos(φ1) * Math.sin(φ2) - Math.sin(φ1) * Math.cos(φ2) * Math.cos(Δλ)
  return (Math.atan2(y, x) * 180 / Math.PI + 360) % 360
}

function makeIcon(label, bgColor, size = 28) {
  const fs = size <= 24 ? 10 : 12
  return L.divIcon({
    html: `<div style="
      width:${size}px;height:${size}px;border-radius:50%;
      background:${bgColor};color:#fff;
      font-size:${fs}px;font-weight:700;
      display:flex;align-items:center;justify-content:center;
      border:2px solid rgba(255,255,255,0.5);
      box-shadow:0 2px 8px rgba(0,0,0,0.7);
      font-family:Inter,system-ui,sans-serif;
      user-select:none;pointer-events:none;
    ">${label}</div>`,
    className: '',
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
  })
}

// `heading` (degrees, 0 = North) draws an iPhone-style direction cone behind
// the dot. Pass null to show just the pulsing dot (no compass available).
function makeUserIcon(heading = null) {
  const cone = heading != null
    ? `<div class="gps-cone" style="transform: translate(-50%, -50%) rotate(${heading}deg)"></div>`
    : ''
  return L.divIcon({
    html: `<div class="gps-marker">${cone}<div class="gps-dot-outer"><div class="gps-dot-inner"></div></div></div>`,
    className: '',
    iconSize: [64, 64],
    iconAnchor: [32, 32],
  })
}

// Returns true while the map's container is still attached to the DOM and the
// internal panes exist. Leaflet methods that read pixel positions crash with
// "Cannot read properties of undefined (reading '_leaflet_pos')" once React has
// detached the container, so we gate every map call on this.
function mapIsAlive(map) {
  try {
    const c = map?.getContainer?.()
    return !!c && c.isConnected && !!map._mapPane
  } catch (_) {
    return false
  }
}

// Frames the map. Overview maps fit once on mount. Single-stop maps (`follow`) keep
// framing the stop and the player as the player walks, zooming in close (up to
// street level) so the 10 m arrival ring and the blue dot are clearly visible.
// A manual pan/zoom pauses the auto-framing for 15 s. Stops any animation on
// unmount to prevent Leaflet's _leaflet_pos crash when the container is removed.
function MapController({ fitPositions, follow = false }) {
  const map = useMap()
  const fitted = useRef(false)
  const lastBounds = useRef(null)
  const touchedAt = useRef(0)

  useEffect(() => {
    if (!follow || !mapIsAlive(map)) return
    const el = map.getContainer()
    const mark = () => { touchedAt.current = Date.now() }
    el.addEventListener('pointerdown', mark)
    el.addEventListener('wheel', mark, { passive: true })
    return () => { el.removeEventListener('pointerdown', mark); el.removeEventListener('wheel', mark) }
  }, [map, follow])

  const key = fitPositions.map(p => `${p[0].toFixed(5)},${p[1].toFixed(5)}`).join('|')

  useEffect(() => {
    if (!mapIsAlive(map)) return

    try {
      map.invalidateSize()
      if (!follow) {
        if (!fitted.current && fitPositions.length > 0) {
          fitted.current = true
          if (fitPositions.length === 1) map.setView(fitPositions[0], 15, { animate: false })
          else map.fitBounds(L.latLngBounds(fitPositions), { padding: [28, 28], maxZoom: 16, animate: false })
        }
      } else if (fitPositions.length > 0) {
        if (lastBounds.current && Date.now() - touchedAt.current < 15000) return
        const bounds = L.latLngBounds(fitPositions)
        // Ignore GPS jitter below ~5 m so the map doesn't twitch.
        if (lastBounds.current && lastBounds.current.equals(bounds, 0.00005)) return
        lastBounds.current = bounds
        if (fitPositions.length === 1) map.setView(fitPositions[0], 17, { animate: false })
        else map.fitBounds(bounds, { padding: [44, 44], maxZoom: 19, animate: false })
      }
    } catch (err) {
      console.warn('[MapView] map setup failed, using fallback view', err)
      try {
        if (mapIsAlive(map) && fitPositions.length > 0) map.setView(fitPositions[0], 14, { animate: false })
      } catch (_) {}
    }
  }, [map, key, follow]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => () => {
    try { if (mapIsAlive(map)) map.stop() } catch (_) {}
  }, [map])

  return null
}

// Small inline placeholder shown if the Leaflet subtree throws during render.
function MapFallback({ height }) {
  return (
    <div
      style={{
        height, width: '100%',
        display: 'flex', flexDirection: 'column',
        alignItems: 'center', justifyContent: 'center', gap: '6px',
        background: '#0b2447', color: 'rgba(226,232,240,0.7)',
        fontSize: '13px', fontFamily: 'Inter, system-ui, sans-serif',
        borderRadius: 'inherit',
      }}
    >
      <span style={{ fontSize: '22px' }}>🗺️</span>
      <span>Map unavailable</span>
    </div>
  )
}

/**
 * MapView — reusable Leaflet map.
 *
 * Props:
 *   missions        — array of mission objects (must have .coordinates {lat,lng})
 *   missionProgress — object keyed by mission.id → {status} (optional, for color-coding)
 *   height          — CSS height in px (default 180)
 *   interactive     — allow drag/zoom + pinch-rotate (default false)
 *   accentColor     — hex color for route line + unlocked markers
 *   singleMode      — show single emoji pin instead of numbered markers
 *   userPosition    — { lat, lng } | null — live GPS dot
 *   extraFitPoints  — [[lat,lng], ...] — extra points to include when framing the map
 *                     (e.g. the user position, so a single-stop leg map frames both)
 *   showThemeToggle — render the light/dark toggle button (defaults to `interactive`)
 */
export default function MapView({
  missions,
  missionProgress,
  height = 180,
  interactive = false,
  accentColor = '#38bdf8',
  singleMode = false,
  userPosition = null,
  extraFitPoints = null,
  showThemeToggle,
  geofenceStop = null,      // {lat,lng} — draw an arrival ring around this stop
  geofenceRadius = 50,      // metres
  geofenceActive = false,   // true → ring turns green ("you're here")
}) {
  const { theme, toggle } = useMapTheme()
  const { heading, requestHeading } = useDeviceHeading()
  const mapRef = useRef(null)

  function recenterOnUser() {
    requestHeading() // iOS needs a gesture to grant compass access
    const map = mapRef.current
    if (map && mapIsAlive(map) && userLatLng) {
      try { map.setView(userLatLng, Math.max(map.getZoom() ?? 16, 16), { animate: true }) } catch (_) {}
    }
  }

  // Defensively normalize every input — bad data is the most common crash source.
  const valid = Array.isArray(missions)
    ? missions.filter(m => m && isValidLatLng(Number(m.coordinates?.lat), Number(m.coordinates?.lng)))
    : []
  if (valid.length === 0) return null

  const positions = valid.map(m => [Number(m.coordinates.lat), Number(m.coordinates.lng)])

  const userLatLng = userPosition ? toLatLng(userPosition.lat, userPosition.lng) : null

  const geoLatLng = geofenceStop ? toLatLng(geofenceStop.lat, geofenceStop.lng) : null

  const safeExtra = Array.isArray(extraFitPoints)
    ? extraFitPoints.map(p => (Array.isArray(p) ? toLatLng(p[0], p[1]) : null)).filter(Boolean)
    : []

  // Frame the map around the stops plus any extra points (e.g. the user).
  const fitPositions = [...positions, ...safeExtra]

  // Direction cone: use the live device compass when we have it; otherwise point
  // toward the target stop (the geofence stop, or the only stop shown) so there's
  // always a "which way" indicator on the user dot.
  const targetLatLng = geoLatLng ?? (valid.length === 1 ? positions[0] : null)
  const effectiveHeading = heading != null
    ? heading
    : (userLatLng && targetLatLng ? Math.round(bearingBetween(userLatLng, targetLatLng)) : null)

  const enableToggle = showThemeToggle ?? interactive

  return (
    <div style={{ position: 'relative', height, width: '100%', overflow: 'hidden', borderRadius: 'inherit' }}>
      <ErrorBoundary label="MapView" fallback={<MapFallback height={height} />}>
        <MapContainer
          ref={mapRef}
          center={fitPositions[0]}
          zoom={14}
          style={{ height: '100%', width: '100%' }}
          zoomControl={interactive}
          dragging={interactive}
          scrollWheelZoom={false}
          touchZoom={interactive}
          doubleClickZoom={false}
          keyboard={false}
          attributionControl={true}
          zoomAnimation={false}
          markerZoomAnimation={false}
          rotate={interactive}
          touchRotate={interactive}
          rotateControl={false}
          bearing={0}
        >
          {/* key forces a clean layer swap when the theme flips */}
          <TileLayer
            key={theme}
            url={TILE_URL}
            attribution={TILE_ATTRIBUTION}
            maxZoom={19}
            className={theme === 'light' ? 'map-tiles-light' : 'map-tiles-dark'}
          />
          <MapController fitPositions={fitPositions} follow={singleMode} />

          {/* Arrival geofence ring — green once the player is inside */}
          {geoLatLng && (
            <Circle
              center={geoLatLng}
              radius={geofenceRadius}
              pathOptions={geofenceActive
                ? { color: '#22c55e', weight: 3, opacity: 0.95, fillColor: '#22c55e', fillOpacity: 0.25 }
                : { color: accentColor, weight: 2.5, opacity: 0.85, fillColor: accentColor, fillOpacity: 0.12, dashArray: '6 5' }}
            />
          )}

          {/* Stop markers */}
          {valid.map((mission, idx) => {
            const status = missionProgress
              ? (missionProgress[mission.id]?.status ?? 'locked')
              : 'unlocked'

            let bg
            if (singleMode) bg = accentColor
            else if (status === 'completed') bg = '#22c55e'
            else if (status === 'unlocked') bg = accentColor
            else bg = '#374151'

            const label = singleMode ? mission.emoji ?? '📍' : String(idx + 1)
            const size = singleMode ? 36 : 26

            return (
              <Marker
                key={mission.id}
                position={[Number(mission.coordinates.lat), Number(mission.coordinates.lng)]}
                icon={makeIcon(label, bg, size)}
              />
            )
          })}

          {/* Live GPS dot + heading cone (compass when available, else toward target) */}
          {userLatLng && <Marker position={userLatLng} icon={makeUserIcon(effectiveHeading)} zIndexOffset={1000} />}
        </MapContainer>

        {/* Recenter on my location */}
        {interactive && userLatLng && (
          <button
            onClick={recenterOnUser}
            aria-label="Center on my location"
            style={{
              position: 'absolute', right: '8px', bottom: '8px', zIndex: 500,
              width: '34px', height: '34px', borderRadius: '9px',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              border: 'none', cursor: 'pointer',
              background: theme === 'dark' ? 'rgba(255,255,255,0.92)' : 'rgba(15,23,42,0.85)',
              boxShadow: '0 2px 8px rgba(0,0,0,0.4)',
            }}
          >
            <LocateFixed className="w-4 h-4" style={{ color: theme === 'dark' ? '#0f172a' : '#f8fafc' }} />
          </button>
        )}

        {/* Light/dark toggle */}
        {enableToggle && (
          <button
            onClick={toggle}
            aria-label="Toggle map brightness"
            style={{
              position: 'absolute', left: '8px', bottom: '8px', zIndex: 500,
              width: '34px', height: '34px', borderRadius: '9px',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              border: 'none', cursor: 'pointer',
              background: theme === 'dark' ? 'rgba(255,255,255,0.92)' : 'rgba(15,23,42,0.85)',
              boxShadow: '0 2px 8px rgba(0,0,0,0.4)',
            }}
          >
            {theme === 'dark'
              ? <Sun className="w-4 h-4" style={{ color: '#0f172a' }} />
              : <Moon className="w-4 h-4" style={{ color: '#f8fafc' }} />}
          </button>
        )}
      </ErrorBoundary>
    </div>
  )
}
