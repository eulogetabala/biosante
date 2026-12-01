'use client'

import { useMemo, useState } from 'react'
import { Check, Search, X } from 'lucide-react'

import { examById, exams, formatPrice, matchesQuery, poles, type Exam, type PoleId } from '@/lib/exams'

/** Onglet « Fréquents » : les demandes les plus courantes, pour démarrer sans chercher. */
const FREQUENT = [
  'nfs',
  'glycemie',
  'tdr-palu',
  'gerh',
  'widal',
  'ecbu-atb',
  'ag-hbs',
  'srv',
  'bhcg-plasma',
  'crp',
  'bilan-prenatal',
  'bilan-lipidique',
]

type Tab = 'frequent' | PoleId

const TAB_LABEL: Record<Tab, string> = {
  frequent: 'Fréquents',
  bilans: 'Bilans',
  hematologie: 'Hématologie',
  biochimie: 'Biochimie',
  immuno: 'Sérologie',
  microbio: 'Microbiologie',
  hormono: 'Hormones',
  toxico: 'Toxicologie',
}

const TABS: Tab[] = ['frequent', ...poles.map((pole) => pole.id)]

type Props = {
  selected: string[]
  /** Coche ou décoche un examen ; le parent applique le changement sur sa valeur à jour. */
  onToggle: (id: string) => void
}

/**
 * Choix des examens, première étape du formulaire.
 *
 * Deux façons d'arriver au même résultat : chercher un nom lu sur
 * l'ordonnance, ou parcourir les pôles quand on ne connaît pas le nom exact.
 * La liste a sa propre zone de défilement, pour que le total et le bouton
 * « Continuer » restent toujours visibles en dessous.
 */
export function ExamBrowser({ selected, onToggle: toggle }: Props) {
  const [query, setQuery] = useState('')
  const [tab, setTab] = useState<Tab>('frequent')

  const searching = query.trim().length > 0

  const list = useMemo<Exam[]>(() => {
    if (searching) return exams.filter((exam) => matchesQuery(exam, query))
    if (tab === 'frequent') return FREQUENT.map((id) => examById.get(id)).filter((exam): exam is Exam => !!exam)
    return exams.filter((exam) => exam.pole === tab)
  }, [query, searching, tab])

  const chosen = selected.map((id) => examById.get(id)).filter((exam): exam is Exam => !!exam)
  const total = chosen.reduce((sum, exam) => sum + exam.price, 0)

  return (
    <div className="exam-browser">
      <label className="exam-browser__search">
        <span className="sr-only">Rechercher un examen</span>
        <Search size={16} className="shrink-0 text-muted-foreground" aria-hidden="true" />
        <input
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          // Entrée ne doit jamais envoyer le formulaire depuis cette étape.
          onKeyDown={(event) => {
            if (event.key === 'Enter') event.preventDefault()
          }}
          placeholder="Rechercher : NFS, glycémie, ECBU…"
          autoComplete="off"
        />
        {searching && (
          <button type="button" aria-label="Effacer la recherche" onClick={() => setQuery('')}>
            <X size={14} />
          </button>
        )}
      </label>

      {!searching && (
        <div className="exam-browser__tabs" role="tablist" aria-label="Pôles">
          {TABS.map((id) => (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={tab === id}
              className="exam-browser__tab"
              onClick={() => setTab(id)}
            >
              {TAB_LABEL[id]}
            </button>
          ))}
        </div>
      )}

      <div className="exam-browser__list" role="group" aria-label="Examens">
        {list.length === 0 ? (
          <p className="px-3 py-6 text-center text-sm text-muted-foreground">
            Aucun examen ne correspond à « {query.trim()} ». Vous pourrez le préciser dans le message à
            l’étape suivante.
          </p>
        ) : (
          list.map((exam) => {
            const on = selected.includes(exam.id)
            return (
              <button
                key={exam.id}
                type="button"
                role="checkbox"
                aria-checked={on}
                className="exam-check"
                onClick={() => toggle(exam.id)}
              >
                <span className="exam-check__box" aria-hidden="true">
                  {on && <Check size={11} strokeWidth={3} />}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-medium leading-snug">{exam.name}</span>
                  {(exam.aka || exam.includes) && (
                    <span className="block truncate text-xs text-muted-foreground">
                      {exam.includes ? `${exam.includes.length} analyses comprises` : exam.aka}
                    </span>
                  )}
                </span>
                <span className="exam-check__price">{formatPrice(exam.price)}</span>
              </button>
            )
          })
        )}
      </div>

      {chosen.length > 0 && (
        <div className="exam-browser__picked">
          <ul className="flex flex-wrap gap-1.5" aria-label="Examens choisis">
            {chosen.map((exam) => (
              <li key={exam.id} className="exam-chip">
                <span>{exam.name}</span>
                <button type="button" aria-label={`Retirer ${exam.name}`} onClick={() => toggle(exam.id)}>
                  <X size={12} />
                </button>
              </li>
            ))}
          </ul>
          <p className="exam-picker__total">
            <span>
              {chosen.length} examen{chosen.length > 1 ? 's' : ''} · total indicatif
            </span>
            <strong>{formatPrice(total)}</strong>
          </p>
        </div>
      )}
    </div>
  )
}
