import { createContext, useContext } from 'react'

/** { campings, comptes, demandes, recharger, ouvrir, session } */
export const DirectionContexte = createContext(null)
export const useDirection = () => useContext(DirectionContexte)
