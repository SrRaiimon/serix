import { ChevronDown, FileText, HeartPulse, Lock, Mail, Scale } from 'lucide-react'
import type { ReactNode } from 'react'
import { NavBar } from '../components/ui'
import { dataLang, t } from '../lib/i18n'

export const REPO_URL = 'https://github.com/SrRaiimon/serix'

/** Aviso de salud: corto y discreto en el cuestionario inicial, como texto normal en Legal. */
export function HealthNotice({ plain = false }: { plain?: boolean }) {
  return (
    <p className={plain ? undefined : 'small muted'} style={plain ? undefined : { margin: 0 }}>
      {dataLang() === 'en' ? (
        <>
          Serix gives general guidance and <strong>is not a substitute for a health or fitness
          professional</strong>. If you have an injury, an illness or any doubts, get advice before you start. You
          train at your own risk: stop if you feel pain, dizziness or discomfort.
        </>
      ) : (
        <>
          Serix da orientaciones generales y <strong>no sustituye a un profesional</strong> de la salud o del
          entrenamiento. Si tienes una lesión, una enfermedad o dudas, consulta antes de empezar. Entrenas bajo tu
          responsabilidad: para si notas dolor, mareo o molestias.
        </>
      )}
    </p>
  )
}

/** Plegada salvo la de salud: eran varias pantallas seguidas de texto para llegar al contacto. */
function Section({ title, icon: Icon, open, children }: { title: string; icon: typeof Lock; open?: boolean; children: ReactNode }) {
  return (
    <details className="card legal-fold" open={open}>
      <summary>
        <Icon size={18} aria-hidden="true" />
        <h2 className="card-title grow">{title}</h2>
        <ChevronDown size={18} aria-hidden="true" />
      </summary>
      <div className="small legal-text">{children}</div>
    </details>
  )
}

export function LegalScreen() {
  return (
    <>
      <NavBar showBack title={t('Legal y privacidad', 'Legal and privacy')} />
      <div className="screen with-nav">
        {dataLang() === 'en' ? <LegalEn /> : <LegalEs />}
        <p className="list-footer" style={{ margin: 0 }}>
          <FileText size={13} style={{ verticalAlign: -2 }} /> {t('Versión', 'Version')} {__APP_VERSION__}
        </p>
      </div>
    </>
  )
}

const FEDB = <a href="https://github.com/yuhonas/free-exercise-db" target="_blank" rel="noreferrer">Free Exercise DB</a>
const LICENSES = <a href="licenses.txt" target="_blank" rel="noreferrer">licenses.txt</a>
const LICENSE_URL = `${REPO_URL}/blob/main/LICENSE`
const NOTICE_URL = `${REPO_URL}/blob/main/AVISO-LEGAL.md`
const CIQUAL = <a href="https://ciqual.anses.fr" target="_blank" rel="noreferrer">CIQUAL</a>
const OFF = <a href="https://world.openfoodfacts.org" target="_blank" rel="noreferrer">Open Food Facts</a>
const AESAN = <a href="https://www.aesan.gob.es/datos-abiertos/alimentos-y-bebidas" target="_blank" rel="noreferrer">AESAN</a>
const ODBL = <a href="https://opendatacommons.org/licenses/odbl/1-0/" target="_blank" rel="noreferrer">ODbL</a>
const ETALAB = <a href="https://www.etalab.gouv.fr/licence-ouverte-open-licence/" target="_blank" rel="noreferrer">Licence Ouverte 2.0</a>
const ISSUES = <a href={`${REPO_URL}/issues`} target="_blank" rel="noreferrer">GitHub</a>
const GITHUB_PRIVACY = <a href="https://docs.github.com/site-policy/privacy-policies/github-general-privacy-statement" target="_blank" rel="noreferrer">GitHub</a>
const OFF_PRIVACY = <a href="https://world.openfoodfacts.org/privacy" target="_blank" rel="noreferrer">Open Food Facts</a>
const AEPD = <a href="https://www.aepd.es" target="_blank" rel="noreferrer">AEPD</a>

