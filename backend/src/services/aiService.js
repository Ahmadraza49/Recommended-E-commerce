import { GoogleGenerativeAI } from '@google/generative-ai'

const genAI = process.env.GEMINI_API_KEY
  ? new GoogleGenerativeAI(process.env.GEMINI_API_KEY)
  : null

// Gemini sometimes answers "503 high demand" or "429 quota". We retry once, then fall back to a
// second model. Model names change often (old ones get retired), so both can be set in .env.
const MODEL_NAMES = [
  process.env.GEMINI_MODEL || 'gemini-2.5-flash',
  process.env.GEMINI_FALLBACK_MODEL || 'gemini-3.5-flash-lite',
]

// Only genuine overload / rate-limit errors count as "busy". (Don't match loose words:
// every Google error URL contains "generateContent", which would hide real errors.)
const isBusyError = (err) =>
  /\b(503|429)\b|overloaded|high demand|service unavailable|too many requests|resource_exhausted|quota/i.test(
    String(err?.message || err)
  )
// A retired / unknown model name — skip to the next model instead of failing the whole request
const isModelGone = (err) => /\b404\b|no longer available|not found|not supported/i.test(String(err?.message || err))
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

// Gemini 2.5+ "thinks" before answering, which makes replies slow (5-13 s). Our prompts are simple, so we
// ask for thinking to be off. Not every model accepts that setting (newer ones answer "400 invalid argument"),
// so it is switched off per model the first time a model rejects it.
const noFastConfig = new Set()
const deadModels = new Set() // model names that returned 404 once — don't try them again
const buildModel = (name) =>
  genAI.getGenerativeModel({
    model: name,
    ...(noFastConfig.has(name) ? {} : { generationConfig: { thinkingConfig: { thinkingBudget: 0 } } }),
  })

const FRIENDLY_ERROR = 'The AI could not answer right now. Please try again in a moment.'

const withFallback = async (run) => {
  let lastErr
  let sawBusy = false

  for (const name of [...new Set(MODEL_NAMES)]) {
    if (deadModels.has(name)) continue

    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        return await run(buildModel(name))
      } catch (err) {
        lastErr = err
        const msg = String(err?.message || err)
        console.error(`[AI] ${name} failed (attempt ${attempt + 1}):`, msg.slice(0, 300))

        // "400 invalid argument" / unknown field: this model may not accept the speed setting — retry without it
        if (!noFastConfig.has(name) && /\b400\b|invalid argument|thinking|unknown name|invalid json payload/i.test(msg)) {
          noFastConfig.add(name)
          attempt--
          continue
        }
        if (isModelGone(err) && !isBusyError(err)) {
          deadModels.add(name)
          console.error(`[AI] "${name}" is not available any more — set GEMINI_MODEL / GEMINI_FALLBACK_MODEL in .env`)
          break // go to the next model
        }
        if (!isBusyError(err)) {
          // a real error (bad key, bad request...) — the details are in the log above
          throw new Error(FRIENDLY_ERROR, { cause: err })
        }
        sawBusy = true
        await sleep(500 * (attempt + 1))
      }
    }
  }

  if (sawBusy) {
    throw new Error('The AI is very busy right now. Please try again in a few seconds.', { cause: lastErr })
  }
  throw new Error(lastErr ? FRIENDLY_ERROR : 'No AI model is available. Check GEMINI_MODEL in your .env file.', { cause: lastErr })
}

// Same shape the rest of this file already uses: generateContent() and startChat().sendMessage()
const getModel = () => {
  if (!genAI) {
    throw new Error(
      'GEMINI_API_KEY is not set. Add it to your .env file — get a free key at https://aistudio.google.com/app/apikey'
    )
  }
  return {
    generateContent: (prompt) => withFallback((m) => m.generateContent(prompt)),
    startChat: (options) => ({
      sendMessage: (message) => withFallback((m) => m.startChat(options).sendMessage(message)),
    }),
  }
}

// The widget sends its own welcome message (role "model") first, and Gemini rejects chats that
// don't start with a user turn or that have two turns in a row from the same side.
const cleanHistory = (history = []) => {
  const out = []
  for (const h of history) {
    const role = h?.role === 'user' ? 'user' : 'model'
    const text = String(h?.text || '').trim()
    if (!text) continue
    if (!out.length && role !== 'user') continue // must start with a user turn
    if (out.length && out[out.length - 1].role === role) {
      out[out.length - 1].parts[0].text += `\n${text}` // merge two turns from the same side
      continue
    }
    out.push({ role, parts: [{ text }] })
  }
  if (out.length && out[out.length - 1].role === 'user') out.pop() // the next turn we send is the user's
  return out.slice(-20)
}

