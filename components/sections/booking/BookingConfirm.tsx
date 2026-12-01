'use client'

import { AlertCircle, CheckCircle2 } from 'lucide-react'

import type { BookingResume } from './BookingForm'

/**
 * Panneau de résultat d'un envoi : confirmation ou échec.
 *
 * Sorti du formulaire parce que les deux contenants l'affichent à des endroits
 * différents — la carte dans sa propre fenêtre, la fenêtre modale en ligne. Le
 * balisage reste ainsi écrit une seule fois.
 *
 * Le bouton d'action est laissé à l'appelant (`children`) : dans une fenêtre il
 * doit refermer la boîte de dialogue, en ligne il remet le formulaire à zéro.
 * Deux comportements qu'un composant unique ne peut pas deviner.
 */
export function BookingConfirm({
  status,
  resume,
  children,
}: {
  status: 'success' | 'error'
  resume: BookingResume | null
  children: React.ReactNode
}) {
  return (
    <div className="text-center">
      {status === 'success' ? (
        <>
          <span className="modal-icon modal-icon--success">
            <CheckCircle2 size={30} />
          </span>
          <p className="modal-title">Demande bien reçue</p>
          <p className="modal-text">
            Votre message est en cours de traitement. Vous serez notifié d’ici peu par notre équipe,
            qui vous rappellera pour confirmer le créneau.
          </p>

          {resume ? (
            <dl className="modal-summary">
              <div>
                <dt>Laboratoire</dt>
                <dd>{resume.labo}</dd>
              </div>
              <div>
                <dt>Date</dt>
                <dd>{resume.date || '—'}</dd>
              </div>
              <div>
                <dt>Créneau</dt>
                <dd>{resume.time ? resume.time.replace(':', 'h') : '—'}</dd>
              </div>
            </dl>
          ) : null}
        </>
      ) : (
        <>
          <span className="modal-icon modal-icon--error">
            <AlertCircle size={30} />
          </span>
          <p className="modal-title">L’envoi n’a pas abouti</p>
          <p className="modal-text">
            Un souci technique a interrompu l’envoi de votre demande. Réessayez dans un instant, ou
            appelez directement le laboratoire — nous vous répondrons tout de suite.
          </p>
        </>
      )}

      {children}
    </div>
  )
}
