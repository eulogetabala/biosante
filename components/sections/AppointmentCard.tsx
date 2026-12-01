'use client'

import { useState } from 'react'
import { Dialog } from '@base-ui/react/dialog'
import { X } from 'lucide-react'

import { BookingConfirm } from './booking/BookingConfirm'
import { BookingForm, type BookingResult } from './booking/BookingForm'

/**
 * Carte de prise de rendez-vous : visuel arrondi compact d'un côté,
 * formulaire de l'autre. Aucune adresse (elles vivent dans le footer).
 *
 * Le formulaire lui-même vit dans `booking/BookingForm` : il est aussi servi
 * dans la fenêtre ouverte depuis le menu. Cette carte n'ajoute que sa mise en
 * page, le visuel et sa fenêtre de confirmation.
 */
export function AppointmentCard() {
  const [open, setOpen] = useState(false)
  const [result, setResult] = useState<BookingResult | null>(null)

  return (
    <section id="rendez-vous" className="px-5 py-20 lg:px-8 lg:py-28">
      <div className="mx-auto max-w-7xl">
        <div className="soft-card grid overflow-hidden lg:grid-cols-[.85fr_1.15fr]">
          {/* Visuel arrondi, compact */}
          <div className="p-4 sm:p-6 lg:p-7">
            <div className="relative h-64 overflow-hidden rounded-[1.6rem] sm:h-80 lg:h-full lg:min-h-[34rem]">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="https://images.unsplash.com/photo-1631816290138-9f0f79cada3b?auto=format&fit=crop&w=1200&q=90"
                alt="Technicienne de laboratoire au travail"
                className="absolute inset-0 size-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[color-mix(in_oklab,var(--deep)_88%,transparent)] via-[color-mix(in_oklab,var(--deep)_20%,transparent)] to-transparent" />
              <div className="absolute inset-0 rounded-[1.6rem] ring-1 ring-inset ring-white/20" />

              <div className="absolute inset-x-0 bottom-0 p-6 sm:p-8">
                <p className="text-[10px] font-bold uppercase tracking-[.2em] text-accent">
                  Prise de rendez-vous
                </p>
                <p className="mt-3 max-w-xs text-xl font-semibold leading-tight tracking-[-.04em] text-white sm:text-2xl">
                  Un créneau, un prélèvement, un résultat clair.
                </p>
                <div className="mt-5 flex flex-wrap gap-2">
                  {['Réponse rapide', 'Confidentiel'].map((tag) => (
                    <span
                      key={tag}
                      className="rounded-full border border-white/25 bg-white/10 px-3 py-1.5 text-[10px] font-bold uppercase tracking-[.12em] text-white backdrop-blur"
                    >
                      {tag}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Formulaire */}
          <div className="px-6 pb-10 pt-2 sm:px-10 lg:py-14 lg:pl-4 lg:pr-14">
            <div className="max-w-xl">
              <p className="eyebrow">Réserver un créneau</p>
              <h2 className="mt-4 text-3xl font-semibold leading-[1.05] tracking-[-.05em] sm:text-4xl">
                Prenons soin de votre temps.
              </h2>
              <p className="mt-4 text-sm leading-7 text-muted-foreground">
                Remplissez le formulaire, nous vous rappelons pour confirmer.
              </p>

              {/*
                `onDismiss` referme la fenêtre après un « Réessayer » : sans lui
                le panneau resterait affiché sans moyen d'en sortir, puisque le
                formulaire ne revient qu'au rechargement.
              */}
              <BookingForm
                className="mt-8"
                onResult={(next) => {
                  setResult(next)
                  setOpen(true)
                }}
                onDismiss={() => {
                  setResult(null)
                  setOpen(false)
                }}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Confirmation */}
      <Dialog.Root open={open} onOpenChange={setOpen}>
        <Dialog.Portal>
          <Dialog.Backdrop className="modal-backdrop" />
          <Dialog.Popup className="modal-popup">
            <Dialog.Close className="modal-close" aria-label="Fermer">
              <X size={16} />
            </Dialog.Close>

            {result ? (
              <>
                <Dialog.Title className="sr-only">
                  {result.ok ? 'Demande bien reçue' : 'L’envoi n’a pas abouti'}
                </Dialog.Title>
                {/*
                  Une seule boîte de dialogue est ouverte à la fois : le
                  panneau de résultat est rendu ici, sans sa propre fenêtre.
                  Imbriquer deux boîtes superposées empêcherait la fermeture au
                  clavier et piégerait le focus.
                */}
                <BookingConfirm status={result.ok ? 'success' : 'error'} resume={result.resume}>
                  <Dialog.Close className="modal-action">
                    {result.ok ? 'Fermer' : 'Réessayer'}
                  </Dialog.Close>
                </BookingConfirm>
              </>
            ) : null}
          </Dialog.Popup>
        </Dialog.Portal>
      </Dialog.Root>
    </section>
  )
}
