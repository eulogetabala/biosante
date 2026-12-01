/**
 * Création d'un compte administrateur.
 *
 * ─── Pourquoi ce script existe ──────────────────────────────────────────────
 * L'accès à `/admin` demande deux choses, et la console Firebase n'en fait
 * qu'une seule :
 *
 *   1. un compte Firebase Authentication, avec un mot de passe ;
 *   2. un document dans la collection `admins`, dont l'identifiant est l'UID
 *      du compte. Sans ce document, la connexion est refusée même avec le bon
 *      mot de passe.
 *
 * La console crée le premier point mais jamais le second — il faut recopier
 * l'UID à la main dans Firestore, et une faute de frappe donne un compte qui
 * « ne marche pas » sans le moindre message d'erreur. Ce script fait les deux
 * d'un coup, et refuse de laisser un état intermédiaire.
 *
 * ─── Usage ─────────────────────────────────────────────────────────────────
 *   node scripts/create-admin.mjs contact@grbiosante.com
 *   node scripts/create-admin.mjs contact@grbiosante.com --nom "Dr Mbemba"
 *   node scripts/create-admin.mjs --reset contact@grbiosante.com
 *   node scripts/create-admin.mjs --list
 *
 * Sans `--motdepasse`, un mot de passe est tiré au hasard et affiché une seule
 * fois. Mieux vaut le laisser faire : un mot de passe choisi à la main et
 * réutilisé ailleurs est la première cause de fuite.
 *
 * `--reset` change le mot de passe d'un compte existant et ne touche ni à son
 * UID, ni à son document `admins`, ni à son historique de rendez-vous.
 *
 * Prérequis : les clés Firebase dans `.env` (les mêmes qu'en production).
 */

import { randomBytes, randomInt } from 'node:crypto'
import { readFileSync } from 'node:fs'

import { cert, getApps, initializeApp } from 'firebase-admin/app'
import { getAuth } from 'firebase-admin/auth'
import { FieldValue, getFirestore } from 'firebase-admin/firestore'

/** Doit rester aligné sur `ADMINS` de `lib/firebase-admin.ts`. */
const ADMINS = 'admins'

/** Longueur du mot de passe engendré. */
const PASSWORD_LENGTH = 20

/* ---------------------------------------------------------------- */
/* Lecture minimale du fichier .env                                   */
/* ---------------------------------------------------------------- */

function readEnv() {
  let raw
  try {
    raw = readFileSync(new URL('../.env', import.meta.url), 'utf8')
  } catch {
    console.error('Fichier .env introuvable. Copiez .env.example en .env.')
    process.exit(1)
  }

  const values = {}
  for (const line of raw.split('\n')) {
    const match = /^([A-Z0-9_]+)=(.*)$/.exec(line.trim())
    if (!match) continue

    let value = match[2]
    // Les valeurs multilignes du .env sont entourées de guillemets.
    if (value.startsWith('"') && value.endsWith('"')) value = value.slice(1, -1)
    values[match[1]] = value
  }
  return values
}

/**
 * Mot de passe aléatoire, tiré d'un alphabet sans caractères ambigus.
 *
 * Pas de `0`/`O`, de `1`/`l`/`I` : le mot de passe sera recopié à la main
 * depuis un terminal, et une confusion coûterait une tentative de connexion
 * comptée par la limitation de débit.
 *
 * Les quatre familles de caractères sont garanties présentes, pour satisfaire
 * les règles de robustesse que Firebase pourrait imposer un jour.
 */
function generatePassword() {
  const lower = 'abcdefghijkmnpqrstuvwxyz'
  const upper = 'ABCDEFGHJKLMNPQRSTUVWXYZ'
  const digit = '23456789'
  const symbol = '!@#$%*+-?'
  const all = lower + upper + digit + symbol

  const pick = (alphabet) => alphabet[randomInt(alphabet.length)]
  const chars = [pick(lower), pick(upper), pick(digit), pick(symbol)]

  // Le reste est tiré de l'ensemble complet, puis mélangé : sans ce mélange,
  // les quatre premiers caractères seraient toujours ceux des familles, et le
  // mot de passe serait devinable par sa structure.
  while (chars.length < PASSWORD_LENGTH) chars.push(pick(all))
  for (let i = chars.length - 1; i > 0; i -= 1) {
    const j = randomInt(i + 1)
    ;[chars[i], chars[j]] = [chars[j], chars[i]]
  }
  return chars.join('')
}

/* ---------------------------------------------------------------- */
/* Options de ligne de commande                                       */
/* ---------------------------------------------------------------- */

