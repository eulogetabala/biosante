'use client'

import { useMemo, useState } from 'react'
import Link from 'next/link'
import { ArrowRight, CalendarDays, Check, Info, Plus, Search, X } from 'lucide-react'

import { useBooking } from '@/components/sections/booking/BookingProvider'
import { exams, formatPrice, matchesQuery, poles, type Exam, type Pole, type PoleId } from '@/lib/exams'

type Filter = PoleId | 'all'

/** Libellés courts, pour les tubes et les filtres. */
const SHORT: Record<PoleId, string> = {
  bilans: 'Bilans',
  hematologie: 'Hémato',
  biochimie: 'Biochimie',
  immuno: 'Sérologie',
  microbio: 'Microbio',
  hormono: 'Hormono',
  toxico: 'Toxico',
}

/** Raccourcis de recherche : ce que les patients tapent le plus souvent. */
const QUICK = ['NFS', 'Paludisme', 'Glycémie', 'Grossesse', 'Hépatite B', 'Thyroïde', 'Typhoïde']

const counts = new Map(poles.map((pole) => [pole.id, exams.filter((exam) => exam.pole === pole.id).length]))
const maxCount = Math.max(...counts.values())
const minPrice = new Map(
  poles.map((pole) => [
    pole.id,
    Math.min(...exams.filter((exam) => exam.pole === pole.id).map((exam) => exam.price)),
  ]),
)

/** Variable CSS de teinte, lue par les classes `.tint-*`. */
const tint = (pole: Pole) => ({ '--h': pole.hue }) as React.CSSProperties

/**
 * Catalogue interactif : recherche, filtre par pôle, et sélection d'examens.
 *
 * La sélection évite d'ouvrir la fenêtre de rendez-vous à chaque examen : le
 * patient coche ce que porte son ordonnance, puis réserve une seule fois avec
 * tout déjà rempli.
 */