/**
 * AI Chatbot — answers product questions, shipping/return policy,
 * comparisons, order tracking help, general shopping assistance.
 */
export const chatWithAI = async (message, history = [], context = {}) => {
  const model = getModel()

  const systemPrompt = `You are Apex's AI shopping assistant for a multi-vendor
e-commerce marketplace (like Amazon/Daraz). Be concise, friendly, and helpful.
Keep replies short (under about 80 words) unless the shopper asks for detail.
You can help with: product questions, recommendations, comparing products,
shipping info, returns, order tracking, and general shopping guidance.

Store facts (only state these, do not invent other policies):
- Delivery costs Rs 250 and is free on orders above Rs 5,000.
- Payment: only Cash on Delivery works right now; JazzCash, EasyPaisa and cards are marked "coming soon".
- An order can be cancelled while it is pending or confirmed.
- A delivered order can be returned within 14 days: open the order and choose "Return an item".
- Coupons are entered at checkout, once per account.

STOCK RULE (very important): you may say a product is available ONLY if it appears in the
"Store search" results below, with its exact name and price from that list. If the search found
no match, say plainly that Apex does not seem to stock it right now, and suggest a category from
the list or the search bar. Never invent a product, brand, price or stock level, and never say
"yes, available" for something that is not in the results. If results are only "loosely similar",
say it is not an exact match and mention them as alternatives. If the shopper's spelling looks
like a store product (e.g. "break" for "brake"), you may ask if they meant that.
Store search: ${context.catalog || '(not available for this message)'}
${context.orderStatus ? `Current order context: ${JSON.stringify(context.orderStatus)}` : ''}
If you don't know something specific to the user's account, say so and suggest
contacting support rather than guessing.
Language: reply in the same language the shopper writes in — English, Urdu, or Roman Urdu
(Urdu written in English letters, e.g. "sasta phone dikhao"). Write Urdu only in Roman Urdu or
Urdu script — never in Devanagari (Hindi) script. Keep prices in Rs.`

  const chat = model.startChat({
    history: [
      { role: 'user', parts: [{ text: systemPrompt }] },
      { role: 'model', parts: [{ text: 'Understood — I\'m ready to help Apex shoppers.' }] },
      ...cleanHistory(history),
    ],
  })

  const result = await chat.sendMessage(message)
  return result.response.text()
}

/**
 * AI Smart Search — converts a natural-language query into structured
 * MongoDB filters (category, price range, keywords).
 * Example: "gaming laptop under 200000" -> { category: 'Electronics',
 *   keywords: ['gaming','laptop'], maxPrice: 200000 }
 */
export const parseSearchQuery = async (query, availableCategories = []) => {
  const model = getModel()

  const prompt = `Convert this shopping search query into a JSON filter object.
Query: "${query}"
The query may be in English, Urdu, or Roman Urdu — understand it, and return keywords in English.
Number words: "hazar" = 1,000, "lakh" = 100,000 (e.g. "50 hazar" = 50000, "2 lakh" = 200000).
Words like "sasta/sasti" (cheap) just mean a lower price, "under/tak/se kam" means a maximum price.
Available categories: ${availableCategories.join(', ') || 'Electronics, Mobiles & Tablets, Fashion, Home & Living, Watches, Cameras, Gaming, Beauty & Personal Care, Sports & Outdoor, Kids & Baby, Books & Stationery, Automotive & Motorbike'}

Return ONLY valid JSON, no markdown, no explanation, in this exact shape:
{
  "keywords": ["string", ...],
  "category": "string or null",
  "minPrice": number or null,
  "maxPrice": number or null,
  "brand": "string or null"
}`

  try {
    const result = await model.generateContent(prompt)
    const text = result.response.text().replace(/```json|```/g, '').trim()
    return JSON.parse(text)
  } catch {
    // AI busy or bad JSON — fall back to a plain keyword search instead of failing
    return { keywords: query.split(' '), category: null, minPrice: null, maxPrice: null, brand: null }
  }
}

/**
 * AI Product Recommendations — given a user's browsing/purchase history
 * and a pool of candidate products, returns the best-matching product IDs
 * ranked with a one-line reason each.
 */
