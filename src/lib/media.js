// Prepares photos and videos in the browser before upload (saves storage and mobile data).
export async function resizeImage(file, max, quality) {
  const bmp = await createImageBitmap(file)
  const s = Math.min(1, max / Math.max(bmp.width, bmp.height)), w = Math.round(bmp.width * s), h = Math.round(bmp.height * s)
  const c = document.createElement('canvas'); c.width = w; c.height = h; c.getContext('2d').drawImage(bmp, 0, 0, w, h)
  const blob = await new Promise(r => c.toBlob(r, 'image/jpeg', quality))
  return { blob, w, h }
}
export async function videoPoster(file) {
  const url = URL.createObjectURL(file), v = document.createElement('video')
  v.muted = true; v.playsInline = true; v.preload = 'auto'; v.src = url
  await new Promise((ok, no) => { v.onloadeddata = ok; v.onerror = no })
  v.currentTime = Math.min(1, (v.duration || 2) / 2)
  await new Promise(ok => { v.onseeked = ok })
  const s = Math.min(1, 800 / Math.max(v.videoWidth, v.videoHeight)), w = Math.round(v.videoWidth * s), h = Math.round(v.videoHeight * s)
  const c = document.createElement('canvas'); c.width = w; c.height = h; c.getContext('2d').drawImage(v, 0, 0, w, h)
  const blob = await new Promise(r => c.toBlob(r, 'image/jpeg', .8)); URL.revokeObjectURL(url)
  return { blob, w: v.videoWidth, h: v.videoHeight }
}
