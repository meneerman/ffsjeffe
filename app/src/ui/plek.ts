import { lees, schrijf } from './opslag'

/**
 * Onthoudt op welke pagina je zat. Een iPhone gooit een geïnstalleerde app die een tijdje op de achtergrond
 * staat uit het geheugen; opnieuw openen begint dan op de startpagina. Zat je net in een recept, dan kom je
 * daar weer uit, zodat je niet midden in het koken je stap kwijt bent.
 */
const SLEUTEL = 'ffsjeffe.plek'
/** langer weg: dan begin je gewoon weer bij het menu */
export const TERUG_BINNEN = 3 * 3600 * 1000

type Plek = { hash: string; t: number }

const onthoud = () => schrijf(SLEUTEL, { hash: location.hash || '#/', t: Date.now() } satisfies Plek)

/** Bij het opstarten, vóór de app tekent: zo nodig terug naar het recept van daarnet. */
export function herstelPlek(nu = Date.now()): void {
  const huidig = location.hash || '#/'
  const vorig = lees<Plek>(SLEUTEL)
  if (huidig === '#/' && vorig && vorig.hash.startsWith('#/recept/') && nu - vorig.t < TERUG_BINNEN) {
    history.replaceState(null, '', vorig.hash)
  }
}

/** Bijhouden waar je bent, en wanneer je de app voor het laatst zag (wegklikken of vergrendelen). */
export function volgPlek(): () => void {
  onthoud()
  const weg = () => { if (document.visibilityState === 'hidden') onthoud() }
  window.addEventListener('hashchange', onthoud)
  window.addEventListener('pagehide', onthoud)
  document.addEventListener('visibilitychange', weg)
  return () => {
    window.removeEventListener('hashchange', onthoud)
    window.removeEventListener('pagehide', onthoud)
    document.removeEventListener('visibilitychange', weg)
  }
}
