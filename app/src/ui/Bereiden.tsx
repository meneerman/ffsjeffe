import { AnimatePresence, motion } from 'motion/react'
import { useEffect, useState } from 'react'
import { aantalPorties, toonAantal } from '../core/schalen'
import type { Batch, Menu, Recept } from '../core/types'
import { dagenGeleden } from '../core/voorstel'
import type { Winkels } from '../core/winkels'
import { lijstItem } from './beweging'
import { Boodschappen } from './Boodschappen'
import { Beoordeel, type Vraag } from './Beoordeel'
import { ReceptWinkelbordjes } from './Winkel'
import { Veegbaar } from './Veegbaar'

const ONGEDAAN_TIJD = 8000

/** Weggevegen kaart schuift naar links het scherm uit en de rest schuift aan. */
const bereidItem = {
  ...lijstItem,
  weg: { x: '-110%', opacity: 0, height: 0, marginTop: 0, marginBottom: 0, transition: { duration: 0.22, ease: 'easeOut' as const } },
}

export function geledenTekst(datum: string | undefined, nu: Date): string {
  if (!datum) return 'nog nooit'
  const d = dagenGeleden(datum, nu)
  return d <= 0 ? 'vandaag' : d === 1 ? 'gisteren' : `${d} dagen geleden`
}

const datumKort = (iso: string) => new Intl.DateTimeFormat('nl-NL', { day: 'numeric', month: 'long', timeZone: 'Europe/Amsterdam' }).format(new Date(iso))

