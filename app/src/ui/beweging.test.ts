import { expect, test } from 'vitest'
import { beslis, veegtWeg } from './beweging'

test('beslis: ver genoeg of snel genoeg gesleept', () => {
  expect(beslis(101, 0)).toBe('erbij')
  expect(beslis(-101, 0)).toBe('nee')
  expect(beslis(30, 600)).toBe('erbij')
  expect(beslis(-30, -600)).toBe('nee')
  expect(beslis(50, 100)).toBeNull()
  expect(beslis(100, 0)).toBeNull()
})

test('wegvegen: ver genoeg, of een snelle veeg van minstens 60 px; nooit een tikje of naar rechts', () => {
  expect(veegtWeg(-130, 0)).toBe(true)
  expect(veegtWeg(-70, -800)).toBe(true)
  expect(veegtWeg(-40, -2000)).toBe(false)
  expect(veegtWeg(-90, -100)).toBe(false)
  expect(veegtWeg(160, 900)).toBe(false)
  expect(veegtWeg(-70, 800)).toBe(false)
})