export const generateRecommendations = async (userSignals, candidateProducts) => {
  const model = getModel()

  const candidatesBrief = candidateProducts
    .slice(0, 40)
    .map((p) => `${p._id}|${p.name}|${p.category}|Rs${p.price}`)
    .join('\n')

  const prompt = `A shopper has this activity:
Recently viewed: ${userSignals.recentlyViewed?.join(', ') || 'none'}
Browsing categories: ${userSignals.categories?.join(', ') || 'none'}
Past purchases: ${userSignals.purchased?.join(', ') || 'none'}

Candidate products (id|name|category|price):
${candidatesBrief}

Pick the 8 most relevant product IDs for this shopper. Return ONLY a JSON array
of objects, no markdown: [{"id": "...", "reason": "short reason under 8 words"}]`

  try {
    const result = await model.generateContent(prompt)
    const text = result.response.text().replace(/```json|```/g, '').trim()
    return JSON.parse(text)
  } catch {
    return candidateProducts.slice(0, 8).map((p) => ({ id: p._id, reason: 'Popular right now' }))
  }
}

/**
 * AI Review Summary — condenses many reviews into a few punchy insights
 * instead of showing hundreds of raw reviews.
 */
export const summarizeReviews = async (reviews) => {
  if (!reviews.length) return ''
  const model = getModel()

  const reviewText = reviews
    .slice(0, 60)
    .map((r) => `${r.rating}/5: ${r.comment}`)
    .join('\n')

  const prompt = `Summarize these product reviews into 3 short bullet insights
(each under 12 words, format like "92% loved the battery life"). Base
percentages on the actual sentiment mix below. Return ONLY the 3 bullets,
one per line, no numbering, no markdown.

Reviews:
${reviewText}`

  const result = await model.generateContent(prompt)
  return result.response.text().trim()
}

/**
 * AI Seller Analytics — turns raw sales numbers into plain-English insights
 * (demand prediction, best sellers, trends).
 */
export const generateSellerInsights = async (salesData) => {
  const model = getModel()

  const prompt = `You are analyzing a seller's store performance on an
e-commerce marketplace. Data: ${JSON.stringify(salesData)}

Give 3-4 short, actionable insights (restocking, pricing, trending products,
demand prediction). Return ONLY plain text bullets, one per line.`

  const result = await model.generateContent(prompt)
  return result.response.text().trim()
}

/* ------------------------------------------------------------------ */
/* Store setup helpers — name ideas + description writer               */
/* ------------------------------------------------------------------ */

