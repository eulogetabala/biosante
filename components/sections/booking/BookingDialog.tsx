'use client'

import { useEffect, useState } from 'react'
import { Dialog } from '@base-ui/react/dialog'
import { X } from 'lucide-react'

import { BookingConfirm } from './BookingConfirm'
import { BookingForm, type BookingResult } from './BookingForm'
import type { ExamPreset } from './BookingProvider'

/**
 * Fenêtre de prise de rendez-vous, ouverte depuis le menu.
 *
 * Elle existe pour éviter un détour : le bouton « Rendez-vous » menait à la page
 * contact, où il fallait encore descendre jusqu'au formulaire. Ici le formulaire
 * s'ouvre par-dessus la page en cours, et se referme sans avoir quitté ce qu'on
 * lisait.
 *
 * La fenêtre n'est pas démontée à la fermeture mais seulement masquée : le
 * formulaire à demi rempli survit à une fermeture accidentelle. Un clic à côté
 * ne doit pas coûter la saisie.
 *
 * Seul le résultat est remonté dans un état local plutôt que dans le formulaire :
 * la confirmation remplace le formulaire, et il faut pouvoir y revenir.
 */
export function BookingDialog({
  open,
  onOpenChange,
  preset,
  onPresetApplied,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  preset?: ExamPreset | null
  /** Vide le préréglage une fois repris, pour qu'une « nouvelle demande » parte de zéro. */
  onPresetApplied?: () => void
}) {
  const [result, setResult] = useState<BookingResult | null>(null)
  // Change à chaque « nouvelle demande » : sert de clé pour repartir d'un
  // formulaire vierge, sans en écrire les champs un par un.
  const [round, setRound] = useState(0)

  // Refermer la fenêtre remet le panneau à zéro. Sans cela, rouvrir afficherait
  // la confirmation précédente au lieu d'un formulaire vide.
  useEffect(() => {
    if (!open) setResult(null)
  }, [open])

  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Backdrop className="modal-backdrop" />
        <Dialog.Popup className="booking-popup">
          <Dialog.Close className="modal-close" aria-label="Fermer">
            <X size={16} />
          </Dialog.Close>

          {result ? (
            <>
              {/*
                Le titre reste rendu par la boîte de dialogue, même en
                confirmation : sans lui, l'accessibilité perd le nom de la
                fenêtre et un lecteur d'écran annonce « boîte de dialogue »
                sans dire laquelle.
              */}
              <Dialog.Title className="sr-only">Prise de rendez-vous</Dialog.Title>
              <BookingConfirm status={result.ok ? 'success' : 'error'} resume={result.resume}>
                <button
                  type="button"
                  className="modal-action"
                  onClick={() => {
                    if (result.ok) {
                      setRound((value) => value + 1)
                      setResult(null)
                    } else {
                      setResult(null)
                    }
                  }}
                >
                  {result.ok ? 'Nouvelle demande' : 'Corriger ma demande'}
                </button>
              </BookingConfirm>
            </>
          ) : (
            <>
              <div className="booking-popup__head">
                <p className="eyebrow">Réserver un créneau</p>
                <Dialog.Title className="modal-title mt-3">
                  Prenons soin de votre temps.
                </Dialog.Title>
                <Dialog.Description className="modal-text">
                  Remplissez le formulaire, nous vous rappelons pour confirmer.
                </Dialog.Description>
              </div>

              <BookingForm
                key={round}
                className="booking-popup__form"
                onResult={setResult}
                preset={preset}
                onPresetApplied={onPresetApplied}
              />
            </>
          )}
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  )
}
