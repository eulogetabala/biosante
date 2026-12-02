'use client'

import { useEffect, useRef, useState } from 'react'
import { ArrowLeft, ArrowRight, Loader2, Pencil, ShieldCheck } from 'lucide-react'

import { EXAM_SEPARATOR, examById, poles } from '@/lib/exams'
import { countries, defaultCountry, flagEmoji, labos, services, timeSlotGroups } from '@/lib/site'

import { BookingConfirm } from './BookingConfirm'
import type { ExamPreset } from './BookingProvider'
import { ExamBrowser } from './ExamBrowser'

/**
 * Réception Netlify Forms.
 *
 * Ce n'est pas une route Next : c'est le squelette statique `public/__forms.html`.
 * Netlify n'intercepte les envois que sur un fichier réellement statique — un POST
 * vers « / » serait capté par le rendu Next et la demande serait perdue.
 *
 * Netlify se charge de l'email d'alerte. Les données sont ensuite recopiées dans
 * Firestore par un webhook sortant (`/api/forms`), ce qui alimente l'espace
 * d'administration.
 */
const NETLIFY_ENDPOINT = '/__forms.html'

export type BookingStatus = 'idle' | 'sending' | 'success' | 'error'

export type BookingResume = {
  labo: string
  date: string
  time: string
}

/** Ce qu'un envoi a produit, transmis au parent s'il veut l'afficher lui-même. */
export type BookingResult = { ok: boolean; resume: BookingResume | null }

type Props = {
  /** Classes du `<form>` : la carte borne la largeur, la fenêtre la laisse libre. */
  className?: string
  /**
   * Si fourni, le parent prend en charge l'affichage du résultat et le
   * formulaire ne montre rien lui-même. C'est ce qui permet à la carte de
   * conserver sa fenêtre de confirmation sans que la fenêtre modale imbrique
   * deux boîtes de dialogue.
   */
  onResult?: (result: BookingResult) => void
  /** Appelé par le bouton de la confirmation affichée en ligne. */
  onDismiss?: () => void
  /** Examens à pré-cocher, transmis par un bouton « Réserver » du catalogue. */
  preset?: ExamPreset | null
  onPresetApplied?: () => void
}

const serviceOfPole = new Map(poles.map((pole) => [pole.id, pole.service ?? pole.name]))

const HOME_SAMPLING = 'Prélèvement à domicile'

/**
 * Service transmis à l'administration, déduit des examens choisis : celui du
 * premier examen hors bilan, à défaut celui du premier bilan. Vide si aucun
 * examen n'est choisi — le patient le précise alors lui-même.
 */
function inferService(ids: string[]): string {
  const chosen = ids.map((id) => examById.get(id)).filter((exam) => !!exam)
  const first = chosen.find((exam) => exam.pole !== 'bilans') ?? chosen[0]
  return first ? (serviceOfPole.get(first.pole) ?? '') : ''
}

/**
 * Le formulaire de prise de rendez-vous, à lui seul.
 *
 * Extrait de la carte pour être servable à deux endroits : la section de la
 * page contact, et la fenêtre ouverte depuis le bouton « Rendez-vous » du menu.
 * Deux copies du même formulaire auraient divergé au premier champ ajouté.
 */
