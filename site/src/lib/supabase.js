import { createClient } from '@supabase/supabase-js'
export const supabase = createClient(import.meta.env.VITE_SUPABASE_URL, import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY)
export const pub = (path) => (path ? supabase.storage.from('gallery').getPublicUrl(path).data.publicUrl : null)
