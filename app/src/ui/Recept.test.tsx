import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { gerecht, ing, recept, menuMet } from '../core/testdata'
import type { Menu } from '../core/types'
import App from './App'
import { NepRepo, PASTA, WRAPS } from './nepRepo'
import { ReceptPagina } from './Recept'
import type { AppData } from './useData'

beforeEach(() => localStorage.clear())
afterEach(() => { cleanup(); vi.unstubAllGlobals() })

const MENU: Menu = menuMet([gerecht(PASTA, 3)], {}, { id: 'R1', door: 'P' })

/** Standaard staat PASTA in het concept (Plannen); met `menu` is het juist al vastgezet. */
async function data(menu: Menu | null = null): Promise<AppData> {
  const repo = new NepRepo()
  const concept = menu ? null : { concept: { gerechten: MENU.batches[0].gerechten, sinds: '2026-11-21T09:00:00.000Z', door: 'P' }, sha: 'c' }
  return { ...(await repo.recepten()), menu: menu ? { menu, sha: 's' } : null, instellingen: { huishouden: 2 }, keepStatus: null, concept }
}
const recept2 = (d: AppData, id = PASTA) => d.recepten.find((r) => r.id === id)!

test('kop, chips, benodigdheden, geschaalde ingrediënten, voorbereiding en bereiding', async () => {
  const d = await data(MENU)
  render(<ReceptPagina recept={recept2(d)} data={d} repo={new NepRepo()} naam="Menno" />)
  expect(screen.getByRole('heading', { level: 1 }).textContent).toBe(PASTA)
  expect(screen.getByText('25 min')).toBeTruthy()
  expect(screen.getByLabelText('eters').textContent).toBe('3')
  expect(within(screen.getByRole('list', { name: 'Benodigdheden' })).getByText('knoflookpers')).toBeTruthy()
  expect(screen.getByText('300 g pasta')).toBeTruthy()
  expect(screen.getByRole('checkbox', { name: 'Snijd 1,5 zalmfilets in blokjes van 2 cm.' })).toBeTruthy()
  expect(screen.getByText('Kook 300 g pasta beetgaar volgens de verpakking.')).toBeTruthy()
  expect(screen.getByText('Lekker met wat citroenrasp erover.').closest('details')!.open).toBe(false)
  expect(screen.getByText('Notities bij dit recept')).toBeTruthy()
})

test('stappen afvinken: huidige stap uitgelicht, voortgang, onthouden', async () => {
  const d = await data()
  const { unmount } = render(<ReceptPagina recept={recept2(d)} data={d} repo={new NepRepo()} naam="Menno" />)
  expect(screen.getByText('Stap 1 van 6')).toBeTruthy()
  const stappen = () => screen.getAllByRole('button', { name: /^Stap \d+:/ })
  expect(stappen()[0].getAttribute('aria-current')).toBe('step')
  await userEvent.click(stappen()[0])
  expect(stappen()[0].getAttribute('aria-pressed')).toBe('true')
  expect(stappen()[1].getAttribute('aria-current')).toBe('step')
  expect(screen.getByText('Stap 2 van 6')).toBeTruthy()
  unmount()
  render(<ReceptPagina recept={recept2(d)} data={d} repo={new NepRepo()} naam="Menno" />)
  expect(screen.getByText('Stap 2 van 6')).toBeTruthy()
  for (const s of stappen().slice(1)) await userEvent.click(s)
  expect(screen.getByText('Klaar. Eet smakelijk!')).toBeTruthy()
})

test('− + past het menu-concept aan', async () => {
  const d = await data()
  render(<ReceptPagina recept={recept2(d)} data={d} repo={new NepRepo()} naam="Menno" />)
  await userEvent.click(screen.getByRole('button', { name: 'Meer eters' }))
  await userEvent.click(screen.getByRole('button', { name: 'Meer eters' }))
  expect(screen.getByText('400 g pasta')).toBeTruthy()
  const c = JSON.parse(localStorage.getItem('ffsjeffe.concept')!)
  expect(c.gerechten[0]).toMatchObject({ receptId: PASTA, eters: 4 })
})

