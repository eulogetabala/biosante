/**
 * Logo en filigrane, posé dans le fond des heros.
 *
 * L'image est une silhouette blanche sur fond transparent, tirée du logo
 * (public/brand/logo-filigrane.png) : le fichier d'origine a un fond blanc qui
 * aurait dessiné un rectangle sur la photo. Décoratif, il est masqué aux
 * lecteurs d'écran et ne capte aucun clic.
 */
export function HeroWatermark({ className = '' }: { className?: string }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src="/brand/logo-filigrane.png"
      alt=""
      aria-hidden="true"
      className={`hero-watermark pointer-events-none absolute select-none ${className}`}
    />
  )
}
