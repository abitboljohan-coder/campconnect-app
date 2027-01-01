import { describe, expect, it } from 'vitest'
import { avisOuvert, creneauxDuJour, joursReservables, moyenne } from './options'

const tennis = { ouvre: '09:00:00', ferme: '12:30:00', duree: 60 }
const maintenant = { jour: '2027-07-14', heure: '09:30' }

describe('creneauxDuJour', () => {
  it('ne propose que des créneaux entiers, avant la fermeture', () => {
    expect(creneauxDuJour(tennis, '2027-07-15', [], maintenant).map(c => c.heure)).toEqual(['09:00', '10:00', '11:00'])
  })
  it('retire les créneaux déjà commencés aujourd’hui', () => {
    expect(creneauxDuJour(tennis, '2027-07-14', [], maintenant).map(c => c.heure)).toEqual(['10:00', '11:00'])
  })
  it('bloque tout ce qui chevauche une réservation', () => {
    const pris = [
      { jour: '2027-07-15', heure: '09:30:00', fin: '10:30:00', a_moi: false },
      { jour: '2027-07-15', heure: '11:00:00', fin: '12:00:00', a_moi: true },
    ]
    expect(creneauxDuJour(tennis, '2027-07-15', pris, maintenant).map(c => c.etat)).toEqual(['pris', 'pris', 'moi'])
  })
})

it('joursReservables s’arrête au départ', () => {
  expect(joursReservables('2027-07-16', '2027-07-14')).toEqual(['2027-07-14', '2027-07-15', '2027-07-16'])
  expect(joursReservables(null, '2027-07-14')).toHaveLength(7)
})

it('avisOuvert : à partir de la veille du départ', () => {
  expect(avisOuvert('2027-07-16', '2027-07-14')).toBe(false)
  expect(avisOuvert('2027-07-16', '2027-07-15')).toBe(true)
  expect(avisOuvert(null, '2027-07-15')).toBe(false)
})

it('moyenne', () => {
  expect(moyenne([])).toBe(null)
  expect(moyenne([{ note: 5 }, { note: 4 }])).toBe(4.5)
})