// El correo permite consultar sobre datos personales sin publicarlos en una incidencia.
function PrivacyContact() {
  return (
    <p>
      {t('Para consultas de privacidad o para ejercer tus derechos de acceso, rectificación o borrado, escribe a', 'For privacy questions or to exercise your rights of access, correction or deletion, email')}{' '}
      <a href="mailto:srraiimon@gmail.com">srraiimon@gmail.com</a>.{' '}
      {t('También puedes usar', 'You can also use')} {ISSUES}.{' '}
      {t('Las incidencias de GitHub son públicas: no incluyas datos personales.', 'GitHub issues are public: do not include personal data.')}
    </p>
  )
}

function LegalEs() {
  return (
    <>
      <Section title="Tu salud" icon={HeartPulse} open>
        <HealthNotice plain />
        <p>
          Las rutinas se generan automáticamente a partir de tus respuestas y las sugerencias de peso son
          orientativas. Ajusta siempre la carga a cómo te encuentres y cuida la técnica.
        </p>
        <p>
          <strong>Comidas:</strong> el objetivo de calorías y macronutrientes es una estimación con fórmulas
          generales, no una pauta dietética. Si estás embarazada, tienes una enfermedad o tienes o has tenido un
          trastorno de la conducta alimentaria, consulta a un profesional sanitario antes de contar calorías.
        </p>
      </Section>

      <Section title="Privacidad" icon={Lock}>
        <p><strong>Tus datos se quedan en tu móvil.</strong> Rutinas, entrenamientos, medidas corporales y ajustes se guardan solo en el almacenamiento de este navegador o app. No hay cuentas, ni servidor propio, ni analítica, ni publicidad, y nadie más puede verlos.</p>
        <p><strong>Qué sale del móvil:</strong> al abrir la app, el navegador descarga sus archivos de GitHub Pages, que aloja la web. Como con cualquier página, GitHub recibe datos técnicos de la conexión, como la dirección IP, y los trata según su propia política de privacidad. Aparte de eso, solo sale el código de barras o el nombre de un producto cuando lo buscas en Comidas (ver abajo). La app no envía nada más a nadie.</p>
        <p><strong>Comidas:</strong> lo que comes, tu objetivo y los datos con los que se calcula (edad, sexo, altura, peso y actividad) se guardan solo en tu móvil, como el resto. Los productos de supermercado de la AESAN se descargan de la propia web de Serix y se buscan en el móvil. Si un código de barras no está ahí, o al tocar «Buscar en Open Food Facts», la app consulta {OFF} para traer el producto: solo se envía el número del código o el texto que has escrito (más los datos técnicos de cualquier conexión, como la IP), nunca lo que comes ni tus datos. La cámara se usa solo mientras está abierta la pantalla de escanear y la imagen se analiza en el propio móvil. La foto de una etiqueta también se lee en el móvil (con Tesseract.js) y no se envía ni se guarda: solo quedan los valores que confirmes. El producto encontrado se guarda en «Mis alimentos» para no volver a pedirlo.</p>
        <p><strong>Cookies:</strong> no se usan cookies. Solo se guarda en el dispositivo lo imprescindible para que la app funcione (tus datos y alguna preferencia), por lo que no hace falta pedir consentimiento.</p>
        <p><strong>Compartir:</strong> cuando compartes una rutina o un entrenamiento, eres tú quien elige a quién enviarlo. Los enlaces de rutina contienen solo los ejercicios y las cifras (y, si la rutina usa ejercicios propios, su nombre, músculos, material y notas), no tus datos personales. La imagen de resumen del mes o del año también se genera en tu móvil y solo lleva tus cifras de ese periodo. La imagen del entrenamiento se genera en tu propio móvil e incluye el nombre del entrenamiento, la fecha, las cifras y los ejercicios.</p>
        <p><strong>Copias y protección:</strong> puedes exportar una copia en Perfil; la app te lo recuerda cada 30 días. Con la app instalada, también le pide al navegador que no borre sus datos para liberar espacio.</p>
        <p><strong>Aviso con el móvil bloqueado:</strong> si lo activas, la app pide permiso para mostrar notificaciones y durante el descanso reproduce un audio casi en silencio para que Android no la detenga. Las notificaciones las genera el propio móvil; no se usa ningún servidor.</p>
        <p><strong>Retos con amigos:</strong> si compartes tu resumen, el enlace lleva tu nombre; tus entrenamientos, volumen y series de la semana, del mes y de las 8 últimas semanas; tus series por grupo muscular de los últimos 28 días; tus récords recientes; tu racha; tu mejor 1RM estimado en banca, sentadilla y peso muerto; tus retos, tu progreso en ellos y tus trofeos; y tu peso corporal solo si activas «Compartir mi peso corporal». Nada más. Los resúmenes que recibes se guardan solo en tu móvil.</p>
        <p><strong>Molestias:</strong> si apuntas una molestia en un ejercicio, se guarda solo en tu móvil (y en las copias que exportes tú), igual que el resto del historial. No se incluye en los resúmenes para amigos. Serix no da consejo médico.</p>
        <p><strong>Entrenar en pareja:</strong> el nombre de la otra persona y sus series se guardan en tu móvil y en tus copias de seguridad. Apúntalos solo si está de acuerdo; puedes borrarlos quitando a la pareja o el entreno.</p>
        <p><strong>Fotos de progreso:</strong> se guardan solo en este móvil, aparte del resto de datos. No van en la copia de seguridad ni en los resúmenes, y solo salen del móvil si las exportas tú en un .zip o si pides y confirmas la imagen «antes y después» para compartirla.</p>
        <p><strong>Importar desde otras apps:</strong> el archivo CSV de Strong o Hevy se lee y se convierte en el propio móvil; no se envía a ninguna parte.</p>
        <p><strong>Pasar datos a otro móvil:</strong> los datos viajan en códigos QR de una pantalla a la cámara del otro móvil, sin internet ni servidores. La cámara solo se usa mientras está abierta la pantalla de recibir, y la imagen se analiza en el propio móvil: no se guarda ni se envía a ninguna parte.</p>
        <p><strong>Recordatorio de comidas:</strong> si lo activas, la app pide permiso para mostrar notificaciones; las genera el propio móvil, sin servidor.</p>
        <p><strong>Avisos por voz:</strong> usan las voces del móvil, y la app elige una del propio dispositivo si la hay. En algunos navegadores ciertas voces se generan en internet (por ejemplo, las «Google» de Chrome); con esas, el texto del aviso («Descanso terminado…») pasa por ese servicio.</p>
        <p><strong>Datos de salud:</strong> el peso, las medidas, la grasa corporal, las molestias y, si lo anotas, el ciclo menstrual son datos de salud. Por eso se guardan solo en tu móvil y no salen de él salvo que los compartas tú.</p>
        <p><strong>Una garantía que puedes comprobar:</strong> la página lleva una política de seguridad (CSP) que solo le permite conectarse con su propia web y con Open Food Facts. Aunque la app quisiera enviar algo a otro sitio, el navegador lo bloquearía.</p>
        <p><strong>Quién está detrás:</strong> Serix lo hace SrRaiimon (seudónimo) a título personal. Como la app no tiene servidor, el autor no recibe ni guarda ningún dato tuyo. Los únicos terceros son {GITHUB_PRIVACY} (aloja la web) y {OFF_PRIVACY} (búsquedas de productos), cada uno con su política de privacidad.</p>
        <p><strong>Tus derechos:</strong> como tus datos solo están en tu móvil, los ejerces tú directamente: verlos y llevártelos (copia de seguridad o CSV en Perfil), corregirlos y borrarlos. Si crees que no se respetan, puedes reclamar ante la {AEPD}.</p>
        <PrivacyContact />
        <p><strong>Borrar tus datos:</strong> en Perfil → Tus datos → «Borrar todos los datos» (todo menos el idioma, el tema y la unidad; con la opción de borrar también las fotos), o eliminando la app. Si los borras sin exportar una copia, no se pueden recuperar.</p>
      </Section>

      <Section title="Contenido y licencias" icon={Scale}>
        <p><strong>Ejercicios:</strong> los nombres y su clasificación (músculos, material y nivel) son datos de hecho tomados de la lista abierta {FEDB} y traducidos a mano. La app no usa sus fotos ni sus textos.</p>
        <p><strong>Instrucciones e ilustraciones:</strong> los pasos de cada ejercicio (en español y su traducción al inglés), los mapas musculares y las figuras de movimiento son contenido propio de Serix.</p>
        <p><strong>Alimentos:</strong> los valores de la lista básica salen de la tabla {CIQUAL} de la ANSES (Francia), con licencia {ETALAB}; los nombres en español y las raciones son propios. Los productos de supermercado salen de la base de datos de alimentos y bebidas comercializados en España en 2022 de la {AESAN} (Agencia Española de Seguridad Alimentaria y Nutrición), actualizada el 29/09/2026, reutilizada según su aviso legal; los recogió Kantar Worldpanel de las etiquetas y pueden haber cambiado, y su mención no implica respaldo de la AESAN. Los demás productos con código de barras vienen de {OFF}, base de datos abierta hecha por voluntarios, con licencia {ODBL}: contiene datos de Open Food Facts, disponibles con la Open Database License.</p>
        <p><strong>Licencia de Serix:</strong> el código y el contenido propios de Serix se distribuyen con la licencia <a href={LICENSE_URL} target="_blank" rel="noreferrer">PolyForm Noncommercial 1.0.0</a>. Puedes usarla, estudiarla, modificarla y compartirla gratis con fines no comerciales. <strong>Está prohibido cualquier uso comercial</strong> (venderla, cobrar por ella, monetizarla u ofrecerla a clientes de pago, entre otros) sin permiso escrito del autor; incumplirlo pone fin a la licencia y puede dar lugar a acciones civiles y penales por infracción de la propiedad intelectual. Detalles en el <a href={NOTICE_URL} target="_blank" rel="noreferrer">aviso legal</a>.</p>
        <p><strong>Componentes de terceros:</strong> usa React (MIT), Immer (MIT) para guardar los cambios de forma eficiente, los iconos de Lucide (ISC), qrcode-generator (MIT) para crear códigos QR y jsQR (Apache 2.0, con partes de ZXing) para leerlos con la cámara, barcode-detector y zxing-wasm (MIT, con ZXing-C++ bajo Apache 2.0) para leer códigos de barras, Tesseract.js (Apache 2.0, con el motor Tesseract OCR y su modelo de español, Apache 2.0) para leer etiquetas, y la tipografía Archivo (SIL Open Font License 1.1), que va incluida en la app sin cargarse de ningún servidor. Conservan sus propias licencias, cuyos textos completos están en {LICENSES}.</p>
        <p>Serix es un proyecto personal, gratuito y sin ánimo de lucro, que se ofrece tal cual, sin garantías. Si alguien te la vende o te cobra por usarla, es una copia no autorizada.</p>
      </Section>

      <Section title="Contacto" icon={Mail}>
        <p>Para dudas, errores, pedir una licencia comercial o que se retire algún contenido, abre una incidencia en {ISSUES}. Ten en cuenta que las incidencias de GitHub son públicas: no pongas en ellas datos personales.</p>
      </Section>
    </>
  )
}