test('recept niet op het menu: standaard eters, concept blijft onaangeroerd', async () => {
  const d = await data()
  render(<ReceptPagina recept={recept2(d, WRAPS)} data={d} repo={new NepRepo()} naam="Menno" />)
  expect(screen.getByLabelText('eters').textContent).toBe('2')
  await userEvent.click(screen.getByRole('button', { name: 'Meer eters' }))
  await userEvent.click(screen.getByRole('button', { name: 'Meer eters' }))
  expect(screen.getByLabelText('eters').textContent).toBe('3')
  expect(localStorage.getItem('ffsjeffe.concept')).toBeNull()
})

test('afvinken wordt doorgestreept en onthouden per ronde', async () => {
  const d = await data()
  const { unmount } = render(<ReceptPagina recept={recept2(d)} data={d} repo={new NepRepo()} naam="Menno" />)
  await userEvent.click(screen.getByRole('checkbox', { name: '300 g pasta' }))
  expect((screen.getByRole('checkbox', { name: '300 g pasta' }) as HTMLInputElement).checked).toBe(true)
  unmount()
  render(<ReceptPagina recept={recept2(d)} data={d} repo={new NepRepo()} naam="Menno" />)
  expect((screen.getByRole('checkbox', { name: '300 g pasta' }) as HTMLInputElement).checked).toBe(true)
  cleanup()
  const nieuweRonde = await data(menuMet([gerecht(PASTA, 3)], {}, { id: 'R2', door: 'P' }))
  render(<ReceptPagina recept={recept2(nieuweRonde)} data={nieuweRonde} repo={new NepRepo()} naam="Menno" />)
  expect((screen.getByRole('checkbox', { name: '300 g pasta' }) as HTMLInputElement).checked).toBe(false)
})

test('bronlink alleen bij http(s)', async () => {
  const d = await data()
  render(<ReceptPagina recept={recept2(d)} data={d} repo={new NepRepo()} naam="Menno" />)
  expect(screen.getByRole('link', { name: /Origineel recept/ }).getAttribute('href')).toBe('https://example.com/pasta-zalm')
  cleanup()
  render(<ReceptPagina recept={recept2(d, WRAPS)} data={d} repo={new NepRepo()} naam="Menno" />)
  expect(screen.queryByRole('link', { name: /Origineel recept/ })).toBeNull()
})

test('scherm blijft aan: aangevraagd, label zichtbaar, opnieuw na terugkeren, vrijgegeven', async () => {
  const release = vi.fn().mockResolvedValue(undefined)
  const lock = { release, released: false, addEventListener: vi.fn() }
  const request = vi.fn().mockResolvedValue(lock)
  vi.stubGlobal('navigator', { ...navigator, wakeLock: { request } })
  const d = await data()
  const { unmount } = render(<ReceptPagina recept={recept2(d)} data={d} repo={new NepRepo()} naam="Menno" />)
  await vi.waitFor(() => expect(request).toHaveBeenCalledWith('screen'))
  expect(await screen.findByText('scherm blijft aan')).toBeTruthy()
  lock.released = true // de browser geeft hem vrij als je de app even verlaat
  Object.defineProperty(document, 'visibilityState', { value: 'visible', configurable: true })
  document.dispatchEvent(new Event('visibilitychange'))
  await vi.waitFor(() => expect(request).toHaveBeenCalledTimes(2))
  unmount()
  await vi.waitFor(() => expect(release).toHaveBeenCalled())
})

test('zonder wake lock geen fout', async () => {
  vi.stubGlobal('navigator', { ...navigator, wakeLock: undefined })
  const d = await data()
  render(<ReceptPagina recept={recept2(d)} data={d} repo={new NepRepo()} naam="Menno" />)
  expect(screen.getByRole('heading', { level: 1 })).toBeTruthy()
})

test('app toont de kookpagina via #/recept/<titel> en onbekend recept netjes', async () => {
  localStorage.setItem('ffsjeffe.verbinding', JSON.stringify({ owner: 'o', repo: 'r', token: 't', naam: 'Menno' }))
  location.hash = `#/recept/${encodeURIComponent(PASTA)}`
  render(<App maakRepo={() => new NepRepo()} />)
  expect((await screen.findByRole('heading', { level: 1 })).textContent).toBe(PASTA)
  cleanup()
  location.hash = '#/recept/bestaat-niet'
  render(<App maakRepo={() => new NepRepo()} />)
  expect(await screen.findByText(/Recept niet gevonden/)).toBeTruthy()
  location.hash = ''
})

