import {probe} from './probe.mjs'
import fs from 'node:fs'
const {schema}=JSON.parse(fs.readFileSync('harbor-character.json'))
await probe('orbit-character','Design an original adult zero-gravity orchard keeper for a silent sci-fi comic. Use a compact round silhouette. No hats, helmets, coats, wrapped legs or measuring tools. No compulsive fixer personality. Give 3 visual anchors, one habit readable without dialogue, a flaw with a plot consequence, one useful tool and a strict limitation. Height 1.4 to 2.0 meters and three #RRGGBB colors. Keep concise.',schema)
