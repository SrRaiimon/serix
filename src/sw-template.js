// Service worker generado en el build (ver vite.config.ts).
const VERSION = '__VERSION__'
// Prefijo propio: la primera versión (srraiimon.github.io/gymapp/) comparte dominio y usaba «gym-app-».
const APP_CACHE = `serix-${VERSION}`
// Lector de etiquetas (ocr/, ~6 MB): caché propia que sobrevive a las versiones de la app, para no
// volver a descargarlo en cada publicación. Cambia de nombre solo si cambia el motor.
const OCR_CACHE = 'serix-ocr-v1'
// Productos de supermercado (aesan.json, ~2 MB): igual, aparte. Si cambia el archivo, cambia el número
// aquí y en loadAesan (src/lib/nutrition.ts).
const AESAN_CACHE = 'serix-aesan-v3'
const KEEP = [OCR_CACHE, AESAN_CACHE]
const OWN_OR_LEGACY = (key) => (key.startsWith('serix-') && !KEEP.includes(key)) || key.startsWith('gym-app-') || key === 'gym-img-v1'
const PRECACHE = __PRECACHE__
// Lo que se guarda al usarlo por primera vez, o todo de una vez desde Perfil (src/lib/offline.ts).
const OPTIONAL = __OPTIONAL__
// ignoreVary: algunos servidores responden con "Vary: Origin" y los <script type="module"> se piden
// con cabecera Origin, así que sin esto no coinciden con lo precargado y fallan sin conexión.
const MATCH = { ignoreSearch: true, ignoreVary: true }

const ICON_TIMEOUT = 3000
/** La promesa, o un fallo si tarda más de `ms`. */
const withTimeout = (promise, ms) => new Promise((resolve, reject) => {
  const id = setTimeout(() => reject(new Error('timeout')), ms)
  promise.then((v) => { clearTimeout(id); resolve(v) }, (e) => { clearTimeout(id); reject(e) })
})

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(APP_CACHE).then((cache) => cache.addAll(PRECACHE)))
  self.skipWaiting()
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    // Borra solo sus versiones anteriores y las de la primera versión (fotos incluidas); nunca
    // cachés ajenas del mismo dominio.
    // Se conservan también las dos versiones anteriores (con dos despliegues seguidos, un entreno largo perdía sus pantallas): una pestaña abierta con ella (p. ej. a mitad de
    // entreno, que no se recarga) aún puede cargar sus pantallas sin conexión hasta reabrirse.
    caches.keys()
      .then((keys) => {
        const previous = keys.filter((k) => /^serix-[0-9a-z]+$/.test(k) && k !== APP_CACHE && !KEEP.includes(k))
          .sort((a, b) => parseInt(b.slice(6), 36) - parseInt(a.slice(6), 36)).slice(0, 2)
        return Promise.all(keys.filter((k) => k !== APP_CACHE && !previous.includes(k) && OWN_OR_LEGACY(k)).map((k) => caches.delete(k)))
      })
      .then(() => self.clients.claim()),
  )
})

self.addEventListener('fetch', (event) => {
  const { request } = event
  if (request.method !== 'GET') return
  const url = new URL(request.url)

  if (url.origin !== self.location.origin) return
  // Los iconos, primero de la red (el sistema los pide al añadir la app a la pantalla de inicio y deben ser
  // los de verdad) y, sin conexión, de lo guardado: el logo de la bienvenida y el de los avisos no se rompen.
  // Con cobertura mala la red no falla, se queda colgada: a los 3 s, lo guardado (o seguir esperando a la red).
  if (url.pathname.includes('/icons/')) {
    const net = fetch(request).then(async (res) => {
      // Los iconos grandes ya no se precargan: conservar la primera descarga para instalarlos sin conexión.
      if (res.ok) await (await caches.open(APP_CACHE)).put(request, res.clone())
      return res
    })
    event.respondWith(
      withTimeout(net, ICON_TIMEOUT)
        .catch(() => caches.match(request, MATCH).then((hit) => hit || net))
        .then((res) => res || Response.error(), () => Response.error()),
    )
    return
  }

  // Navegación: la copia guardada al instante (en el gimnasio la cobertura suele ser mala). Las
  // versiones nuevas llegan con un sw.js nuevo, que vuelve a precargar index.html.
  // Siempre de la caché de ESTA versión: caches.match() sin abrir una busca en todas, empezando por la más
  // antigua, y como se conserva la anterior devolvía su index.html (la app abría siempre una versión atrás).
  // Solo la app (todas sus pantallas van por #/…, así que la dirección es siempre la raíz). Cualquier otra
  // página del sitio (p. ej. /prueba-icono/) se pide a la red tal cual.
  const scope = new URL(self.registration.scope).pathname
  if (request.mode === 'navigate' && ![scope, scope.replace(/\/$/, ''), `${scope}index.html`].includes(url.pathname)) return
  if (request.mode === 'navigate') {
    event.respondWith(
      caches.open(APP_CACHE).then((cache) => cache.match('index.html', MATCH)).then((hit) => hit || fetch(request)),
    )
    return
  }

  // Lector de etiquetas, productos de supermercado y lector de códigos de barras (.wasm): se guardan al
  // descargarlos la primera vez y después funcionan sin conexión. El .wasm cambia de nombre con cada
  // versión, así que va en la caché de la versión (se borra con ella).
  const keep = cacheFor(url.pathname)
  if (keep !== APP_CACHE || url.pathname.endsWith('.wasm')) {
    event.respondWith(
      caches.open(keep).then((cache) => cache.match(request, keep === AESAN_CACHE ? { ignoreVary: true } : MATCH).then((hit) => hit || fetch(request).then((res) => {
        // Con waitUntil: sin él el navegador podía parar el worker antes de guardar y el archivo no quedaba para el modo sin conexión.
        if (res.ok) event.waitUntil(cache.put(request, res.clone()))
        return res
      }))),
    )
    return
  }

  // Lo de esta versión primero (los archivos sin huella en el nombre, como exercises_index.json, existen en
  // las dos cachés); la anterior solo para pantallas de una pestaña vieja que ya no estén aquí.
  event.respondWith(
    caches.open(APP_CACHE)
      .then((cache) => cache.match(request, MATCH))
      .then((hit) => hit || caches.match(request, MATCH))
      .then((hit) => hit || fetch(request).then(async (res) => {
        // Los chunks con huella son inmutables: CacheFirst tras la primera visita, también sus dependencias.
        if (res.ok && (url.pathname.startsWith(`${scope}assets/`) || url.pathname === `${scope}licenses.txt`)) {
          await (await caches.open(APP_CACHE)).put(request, res.clone())
        }
        return res
      })),
  )
})