export function ExamCatalog() {
  const booking = useBooking()
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState<Filter>('all')
  const [picked, setPicked] = useState<string[]>([])

  const visible = useMemo(
    () => exams.filter((exam) => (filter === 'all' || exam.pole === filter) && matchesQuery(exam, query)),
    [filter, query],
  )

  const sections = poles
    .map((pole) => ({
      pole,
      items: visible.filter((exam) => exam.pole === pole.id),
    }))
    .filter((section) => section.items.length > 0)

  const pickedExams = picked.map((id) => exams.find((exam) => exam.id === id)).filter((x): x is Exam => !!x)
  const total = pickedExams.reduce((sum, exam) => sum + exam.price, 0)

  function toggle(id: string) {
    setPicked((list) => (list.includes(id) ? list.filter((value) => value !== id) : [...list, id]))
  }

  function choosePole(id: Filter) {
    setFilter((current) => (current === id ? 'all' : id))
    document.getElementById('catalogue')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  return (
    <>
      {/* En-tête clair : la recherche d'abord, les pôles en éprouvettes */}
      <section className="exams-hero">
        <div className="mx-auto grid max-w-7xl grid-cols-1 gap-14 px-5 pb-16 pt-16 lg:grid-cols-[1.1fr_.9fr] lg:items-end lg:px-8 lg:pb-20 lg:pt-24">
          <div>
            <p className="eyebrow">01 / Rechercher</p>
            <h2 className="mt-5 max-w-xl text-balance text-3xl font-semibold leading-[1.04] tracking-[-.05em] sm:text-5xl">
              Trouvez votre analyse, <span className="text-leaf">voyez son prix.</span>
            </h2>
            <p className="mt-6 max-w-lg text-sm leading-7 text-muted-foreground sm:text-base sm:leading-8">
              Cherchez par nom ou par sigle, ou touchez une éprouvette pour parcourir un pôle. Chaque
              examen s’ajoute à votre demande de rendez-vous en un clic.
            </p>

            <label className="exam-search mt-9 max-w-xl">
              <span className="sr-only">Rechercher un examen</span>
              <Search size={18} className="shrink-0 text-brand" aria-hidden="true" />
              <input
                type="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="NFS, TSH, ECBU, hépatite…"
                autoComplete="off"
              />
            </label>

            <div className="mt-4 flex flex-wrap items-center gap-2">
              <span className="text-xs text-muted-foreground">Fréquents :</span>
              {QUICK.map((word) => (
                <button
                  key={word}
                  type="button"
                  className="exam-quick"
                  onClick={() => {
                    setQuery(word)
                    setFilter('all')
                  }}
                >
                  {word}
                </button>
              ))}
            </div>
          </div>

          {/* Portoir d'éprouvettes : une par pôle, remplie selon le nombre d'examens */}
          <div>
            <p className="mb-3 text-right text-xs text-muted-foreground">
              Touchez un tube pour filtrer par pôle
            </p>
            <div className="exam-rack" role="group" aria-label="Filtrer par pôle">
              {poles.map((pole) => {
                const count = counts.get(pole.id) ?? 0
                return (
                  <button
                    key={pole.id}
                    type="button"
                    style={tint(pole)}
                    className="exam-tube"
                    aria-pressed={filter === pole.id}
                    onClick={() => choosePole(pole.id)}
                    title={`${pole.name} · ${count} examens`}
                  >
                    <span className="exam-tube__glass">
                      <span
                        className="exam-tube__fill"
                        style={{
                          height: `${Math.max(18, (count / maxCount) * 100)}%`,
                        }}
                      />
                      <span className="exam-tube__count">{count}</span>
                    </span>
                    <span className="exam-tube__label">{SHORT[pole.id]}</span>
                  </button>
                )
              })}
            </div>
          </div>
        </div>
      </section>

      {/* Filtres mobiles, collés sous la navigation */}
      <div className="sticky top-20 z-30 border-y border-border bg-white/90 backdrop-blur-xl lg:hidden">
        <div className="flex gap-2 overflow-x-auto px-5 py-3">
          <FilterPill active={filter === 'all'} onClick={() => setFilter('all')}>
            Tous
          </FilterPill>
          {poles.map((pole) => (
            <FilterPill
              key={pole.id}
              pole={pole}
              active={filter === pole.id}
              onClick={() => setFilter(pole.id)}
            >
              {SHORT[pole.id]}
            </FilterPill>
          ))}
        </div>
      </div>

      <section id="catalogue" className="mx-auto max-w-7xl scroll-mt-24 px-5 py-14 lg:px-8 lg:py-20">
        <div className="grid grid-cols-1 gap-12 lg:grid-cols-[14rem_minmax(0,1fr)]">
          {/* Sommaire des pôles (bureau) */}
          <aside className="hidden lg:block">
            <nav className="sticky top-28 flex flex-col gap-1" aria-label="Pôles">
              <button
                type="button"
                className="exam-nav"
                aria-pressed={filter === 'all'}
                onClick={() => setFilter('all')}
              >
                <span className="exam-nav__dot bg-foreground/25" />
                <span className="flex-1">Tous les examens</span>
                <span className="exam-nav__count">{exams.length}</span>
              </button>
              {poles.map((pole) => (
                <button
                  key={pole.id}
                  type="button"
                  style={tint(pole)}
                  className="exam-nav"
                  aria-pressed={filter === pole.id}
                  onClick={() => setFilter(pole.id)}
                >
                  <span className="exam-nav__dot tint-dot" />
                  <span className="flex-1">{pole.id === 'biochimie' ? 'Biochimie' : pole.name}</span>
                  <span className="exam-nav__count">{counts.get(pole.id)}</span>
                </button>
              ))}

              <div className="mt-8 rounded-2xl bg-muted p-5 text-xs leading-6 text-muted-foreground">
                <Info size={15} className="mb-2 text-brand" />
                Tarifs indicatifs en FCFA, confirmés au laboratoire. Un examen manque ?{' '}
                <Link href="/contact" className="font-semibold text-primary hover:underline">
                  Écrivez-nous
                </Link>
                .
              </div>
            </nav>
          </aside>

          <div className="min-w-0">
            <div className="flex items-baseline justify-between gap-4">
              <p className="text-sm text-muted-foreground" aria-live="polite">
                <strong className="text-foreground">{visible.length}</strong> examen
                {visible.length > 1 ? 's' : ''}
                {query.trim() ? ` pour « ${query.trim()} »` : ''}
              </p>
              {(query || filter !== 'all') && (
                <button
                  type="button"
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-muted-foreground hover:text-primary"
                  onClick={() => {
                    setQuery('')
                    setFilter('all')
                  }}
                >
                  <X size={13} /> Tout afficher
                </button>
              )}
            </div>

            {sections.length === 0 && (
              <div className="mt-8 rounded-[1.6rem] border border-dashed border-border p-10 text-center">
                <p className="font-semibold">Aucun examen ne correspond à « {query.trim()} ».</p>
                <p className="mt-2 text-sm text-muted-foreground">
                  Il figure peut-être sous un autre nom. Contactez le laboratoire : nous vérifions sa
                  faisabilité.
                </p>
                <Link
                  href="/contact"
                  className="mt-5 inline-flex items-center gap-2 text-sm font-bold text-leaf"
                >
                  Nous contacter <ArrowRight size={15} />
                </Link>
              </div>
            )}

            <div className="mt-8 flex flex-col gap-16">
              {sections.map(({ pole, items }) => (
                <div key={pole.id} id={pole.id} className="scroll-mt-40" style={tint(pole)}>
                  <header className="flex items-end justify-between gap-4">
                    <div>
                      <p className="tint-ink flex items-center gap-2 text-[11px] font-bold uppercase tracking-[.18em]">
                        <span className="tint-dot size-2 rounded-full" />
                        {items.length} examen{items.length > 1 ? 's' : ''} · dès{' '}
                        {formatPrice(minPrice.get(pole.id) ?? 0)}
                      </p>
                      <h2 className="mt-3 text-2xl font-semibold tracking-[-.04em] sm:text-3xl">
                        {pole.name}
                      </h2>
                      <p className="mt-1.5 text-sm text-muted-foreground">{pole.text}</p>
                    </div>
                  </header>

                  {pole.id === 'bilans' ? (
                    <div className="mt-7 grid gap-5 md:grid-cols-2 xl:grid-cols-3">
                      {items.map((exam, index) => (
                        <BilanCard
                          key={exam.id}
                          exam={exam}
                          featured={index === 0 && items.length > 2}
                          picked={picked.includes(exam.id)}
                          onToggle={toggle}
                        />
                      ))}
                    </div>
                  ) : (
                    <ul className="mt-5 grid gap-x-12 md:grid-cols-2">
                      {items.map((exam) => (
                        <li key={exam.id}>
                          <ExamRow exam={exam} picked={picked.includes(exam.id)} onToggle={toggle} />
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              ))}
            </div>

            <p className="mt-16 flex items-start gap-3 text-xs leading-6 text-muted-foreground lg:hidden">
              <Info size={15} className="mt-0.5 shrink-0 text-brand" />
              Tarifs indicatifs en FCFA, confirmés au laboratoire au moment du prélèvement.
            </p>
          </div>
        </div>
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
              className="inline-flex shrink-0 items-center gap-2 rounded-full bg-primary px-5 py-3 text-[11px] font-bold uppercase tracking-[.12em] text-primary-foreground transition-colors hover:bg-leaf"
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

function FilterPill({
  pole,
  active,
  onClick,
  children,
}: {
  pole?: Pole
  active: boolean
  onClick: () => void
  children: React.ReactNode
}) {
  return (
    <button
      type="button"
      className="exam-filter"
      style={pole ? tint(pole) : undefined}
      aria-pressed={active}
      onClick={onClick}
    >
      {pole && <span className="tint-dot size-1.5 rounded-full" />}
      {children}
    </button>
  )
}

function ToggleButton({
  exam,
  picked,
  onToggle,
}: {
  exam: Exam
  picked: boolean
  onToggle: (id: string) => void
}) {
  return (
    <button
      type="button"
      className="exam-toggle"
      aria-pressed={picked}
      aria-label={picked ? `Retirer ${exam.name} de la sélection` : `Ajouter ${exam.name} à la sélection`}
      onClick={() => onToggle(exam.id)}
    >
      {picked ? <Check size={14} /> : <Plus size={14} />}
    </button>
  )
}

/** Une ligne « carte de menu » : nom, points de conduite, prix. */
function ExamRow({
  exam,
  picked,
  onToggle,
}: {
  exam: Exam
  picked: boolean
  onToggle: (id: string) => void
}) {
  return (
    <div className={picked ? 'exam-line exam-line--picked' : 'exam-line'}>
      <div className="min-w-0 flex-1">
        <div className="flex items-baseline gap-2">
          <span className="font-medium">{exam.name}</span>
          <span className="exam-line__leader" aria-hidden="true" />
          <span className="exam-line__price">{formatPrice(exam.price)}</span>
        </div>
        {exam.aka && <p className="mt-0.5 text-xs text-muted-foreground">{exam.aka}</p>}
      </div>
      <ToggleButton exam={exam} picked={picked} onToggle={onToggle} />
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
function BilanCard({
  exam,
  featured,
  picked,
  onToggle,
}: {
  exam: Exam
  featured: boolean
  picked: boolean
  onToggle: (id: string) => void
}) {
  const classes = ['bilan-slip', featured && 'bilan-slip--featured', picked && 'bilan-slip--picked']
    .filter(Boolean)
    .join(' ')

  return (
    <article className={classes}>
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
