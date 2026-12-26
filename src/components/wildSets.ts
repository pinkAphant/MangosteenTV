import type { SetName } from '../engine/showScript'
import type { StageSet } from './critterSets'
import {
  apiary, aurora, beach, canyon, cave, desert, farm, forest, hotspring, ice, jungle, meadow, ridge, rookery, ruins, seabed, swamp, tidepool, trail, treehouse, volcano,
} from './sets/wild/wildNature'
import {
  boardwalk, bridge, graveyard, harbor, keep, market, moon, orchard, playground, pumpkinpatch, road, rooftop, sky, square, street, village,
} from './sets/wild/wildTown'
import { northpole, rink, snowtown } from './sets/wild/wildWinter'

export const WILD_SETS = {
  tidepool, apiary, swamp, forest, trail, meadow, farm, beach, jungle, desert, cave, volcano, seabed, ice, rookery, ridge,
  village, road, bridge, keep, graveyard, street, square, playground, rooftop, sky, moon,
  market, harbor, orchard, pumpkinpatch, hotspring, ruins, canyon, boardwalk, aurora, treehouse,
  northpole, snowtown, rink,
} satisfies Partial<Record<SetName, () => StageSet>>