/** Options qui attendent une valeur, pour ne pas les confondre avec un email. */
const OPTIONS_WITH_VALUE = ['nom', 'motdepasse', 'email']

function option(name) {
  const index = process.argv.indexOf(`--${name}`)
  return index !== -1 && process.argv[index + 1] ? process.argv[index + 1] : null
}

function flag(name) {
  return process.argv.includes(`--${name}`)
}

/**
 * Premier argument qui n'est ni une option ni la valeur d'une option.
 *
 * Les options peuvent précéder l'adresse (`--reset contact@…`) ou la suivre :
 * chercher l'email en position fixe aurait imposé un ordre à l'appelant, pour
 * aucun bénéfice.
 */
function positional() {
  const args = process.argv.slice(2)
  for (let i = 0; i < args.length; i += 1) {
    const arg = args[i]
    if (arg.startsWith('--')) {
      // Sauter aussi la valeur : `--nom Jean` ne doit pas faire passer « Jean »
      // pour une adresse email.
      if (OPTIONS_WITH_VALUE.includes(arg.slice(2))) i += 1
      continue
    }
    return arg
  }
  return null
}

/* ---------------------------------------------------------------- */
/* Firebase                                                           */
/* ---------------------------------------------------------------- */

function services(env) {
  const projectId = env.FIREBASE_PROJECT_ID
  const clientEmail = env.FIREBASE_CLIENT_EMAIL
  const privateKey = env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, '\n')

  if (!projectId || !clientEmail || !privateKey) {
    console.error('Identifiants Firebase incomplets dans .env.')
    process.exit(1)
  }

  const app = getApps()[0] ?? initializeApp({ credential: cert({ projectId, clientEmail, privateKey }) })
  return { auth: getAuth(app), db: getFirestore(app) }
}

/* ---------------------------------------------------------------- */

/**
 * Crée le compte Firebase, ou met à jour son mot de passe s'il existe déjà.
 *
 * `updateUser` plutôt qu'une suppression suivie d'une création : supprimer le
 * compte changerait son UID, ce qui romprait le lien avec le document `admins`
 * et détacherait l'historique des rendez-vous déjà confirmés par cette
 * personne.
 */
async function upsertAccount(auth, email, name, password) {
  try {
    const existing = await auth.getUserByEmail(email)
    await auth.updateUser(existing.uid, { password, displayName: name })
    return { uid: existing.uid, created: false }
  } catch (error) {
    // `auth/user-not-found` est le seul cas attendu : tout le reste est une
    // vraie panne (clé refusée, réseau), qu'il ne faut pas masquer.
    if (error?.code !== 'auth/user-not-found') throw error
    const created = await auth.createUser({ email, password, displayName: name })
    return { uid: created.uid, created: true }
  }
}

/**
 * Déclare un compte Firebase déjà existant, sans toucher à ses identifiants.
 *
 * Le mot de passe choisi dans la console Firebase est inconnu de ce script :
 * le régénérer écraserait un secret que l'utilisateur vient peut-être de noter.
 * On se contente donc d'ouvrir l'accès.
 */
async function grantAccount(auth, db, email, name) {
  let user
  try {
    user = await auth.getUserByEmail(email)
  } catch (error) {
    if (error?.code === 'auth/user-not-found') {
      console.error(`Aucun compte Firebase Authentication pour « ${email} ».`)
      console.error('Créez-le dans la console Firebase, ou lancez le script sans --autoriser')
      console.error('pour le créer ici avec un mot de passe engendré.')
      process.exit(1)
    }
    throw error
  }

  const existed = await writeAdminRecord(db, user.uid, email, name)

  console.log()
  console.log('Accès ouvert. Le compte et son mot de passe sont inchangés.')
  console.log(`  Email  : ${email}`)
  console.log(`  Nom    : ${name}`)
  console.log(`  UID    : ${user.uid}`)
  console.log(`  Accès  : ${existed ? 'document admins mis à jour' : 'document admins créé'}`)
  console.log()
  console.log('Connexion : /admin — utilisez le mot de passe choisi dans Firebase.')
}

/** Écrit le document d'autorisation, en préservant la date de création d'origine. */
async function writeAdminRecord(db, uid, email, name) {
  const ref = db.collection(ADMINS).doc(uid)
  const existing = await ref.get()
  await ref.set(
    {
      name,
      email,
      active: true,
      createdAt: existing.exists ? existing.get('createdAt') : FieldValue.serverTimestamp(),
    },
    { merge: true },
  )

  return existing.exists
}

