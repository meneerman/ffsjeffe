import { afterEach, beforeEach, expect, test } from 'vitest'
import { herstelPlek, TERUG_BINNEN, volgPlek } from './plek'

let stop = () => {}
beforeEach(() => { localStorage.clear(); history.replaceState(null, '', '#/') })
afterEach(() => stop())

const opnieuwGestart = () => history.replaceState(null, '', location.pathname)

test('na een herstart kom je terug in het recept van daarnet', () => {
  stop = volgPlek()
  location.hash = '#/recept/Pasta%20zalm'
  window.dispatchEvent(new HashChangeEvent('hashchange'))
  opnieuwGestart()
  herstelPlek()
  expect(location.hash).toBe('#/recept/Pasta%20zalm')
})

test('na lang weg zijn, of als je zelf naar het menu ging, begin je bij het menu', () => {
  stop = volgPlek()
  location.hash = '#/recept/Pasta'
  window.dispatchEvent(new HashChangeEvent('hashchange'))
  opnieuwGestart()
  herstelPlek(Date.now() + TERUG_BINNEN + 1)
  expect(location.hash).toBe('')

  location.hash = '#/'
  window.dispatchEvent(new HashChangeEvent('hashchange'))
  opnieuwGestart()
  herstelPlek()
  expect(location.hash).toBe('')
})

test('een link naar een andere pagina gaat voor', () => {
  stop = volgPlek()
  location.hash = '#/recept/Pasta'
  window.dispatchEvent(new HashChangeEvent('hashchange'))
  history.replaceState(null, '', '#/recepten')
  herstelPlek()
  expect(location.hash).toBe('#/recepten')
})