function cacheFor(pathname) {
  return pathname.includes('/ocr/') ? OCR_CACHE : pathname.endsWith('/aesan.json') ? AESAN_CACHE : APP_CACHE
}

/** Cuáles de los archivos opcionales están ya guardados (para usar sin conexión). */
async function optionalSaved() {
  const saved = []
  for (const file of OPTIONAL) {
    const request = new Request(new URL(file, self.registration.scope))
    const cache = await caches.open(cacheFor(new URL(request.url).pathname))
    if (await cache.match(request, { ignoreVary: true })) saved.push(file)
  }
  return saved
}

// Preparar para usar sin conexión: descarga lo que falte y va contando por el puerto que manda la página.
async function prepareOffline(port) {
  let failed = 0
  const saved = new Set(await optionalSaved())
  let done = saved.size
  port.postMessage({ type: 'progress', done, total: OPTIONAL.length })
  for (const file of OPTIONAL) {
    if (saved.has(file)) continue
    try {
      const request = new Request(new URL(file, self.registration.scope))
      const res = await fetch(request)
      if (!res.ok) throw new Error(String(res.status))
      await (await caches.open(cacheFor(new URL(request.url).pathname))).put(request, res)
      done++
    } catch {
      failed++
    }
    port.postMessage({ type: 'progress', done, total: OPTIONAL.length })
  }
  port.postMessage({ type: 'done', done, total: OPTIONAL.length, failed })
}

// Al tocar el aviso del descanso se vuelve a la app (o se abre si estaba cerrada).
self.addEventListener('notificationclick', (event) => {
  event.notification.close()
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((list) => {
      const client = list.find((c) => 'focus' in c)
      // El recordatorio de comidas abre Comidas; el del descanso, la app tal cual.
      const url = event.notification.data?.url
      if (!client) return self.clients.openWindow(url || './')
      return client.focus().then((c) => (url && c.navigate ? c.navigate(url) : c))
    }),
  )
})

// Aviso del descanso con el móvil bloqueado (ver src/lib/lockScreen.ts). La página le avisa al empezar
// cada descanso; él espera hasta el final dentro del evento (Chrome lo deja vivir hasta 5 minutos) y
// notifica aunque la página se haya congelado. Si la app está a la vista no hace falta.
let restEnd = 0
let restShown = 0

self.addEventListener('message', (event) => {
  const msg = event.data
  if (!msg || typeof msg !== 'object') return
  if (msg.type === 'offline-status' && event.ports[0]) {
    event.waitUntil(optionalSaved().then((saved) => event.ports[0].postMessage({ type: 'status', done: saved.length, total: OPTIONAL.length })))
    return
  }
  if (msg.type === 'offline-prepare' && event.ports[0]) {
    event.waitUntil(prepareOffline(event.ports[0]))
    return
  }
  if (msg.type === 'rest-cancel') restEnd = 0
  if (msg.type !== 'rest' || typeof msg.endAt !== 'number') return
  restEnd = msg.endAt
  const wait = msg.endAt - Date.now()
  if (wait > 290000) return // más de 5 minutos: lo avisa la página al terminar
  event.waitUntil(new Promise((resolve) => setTimeout(resolve, Math.max(0, wait))).then(() => notifyRest(msg)))
})

async function notifyRest(msg) {
  if (restEnd !== msg.endAt || restShown === msg.endAt) return
  const list = await self.clients.matchAll({ type: 'window', includeUncontrolled: true })
  if (list.some((c) => c.visibilityState === 'visible')) return
  restShown = msg.endAt
  await self.registration.showNotification(msg.title, msg.options)
  for (const c of list) c.postMessage({ type: 'rest-notified', endAt: msg.endAt, at: Date.now() })
}