function LegalEn() {
  return (
    <>
      <Section title="Your health" icon={HeartPulse} open>
        <HealthNotice plain />
        <p>
          Routines are generated automatically from your answers and weight suggestions are only a guide. Always
          adjust the load to how you feel and look after your technique.
        </p>
        <p>
          <strong>Food:</strong> the calorie and macronutrient goal is an estimate based on general formulas, not a
          dietary prescription. If you are pregnant, have an illness, or have or have had an eating disorder, talk to a
          health professional before counting calories.
        </p>
      </Section>

      <Section title="Privacy" icon={Lock}>
        <p><strong>Your data stays on your phone.</strong> Routines, workouts, body measurements and settings are stored only in this browser's or app's storage. There are no accounts, no server of our own, no analytics and no ads, and nobody else can see them.</p>
        <p><strong>What leaves your phone:</strong> when you open the app, the browser downloads its files from GitHub Pages, which hosts the site. As with any web page, GitHub receives technical connection data such as your IP address and handles it under its own privacy policy. Apart from that, only a product's barcode or name leaves the phone when you look it up in Food (see below). The app sends nothing else to anyone.</p>
        <p><strong>Food:</strong> what you eat, your goal and the data used to work it out (age, sex, height, weight and activity) are only stored on your phone, like everything else. The AESAN supermarket products are downloaded from Serix's own website and searched on the phone. If a barcode is not there, or when you tap "Search on Open Food Facts", the app queries {OFF} to fetch the product: only the barcode number or the text you typed is sent (plus the technical data of any connection, such as the IP address), never what you eat or your data. The camera is only used while the scan screen is open and the image is analysed on the phone itself. A label photo is also read on the phone (with Tesseract.js) and is neither sent nor stored: only the values you confirm are kept. The product found is saved to "My foods" so it is not requested again.</p>
        <p><strong>Cookies:</strong> no cookies are used. Only what the app needs to work (your data and a few preferences) is stored on the device, so no consent is required.</p>
        <p><strong>Sharing:</strong> when you share a routine or a workout, you choose who to send it to. Routine links contain only the exercises and the numbers (and, if the routine uses custom exercises, their name, muscles, equipment and notes), not your personal data. The monthly or yearly summary image is also created on your phone and only carries your figures for that period. The workout image is created on your own phone and includes the workout name, date, numbers and exercises.</p>
        <p><strong>Backups and protection:</strong> you can export a backup in Profile; the app reminds you every 30 days. When installed, the app also asks the browser not to delete its data to free up space.</p>
        <p><strong>Alert with the phone locked:</strong> if you turn it on, the app asks for permission to show notifications and plays almost silent audio during rest so Android does not pause it. Notifications are created by the phone itself; no server is used.</p>
        <p><strong>Friend challenges:</strong> if you share your summary, the link carries your name; your workouts, volume and sets this week, this month and over the last 8 weeks; your sets per muscle group over the last 28 days; your recent records; your streak; your best estimated 1RM on bench, squat and deadlift; your challenges, your progress in them and your trophies; and your body weight only if you turn on "Share my body weight". Nothing else. The summaries you receive are only stored on your phone.</p>
        <p><strong>Discomfort:</strong> if you log discomfort on an exercise, it is only stored on your phone (and in backups you export yourself), like the rest of your history. It is not included in summaries for friends. Serix does not give medical advice.</p>
        <p><strong>Training with a partner:</strong> the other person’s name and sets are stored on your phone and in your backups. Log them only if they agree; you can delete them by removing the partner or the workout.</p>
        <p><strong>Progress photos:</strong> they are only stored on this phone, separately from the rest of your data. They are not in the backup or in summaries, and they only leave the phone if you export them yourself as a .zip or ask for, and confirm, the “before and after” image to share it.</p>
        <p><strong>Importing from other apps:</strong> the Strong or Hevy CSV file is read and converted on the phone itself; it is not sent anywhere.</p>
        <p><strong>Moving data to another phone:</strong> the data travels in QR codes from one screen to the other phone's camera, with no internet or servers. The camera is only used while the receive screen is open, and the image is analysed on the phone itself: it is neither stored nor sent anywhere.</p>
        <p><strong>Meal reminders:</strong> if you turn them on, the app asks for permission to show notifications; they are created by the phone itself, with no server.</p>
        <p><strong>Voice cues:</strong> they use the phone's voices, and the app picks an on-device one when there is one. In some browsers certain voices are generated online (for example Chrome's "Google" voices); with those, the cue text ("Rest is over…") goes through that service.</p>
        <p><strong>Health data:</strong> weight, body measurements, body fat, discomfort and, if you log it, your menstrual cycle are health data. That is why they are only stored on your phone and never leave it unless you share them yourself.</p>
        <p><strong>A guarantee you can check:</strong> the page carries a security policy (CSP) that only lets it connect to its own site and to Open Food Facts. Even if the app wanted to send something elsewhere, the browser would block it.</p>
        <p><strong>Who is behind it:</strong> Serix is made by SrRaiimon (a pseudonym) as a personal project. Since the app has no server, the author neither receives nor stores any of your data. The only third parties are {GITHUB_PRIVACY} (hosts the site) and {OFF_PRIVACY} (product searches), each with its own privacy policy.</p>
        <p><strong>Your rights:</strong> since your data is only on your phone, you exercise them yourself: see and take your data (backup or CSV in Profile), correct it and delete it. If you think they are not respected, you can complain to your data protection authority (in Spain, the {AEPD}).</p>
        <PrivacyContact />
        <p><strong>Deleting your data:</strong> in Profile → Your data → “Delete all data” (everything except language, theme and unit; with the option to delete photos too), or by removing the app. If you delete it without exporting a backup, it cannot be recovered.</p>
      </Section>

      <Section title="Content and licences" icon={Scale}>
        <p><strong>Exercises:</strong> the names and their classification (muscles, equipment and level) are factual data taken from the open list {FEDB}; the English names are the list's own. The app does not use its photos or texts.</p>
        <p><strong>Instructions and illustrations:</strong> the steps for each exercise (written in Spanish and translated into English), the muscle maps and the movement figures are Serix's own content.</p>
        <p><strong>Foods:</strong> the values in the basic list come from the ANSES {CIQUAL} table (France), under the {ETALAB}; the names and serving sizes are Serix's own. Supermarket products come from the {AESAN} (Spanish Agency for Food Safety and Nutrition) database of food and drinks sold in Spain in 2022, updated 29/09/2026, reused under its legal notice; the data were collected from labels by Kantar Worldpanel and may have changed, and their use does not imply endorsement by AESAN. Other barcode products come from {OFF}, an open database built by volunteers, under the {ODBL}: it contains data from Open Food Facts, available under the Open Database License.</p>
        <p><strong>Serix licence:</strong> Serix's own code and content are distributed under the <a href={LICENSE_URL} target="_blank" rel="noreferrer">PolyForm Noncommercial License 1.0.0</a>. You may use, study, modify and share it for free for non-commercial purposes. <strong>Any commercial use is prohibited</strong> (selling it, charging for it, monetising it or offering it to paying customers, among others) without the author's written permission; violations end the licence and may lead to civil and criminal action for intellectual property infringement. Details in the <a href={NOTICE_URL} target="_blank" rel="noreferrer">legal notice</a>.</p>
        <p><strong>Third-party components:</strong> it uses React (MIT), Immer (MIT) to save changes efficiently, Lucide icons (ISC), qrcode-generator (MIT) to create QR codes and jsQR (Apache 2.0, with parts from ZXing) to read them with the camera, barcode-detector and zxing-wasm (MIT, with ZXing-C++ under Apache 2.0) to read barcodes, Tesseract.js (Apache 2.0, with the Tesseract OCR engine and its Spanish model, Apache 2.0) to read labels, and the Archivo typeface (SIL Open Font License 1.1), bundled with the app rather than loaded from any server. They keep their own licences, whose full texts are in {LICENSES}.</p>
        <p>Serix is a personal, free and non-profit project, provided as is, without warranty. If anyone sells it to you or charges you to use it, it is an unauthorised copy.</p>
      </Section>

      <Section title="Contact" icon={Mail}>
        <p>For questions, bugs, to request a commercial licence or the removal of any content, open an issue on {ISSUES}. Bear in mind that GitHub issues are public: do not put personal data in them.</p>
      </Section>
    </>
  )
}
