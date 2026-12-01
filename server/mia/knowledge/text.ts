/**
 * PS-MIA-KB — text normalisation for retrieval. Turkish-tolerant: ç/ş/ğ/ı/ö/ü (and İ) fold to
 * ASCII so "alan adı doğrulama", "alan adi dogrulama" and "ALAN ADI DOĞRULAMA" all match. A light
 * stemmer trims the most common Turkish suffixes so "kampanyayı", "kampanyalar", "kampanyam"
 * all reduce to "kampanya". Deliberately coarse — this is keyword retrieval, not NLP.
 */

const TR_FOLD: Record<string, string> = {
  'ç': 'c', 'Ç': 'c', 'ş': 's', 'Ş': 's', 'ğ': 'g', 'Ğ': 'g',
  'ı': 'i', 'I': 'i', 'İ': 'i', 'ö': 'o', 'Ö': 'o', 'ü': 'u', 'Ü': 'u',
  'â': 'a', 'Â': 'a', 'î': 'i', 'Î': 'i', 'û': 'u', 'Û': 'u',
}

export function foldTurkish(s: string): string {
  let out = ''
  for (const ch of s) out += TR_FOLD[ch] ?? ch
  return out.toLowerCase()
}

// Turkish is agglutinative: "kampanyalarımızı" = kampanya + lar + ımız + ı. We peel suffixes
// iteratively (up to 3 passes), longest first, as long as the stem keeps ≥ 3 chars. The result is not
// a dictionary stem — it only has to be CONSISTENT between the query and the keyword, which it is,
// because both pass through the same function.
const TR_SUFFIXES = [
  'lerimizi', 'larimizi', 'lerimiz', 'larimiz', 'lerinde', 'larinda', 'lerini', 'larini', 'lerine', 'larina',
  'lerin', 'larin', 'leri', 'lari', 'lere', 'lara', 'ler', 'lar',
  'imizi', 'imiz', 'umuz', 'iniz', 'unuz', 'sini', 'sina', 'sine', 'sinin', 'sunun',
  'dan', 'den', 'tan', 'ten', 'nin', 'nun', 'nde', 'nda', 'yla', 'yle',
  'in', 'un', 'yi', 'yu', 'ya', 'ye', 'da', 'de', 'ta', 'te', 'im', 'um', 'mi', 'mu', 'si', 'su', 'ni', 'nu',
  'i', 'u', 'a', 'e',
]

const EN_SUFFIXES = ['ings', 'ing', 'ies', 'es', 's', 'ed']

export function stem(tokenFolded: string): string {
  let t = tokenFolded
  for (let pass = 0; pass < 3; pass++) {
    let changed = false
    for (const suf of TR_SUFFIXES) {
      if (t.length - suf.length >= 3 && t.endsWith(suf)) { t = t.slice(0, -suf.length); changed = true; break }
    }
    if (!changed) break
  }
  for (const suf of EN_SUFFIXES) {
    if (t.length - suf.length >= 4 && t.endsWith(suf)) { t = t.slice(0, -suf.length); break }
  }
  return t
}

const STOP = new Set([
  // tr
  'bir', 've', 'ile', 'icin', 'nasil', 'ne', 'mi', 'mu', 'bu', 'su', 'o', 'da', 'de', 'ben', 'biz', 'siz',
  'var', 'yok', 'olur', 'olarak', 'gibi', 'ama', 'veya', 'ya', 'en', 'cok', 'daha', 'nerede', 'nereden',
  'hangi', 'kac', 'neden', 'niye', 'lutfen', 'merhaba', 'tesekkur', 'yapa', 'yapabilir', 'ediyor', 'edebilir',
  'istiyor', 'gerek', 'lazim', 'mumkun', 'acaba', 'simdi', 'sonra', 'once',
  // en
  'the', 'a', 'an', 'to', 'of', 'in', 'on', 'for', 'is', 'are', 'how', 'do', 'i', 'we', 'you', 'my', 'our',
  'can', 'what', 'where', 'which', 'when', 'why', 'it', 'this', 'that', 'and', 'or', 'with', 'be', 'me',
  'please', 'hi', 'hello', 'want', 'need', 'get', 'set', 'up', 'use',
])

/** Tokenise a user question or keyword phrase into folded, stemmed tokens (stop words removed). */
export function tokens(s: string): string[] {
  const folded = foldTurkish(s)
  const raw = folded.split(/[^a-z0-9]+/).filter((w) => w.length >= 2)
  const out: string[] = []
  for (const w of raw) {
    if (STOP.has(w)) continue
    const st = stem(w)
    if (st.length >= 2) out.push(st)
  }
  return out
}

/** Folded + stemmed phrase (spaces kept) for phrase-level matching. */
export function phraseKey(s: string): string {
  return tokens(s).join(' ')
}
