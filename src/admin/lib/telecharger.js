import { versCsv } from './csv'

/** Fait télécharger un tableau, lisible par Excel. */
export function telechargerCsv(nom, entetes, lignes) {
  const a = document.createElement('a')
  a.href = URL.createObjectURL(new Blob([versCsv(entetes, lignes)], { type: 'text/csv;charset=utf-8' }))
  a.download = `${nom}.csv`
  a.click()
  URL.revokeObjectURL(a.href)
}