test('batchgerecht: porties, eters en avonden los te plussen, hoeveelheden kloppen', async () => {
  const repo = new NepRepo()
  repo.recepten_.push(recept('Bolognesesaus', [ing('half om half gehakt', 750, 'g')], { porties: 12, avonden: 3, stappen: ['Bak {750 g} gehakt 8 min.'] }))
  const d: AppData = { ...(await repo.recepten()), menu: null, instellingen: { huishouden: 4 }, keepStatus: null, concept: { concept: { gerechten: [gerecht('Bolognesesaus', 4, { avonden: 3 })], sinds: '2026-11-21T09:00:00.000Z', door: 'P' }, sha: 'c' } }
  render(<ReceptPagina recept={recept2(d, 'Bolognesesaus')} data={d} repo={new NepRepo()} naam="Menno" />)
  expect(screen.getByText('12 porties')).toBeTruthy()
  expect(screen.getByText('750 g half om half gehakt')).toBeTruthy()
  expect(screen.getByText('Bak 750 g gehakt 8 min.')).toBeTruthy()
  await userEvent.click(screen.getByRole('button', { name: 'Minder avonden' }))
  expect(screen.getByText('8 porties')).toBeTruthy()
  expect(screen.getByText('500 g half om half gehakt')).toBeTruthy()
  await userEvent.click(screen.getByRole('button', { name: 'Minder eters' }))
  await userEvent.click(screen.getByRole('button', { name: 'Minder eters' }))
  expect(screen.getByText('6 porties')).toBeTruthy()
  expect(JSON.parse(localStorage.getItem('ffsjeffe.concept')!).gerechten[0]).toMatchObject({ eters: 3, avonden: 2 })
})

test('recept niet op het menu: begint op de standaard avonden van het recept', async () => {
  const repo = new NepRepo()
  repo.recepten_.push(recept('Soep', [ing('linzen', 400, 'g')], { porties: 8, avonden: 2 }))
  const d: AppData = { ...(await repo.recepten()), menu: null, instellingen: { huishouden: 4 }, keepStatus: null, concept: null }
  render(<ReceptPagina recept={recept2(d, 'Soep')} data={d} repo={new NepRepo()} naam="Menno" />)
  expect(screen.getByText('8 porties')).toBeTruthy()
  expect(screen.getByLabelText('avonden').textContent).toBe('2')
  expect(localStorage.getItem('ffsjeffe.concept')).toBeNull()
})

test('gewoon gerecht (1 avond) toont geen porties-chip', async () => {
  const d = await data()
  render(<ReceptPagina recept={recept2(d)} data={d} repo={new NepRepo()} naam="Menno" />)
  expect(screen.queryByText(/^\d+ porties$/)).toBeNull()
})

test('terug naar het origineel zet eters × avonden op de porties van het recept', async () => {
  const repo = new NepRepo()
  repo.recepten_.push(recept('Bolognesesaus', [ing('half om half gehakt', 750, 'g')], { porties: 12, avonden: 3 }))
  const d: AppData = { ...(await repo.recepten()), menu: null, instellingen: { huishouden: 4 }, keepStatus: null, concept: { concept: { gerechten: [gerecht('Bolognesesaus', 4, { avonden: 4 })], sinds: '2026-11-21T09:00:00.000Z', door: 'P' }, sha: 'c' } }
  render(<ReceptPagina recept={recept2(d, 'Bolognesesaus')} data={d} repo={new NepRepo()} naam="Menno" />)
  expect(screen.getByText('1000 g half om half gehakt')).toBeTruthy()
  await userEvent.click(screen.getByRole('button', { name: 'Origineel (12 porties)' }))
  expect(screen.getByText('750 g half om half gehakt')).toBeTruthy()
  expect(screen.getByLabelText('avonden').textContent).toBe('3')
  expect(screen.queryByRole('button', { name: /Origineel/ })).toBeNull()
})

