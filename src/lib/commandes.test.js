import { existsSync, readFileSync } from 'node:fs'
import { describe, it, expect, vi } from 'vitest'
vi.mock('../supabase', () => ({ supabase: {} }))
import { maintenantParis, ajouterJours, lirePrix, joursPain, estOuvert, totauxParProduit, parFamille, montant, imageProduit, enVente } from './commandes'

const l = (vacancier_id, emplacement, nom, quantite, prix_centimes) =>
  ({ vacancier_id, pseudo: vacancier_id, emplacement, nom, quantite, prix_centimes })

describe('commandes', () => {
  it('devine une image, même avec des accents ou un nom inconnu', () => {
    const image = (nom, type = 'pain') => imageProduit({ nom, type })
    expect(['Pain au chocolat', 'Croissant', 'Pain de campagne', 'Baguette tradition', 'Inconnu'].map(n => image(n))).toEqual(['🍫', '🥐', '🍞', '🥖', '🥖'])
    expect(['Paëlla géante', 'Poulet fermier', 'Soirée surprise'].map(n => image(n, 'repas'))).toEqual(['🥘', '🍗', '🍽️'])
  })
  it('a une image à livrer pour chaque emoji de produit', () => {
    const emojis = [...readFileSync('src/lib/commandes.js', 'utf8').matchAll(/'(\p{Extended_Pictographic})\uFE0F?'/gu)].map(m => m[1])
    expect(emojis.length).toBeGreaterThan(15)
    expect(emojis.filter(e => !existsSync(`public/emoji/${e.codePointAt(0).toString(16)}.webp`))).toEqual([])
  })
  it('ne montre le panier que s’il reste quelque chose à vendre', () => {
    const quand = { jour: '2027-07-14' }
    expect(enVente(null, quand)).toBe(false)
    expect(enVente([{ type: 'pain', actif: false }, { type: 'repas', actif: true, jour: '2027-07-14' }], quand)).toBe(false)
    expect(enVente([{ type: 'repas', actif: true, jour: '2027-07-15' }], quand)).toBe(true)
  })
  it("prend l'heure du camping, pas celle du téléphone", () => {
    expect(maintenantParis(new Date('2027-07-14T22:30:00Z'))).toEqual({ jour: '2027-07-15', heure: '00:30' })
  })
  it('passe les mois et le changement d’heure', () => {
    expect(ajouterJours('2027-07-31', 1)).toBe('2027-08-01')
    expect(ajouterJours('2027-03-27', 1)).toBe('2027-03-28')
  })
  it('lit un prix écrit à la française', () => {
    expect(lirePrix('1,20')).toBe(120)
    expect(lirePrix(' 12 € ')).toBe(1200)
    expect(lirePrix('0.95')).toBe(95)
    for (const faux of ['', 'abc', '-1', '1,234', '1001', null]) expect(lirePrix(faux)).toBeNull()
  })
  it('ne propose aucun jour après le départ', () => {
    const m = { jour: '2027-07-14', heure: '10:00' }
    expect(joursPain('2027-07-16', m)).toEqual(['2027-07-15', '2027-07-16'])
    expect(joursPain('2027-07-14', m)).toEqual([])
    expect(joursPain(null, m)).toHaveLength(7)
  })
  it('saute les jours sans pain', () => {
    const m = { jour: '2027-07-16', heure: '10:00' }   // vendredi
    expect(joursPain('2027-07-20', m, [1, 7])).toEqual(['2027-07-17', '2027-07-20'])
  })
  it("ferme la veille à l'heure limite", () => {
    const p = { heure_limite: '20:00:00' }
    expect(estOuvert(p, '2027-07-15', { jour: '2027-07-14', heure: '19:59' })).toBe(true)
    expect(estOuvert(p, '2027-07-15', { jour: '2027-07-14', heure: '20:00' })).toBe(false)
    expect(estOuvert(p, '2027-07-16', { jour: '2027-07-14', heure: '23:00' })).toBe(true)
    expect(estOuvert(p, '2027-07-14', { jour: '2027-07-14', heure: '08:00' })).toBe(false)
  })
  it('additionne par produit et par famille', () => {
    const lignes = [l('b', '10', 'Croissant', 40, 120), l('a', '2', 'Croissant', 22, 120), l('a', '2', 'Baguette', 1, 130)]
    expect(totauxParProduit(lignes)).toEqual([{ nom: 'Baguette', quantite: 1 }, { nom: 'Croissant', quantite: 62 }])
    expect(parFamille(lignes).map(f => [f.emplacement, f.total])).toEqual([['2', 2770], ['10', 4800]])
    expect(montant(lignes)).toBe(7570)
  })
})
