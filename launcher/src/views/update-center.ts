import { icons } from '../controls'
import { getLanguage } from '../i18n'
import type { UpdateInfo, UpdateProgress } from '../types'

export interface UpdateCenterModel {
  version: string
  updatesEnabled: boolean
  checking: boolean
  installing: boolean
  info: UpdateInfo | undefined
  progress: UpdateProgress | undefined
  error: string | undefined
  blocked: boolean
}

function esc(value: string): string {
  return value.replace(/[&<>"']/g, char => {
    const entities: Record<string, string> = {
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#39;',
    }
    return entities[char]!
  })
}

function text(en: string, fr: string): string {
  return getLanguage() === 'fr' ? fr : en
}

function stateFor(model: UpdateCenterModel): { label: string; tone: string; detail: string } {
  if (!model.updatesEnabled) {
    return { label: text('Local build', 'Version locale'), tone: 'local', detail: text('No NOVA release repository is configured for this build.', 'Aucun dépôt de versions NOVA n’est configuré pour cette compilation.') }
  }
  if (model.installing) {
    const stage = model.progress?.stage
    if (stage === 'downloading') return { label: text('Downloading', 'Téléchargement'), tone: 'busy', detail: model.progress?.message || text('Downloading the NOVA release.', 'Téléchargement de la version NOVA.') }
    if (stage === 'verifying') return { label: text('Verifying', 'Vérification'), tone: 'busy', detail: model.progress?.message || text('Checking the release checksum.', 'Vérification de la somme de contrôle.') }
    if (stage === 'installing') return { label: text('Installing', 'Installation'), tone: 'busy', detail: model.progress?.message || text('Applying the verified release.', 'Installation de la version vérifiée.') }
    if (stage === 'restarting') return { label: text('Restart required', 'Redémarrage'), tone: 'busy', detail: model.progress?.message || text('Restarting NOVA with the new version.', 'Redémarrage de NOVA avec la nouvelle version.') }
    return { label: text('Preparing', 'Préparation'), tone: 'busy', detail: model.progress?.message || text('Preparing the update.', 'Préparation de la mise à jour.') }
  }
  if (model.checking) return { label: text('Checking', 'Recherche en cours'), tone: 'busy', detail: text('Checking the latest stable NOVA release.', 'Recherche de la dernière version stable de NOVA.') }
  if (model.error) return { label: text('Check failed', 'Échec de la recherche'), tone: 'error', detail: model.error }
  if (model.info?.updateAvailable) return { label: text('Update available', 'Mise à jour disponible'), tone: 'available', detail: model.info.releaseName || `NOVA v${model.info.latestVersion}` }
  if (model.info) return { label: text('Up to date', 'À jour'), tone: 'ready', detail: text('This installation is using the latest stable NOVA release.', 'Cette installation utilise la dernière version stable de NOVA.') }
  return { label: text('Not checked', 'Non vérifié'), tone: 'idle', detail: text('Check the NOVA release channel to see whether a newer version is available.', 'Consultez le canal NOVA pour savoir si une nouvelle version est disponible.') }
}

