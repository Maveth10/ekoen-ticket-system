export const stripDiacritics = (str) =>
  String(str || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/ł/g, 'l')
    .replace(/Ł/g, 'L')

export const formatAccountName = (raw) => {
  if (!raw) return ''
  const trimmed = String(raw).trim()
  if (!trimmed || trimmed === '-') return ''

  const localPart = trimmed.includes('@') ? trimmed.split('@')[0] : trimmed

  // Zamiana imie.nazwisko lub imie_nazwisko -> Imie Nazwisko
  if (!localPart.includes(' ') && /[._]/.test(localPart)) {
    return localPart
      .split(/[._]+/)
      .filter(Boolean)
      .map(part => part.charAt(0).toUpperCase() + part.slice(1).toLowerCase())
      .join(' ')
  }

  // Pojedynczy człon pisany małymi literami (np. "pawel" -> "Pawel")
  if (!localPart.includes(' ') && localPart === localPart.toLowerCase()) {
    return localPart.charAt(0).toUpperCase() + localPart.slice(1)
  }

  return localPart
}

export const matchOrFormatTechName = (raw, techNamesList = []) => {
  const formatted = formatAccountName(raw)
  if (!formatted) return ''

  const list = Array.isArray(techNamesList) ? techNamesList : []
  const exactHit = list.find(t => String(t || '').trim().toLowerCase() === formatted.toLowerCase())
  if (exactHit) return String(exactHit).trim()

  const foldedTarget = stripDiacritics(formatted).toLowerCase()
  const foldedHit = list.find(t => stripDiacritics(String(t || '').trim()).toLowerCase() === foldedTarget)
  if (foldedHit) return String(foldedHit).trim()

  return formatted
}