export function BookingForm({ className, onResult, onDismiss, preset, onPresetApplied }: Props) {
  const [status, setStatus] = useState<BookingStatus>('idle')
  const [step, setStep] = useState<1 | 2>(1)
  const [site, setSite] = useState(labos[0].id)
  const [dial, setDial] = useState(defaultCountry.dial)
  const [examIds, setExamIds] = useState<string[]>([])
  // Choisi à la main, seulement quand aucun examen ne permet de le déduire.
  const [manualService, setManualService] = useState('')
  const [atHome, setAtHome] = useState(false)
  const [resume, setResume] = useState<BookingResume | null>(null)
  const formRef = useRef<HTMLFormElement>(null)

  const inferred = inferService(examIds)
  const service = atHome ? HOME_SAMPLING : inferred || manualService
  const examNames = examIds.map((id) => examById.get(id)?.name).filter(Boolean) as string[]

  /** Change d'étape et ramène le haut du formulaire à l'écran. */
  function goTo(next: 1 | 2) {
    setStep(next)
    requestAnimationFrame(() => {
      const form = formRef.current
      if (!form) return
      form.scrollTop = 0
      if (form.getBoundingClientRect().top < 0) form.scrollIntoView({ block: 'start', behavior: 'smooth' })
      const target = form.querySelector<HTMLElement>(next === 2 ? 'input[name="name"]' : 'input[type="search"]')
      target?.focus({ preventScroll: true })
    })
  }

  // Examens demandés depuis le catalogue : ajoutés à ceux déjà cochés, puis
  // passage direct à l'étape 2, puisque le choix est déjà fait.
  useEffect(() => {
    if (!preset) return
    setExamIds((current) => [...current, ...preset.ids.filter((id) => !current.includes(id) && examById.has(id))])
    setStep(2)
    onPresetApplied?.()
    // Seul un nouveau préréglage doit déclencher l'ajout.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [preset?.nonce])

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = event.currentTarget
    const formData = new FormData(form)

    // Résumé affiché dans la confirmation, capturé avant le reset du formulaire.
    const laboId = String(formData.get('labo') ?? '')
    const captured: BookingResume = {
      labo: labos.find((labo) => labo.id === laboId)?.short ?? '—',
      date: String(formData.get('date') ?? ''),
      time: String(formData.get('time') ?? ''),
    }
    setResume(captured)
    setStatus('sending')

    // Encodage explicite, champ par champ, plutôt qu'un envoi FormData brut :
    // le corps envoyé reste ainsi un formulaire classique, ce qu'attend Netlify.
    const body = new URLSearchParams()
    formData.forEach((value, key) => {
      if (typeof value === 'string') body.append(key, value)
    })
    // Objet de l'email d'alerte envoyé par Netlify à contact@grbiosante.com :
    // Netlify l'utilise tel quel quand le formulaire a un champ `subject`. On y
    // met de quoi trier la boîte sans ouvrir le message.
    const slot = captured.date ? `${captured.date}${captured.time ? ` à ${captured.time}` : ''}` : ''
    body.set(
      'subject',
      ['Rendez-vous', String(formData.get('name') ?? '').trim(), captured.labo, slot]
        .filter(Boolean)
        .join(' · '),
    )

    try {
      const response = await fetch(NETLIFY_ENDPOINT, {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: body.toString(),
      })
      if (!response.ok) throw new Error(`Envoi refusé (${response.status})`)

      form.reset()
      setSite(labos[0].id)
      setDial(defaultCountry.dial)
      setExamIds([])
      setManualService('')
      setAtHome(false)
      setStep(1)
      setStatus('success')
      onResult?.({ ok: true, resume: captured })
    } catch {
      setStatus('error')
      onResult?.({ ok: false, resume: null })
    }
  }

  // Le parent gère l'affichage : on lui laisse la main sans rien superposer.
  if (onResult && (status === 'success' || status === 'error')) return null

  if (!onResult && (status === 'success' || status === 'error')) {
    return (
      <BookingConfirm status={status} resume={resume}>
        <button
          type="button"
          className="modal-action"
          onClick={() => {
            setStatus('idle')
            onDismiss?.()
          }}
        >
          {status === 'success' ? 'Fermer' : 'Réessayer'}
        </button>
      </BookingConfirm>
    )
  }

  return (
    <form ref={formRef} onSubmit={handleSubmit} className={className}>
      {/* Identité du formulaire, exigée par Netlify */}
      <input type="hidden" name="form-name" value="rendez-vous" />
      {/* Indicatif d'appel, pour que le numéro WhatsApp du patient soit
          complet côté administration. Le menu ci-dessous ne transmet
          que l'indicatif quand le champ est hors de son <form>. */}
      <input type="hidden" name="dial" value={dial} />
      {/* Examens choisis, par leur nom exact au catalogue : le serveur les
          relit et écarte tout ce qui n'y figure pas. */}
      <input type="hidden" name="exams" value={examNames.join(EXAM_SEPARATOR)} />
      {/* Service, déduit des examens ou choisi à l'étape 2. */}
      <input type="hidden" name="service" value={service} />
      {/* Piège à robots : invisible pour un humain */}
      <p className="hidden" aria-hidden="true">
        <label>
          Ne pas remplir
          <input name="bot-field" tabIndex={-1} autoComplete="off" />
        </label>
      </p>

      <ol className="booking-steps" aria-label="Étapes">
        <li aria-current={step === 1 ? 'step' : undefined} data-done={step === 2 || undefined}>
          <button type="button" onClick={() => goTo(1)} disabled={step === 1}>
            <span className="booking-steps__num">1</span> Vos examens
          </button>
        </li>
        <li aria-current={step === 2 ? 'step' : undefined}>
          <button type="button" onClick={() => goTo(2)} disabled={step === 2}>
            <span className="booking-steps__num">2</span> Vos coordonnées
          </button>
        </li>
      </ol>

      {/* Étape 1 — les examens */}
      <div hidden={step !== 1}>
        <p className="text-sm leading-6 text-muted-foreground">
          Cochez les examens de votre ordonnance. Vous ne savez pas lesquels choisir ? Passez cette
          étape : nous lirons l’ordonnance avec vous au laboratoire.
        </p>

        <div className="mt-4">
          <ExamBrowser
            selected={examIds}
            onToggle={(id) =>
              setExamIds((current) =>
                current.includes(id) ? current.filter((value) => value !== id) : [...current, id],
              )
            }
          />
        </div>

        <div className="mt-6 flex flex-col-reverse items-stretch gap-3 sm:flex-row sm:items-center sm:justify-between">
          {examIds.length === 0 ? (
            <button type="button" className="booking-skip" onClick={() => goTo(2)}>
              J’ai une ordonnance, je passe cette étape
            </button>
          ) : (
            <span />
          )}
          <button type="button" className="booking-primary sm:w-auto" onClick={() => goTo(2)}>
            {examIds.length > 0
              ? `Continuer avec ${examIds.length} examen${examIds.length > 1 ? 's' : ''}`
              : 'Continuer'}
            <ArrowRight size={16} />
          </button>
        </div>
      </div>

      {/* Étape 2 — coordonnées et créneau. Les champs restent montés quand on
          revient à l'étape 1, pour ne rien perdre de la saisie. */}
      <div hidden={step !== 2}>
        <div className="booking-recap">
          {examNames.length > 0 ? (
            <p className="min-w-0">
              <span className="font-semibold text-foreground">
                {examNames.length} examen{examNames.length > 1 ? 's' : ''} :
              </span>{' '}
              {examNames.join(', ')}
            </p>
          ) : (
            <p>Aucun examen choisi : venez avec votre ordonnance.</p>
          )}
          <button type="button" onClick={() => goTo(1)}>
            <Pencil size={13} /> {examNames.length > 0 ? 'Modifier' : 'Choisir'}
          </button>
        </div>

        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          <label>
            Nom complet
            <input required name="name" placeholder="Votre nom" autoComplete="name" />
          </label>

          <label>
            Téléphone
            <span className="phone-field">
              <select aria-label="Indicatif pays" value={dial} onChange={(e) => setDial(e.target.value)}>
                {countries.map((c, i) => (
                  <option key={`${c.iso}-${i}`} value={c.dial}>
                    {flagEmoji(c.iso)} {c.dial}
                  </option>
                ))}
              </select>
              <input required name="phone" inputMode="tel" placeholder="06 000 00 00" className="pl-1" />
            </span>
          </label>
        </div>

        <label className="mt-4">
          Adresse email
          <input required type="email" name="email" autoComplete="email" placeholder="vous@exemple.com" />
        </label>

        {/* Le service n'est demandé que s'il ne se déduit pas des examens. */}
        {!inferred && !atHome && (
          <label className="mt-4">
            Motif de la visite
            <select
              required={step === 2}
              value={manualService}
              onChange={(e) => setManualService(e.target.value)}
            >
              <option value="" disabled>
                Choisir un motif
              </option>
              <option value="Ordonnance à lire au laboratoire">J’ai une ordonnance</option>
              {services.map((item) => (
                <option key={item.title} value={item.title}>
                  {item.title}
                </option>
              ))}
            </select>
          </label>
        )}

        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <label>
            Laboratoire
            <select
              required
              name="labo"
              value={site}
              onChange={(e) => setSite(e.target.value)}
              className="select-highlight"
            >
              {labos.map((labo) => (
                <option key={labo.id} value={labo.id}>
                  {labo.short}
                </option>
              ))}
            </select>
          </label>
          <label>
            Date souhaitée
            <input required type="date" name="date" />
          </label>
        </div>

        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <label>
            Créneau souhaité
            <select required name="time" defaultValue="">
              <option value="" disabled>
                Choisir un créneau
              </option>
              {timeSlotGroups.map((group) => (
                <optgroup key={group.label} label={group.label}>
                  {group.slots.map((slot) => (
                    <option key={slot} value={slot}>
                      {slot.replace(':', 'h')}
                    </option>
                  ))}
                </optgroup>
              ))}
            </select>
          </label>
          <label className="booking-home">
            <input type="checkbox" checked={atHome} onChange={(e) => setAtHome(e.target.checked)} />
            <span>
              Prélèvement à domicile
              <span className="block text-xs font-normal normal-case tracking-normal text-muted-foreground">
                Un technicien se déplace chez vous.
              </span>
            </span>
          </label>
        </div>

        <label className="mt-4">
          Message (facultatif)
          <textarea
            name="message"
            rows={3}
            placeholder="Une précision, un examen absent de la liste ?"
            className="resize-y"
          />
        </label>

        <div className="mt-7 flex flex-col-reverse gap-3 sm:flex-row">
          <button type="button" className="booking-back" onClick={() => goTo(1)}>
            <ArrowLeft size={15} /> Retour
          </button>
          <button disabled={status === 'sending'} className="booking-primary flex-1">
            {status === 'sending' ? (
              <>
                Envoi en cours
                <Loader2 size={16} className="animate-spin" />
              </>
            ) : (
              <>
                Envoyer ma demande
                <ArrowRight size={16} />
              </>
            )}
          </button>
        </div>
        <p className="mt-4 flex items-center justify-center gap-2 text-center text-[11px] text-muted-foreground">
          <ShieldCheck size={14} className="text-accent" />
          Vos informations restent confidentielles
        </p>
      </div>
    </form>
  )
}