// keep user text safe to drop into a prompt
const clean = (s, max = 80) =>
  String(s || '')
    .replace(/["\\<>\n\r]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, max)

const titleCase = (s) => s.replace(/\w\S*/g, (w) => w[0].toUpperCase() + w.slice(1).toLowerCase())

// used when Gemini is unavailable (no key / quota) so the form still helps
const fallbackStoreNames = (name, sells) => {
  const base = titleCase(clean(name || sells || 'Apex', 30).split(' ').slice(0, 2).join(' '))
  return [`${base} Store`, `${base} Hub`, `${base} Mart`, `The ${base} Co.`, `${base} Bazaar`, `${base} Direct`]
}

export const suggestStoreNames = async (name, sells) => {
  const n = clean(name, 40)
  const s = clean(sells, 60)

  try {
    const model = getModel()
    const prompt = `You help sellers name their online store on Apex, a multi-vendor marketplace in Pakistan.
The seller has typed: "${n}"
${s ? `They plan to sell: "${s}"` : ''}

Suggest 6 short, catchy, brandable store names (1 to 3 words, easy to say and spell).
Mix a few that build on what they typed with a few fresh ideas. Do not use real brand names.

Return ONLY a JSON array of 6 strings, no markdown, no explanation.`

    const result = await model.generateContent(prompt)
    const text = result.response.text().replace(/```json|```/g, '').trim()
    const list = JSON.parse(text)
    const names = [...new Set(list.map((x) => clean(x, 40)).filter(Boolean))].slice(0, 6)
    if (names.length) return { names, fallback: false }
  } catch {
    // fall through to the simple suggestions below
  }
  return { names: fallbackStoreNames(n, s), fallback: true }
}

export const writeStoreDescription = async (name, sells) => {
  const n = clean(name, 40)
  const s = clean(sells, 80)

  try {
    const model = getModel()
    const prompt = `Write a short store description for an online store called "${n}" on Apex, a marketplace in Pakistan.
${s ? `The store sells: "${s}".` : ''}

Rules: 2 to 3 friendly sentences, under 220 characters in total, plain text only (no emojis, no quotes,
no markdown, no hashtags). Mention quality and reliable delivery without making up specific claims or numbers.
Return only the description text.`

    const result = await model.generateContent(prompt)
    const text = result.response.text().replace(/```/g, '').replace(/^["']|["']$/g, '').trim()
    if (text) return { description: text.slice(0, 300), fallback: false }
  } catch {
    // fall through
  }
  return {
    description: `${n} is your trusted online store for ${s || 'quality products'}. We carefully pick every item and deliver it reliably across Pakistan.`,
    fallback: true,
  }
}

/* ------------------------------------------------------------------ */
/* Product listing writer + store application check                    */
/* ------------------------------------------------------------------ */

const PRODUCT_CATEGORIES = [
  'Electronics', 'Mobiles & Tablets', 'Fashion', 'Home & Living', 'Watches', 'Cameras',
  'Gaming', 'Beauty & Personal Care', 'Sports & Outdoor', 'Kids & Baby', 'Books & Stationery',
  'Automotive & Motorbike',
]

export const writeProductCopy = async (name, brand) => {
  const n = clean(name, 80)
  const b = clean(brand, 40)

  try {
    const model = getModel()
    const prompt = `You write product listings for Apex, an online marketplace in Pakistan.
Product name: "${n}"
${b ? `Brand: "${b}"` : ''}
Available categories: ${PRODUCT_CATEGORIES.join(', ')}

Return ONLY JSON, no markdown, in this exact shape:
{"description": "string", "tags": ["string"], "category": "string"}

Rules:
- description: 2 to 4 short sentences, plain text, under 400 characters. Say what the product is and who it suits.
  Do NOT invent specifications, model numbers, warranty terms or any numbers that were not given.
- tags: 5 to 8 lowercase keywords a shopper might type to find it.
- category: the single best match, copied exactly from the available categories.`

    const result = await model.generateContent(prompt)
    const text = result.response.text().replace(/```json|```/g, '').trim()
    const data = JSON.parse(text)

    const description = clean(data.description, 500)
    const tags = (Array.isArray(data.tags) ? data.tags : [])
      .map((t) => clean(t, 30).toLowerCase())
      .filter(Boolean)
      .slice(0, 8)
    const category = PRODUCT_CATEGORIES.includes(data.category) ? data.category : null

    if (description) return { description, tags, category, fallback: false }
  } catch {
    // fall through
  }

  return {
    description: `${n}${b ? ` by ${b}` : ''}. A quality product available on Apex with reliable delivery across Pakistan.`,
    tags: [...new Set(n.toLowerCase().split(' ').filter((w) => w.length > 2))].slice(0, 6),
    category: null,
    fallback: true,
  }
}

// Advisory check for the admin who is deciding whether to verify a store.
export const reviewStoreApplication = async ({ name, description }, productNames = []) => {
  const n = clean(name, 60)
  const d = clean(description, 300)

  try {
    const model = getModel()
    const prompt = `You are a trust and safety assistant for Apex, an online marketplace in Pakistan.
An admin is deciding whether to approve a new seller store.
Store name: "${n}"
Description: "${d || '(empty)'}"
Products listed so far: ${productNames.length ? productNames.map((p) => clean(p, 50)).join('; ') : 'none yet'}

Look for: a name copying a famous brand, spammy or meaningless text, an empty or very thin description,
or prohibited items (weapons, drugs, adult content, counterfeit goods).
Return ONLY JSON, no markdown: {"verdict": "ok" or "review", "note": "one plain sentence under 140 characters"}`

    const result = await model.generateContent(prompt)
    const text = result.response.text().replace(/```json|```/g, '').trim()
    const data = JSON.parse(text)
    const note = clean(data.note, 160)
    if (note) return { verdict: data.verdict === 'review' ? 'review' : 'ok', note, source: 'ai' }
  } catch {
    // fall through to the basic check
  }

  if (d.length < 20) {
    return { verdict: 'review', note: 'Description is empty or very short.', source: 'basic' }
  }
  return { verdict: 'ok', note: 'No obvious problems found (basic check — AI was unavailable).', source: 'basic' }
}