test('origineel bij een gewoon recept van 2 porties: 2 eters, 1 avond', async () => {
  const d = await data()
  render(<ReceptPagina recept={recept2(d, WRAPS)} data={d} repo={new NepRepo()} naam="Menno" />)
  await userEvent.click(screen.getByRole('button', { name: 'Origineel (4 porties)' }))
  expect(screen.getByLabelText('eters').textContent).toBe('4')
  expect(screen.queryByRole('button', { name: /Origineel/ })).toBeNull()
})

test('invriesbaar recept toont een chip, ander niet', async () => {
  const repo = new NepRepo()
  repo.recepten_.push(recept('Soep', [ing('linzen', 400, 'g')], { invriezen: true }))
  const d: AppData = { ...(await repo.recepten()), menu: null, instellingen: { huishouden: 4 }, keepStatus: null, concept: null }
  render(<ReceptPagina recept={recept2(d, 'Soep')} data={d} repo={new NepRepo()} naam="Menno" />)
  expect(screen.getByText('❄ Invriesbaar')).toBeTruthy()
  cleanup()
  render(<ReceptPagina recept={recept2(d, PASTA)} data={d} repo={new NepRepo()} naam="Menno" />)
  expect(screen.queryByText('❄ Invriesbaar')).toBeNull()
})

test('vooraf staat als chip bij de bereidingstijd', async () => {
  const d = await data()
  const r = { ...recept2(d), vooraf: 'een nacht weken' }
  render(<ReceptPagina recept={r} data={d} repo={new NepRepo()} naam="Menno" />)
  expect(screen.getByText('⏳ 1 dag van tevoren: een nacht weken')).toBeTruthy()
})

test('zonder vooraf geen chip', async () => {
  const d = await data()
  render(<ReceptPagina recept={recept2(d)} data={d} repo={new NepRepo()} naam="Menno" />)
  expect(screen.queryByText(/Vooraf/)).toBeNull()
})

test('slepen over de ingrediëntvinkjes vinkt meerdere regels in één keer af', async () => {
  const d = await data()
  render(<ReceptPagina recept={recept2(d)} data={d} repo={new NepRepo()} naam="Menno" />)
  const lijst = screen.getAllByRole('list').find((l) => l.classList.contains('vinklijst'))!
  const vakken = within(lijst).getAllByRole('checkbox') as HTMLInputElement[]
  const rijen = vakken.map((v) => v.closest('li')!) as HTMLElement[]
  document.elementFromPoint = ((_x: number, y: number) => rijen[Math.min(rijen.length - 1, Math.floor(y / 50))].querySelector('input')) as typeof document.elementFromPoint
  fireEvent.pointerDown(vakken[0], { clientX: 10, clientY: 5, pointerId: 1, button: 0 })
  fireEvent.pointerMove(vakken[0], { clientX: 10, clientY: 2 * 50 + 5, pointerId: 1 })
  fireEvent.pointerUp(vakken[0], { pointerId: 1 })
  expect(vakken.slice(0, 3).every((v) => v.checked)).toBe(true)
  expect(vakken.slice(3).some((v) => v.checked)).toBe(false)
})

test('winkeliconen: wat niet bij Lidl of de Albert Heijn te koop is, met een streep', async () => {
  const d = await data()
  render(<ReceptPagina recept={recept2(d)} data={d} repo={new NepRepo()} naam="Menno" />)
  expect(screen.getByLabelText('Niet bij Lidl: zalmfilet, spinazie')).toBeTruthy()
  expect(screen.getByLabelText('Niet bij Albert Heijn: spinazie')).toBeTruthy()
  const rij = (t: RegExp) => screen.getAllByRole('checkbox').find((c) => t.test(c.getAttribute('aria-label') ?? ''))!.closest('li')!
  expect(within(rij(/zalmfilet/)).getByLabelText('Niet bij Lidl')).toBeTruthy()
  expect(within(rij(/zalmfilet/)).queryByLabelText('Niet bij Albert Heijn')).toBeNull()
  expect(within(rij(/spinazie/)).getByLabelText('Niet bij Lidl')).toBeTruthy()
  expect(within(rij(/spinazie/)).getByLabelText('Niet bij Albert Heijn')).toBeTruthy()
  expect(within(rij(/crème fraîche/)).queryByLabelText(/Niet bij/)).toBeNull()
})

