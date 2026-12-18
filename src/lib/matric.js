// Matric numbers look like CLS/25/MBB/00000 (MBBS) or CLS/25/DEN/00000 (Dentistry).
export const MATRIC_RE = /^CLS\/\d{2}\/(MBB|DEN)\/\d{5}$/
export const normalizeMatric = (s = '') => s.toUpperCase().replace(/\s+/g, '')
export const programmeOf = (m) => (m.split('/')[2] === 'DEN' ? 'Dentistry (BDS)' : 'Medicine (MBBS)')
// Supabase Auth needs an email-shaped login. It is never shown and never emailed.
export const matricToLogin = (m) => `${normalizeMatric(m).toLowerCase().replaceAll('/', '-')}@matric.elitus.app`
