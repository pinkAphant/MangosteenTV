import { emojiStory } from '../../src/engine/emojiStory.ts'
import { itinerary } from '../../src/engine/emojiMovie.ts'

export function screenplay(task, emoji) {
  const story = emojiStory(emoji, 47)
  if (!story) throw Error('Choose emoji for the cast, location and food.')
  const sets = task === 'movie' ? itinerary(story) : [story.set]
  const cast = 'a=' + story.cast.a.look + ', b=' + story.cast.b.look
  const food = story.food.join(' and ')
  const route = task === 'movie' ? sets.map((s) => '[set ' + s + ']').join(' ') : 'SET: ' + sets[0]
  const brief = task + ' | CAST: ' + cast + ' | ' + route + ' | ' + story.plot + ' | ' + food
  return { sets, cast, food, brief }
}

export function messages(task, brief) {
  const system =
    task === 'cad'
      ? 'Write only @khr3/cad solids. One line per part: box name #rrggbb x y z width height depth, cylinder name #rrggbb x y z diameter height, or sphere name #rrggbb x y z diameter. Integer mm, centers, Y up. Join parts on floor Y=0.'
      : 'Write a complete MangosteenTV screenplay. TITLE: then the requested cast and sets. Use [cam auto], a: and b: dialogue, one [fx 2] prop drop, a reversal and a final payoff. Plain text.'
  return [
    { role: 'system', content: system },
    { role: 'user', content: brief },
  ]
}
