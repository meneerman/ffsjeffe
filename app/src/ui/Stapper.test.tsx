import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, expect, test, vi } from 'vitest'
import { Stapper } from './Stapper'

afterEach(cleanup)

test('het getal tikt niet bij openen, wel na een wijziging (ook terug naar het begin)', () => {
  const toon = (waarde: number) => <Stapper naam="eters" icoon="x" waarde={waarde} wijzig={() => {}} />
  const { rerender } = render(toon(2))
  const getal = () => screen.getByLabelText('eters')
  expect(getal().classList.contains('tik')).toBe(false)
  rerender(toon(3))
  expect(getal().classList.contains('tik')).toBe(true)
  rerender(toon(2))
  expect(getal().classList.contains('tik')).toBe(true)
})

test('halve stappen: toont ½ en stopt bij 1', () => {
  const wijzig = vi.fn()
  const { rerender } = render(<Stapper naam="eters" icoon="x" waarde={2.5} stap={0.5} wijzig={wijzig} />)
  expect(screen.getByLabelText('eters').textContent).toBe('2½')
  fireEvent.click(screen.getByRole('button', { name: 'Meer eters' }))
  fireEvent.click(screen.getByRole('button', { name: 'Minder eters' }))
  expect(wijzig.mock.calls).toEqual([[3], [2]])
  rerender(<Stapper naam="eters" icoon="x" waarde={1} stap={0.5} wijzig={wijzig} />)
  expect((screen.getByRole('button', { name: 'Minder eters' }) as HTMLButtonElement).disabled).toBe(true)
})
