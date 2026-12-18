import { supabase } from './supabase'
// Storage upload with a real progress callback (supabase-js has none).
export async function uploadWithProgress(bucket, path, file, onProgress) {
  const { data: { session } } = await supabase.auth.getSession()
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest()
    xhr.open('POST', `${import.meta.env.VITE_SUPABASE_URL}/storage/v1/object/${bucket}/${path}`)
    xhr.setRequestHeader('Authorization', `Bearer ${session.access_token}`)
    xhr.setRequestHeader('apikey', import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY)
    xhr.setRequestHeader('Content-Type', file.type)
    xhr.upload.onprogress = (e) => e.lengthComputable && onProgress(Math.round((e.loaded / e.total) * 100))
    xhr.onload = () => xhr.status < 300 ? resolve() : reject(new Error(safeMsg(xhr.responseText)))
    xhr.onerror = () => reject(new Error('Network error. Check your connection.'))
    xhr.send(file)
  })
}
const safeMsg = (t) => { try { return JSON.parse(t).message || 'Upload failed' } catch { return 'Upload failed' } }
export const safeName = (n) => n.toLowerCase().replace(/[^a-z0-9.]+/g, '-').slice(-80)
export const fmtSize = (b) => b > 1048576 ? `${(b / 1048576).toFixed(1)} MB` : `${Math.ceil(b / 1024)} KB`
