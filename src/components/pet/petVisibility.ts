import { createContext, type Dispatch, type SetStateAction } from 'react'

export type PetVisibility = 'hidden' | 'called' | 'visible'
export const PetVisibilityContext = createContext<readonly [PetVisibility, Dispatch<SetStateAction<PetVisibility>>] | null>(null)
