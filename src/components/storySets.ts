import type { SetName } from '../engine/showScript'
import type { StageSet } from './critterSets'
import {
  dojo, greenhouse, hideout, hospital, courtroom, lab, library, museum, office, planetarium, radio, school,
} from './sets/story/storyCivic'
import {
  aquarium, arcade, bakery, bowling, candyworks, carnival, diner, laundromat, nightcafe, pizzeria, saloon, stadium, theater, workshop,
} from './sets/story/storyFun'
import {
  attic, bedroom, beigemansion, cottage, dungeon, fireside, kitchen, livingroom, throne, tower,
} from './sets/story/storyHomes'
import {
  airplane, beigecar, car, elevator, ship, spaceship, station, submarine, train,
} from './sets/story/storyTransit'

export const STORY_SETS = {
  radio, nightcafe,
  candyworks, greenhouse,
  cottage, throne, dungeon, tower, kitchen, livingroom, bedroom, beigemansion, school, library, office, hospital,
  courtroom, museum, lab, hideout, theater, stadium, carnival, station, train, ship, spaceship, car, beigecar,
  diner, bakery, arcade, bowling, laundromat, elevator, submarine, airplane, attic, saloon, planetarium, dojo, aquarium, pizzeria,
  workshop, fireside,
} satisfies Partial<Record<SetName, (color?: string) => StageSet>>