test('een recept waarvan alles bij Lidl te koop is, heeft geen winkeliconen', async () => {
  const d = await data()
  render(<ReceptPagina recept={recept2(d, WRAPS)} data={d} repo={new NepRepo()} naam="Menno" />)
  expect(screen.queryByLabelText(/Niet bij/)).toBeNull()
})

test('beoordeling staat bij het recept, alleen als die er is', async () => {
  const zonder = await data(MENU)
  render(<ReceptPagina recept={recept2(zonder)} data={zonder} repo={new NepRepo()} naam="Menno" />)
  expect(screen.queryByLabelText(/^Beoordeling/)).toBeNull()
  cleanup()
  const met = await data({ ...MENU, beoordelingen: { [PASTA]: 4 } })
  render(<ReceptPagina recept={recept2(met)} data={met} repo={new NepRepo()} naam="Menno" />)
  expect(screen.getByLabelText('Beoordeling 4 van 5').textContent).toMatch(/★★★★☆/)
  cleanup()
  const nul = await data({ ...MENU, beoordelingen: { [PASTA]: 0 } })
  render(<ReceptPagina recept={recept2(nul)} data={nul} repo={new NepRepo()} naam="Menno" />)
  expect(screen.getByLabelText('Beoordeling 0 van 5')).toBeTruthy()
})

async function metVoorbereiding(voorbereiding: string[]) {
  const d = await data()
  return { d, r: { ...recept2(d), voorbereiding } }
}
const toon = (d: AppData, r: AppData['recepten'][number]) => render(<ReceptPagina recept={r} data={d} repo={new NepRepo()} naam="Menno" />)

test('voorbereiding met "Vooraf:" staat in twee blokken, zonder voorvoegsel, vinkjes houden hun nummer', async () => {
  const { d, r } = await metVoorbereiding(['Vooraf: snijd de kip.', 'vooraf: marineer de kip.', 'Snijd de tomaten.'])
  const { unmount } = toon(d, r)
  const vooraf = screen.getByRole('list', { name: 'Voorbereiding · 1 dag van tevoren' })
  expect(within(vooraf).getAllByRole('checkbox').map((c) => c.getAttribute('aria-label'))).toEqual(['Snijd de kip.', 'Marineer de kip.'])
  const dag = screen.getByRole('list', { name: 'Voorbereiding' })
  await userEvent.click(within(dag).getByRole('checkbox', { name: 'Snijd de tomaten.' }))
  const sleutel = Object.keys(localStorage).find((k) => k.startsWith('ffsjeffe.koken.'))!
  expect(JSON.parse(localStorage.getItem(sleutel)!).v).toEqual([2])
  unmount()
  toon(d, r)
  expect((screen.getByRole('checkbox', { name: 'Snijd de tomaten.' }) as HTMLInputElement).checked).toBe(true)
})

test('alleen vooraf-regels: geen tweede blok "Voorbereiding"', async () => {
  const { d, r } = await metVoorbereiding(['Vooraf: week de erwten.'])
  toon(d, r)
  expect(screen.getByRole('list', { name: 'Voorbereiding · 1 dag van tevoren' })).toBeTruthy()
  expect(screen.queryByText('Voorbereiding')).toBeNull()
})

test('zonder vooraf-regels geen kopjes', async () => {
  const { d, r } = await metVoorbereiding(['Snijd de tomaten.'])
  toon(d, r)
  expect(screen.queryByText(/van tevoren/)).toBeNull()
  expect(screen.getByText('Voorbereiding')).toBeTruthy()
  expect(screen.getByRole('checkbox', { name: 'Snijd de tomaten.' })).toBeTruthy()
})

test('de chip noemt "1 dag van tevoren" in plaats van "Vooraf"', async () => {
  const d = await data()
  toon(d, { ...recept2(d), vooraf: 'een nacht marineren' })
  expect(screen.getByText('⏳ 1 dag van tevoren: een nacht marineren')).toBeTruthy()
})

