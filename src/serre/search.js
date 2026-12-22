// Treat punctuation, spaces, accents and the common œ ligature like plain text.
export function plain(s) {
  return s.toLowerCase().replaceAll('œ', 'oe').normalize('NFD').replace(/[^a-z0-9]/g, '')
}
