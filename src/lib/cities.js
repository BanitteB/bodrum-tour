// Cities shown on the home screen. A tour belongs to a city via tours.city (default 'bodrum').
export const CITIES = [
  { id: 'bodrum', name: 'Bodrum', countryKey: 'city_country_tr', flag: '🇹🇷' },
  { id: 'biel', name: 'Biel/Bienne', countryKey: 'city_country_ch', flag: '🇨🇭' },
]

export const DEFAULT_CITY = 'bodrum'

export function cityName(id) {
  return CITIES.find(c => c.id === id)?.name ?? CITIES[0].name
}