/** De bereid-modus: per kookbatch (wat in één keer naar Keep ging) kijken, koken en afvinken. */
export function Bereiden({ menu, perId, nu, bezig, zetGegeten, zetWeg, winkels }: {
  menu: Menu
  perId: Record<string, Recept>
  nu: Date
  bezig: boolean
  zetGegeten: (batchId: string, r: Recept, gegeten: boolean, beoordeling: number | null) => void | Promise<void>
  /** false = bewaren mislukt */
  zetWeg: (batchId: string, r: Recept, weg: boolean) => Promise<boolean>
  winkels: Winkels
}) {
  // meteen uit beeld, nog voor GitHub klaar is
  const [onderweg, setOnderweg] = useState<Record<string, boolean>>({})
  const [laatsteWeg, setLaatsteWeg] = useState<{ batchId: string; recept: Recept } | null>(null)
  useEffect(() => {
    if (!laatsteWeg) return
    const t = setTimeout(() => setLaatsteWeg(null), ONGEDAAN_TIJD)
    return () => clearTimeout(t)
  }, [laatsteWeg])

  const wissel = async (batchId: string, recept: Recept, weg: boolean) => {
    const sleutel = `${batchId} ${recept.id}`
    const vraagNu = { batchId, recept }
    setOnderweg((o) => ({ ...o, [sleutel]: weg }))
    setLaatsteWeg(weg ? vraagNu : null)
    const gelukt = await zetWeg(batchId, recept, weg)
    if (!gelukt) setLaatsteWeg((l) => (l === vraagNu ? null : l))
    setOnderweg((o) => {
      const rest = { ...o }
      delete rest[sleutel]
      return rest
    })
  }

  const zichtbaar = (b: Batch) => b.gerechten.filter((g) => perId[g.receptId] && !(onderweg[`${b.id} ${g.receptId}`] ?? !!g.wegOp))
  const batches = menu.batches.filter((b) => zichtbaar(b).length > 0)
  const klaar = (b: Batch) => zichtbaar(b).every((g) => g.gegetenOp)
  // oudste eerst; een batch waar alles gegeten is gaat naar onder
  const getoond = [...batches].sort((a, b) => Number(klaar(a)) - Number(klaar(b)))
  const totaal = batches.reduce((n, b) => n + zichtbaar(b).length, 0)
  const gegeten = batches.reduce((n, b) => n + zichtbaar(b).filter((g) => g.gegetenOp).length, 0)

  const [vraag, setVraag] = useState<(Vraag & { batchId: string; recept: Recept }) | null>(null)
  const open = (batchId: string, recept: Recept) => setVraag({ batchId, recept, titel: recept.titel, begin: menu.beoordelingen[recept.id] ?? null })
  const bevestig = (sterren: number | null) => {
    if (!vraag) return
    const { batchId, recept } = vraag
    setVraag(null)
    void zetGegeten(batchId, recept, true, sterren)
  }

  return (
    <>
      {totaal > 0 ? <p className="zacht klein voortgang">{gegeten} van {totaal} gegeten</p> : <p className="leeg zacht">Alles opgeruimd.</p>}
      {getoond.map((b) => {
        const lijst = [...zichtbaar(b)].sort((a, c) => Number(!!a.gegetenOp) - Number(!!c.gegetenOp))
        return (
          <section key={b.id} className="batch" data-testid="batch" aria-label={`Besteld ${datumKort(b.vastgezetOp)}`}>
            <h2 className="batch-kop">Besteld {datumKort(b.vastgezetOp)}</h2>
            <ul className="gerechten">
              <AnimatePresence initial={false}>
              {lijst.map((g) => {
                const r = perId[g.receptId]
                const meta = [
                  r.soort !== 'avondeten' && r.soort,
                  `${toonAantal(g.eters)} eters`,
                  g.avonden > 1 && `${g.avonden} avonden`,
                  `${toonAantal(aantalPorties(g.eters, g.avonden))} porties`,
                  r.tijdMinuten > 0 && `${r.tijdMinuten} min`,
                  r.vooraf && `⏳ ${r.vooraf}`,
                ].filter(Boolean).join(' · ')
                return (
                  <motion.li layout variants={bereidItem} initial={false} animate="zichtbaar" exit="weg" key={g.receptId} data-testid="gerecht" className={`gerecht-rij${g.gegetenOp ? ' gegeten' : ''}`}>
                    <Veegbaar weg={() => void wissel(b.id, r, true)}>
                    <div className="kaart gerecht bereid">
                      <div className="gerecht-kop">
                        <div className="gerecht-tekst">
                          <a className="titel" draggable={false} href={`#/recept/${encodeURIComponent(r.id)}`}>{r.titel}</a>
                          <div className="meta-rij">
                            <span className="meta zacht">{g.gegetenOp ? `✓ gegeten ${geledenTekst(g.gegetenOp, nu)}` : meta}</span>
                            <ReceptWinkelbordjes recept={r} winkels={winkels} />
                          </div>
                        </div>
                        <button className={`gegeten-knop rond-knop${g.gegetenOp ? ' aan' : ''}`} aria-label={`${r.titel} gegeten`} aria-pressed={!!g.gegetenOp}
                          onClick={() => (g.gegetenOp ? void zetGegeten(b.id, r, false, null) : open(b.id, r))} disabled={bezig}>
                          <span aria-hidden="true">✓</span>
                        </button>
                      </div>
                    </div>
                    </Veegbaar>
                    {/* voor wie niet kan vegen: onzichtbaar tot hij focus krijgt */}
                    <button className="weg-knop" onClick={() => void wissel(b.id, r, true)}>Haal {r.titel} weg</button>
                  </motion.li>
                )
              })}
              </AnimatePresence>
            </ul>
            <Boodschappen titel="In huis (uit Keep)" regels={b.boodschappen} />
          </section>
        )
      })}

      {laatsteWeg && (
        <div className="ongedaan" role="status">
          <span>{laatsteWeg.recept.titel} weggehaald</span>
          <button className="knop" onClick={() => void wissel(laatsteWeg.batchId, laatsteWeg.recept, false)}>Ongedaan maken</button>
        </div>
      )}

      <Beoordeel vraag={vraag} bezig={bezig} sluit={() => setVraag(null)} bevestig={bevestig} />
    </>
  )
}
