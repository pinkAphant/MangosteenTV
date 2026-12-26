import { useState } from 'react'
import trials from '../engine/episodeTrials.json'
import adapter from '../engine/adapterTrials.json'
import { rates, price } from '../engine/episodeCost'

const rows = trials
  .map(({ model, samples, guided }) => {
    const key = model as keyof typeof rates
    const spend = samples.reduce((sum, row) => sum + price({ ...row, model: key }), 0)
    const completed = samples.filter((r) => r.ok).length
    const median = samples.map((r) => r.ms).sort((a, b) => a - b)[Math.floor(samples.length / 2)]
    return { name: rates[key].name, guided, completed, attempts: samples.length, median, spend }
  })
  .sort((a, b) => Number(b.guided) - Number(a.guided) || a.spend - b.spend)

export function EpisodeMeter() {
  const [count, setCount] = useState(1)
  return (
    <div className="episode-meter">
      <strong>Local playback costs $0 in API fees</strong>
      <div aria-label="Number of scripts">
        {[1, 1000, 10000].map((n) => (
          <button key={n} aria-pressed={count === n} onClick={() => setCount(n)}>
            {n.toLocaleString('en-US')}
          </button>
        ))}
      </div>
      <table>
        <caption>
          Estimated USD for {count.toLocaleString('en-US')} complete {count === 1 ? 'script' : 'scripts'}
        </caption>
        <thead>
          <tr>
            <th>Writer</th>
            <th>Full</th>
            <th>Time</th>
            <th>Cost</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.name + String(r.guided)}>
              <th>
                {r.name}
                {r.guided ? ' *' : ''}
              </th>
              <td>
                {r.completed}/{r.attempts}
              </td>
              <td>{(r.median / 1000).toFixed(2)}s</td>
              <td>{r.completed ? '$' + ((r.spend * count) / r.completed).toFixed(count === 1 ? 7 : 4) : '—'}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <small>
        * Includes a worked example. Five prompts per row, eight spoken lines each. Full means all fields were
        filled. Time is median request latency.
      </small>
      <small>
        December 2026 Fireworks standard rates × reported tokens, including cache hits and failed attempts, divided
        by complete scripts. M4 hit the 1,500-token cap on every try. This comparison makes no API calls.
      </small>
      <table>
        <caption>
          GLM 5.3 Flash · {count.toLocaleString('en-US')} {count === 1 ? 'request' : 'requests'}
        </caption>
        <thead>
          <tr>
            <th>Trial</th>
            <th>Clean</th>
            <th>Exact</th>
            <th>Est. USD</th>
          </tr>
        </thead>
        <tbody>
          {adapter.map((row) => (
            <tr key={row.label + row.task}>
              <th>
                {row.label === 'base' ? 'Base' : 'Tuned'} · {row.task === 'cad' ? 'CAD' : row.task}
              </th>
              <td>
                {row.clean}/{row.n}
              </td>
              <td>
                {row.exact}/{row.n}
              </td>
              <td>${(row.usd * count).toFixed(count === 1 ? 7 : 4)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <small>
        Mean cost per attempt on the same 12 prompts. Clean means a valid script in the requested format or a KHR
        file that reloaded with all colliders. Exact adds cast, scene and line counts or part names, size and
        contact checks. Scores use raw generations before editing.
      </small>
    </div>
  )
}
