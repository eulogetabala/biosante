import type { Metadata } from 'next'

import { PageHero } from '@/components/sections/PageHero'
import { exams, poles } from '@/lib/exams'

import { ExamCatalog } from './catalog'

export const metadata: Metadata = {
  title: 'Examens et tarifs',
  description: `Les ${exams.length} examens réalisés par Groupe Bio Santé Diagnostic à Brazzaville, avec leurs tarifs : bilans, hématologie, biochimie, sérologie, microbiologie, hormonologie, toxicologie.`,
}

const heroImage =
  'https://images.unsplash.com/photo-1581093588401-fbb62a02f120?auto=format&fit=crop&w=2000&q=88'

/** Nombre de pôles d'analyses, hors bilans forfaitaires. */
const poleCount = poles.filter((pole) => pole.id !== 'bilans').length

export default function ExamensPage() {
  return (
    <main className="bg-background">
      <PageHero
        eyebrow="Examens & tarifs"
        title="Tous nos examens, avec leur prix."
        text={`${exams.length} examens réalisés sur place, à Mpila et à la Cité Flamboyants. Recherchez une analyse, consultez son tarif et ajoutez-la à votre demande de rendez-vous.`}
        image={heroImage}
        imageAlt="Analyses au laboratoire"
        tags={[`${exams.length} examens`, `${poleCount} pôles + bilans`, 'Tarifs en FCFA']}
        cta={{ href: '#catalogue', label: 'Voir le catalogue' }}
      />

      <ExamCatalog />
    </main>
  )
}