export function renderUpdateCenter(model: UpdateCenterModel): string {
  const state = stateFor(model)
  const info = model.info
  const installReady = Boolean(info?.assetUrl && info.checksumsUrl) && !model.blocked
  const total = model.progress?.total
  const bytes = model.progress?.bytes ?? 0
  const percent = total && total > 0 ? Math.min(100, Math.round((bytes / total) * 100)) : null
  const progress = model.installing
    ? `<div class="nova-update-progress" aria-label="${text('Update progress', 'Progression de la mise à jour')}">
        <div class="nova-progress-track${percent == null ? ' is-indeterminate' : ''}"><span style="width:${percent ?? 34}%"></span></div>
        <div class="nova-progress-meta"><span>${esc(model.progress?.message || text('Preparing update…', 'Préparation de la mise à jour…'))}</span><strong>${percent == null ? text('In progress', 'En cours') : `${percent}%`}</strong></div>
        ${total ? `<div class="nova-progress-size">${esc(formatBytes(bytes))} ${text('of', 'sur')} ${esc(formatBytes(total))}</div>` : ''}
      </div>`
    : ''
  const notes = info?.notes?.trim()
    ? `<section class="nova-release-notes"><div class="nova-kicker">${text('RELEASE NOTES', 'NOTES DE VERSION')}</div><pre>${esc(info.notes.trim())}</pre></section>`
    : `<section class="nova-release-notes is-empty"><div class="nova-kicker">${text('RELEASE NOTES', 'NOTES DE VERSION')}</div><p>${info ? text('No release notes were published for this version.', 'Aucune note de version n’a été publiée.') : model.updatesEnabled ? text('Release notes will appear here after a version check.', 'Les notes apparaîtront après une recherche de version.') : text('Release notes are unavailable in this build.', 'Les notes de version sont indisponibles pour cette compilation.')}</p></section>`
  const release = info?.updateAvailable
    ? `<div class="nova-version-compare">
        <div><span>${text('Installed', 'Installée')}</span><strong>v${esc(info.currentVersion)}</strong></div>
        <i aria-hidden="true">→</i>
        <div><span>${text('Available', 'Disponible')}</span><strong>v${esc(info.latestVersion)}</strong></div>
        ${info.assetSize ? `<small>${esc(formatBytes(info.assetSize))} · ${text('download', 'à télécharger')}</small>` : ''}
      </div>`
    : `<div class="nova-version-compare is-current">
        <div><span>${text('Installed version', 'Version installée')}</span><strong>v${esc(info?.currentVersion ?? model.version)}</strong></div>
        <i aria-hidden="true">·</i>
        <div><span>${text('Release channel', 'Canal de publication')}</span><strong>${info || model.updatesEnabled ? text('Stable', 'Stable') : text('Local', 'Locale')}</strong></div>
      </div>`
  const action = model.updatesEnabled
    ? info?.updateAvailable
      ? `<button type="button" class="nova-primary-action" data-action="install-update"${!installReady || model.checking || model.installing ? ' disabled' : ''}>${icons.download}<span>${text('Install and restart', 'Installer et redémarrer')}</span></button>`
      : `<button type="button" class="nova-primary-action" data-action="check-update"${model.checking || model.installing ? ' disabled' : ''}>${icons.updates}<span>${model.checking ? text('Checking…', 'Recherche…') : text('Check for updates', 'Rechercher des mises à jour')}</span></button>`
    : `<span class="nova-no-source">${text('Updates unavailable in this build', 'Mises à jour indisponibles pour cette compilation')}</span>`
  const hashNote = info?.updateAvailable
    ? `<div class="nova-integrity-note">${icons.shieldCheck}<span>${text('The archive and SHA-256 manifest are checked before installation.', 'L’archive et son manifeste SHA-256 sont vérifiés avant installation.')}</span></div>`
    : ''

  return `
    <div class="nova-update-center" id="update-center">
      <header class="nova-update-head">
        <div class="nova-kicker">${text('NOVA / UPDATES', 'NOVA / MISES À JOUR')}</div>
        <h2>${text('Launcher versions', 'Versions du lanceur')}</h2>
        <p>${esc(state.detail)}</p>
        <div class="nova-update-state" data-state="${state.tone}"><span class="nova-state-mark"></span>${esc(state.label)}</div>
        <div class="nova-update-actions">${action}<span class="nova-channel-label">${model.updatesEnabled ? text('Stable channel', 'Canal stable') : text('Local build', 'Version locale')}</span></div>
        ${model.error ? `<pre class="nova-update-error">${esc(model.error)}</pre>` : ''}
        ${progress}
      </header>
      ${release}
      ${notes}
      ${hashNote}
      <section class="nova-update-source">
        <div><span class="nova-kicker">${text('DISTRIBUTION', 'DISTRIBUTION')}</span><strong>${model.updatesEnabled ? 'NOVA GitHub Releases' : text('Not configured for this build', 'Non configurée pour cette compilation')}</strong></div>
        <p>${text('NOVA checks for updates on launch and every 6 hours while open. Installation and restart always wait for your click.', 'NOVA recherche des mises à jour au démarrage puis toutes les 6 heures quand le lanceur reste ouvert. L’installation et le redémarrage attendent toujours votre clic.')}</p>
      </section>
    </div>`
}

function formatBytes(value: number): string {
  if (!Number.isFinite(value) || value < 0) return '—'
  const units = ['B', 'KB', 'MB', 'GB']
  let size = value
  let index = 0
  while (size >= 1024 && index < units.length - 1) {
    size /= 1024
    index++
  }
  return `${size < 10 && index > 0 ? size.toFixed(1) : Math.round(size)} ${units[index]}`
}