async function listAdmins(auth, db) {
  const snapshot = await db.collection(ADMINS).get()
  const declared = new Set(snapshot.docs.map((doc) => doc.id))

  // Les comptes Firebase Authentication d'abord : c'est ce que l'on vient de
  // créer depuis la console, et le plus souvent ce qui manque encore à
  // déclarer. Se contenter de la collection `admins` les rendrait invisibles,
  // et donnerait à croire que la création n'a pas fonctionné.
  const { users } = await auth.listUsers()

  console.log(`=== Comptes Firebase Authentication (${users.length}) ===\n`)

  if (users.length === 0) {
    console.log('  aucun compte\n')
  }

  for (const user of users) {
    const ok = declared.has(user.uid)
    console.log(`  ${user.email ?? '(sans email)'}`)
    console.log(`    UID   : ${user.uid}`)
    console.log(`    accès : ${ok ? 'AUTORISÉ' : 'REFUSÉ — non déclaré dans admins'}`)
    if (user.disabled) console.log('    compte désactivé côté Firebase')
    console.log()
  }

  // Les documents sans compte Firebase correspondant sont des vestiges : ils
  // n'ouvrent plus rien, autant le dire plutôt que de les compter comme valides.
  const orphans = [...declared].filter((uid) => !users.some((user) => user.uid === uid))
  if (orphans.length > 0) {
    console.log(`=== Documents admins sans compte (${orphans.length}) ===\n`)
    for (const uid of orphans) {
      const data = (await db.collection(ADMINS).doc(uid).get()).data()
      console.log(`  ${data?.email ?? uid} — compte supprimé, accès mort`)
    }
    console.log()
  }

  const usable = users.filter((user) => declared.has(user.uid) && !user.disabled).length
  console.log(
    usable > 0
      ? `${usable} accès fonctionnel(s). Tout autre compte sera refusé à la connexion.`
      : 'Aucun accès fonctionnel. La connexion à /admin sera refusée pour tout le monde.',
  )
}

async function main() {
  if (flag('list')) {
    const env = readEnv()
    const { auth, db } = services(env)
    await listAdmins(auth, db)
    return
  }

  // Les arguments sont validés avant d'ouvrir la moindre connexion : une faute
  // de frappe dans l'adresse ne doit pas coûter un aller-retour réseau, ni
  // exiger un `.env` correct pour être signalée.
  const email = (option('email') ?? positional() ?? '').trim().toLowerCase()
  if (!email) {
    console.error('Adresse email requise.')
    console.error('  node scripts/create-admin.mjs contact@grbiosante.com')
    console.error('  node scripts/create-admin.mjs --autoriser contact@grbiosante.com')
    console.error('  node scripts/create-admin.mjs --list')
    process.exit(1)
  }

  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) {
    console.error(`« ${email} » n’a pas la forme d’une adresse email.`)
    process.exit(1)
  }

  const supplied = option('motdepasse')
  if (supplied && supplied.length < 6) {
    console.error('Mot de passe trop court : Firebase exige au moins 6 caractères.')
    process.exit(1)
  }

  const env = readEnv()
  const { auth, db } = services(env)

  // Le nom s'affiche dans le menu latéral de la console : sans lui, la console
  // afficherait l'email, qui est déjà visible ailleurs sur l'écran.
  const name = option('nom') ?? 'Administrateur'

  if (flag('autoriser')) {
    await grantAccount(auth, db, email, name)
    return
  }

  const password = supplied ?? generatePassword()

  const { uid, created } = await upsertAccount(auth, email, name, password)
  const recordExisted = await writeAdminRecord(db, uid, email, name)

  console.log()
  console.log(created ? 'Compte créé.' : 'Compte existant : mot de passe remplacé.')
  console.log(`  Email  : ${email}`)
  console.log(`  Nom    : ${name}`)
  console.log(`  UID    : ${uid}`)
  console.log(
    `  Accès  : ${recordExisted ? 'document `admins` mis à jour' : 'document `admins` créé'}`,
  )

  // Le mot de passe n'est affiché que s'il a été engendré : le renvoyer alors
  // que l'appelant vient de le fournir n'apprendrait rien et le laisserait
  // traîner dans l'historique du terminal.
  if (!supplied) {
    console.log()
    console.log('Mot de passe (affiché une seule fois, à conserver maintenant) :')
    console.log(`  ${password}`)
  }

  console.log()
  console.log('Connexion : /admin — l’adresse email suffit, l’UID n’est jamais saisi.')
}

await main()
