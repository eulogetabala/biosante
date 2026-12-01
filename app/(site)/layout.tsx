import { Analytics } from '@vercel/analytics/next'

import { Footer } from '@/components/layout/Footer'
import { Nav } from '@/components/brand/Nav'
import { BookingProvider } from '@/components/sections/booking/BookingProvider'

/**
 * Layout du site public.
 *
 * Le nom du dossier, `(site)`, est un groupe de routes : les parenthèses sont
 * retirées de l'URL. Les pages qu'il contient restent donc servies à la racine
 * (`/`, `/laboratoire`, `/services`, `/contact`), tout en partageant ce chrome.
 *
 * C'est ce découpage qui permet à `/admin` de vivre dans le même déploiement
 * sans hériter de la navigation grand public.
 */
export default function SiteLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      {/*
        Le fournisseur englobe la navigation et les pages : le bouton
        « Rendez-vous » du menu et les appels à l'action des pages ouvrent tous
        la même fenêtre, sans que l'état ait à traverser chaque niveau.
      */}
      <BookingProvider>
        <Nav />
        {children}
        <Footer />
      </BookingProvider>
      {process.env.NODE_ENV === 'production' && <Analytics />}
    </>
  )
}