const metStappen = async (stappen: string[], onderdelen: { naam: string; vanaf: number }[] = []) => {
  const d = await data()
  return { d, r: { ...recept2(d), stappen, onderdelen } }
}

test('bereiding per onderdeel: kopjes, doorlopende nummering, voortgang over alles', async () => {
  const { d, r } = await metStappen(['Roer de saus.', 'Rijg de spiesen.', 'Gril de spiesen.'], [{ naam: 'Saus', vanaf: 0 }, { naam: 'Souvlaki', vanaf: 1 }])
  toon(d, r)
  expect(within(screen.getByRole('list', { name: 'Saus' })).getAllByRole('button')).toHaveLength(1)
  const tweede = within(screen.getByRole('list', { name: 'Souvlaki' })).getAllByRole('button')
  expect(tweede.map((b) => b.getAttribute('aria-label'))).toEqual(['Stap 2: Rijg de spiesen.', 'Stap 3: Gril de spiesen.'])
  expect(screen.getByRole('heading', { level: 2, name: 'Souvlaki' })).toBeTruthy()
  await userEvent.click(screen.getByRole('button', { name: /^Stap 1:/ }))
  expect(screen.getByText('Stap 2 van 3')).toBeTruthy()
  expect(tweede[0].getAttribute('aria-current')).toBe('step')
})

test('stappen vóór het eerste kopje blijven staan', async () => {
  const { d, r } = await metStappen(['Verwarm de pan.', 'Roer de saus.'], [{ naam: 'Saus', vanaf: 1 }])
  toon(d, r)
  expect(screen.getAllByRole('button', { name: /^Stap \d+:/ })).toHaveLength(2)
})

test('Tegelijk staat als aparte kleine regel bij de stap, geschaald', async () => {
  const { d, r } = await metStappen(['Gril de spiesen 7 min. Tegelijk: bak {4} pitabroodjes (stap 2).', 'Bak ze.'])
  toon(d, r)
  const knop = screen.getByRole('button', { name: /^Stap 1:/ })
  expect(knop.querySelector('.stap-tekst')!.firstChild!.textContent).toBe('Gril de spiesen 7 min.')
  expect(knop.querySelector('.tegelijk')!.textContent).toBe('⇄ Tegelijk: bak 3 pitabroodjes (stap 2).')
  expect(screen.getByRole('button', { name: /^Stap 2:/ }).querySelector('.tegelijk')).toBeNull()
})

test('een half persoon erbij: hoeveelheden en porties rekenen mee', async () => {
  const d = await data()
  render(<ReceptPagina recept={recept2(d)} data={d} repo={new NepRepo()} naam="Menno" />)
  await userEvent.click(screen.getByRole('button', { name: 'Meer eters' }))
  expect(screen.getByLabelText('eters').textContent).toBe('3½')
  expect(screen.getByText('350 g pasta')).toBeTruthy()
  expect(JSON.parse(localStorage.getItem('ffsjeffe.concept')!).gerechten[0].eters).toBe(3.5)
})

test('terug in een recept waar je mee bezig was: meteen naar de huidige stap, een nieuw recept begint bovenaan', async () => {
  const d = await data()
  const gescrold: Element[] = []
  const origineel = Element.prototype.scrollIntoView
  Element.prototype.scrollIntoView = function (this: Element) { gescrold.push(this) }
  try {
    const { unmount } = render(<ReceptPagina recept={recept2(d)} data={d} repo={new NepRepo()} naam="Menno" />)
    expect(gescrold).toHaveLength(0)
    await userEvent.click(screen.getAllByRole('button', { name: /^Stap \d+:/ })[0])
    await userEvent.click(screen.getAllByRole('button', { name: /^Stap \d+:/ })[1])
    expect(gescrold).toHaveLength(0)
    unmount()
    render(<ReceptPagina recept={recept2(d)} data={d} repo={new NepRepo()} naam="Menno" />)
    expect(gescrold).toHaveLength(1)
    expect(gescrold[0].querySelector('[aria-current="step"]')!.getAttribute('aria-label')).toMatch(/^Stap 3:/)
  } finally {
    Element.prototype.scrollIntoView = origineel
  }
})
