'use client'

import { useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { CalendarDays, Check, Info, Plus, Search, X } from 'lucide-react'

import { useBooking } from '@/components/sections/booking/BookingProvider'
import {
  examById,
  exams,
  formatPrice,
  frequentExamIds,
  matchesQuery,
  poles,
  type Exam,
  type Pole,
  type PoleId,
} from '@/lib/exams'

type Tab = 'frequent' | PoleId

/** Le faux pôle « Les plus demandés », présenté comme les autres. */
const FREQUENT_POLE = {
  name: 'Les plus demandés',
  text: 'Les analyses que nos patients réalisent le plus souvent.',
}

const TAB_LABEL: Record<Tab, string> = {
  frequent: 'Les plus demandés',
  bilans: 'Bilans',
  hematologie: 'Hématologie',
  biochimie: 'Biochimie',
  immuno: 'Sérologie',
  microbio: 'Microbiologie',
  hormono: 'Hormonologie',
  toxico: 'Toxicologie',
}

const TABS: Tab[] = ['frequent', ...poles.map((pole) => pole.id)]

const frequentExams = frequentExamIds.map((id) => examById.get(id)).filter((exam): exam is Exam => !!exam)

function isTab(value: string): value is Tab {
  return (TABS as string[]).includes(value)
}

/**
 * Catalogue des examens : un pôle à la fois.
 *
 * Afficher les 129 examens d'un bloc noyait l'information. Les onglets n'en
 * montrent qu'une famille ; la recherche, elle, parcourt tout le catalogue et
 * regroupe ses résultats par pôle.
 *
 * La sélection évite d'ouvrir la fenêtre de rendez-vous à chaque examen : le
 * patient coche ce que porte son ordonnance, puis réserve une seule fois.
 */
export function ExamCatalog() {
  const booking = useBooking()
  const [query, setQuery] = useState('')
  const [tab, setTab] = useState<Tab>('frequent')
  const [picked, setPicked] = useState<string[]>([])

  // Les liens « Voir les N examens » de la page services pointent vers
  // /examens#<pôle> : on ouvre l'onglet correspondant.
  useEffect(() => {
    function fromHash() {
      const hash = window.location.hash.slice(1)
      if (!isTab(hash)) return
      setTab(hash)
      // Arrivé par un lien vers un pôle : on amène directement à la liste.
      requestAnimationFrame(() => document.getElementById('catalogue')?.scrollIntoView({ block: 'start' }))
    }
    fromHash()
    window.addEventListener('hashchange', fromHash)
    return () => window.removeEventListener('hashchange', fromHash)
  }, [])

  const searching = query.trim().length > 0

  /** Groupes affichés : l'onglet courant, ou les résultats de recherche par pôle. */
  const groups = useMemo(() => {
    if (searching) {
      return poles
        .map((pole) => ({ pole, items: exams.filter((exam) => exam.pole === pole.id && matchesQuery(exam, query)) }))
        .filter((group) => group.items.length > 0)
    }
    if (tab === 'frequent') return [{ pole: null, items: frequentExams }]
    const pole = poles.find((entry) => entry.id === tab) ?? null
    return [{ pole, items: exams.filter((exam) => exam.pole === tab) }]
  }, [query, searching, tab])

  const resultCount = groups.reduce((sum, group) => sum + group.items.length, 0)

  const pickedExams = picked.map((id) => examById.get(id)).filter((x): x is Exam => !!x)
  const total = pickedExams.reduce((sum, exam) => sum + exam.price, 0)

  function toggle(id: string) {
    setPicked((list) => (list.includes(id) ? list.filter((value) => value !== id) : [...list, id]))
  }

  function chooseTab(next: Tab) {
    setTab(next)
    setQuery('')
    history.replaceState(null, '', next === 'frequent' ? location.pathname : `#${next}`)
  }

  return (
    <>
      {/* Barre d'outils : recherche et onglets, collée sous la navigation */}
      <div id="catalogue" className="catalog-bar">
        <div className="mx-auto flex max-w-7xl flex-col gap-3 px-5 py-3 lg:flex-row lg:items-center lg:gap-6 lg:px-8">
          <label className="catalog-search">
            <span className="sr-only">Rechercher un examen</span>
            <Search size={16} className="shrink-0 text-muted-foreground" aria-hidden="true" />
            <input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Rechercher un examen"
              autoComplete="off"
            />
            {searching && (
              <button type="button" aria-label="Effacer la recherche" onClick={() => setQuery('')}>
                <X size={14} />
              </button>
            )}
          </label>

          <div className="catalog-tabs" role="tablist" aria-label="Familles d’examens">
            {TABS.map((id) => (
              <button
                key={id}
                type="button"
                role="tab"
                aria-selected={!searching && tab === id}
                className="catalog-tab"
                onClick={() => chooseTab(id)}
              >
                {TAB_LABEL[id]}
              </button>
            ))}
          </div>
        </div>
      </div>

      <section className="mx-auto max-w-7xl px-5 pb-24 pt-12 lg:px-8 lg:pt-16">
        {searching && resultCount > 0 && (
          <p className="mb-10 text-sm text-muted-foreground" aria-live="polite">
            {resultCount} résultat{resultCount > 1 ? 's' : ''} pour « {query.trim()} »
          </p>
        )}

        {searching && resultCount === 0 && (
          <div className="max-w-xl">
            <h2 className="text-2xl font-semibold tracking-[-.03em]">
              Aucun examen ne correspond à « {query.trim()} ».
            </h2>
            <p className="mt-3 text-sm leading-7 text-muted-foreground">
              Il figure peut-être sous un autre nom ou un sigle. Envoyez-nous votre ordonnance : nous
              vérifions si l’analyse peut être réalisée et vous donnons son tarif.
            </p>
            <Link
              href="/contact"
              className="mt-5 inline-block text-sm font-semibold text-primary underline underline-offset-4"
            >
              Envoyer mon ordonnance
            </Link>
          </div>
        )}

        <div className="flex flex-col gap-20">
          {groups.map(({ pole, items }) => (
            <Group key={pole?.id ?? 'frequent'} pole={pole} items={items} picked={picked} onToggle={toggle} />
          ))}
        </div>

        <p className="mt-20 flex max-w-xl items-start gap-3 border-t border-border pt-6 text-xs leading-6 text-muted-foreground">
          <Info size={15} className="mt-0.5 shrink-0" />
          <span>
            Tarifs indicatifs en francs CFA, confirmés au laboratoire au moment du prélèvement. Un
            examen n’apparaît pas ?{' '}
            <Link href="/contact" className="font-semibold text-primary hover:underline">
              Contactez-nous
            </Link>
            .
          </span>
        </p>
      </section>

      {/* Sélection : visible dès qu'un examen est coché */}
      {pickedExams.length > 0 && (
        <div className="fixed inset-x-0 bottom-4 z-40 px-4">
          <div className="exam-basket mx-auto flex max-w-2xl items-center gap-3 rounded-full py-2 pl-6 pr-2">
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold">
                {pickedExams.length} examen{pickedExams.length > 1 ? 's' : ''} ·{' '}
                <span className="tabular-nums">{formatPrice(total)}</span>
              </p>
              <p className="truncate text-xs text-muted-foreground">
                {pickedExams.map((exam) => exam.name).join(', ')}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setPicked([])}
              aria-label="Vider la sélection"
              className="grid size-10 shrink-0 place-items-center rounded-full text-muted-foreground transition-colors hover:bg-muted hover:text-primary"
            >
              <X size={16} />
            </button>
            <button
              type="button"
              onClick={() => {
                booking.open(picked)
                setPicked([])
              }}
              className="inline-flex shrink-0 items-center gap-2 rounded-full bg-primary px-5 py-3 text-xs font-semibold text-primary-foreground transition-colors hover:bg-leaf"
            >
              <CalendarDays size={14} />
              <span className="hidden sm:inline">Prendre rendez-vous</span>
              <span className="sm:hidden">Réserver</span>
            </button>
          </div>
        </div>
      )}
    </>
  )
}

