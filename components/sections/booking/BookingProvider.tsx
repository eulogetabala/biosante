'use client'

import { createContext, useCallback, useContext, useMemo, useState } from 'react'

import { BookingDialog } from './BookingDialog'

/**
 * Accès partagé à la fenêtre de prise de rendez-vous.
 *
 * Le bouton qui l'ouvre vit dans la barre de navigation, la fenêtre vit dans le
 * layout. Les deux sont frères : aucun ne peut passer de propriété à l'autre
 * sans faire transiter l'état par toute la page.
 *
 * Un contexte évite ce transit. Il évite surtout que chaque bouton d'« appel à
 * l'action » de la page — il y en a plusieurs — doive recevoir et relayer une
 * fonction dont il n'a rien à faire sinon la transmettre.
 *
 * Le contexte est créé avec un ouvert par défaut silencieux plutôt qu'avec
 * `null` : une page oubliée hors du fournisseur verra son bouton sans effet,
 * au lieu de faire échouer le rendu entier sur une erreur de contexte manquant.
 */
type BookingContextValue = {
  /** Ouvre la fenêtre ; `examIds` pré-coche des examens du catalogue. */
  open: (examIds?: string[]) => void
}

const BookingContext = createContext<BookingContextValue>({ open: () => {} })

/**
 * Examens à ajouter au formulaire. Le compteur `nonce` change à chaque
 * ouverture : demander deux fois le même examen doit quand même être vu.
 */
export type ExamPreset = { ids: string[]; nonce: number }

/** Ouvre le formulaire de rendez-vous depuis n'importe quel bouton du site. */
export function useBooking() {
  return useContext(BookingContext)
}

export function BookingProvider({ children }: { children: React.ReactNode }) {
  const [isOpen, setOpen] = useState(false)
  const [preset, setPreset] = useState<ExamPreset | null>(null)

  const open = useCallback((examIds?: string[]) => {
    // Appelé comme gestionnaire de clic, `open` reçoit l'événement : on ne
    // retient qu'un vrai tableau d'identifiants.
    if (Array.isArray(examIds) && examIds.length > 0) {
      setPreset((previous) => ({ ids: examIds, nonce: (previous?.nonce ?? 0) + 1 }))
    }
    setOpen(true)
  }, [])

  // La valeur est mémorisée : sans cela, chaque rendu du fournisseur — donc de
  // toute la page — recreerait l'objet et ferait re-rendre tous les
  // consommateurs pour rien.
  const value = useMemo(() => ({ open }), [open])

  return (
    <BookingContext.Provider value={value}>
      {children}
      {/*
        La fenêtre est montée une fois pour tout le site, et non dans la barre
        de navigation : le menu mobile se démonte à chaque fermeture, ce qui
        aurait effacé le formulaire en cours de saisie.
      */}
      <BookingDialog
        open={isOpen}
        onOpenChange={setOpen}
        preset={preset}
        onPresetApplied={() => setPreset(null)}
      />
    </BookingContext.Provider>
  )
}
