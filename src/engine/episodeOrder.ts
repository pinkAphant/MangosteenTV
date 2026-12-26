const order = new Intl.Collator('en', { numeric: true })
const chapters = ['one','two','three','four','five','six','seven','eight','nine','ten']
function rank(episode = '') {
  const match = /^S(\d+)E(\d+)/i.exec(episode)
  if (match) return [+match[1], +match[2]]
  const chapter = /^chapter (\w+)/i.exec(episode)?.[1]?.toLowerCase()
  if (chapter) return [1, Number(chapter) || chapters.indexOf(chapter) + 1]
  // The Tiny Quest sketch introduces the characters before the named chapters.
  return episode === 'A short movie sketch' ? [0,0] : [Infinity,0]
}
type Entry = {slug: string; json: { episode?: string }}
export function episodeOrder(a: Entry, b: Entry) {
  const [s1,e1] = rank(a.json.episode), [s2,e2] = rank(b.json.episode)
  // Tie-break identical episode numbers deterministically by slug.
  return s1-s2 || e1-e2 || order.compare(a.slug,b.slug)
}