/** Un pôle : son nom à gauche, la liste à droite. */
function Group({
  pole,
  items,
  picked,
  onToggle,
}: {
  pole: Pole | null
  items: Exam[]
  picked: string[]
  onToggle: (id: string) => void
}) {
  const name = pole?.name ?? FREQUENT_POLE.name
  const text = pole?.text ?? FREQUENT_POLE.text
  const from = Math.min(...items.map((exam) => exam.price))

  return (
    <div className="grid gap-8 lg:grid-cols-[17rem_minmax(0,1fr)] lg:gap-16">
      <header className="lg:sticky lg:top-44 lg:self-start">
        <h2 className="text-2xl font-semibold leading-tight tracking-[-.04em] sm:text-3xl">{name}</h2>
        <p className="mt-3 text-sm leading-6 text-muted-foreground">{text}</p>
        <p className="mt-4 text-sm text-muted-foreground">
          {items.length} examen{items.length > 1 ? 's' : ''}, à partir de{' '}
          <span className="font-semibold text-foreground">{formatPrice(from)}</span>
        </p>
      </header>

      {pole?.id === 'bilans' ? (
        <div className="grid gap-5 md:grid-cols-2">
          {items.map((exam) => (
            <BilanCard key={exam.id} exam={exam} picked={picked.includes(exam.id)} onToggle={onToggle} />
          ))}
        </div>
      ) : (
        <ul className="catalog-list">
          {items.map((exam) => (
            <li key={exam.id}>
              <ExamRow exam={exam} picked={picked.includes(exam.id)} onToggle={onToggle} />
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

function ExamRow({ exam, picked, onToggle }: { exam: Exam; picked: boolean; onToggle: (id: string) => void }) {
  const detail = exam.includes ? `${exam.includes.length} analyses comprises` : exam.aka
  return (
    <div className="catalog-row" data-picked={picked || undefined}>
      <div className="min-w-0 flex-1">
        <p className="font-medium leading-snug">{exam.name}</p>
        {detail && <p className="mt-0.5 text-sm text-muted-foreground">{detail}</p>}
      </div>
      <p className="catalog-row__price">{formatPrice(exam.price)}</p>
      <button
        type="button"
        className="catalog-row__add"
        aria-pressed={picked}
        aria-label={picked ? `Retirer ${exam.name} de la sélection` : `Ajouter ${exam.name} à la sélection`}
        onClick={() => onToggle(exam.id)}
      >
        {picked ? <Check size={15} /> : <Plus size={15} />}
      </button>
    </div>
  )
}

/** Ce à quoi sert chaque bilan, en une ligne. */
const BILAN_PURPOSE: Record<string, string> = {
  'bilan-prenatal': 'Le suivi de début de grossesse, en une seule visite.',
  'bilan-prenuptial': 'Pour le couple, avant le mariage : un tarif pour les deux.',
  'bilan-hepatique': 'Le fonctionnement du foie et les hépatites B et C.',
  'bilan-renal': 'Le fonctionnement des reins.',
  'bilan-lipidique': 'Le cholestérol et les graisses du sang.',
}

const amount = new Intl.NumberFormat('fr-FR')

/**
 * Un bilan présenté comme un bon d'analyse : la liste en cases cochées, puis
 * une ligne de découpe au-dessus du prix, comme le talon d'un ticket.
 */
function BilanCard({ exam, picked, onToggle }: { exam: Exam; picked: boolean; onToggle: (id: string) => void }) {
  return (
    <article className={picked ? 'bilan-slip bilan-slip--picked' : 'bilan-slip'}>
      <div className="bilan-slip__head">
        <h3 className="font-display text-xl font-semibold leading-tight tracking-[-.03em]">{exam.name}</h3>
        {BILAN_PURPOSE[exam.id] && (
          <p className="mt-1.5 text-sm leading-6 text-muted-foreground">{BILAN_PURPOSE[exam.id]}</p>
        )}
      </div>

      {exam.includes && (
        <div className="bilan-slip__body">
          <p className="text-xs text-muted-foreground">{exam.includes.length} analyses comprises</p>
          <ul className="bilan-slip__list">
            {exam.includes.map((item) => (
              <li key={item}>
                <span className="bilan-box" aria-hidden="true">
                  <Check size={10} strokeWidth={3} />
                </span>
                {item}
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="bilan-slip__foot">
        <p className="font-display tabular-nums">
          <span className="text-[1.65rem] font-semibold tracking-[-.04em]">{amount.format(exam.price)}</span>
          <span className="ml-1.5 text-xs font-medium text-muted-foreground">FCFA</span>
        </p>
        <button
          type="button"
          className="bilan-add"
          aria-pressed={picked}
          aria-label={picked ? `Retirer ${exam.name} de la sélection` : `Ajouter ${exam.name} à la sélection`}
          onClick={() => onToggle(exam.id)}
        >
          {picked ? <Check size={14} /> : <Plus size={14} />}
          {picked ? 'Ajouté' : 'Ajouter'}
        </button>
      </div>
    </article>
  )
}
