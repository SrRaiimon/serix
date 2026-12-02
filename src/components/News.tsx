import { CHANGELOG, compareVersions } from '../lib/changelog'
import { t } from '../lib/i18n'
import { Card, Sheet } from './ui'

/** Todas las novedades (Perfil → Novedades). */
export function NewsSheet({ onClose }: { onClose: () => void }) {
  return (
    <Sheet title={t('Novedades', "What's new")} onClose={onClose} right={<button className="nav-btn" onClick={onClose}>{t('Cerrar', 'Close')}</button>}>
      {CHANGELOG.filter((r) => compareVersions(r.version, __APP_VERSION__) <= 0).map((r) => (
        <Card key={r.version} title={`${t('Versión', 'Version')} ${r.version}`}>
          <ul className="recap-list">{r.items.map(([es, en]) => <li key={es}>{t(es, en)}</li>)}</ul>
        </Card>
      ))}
    </Sheet>
  )
}
