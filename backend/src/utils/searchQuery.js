// Forgiving product search used by the search suggestions and the product listing.
//
// A shopper typing "shirts" must find "Shirt", and a word we don't stock should still show
// something close. So a query is tried in widening steps and the first step that finds anything wins:
//   1. every word matches (plural-tolerant: "shirts" -> "shirt")
//   2. any word matches
//   3. loose: the first letters of any word match ("shirts" -> "shir")
//   4. nothing similar: show what is popular instead
import Product from '../models/Product.js'

const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

const STOP_WORDS = new Set(['a', 'an', 'the', 'for', 'and', 'or', 'of', 'in', 'on', 'to', 'with', 'under', 'below', 'buy', 'best', 'cheap'])

// very small English singulariser: shirts -> shirt, watches -> watch, batteries -> battery
export const singular = (word) => {
  const w = word.toLowerCase()
  if (w.length > 4 && w.endsWith('ies')) return `${w.slice(0, -3)}y`
  if (w.length > 4 && /(ches|shes|sses|xes|zes)$/.test(w)) return w.slice(0, -2)
  if (w.length > 3 && w.endsWith('s') && !w.endsWith('ss')) return w.slice(0, -1)
  return w
}

export const tokenize = (q) =>
  String(q || '')
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((t) => t.length >= 2 && !STOP_WORDS.has(t))
    .slice(0, 6)

const FIELDS = ['name', 'brand', 'category', 'tags']
const anyField = (rx) => ({ $or: FIELDS.map((f) => ({ [f]: rx })) })

// the regex a word turns into at each tier
// short words only match at the start of a word, otherwise "men" would hit "Lumen" or "Memory"
const wordRx = (s) => new RegExp((s.length < 4 ? '\\b' : '') + escapeRegex(s), 'i')
const exactRx = (t) => wordRx(singular(t))
const looseRx = (t) => {
  const s = singular(t)
  return wordRx(s.length > 4 ? s.slice(0, 4) : s)
}

// conditions for one tier (null when the query has no usable words)
export const tierCondition = (q, tier) => {
  const tokens = tokenize(q)
  if (!tokens.length) return null
  if (tier === 1) return { $and: tokens.map((t) => anyField(exactRx(t))) }
  if (tier === 2) return { $or: tokens.map((t) => anyField(exactRx(t))) }
  if (tier === 3) {
    // first letters ("shirts" -> "shir") and, for longer words, the ending too ("tshirt" -> "shirt")
    const rxs = tokens.flatMap((t) => {
      const s = singular(t)
      return s.length >= 6 ? [looseRx(t), new RegExp(escapeRegex(s.slice(-5)), 'i')] : [looseRx(t)]
    })
    return { $or: rxs.map(anyField) }
  }
  return null
}

// Finds the first tier that has matches. Returns { filter, tier } — tier 4 means "nothing similar,
// showing popular products" and carries only the base filter.
export const resolveSearch = async (q, baseFilter = {}) => {
  for (const tier of [1, 2, 3]) {
    const cond = tierCondition(q, tier)
    if (!cond) break
    const filter = { ...baseFilter, ...cond }
    if (await Product.exists(filter)) return { filter, tier }
  }
  return { filter: baseFilter, tier: 4 }
}

// a regex matching any of the query's words (used for store names and categories)
export const looseWordsRegex = (q) => {
  const tokens = tokenize(q)
  if (!tokens.length) return null
  return new RegExp(tokens.map((t) => escapeRegex(singular(t))).join('|'), 'i')
}
