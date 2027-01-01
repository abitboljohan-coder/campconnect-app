import { describe, expect, it } from 'vitest'
import { aVerifier, slugify } from './regles'

const camping = {
  statut: 'apercu', formule: 'base', gerants: [{}], groupes: [{ heure: new Date(Date.now() + 36e5).toISOString() }],
  signalements: 0, demandes: 0, faux: 6, animations: 3, infos: 9, pins: 4, produits: 0, auto: true, acces_libre: true,
}
const textes = c => aVerifier({ ...camping, ...c }).map(p => p.texte)

describe('aVerifier', () => {
  it('ne dit rien d’un aperçu complet', () => expect(textes()).toEqual([]))
  it('signale une démo sans groupe visible', () => {
    expect(textes({ groupes: [{ heure: '2020-01-01T10:00:00.000Z' }] })[0]).toMatch(/Aucun groupe visible/)
  })
  it('réclame le ménage quand un vrai camping commence', () => {
    expect(textes({ statut: 'client' })).toHaveLength(3)
  })
  it('compare la formule et ce qui est en vente', () => {
    expect(textes({ formule: 'commandes' })[0]).toMatch(/rien en vente/)
    expect(textes({ produits: 2 })[0]).toMatch(/La base/)
  })
  it('laisse tranquille un camping arrêté', () => expect(textes({ statut: 'arrete', gerants: [], infos: 0 })).toEqual([]))
})

it('slugify rend une adresse acceptée par la base', () => {
  expect(slugify('Camping L’Étang  Bleu !')).toBe('camping-l-etang-bleu')
  expect(slugify(`${'a'.repeat(39)} bcd`)).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/)
})
