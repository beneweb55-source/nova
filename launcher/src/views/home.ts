import { icons } from '../controls'
import { getLanguage } from '../i18n'

export interface HomeModel {
  version: string
  scanning: boolean
  ready: boolean
  gameFolder: string
  gpu: string | null
  vram: string | null
  cpuCores: number | null
  runtimes: string
  runtimesReady: boolean | null
  setupIssues: number | null
  process: 'idle' | 'starting' | 'stopping' | 'playing' | 'shaders' | 'profile' | 'updating' | 'runtimes' | 'failed'
  performance: string | null
  updateState: string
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

function localizeStatus(value: string): string {
  const labels: Record<string, string> = {
    'NOVA Core not configured': 'Cœur NOVA non configuré',
    'Checking runtime integrity…': 'Vérification de l’intégrité des composants…',
    'Not checked yet': 'Pas encore vérifié',
    'Self-updates not configured for this build': 'Mises à jour non configurées pour cette version',
    'Checking NOVA releases…': 'Recherche des versions de NOVA…',
    'Update status not checked yet': 'État des mises à jour non vérifié',
    'Installing verified runtimes': 'Installation des composants vérifiés',
    'Starting NOVA core…': 'Démarrage du cœur NOVA…',
    'Stopping the active task…': 'Arrêt de la tâche en cours…',
    'Installing NOVA update': 'Installation de la mise à jour NOVA',
    'Last update check failed': 'La dernière recherche de mise à jour a échoué',
    'Shader preparation running': 'Préparation des shaders en cours',
    'Applying driver profile': 'Application du profil du pilote',
    'The previous task failed': 'Échec de la dernière tâche',
  }
  if (getLanguage() !== 'fr') return value
  if (labels[value]) return labels[value]!
  const available = value.match(/^NOVA (.+) is available$/)
  if (available) return `NOVA ${available[1]} est disponible`
  const current = value.match(/^NOVA (.+) is up to date$/)
  if (current) return `NOVA ${current[1]} est à jour`
  const runtimes = value.match(/^(\d+) \/ (\d+) verified$/)
  if (runtimes) return `${runtimes[1]} / ${runtimes[2]} vérifiés`
  return value
}

export function renderHome(model: HomeModel): string {
  const active = model.process === 'playing' || model.process === 'shaders' || model.process === 'profile'
  const busy = ['starting', 'stopping', 'updating', 'runtimes'].includes(model.process)
  const operationStatus: Record<HomeModel['process'], string> = {
    idle: '',
    starting: text('Starting', 'Démarrage'),
    stopping: text('Stopping current task', 'Arrêt de la tâche en cours'),
    playing: text('Game running', 'Jeu en cours'),
    shaders: text('Preparing shaders', 'Préparation des shaders'),
    profile: text('Applying driver profile', 'Application du profil pilote'),
    updating: text('Installing update', 'Installation de la mise à jour'),
    runtimes: text('Installing components', 'Installation des composants'),
    failed: text('Previous task failed', 'La dernière tâche a échoué'),
  }
  const status = operationStatus[model.process] || (model.scanning
    ? text('Checking this PC', 'Vérification de ce PC')
    : model.ready
      ? text('Ready', 'Prêt')
      : text('Setup needed', 'Configuration requise'))
  const statusTone = active ? 'active' : busy || model.scanning
    ? 'working'
    : model.ready && model.process !== 'failed'
      ? 'ready'
      : 'attention'
  const launchAction = active || (model.ready && !busy) ? 'topbar-launch' : undefined
  const launchTab = !model.ready && !active && !busy ? 'Setup' : undefined
  const launchLabel = model.process === 'starting'
    ? text('Starting…', 'Démarrage…')
    : model.process === 'stopping'
      ? text('Stopping…', 'Arrêt…')
      : busy
        ? text('Working…', 'En cours…')
        : active
          ? text('Stop session', 'Arrêter la session')
          : model.ready
            ? text('Launch game', 'Lancer le jeu')
            : text('Configure NOVA', 'Configurer NOVA')
  const launchIcon = active ? icons.stop : model.ready ? icons.play : icons.arrowRight
  const gpu = model.gpu ? esc(model.gpu) : text('Not detected', 'Non détectée')
  const gameFolder = model.gameFolder ? esc(model.gameFolder) : model.scanning
    ? text('Checking path…', 'Vérification…')
    : text('No folder selected', 'Aucun dossier sélectionné')
  const performance = model.performance
    ? esc(localizeStatus(model.performance))
    : text('Measurements appear while the game is running.', 'Les mesures apparaissent pendant une session de jeu.')
  const setupLabel = model.setupIssues === null
    ? text('Checks not run', 'Vérifications non lancées')
    : model.setupIssues === 0
      ? text('No issue found', 'Aucun problème détecté')
      : getLanguage() === 'fr'
        ? `${model.setupIssues} point${model.setupIssues === 1 ? '' : 's'} à vérifier`
        : `${model.setupIssues} item${model.setupIssues === 1 ? '' : 's'} to review`
  const runtimeTone = model.runtimesReady === true ? 'good' : model.runtimesReady === false ? 'warn' : 'neutral'

  return `
    <div class="nova-home">
      <section class="nova-control-sheet" aria-labelledby="home-heading">
        <div class="nova-control-main">
          <div class="nova-kicker"><span class="nova-kicker-line"></span>${text('SESSION CONTROL', 'LANCEMENT')}</div>
          <div class="nova-current-state" data-state="${statusTone}"><span class="nova-state-mark"></span>${esc(status)}<span class="nova-state-version">v${esc(model.version)}</span></div>
          <h2 id="home-heading">${text('Launch game', 'Lancer le jeu')}</h2>
          <p>${text('Check the installation, adjust the graphics, then start a session.', 'Vérifiez l’installation, réglez les graphismes, puis démarrez une session.')}</p>
          <div class="nova-control-actions">
            <button type="button" class="nova-primary-action"${launchAction ? ` data-action="${launchAction}"` : ''}${launchTab ? ` data-tab="${launchTab}"` : ''}${busy ? ' disabled' : ''}>${launchIcon}<span>${launchLabel}</span></button>
            <button type="button" class="nova-secondary-action" data-tab="Graphics">${icons.graphics}<span>${text('Graphics', 'Graphismes')}</span></button>
          </div>
        </div>
        <div class="nova-system-sheet" aria-label="${text('Installation and hardware', 'Installation et matériel')}">
          <div class="nova-sheet-heading">${text('THIS PC', 'CE PC')}</div>
          <div class="nova-fact-row">
            <span>${text('Game folder', 'Dossier du jeu')}</span>
            <strong title="${gameFolder}">${gameFolder}</strong>
            <button type="button" data-tab="Setup" aria-label="${text('Manage paths', 'Gérer les chemins')}">${icons.arrowRight}</button>
          </div>
          <div class="nova-fact-row">
            <span>${text('Graphics card', 'Carte graphique')}</span>
            <strong title="${gpu}">${gpu}</strong>
          </div>
          <div class="nova-fact-row">
            <span>${text('Video memory', 'Mémoire vidéo')}</span>
            <strong>${model.vram ? `${esc(model.vram)} VRAM` : '—'}</strong>
          </div>
          <div class="nova-fact-row">
            <span>${text('Logical cores', 'Cœurs logiques')}</span>
            <strong>${model.cpuCores ? esc(String(model.cpuCores)) : '—'}</strong>
          </div>
          <div class="nova-fact-row">
            <span>${text('Components', 'Composants')}</span>
            <strong data-tone="${runtimeTone}" title="${esc(localizeStatus(model.runtimes))}">${esc(localizeStatus(model.runtimes))}</strong>
            <button type="button" data-tab="Runtimes" aria-label="${text('Open components', 'Voir les composants')}">${icons.arrowRight}</button>
          </div>
          <div class="nova-sheet-foot"><span>${text('SYSTEM CHECK', 'ÉTAT DU SYSTÈME')}</span><button type="button" data-tab="Setup">${esc(setupLabel)} ${icons.arrowRight}</button></div>
        </div>
      </section>

      <section class="nova-readouts" aria-label="${text('Session details', 'Détails de session')}">
        <article class="nova-readout">
          <div class="nova-readout-top"><span class="nova-kicker">${text('SESSION', 'SESSION')}</span><span class="nova-live-mark" data-state="${active ? 'active' : 'idle'}"><i></i>${active ? text('RUNNING', 'EN COURS') : text('IDLE', 'À L’ARRÊT')}</span></div>
          <h3>${text('Performance', 'Performances')}</h3>
          <p id="home-performance">${performance}</p>
        </article>
        <article class="nova-readout">
          <div class="nova-readout-top"><span class="nova-kicker">${text('RELEASE', 'VERSION')}</span><span class="nova-readout-version">NOVA ${esc(model.version)}</span></div>
          <h3>${text('Launcher updates', 'Mises à jour du lanceur')}</h3>
          <p>${esc(localizeStatus(model.updateState))}</p>
          <button type="button" class="nova-inline-link" data-tab="Updates">${text('Open update center', 'Ouvrir le centre de mises à jour')} ${icons.arrowRight}</button>
        </article>
      </section>
    </div>`
}
