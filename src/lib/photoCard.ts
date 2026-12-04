import { C, DISPLAY, SANS } from './cardStyle'

// Imagen «antes y después» para compartir. Solo se crea cuando la persona la pide y confirma: las fotos
// no salen del móvil de ninguna otra forma (aparte de exportarlas en .zip). Sin peso ni nombre.

const W = 1080
const H = 1350

export async function beforeAfterImage(before: Blob, after: Blob, labels: { title: string; before: string; after: string }): Promise<File> {
  const canvas = document.createElement('canvas')
  canvas.width = W
  canvas.height = H
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('canvas')
  ctx.fillStyle = C.bg
  ctx.fillRect(0, 0, W, H)
  ctx.fillStyle = C.accent
  ctx.fillRect(W - 150, 0, 64, 110)
  ctx.fillStyle = C.text
  ctx.font = `800 30px ${DISPLAY}`
  ctx.fillText('SERIX', 60, 90)
  ctx.font = `800 60px ${DISPLAY}`
  ctx.fillText(labels.title, 60, 180, W - 120)

  const top = 230
  const width = (W - 60) / 2
  const height = 1000
  for (const [i, blob] of [before, after].entries()) {
    const image = await createImageBitmap(blob)
    // Recorte centrado para llenar el hueco sin deformar.
    const scale = Math.max(width / image.width, height / image.height)
    const sw = width / scale
    const sh = height / scale
    const x = 20 + i * (width + 20)
    ctx.drawImage(image, (image.width - sw) / 2, (image.height - sh) / 2, sw, sh, x, top, width, height)
    image.close()
    ctx.fillStyle = C.text2
    ctx.font = `600 32px ${SANS}`
    ctx.fillText(i ? labels.after : labels.before, x + 12, top + height + 56, width - 24)
  }
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.9))
  if (!blob) throw new Error('canvas')
  return new File([blob], 'serix-antes-y-despues.jpg', { type: 'image/jpeg' })
}
