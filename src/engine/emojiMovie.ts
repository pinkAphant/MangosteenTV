import type { emojiStory } from './emojiStory.ts'
import type { Anim, Cue, Emote, SetName } from './showScript.ts'

type Story = NonNullable<ReturnType<typeof emojiStory>>
const titles = {
  delivery: 'Signed for Yesterday',
  party: 'The Last Guest',
  mystery: 'Exhibit Zero',
  dance: 'Second Take',
  sleep: 'The Night Shift',
  share: 'The Third Chair',
  broadcast: 'Dead Air',
}

// Three explicit locations are a shot list. With two, infer the trip between
// them. A single location is the destination, just as it is for a short.
export function itinerary(s: Story): SetName[] {
  if (s.route.length === 3) return s.route
  const start: SetName =
    s.route.length === 2
      ? s.route[0]
      : s.plot === 'broadcast'
        ? 'radio'
        : s.plot === 'mystery'
          ? 'museum'
          : s.plot === 'dance'
            ? 'club'
            : s.plot === 'sleep'
              ? 'office'
              : s.origin
  const travel: Partial<Record<SetName, SetName>> = {
    moon: 'spaceship',
    seabed: 'harbor',
    tidepool: 'beach',
    apiary: 'meadow',
    volcano: 'cave',
    ice: 'ship',
    aurora: 'airplane',
    keep: 'bridge',
    rooftop: 'elevator',
    planetarium: 'lab',
    beach: 'boardwalk',
  }
  const via =
    travel[s.set] ??
    (
      {
        delivery: 'spaceship',
        mystery: 'courtroom',
        party: 'train',
        dance: 'arcade',
        sleep: 'station',
        share: 'market',
        broadcast: 'bridge',
      } as const
    )[s.plot]
  const first = start === s.set && s.route.length < 2 ? 'street' : start
  const middle = [via, 'train', 'road', 'bridge'] as const
  return [first, middle.find((x) => x !== first && x !== s.set)!, s.set]
}

export function emojiMovie(s: Story) {
  const title = titles[s.plot]
  const route = itinerary(s)
  const item = s.item
  const partner = s.cast.b.name
  const cues: Cue[] = [{ do: 'title', text: title, sub: route.join(' - '), hold: 2.6 }]
  const scene = (i: number) =>
    cues.push({ do: 'set', name: route[i], cast: [] }, { do: 'cam', shot: 'auto' }, { do: 'hold', hold: 0.65 })
  const a = (text: string, emote?: Emote) => cues.push({ do: 'say', who: 'a', text, emote })
  const b = (text: string, emote?: Emote) => cues.push({ do: 'say', who: 'b', text, emote })
  const move = (who: 'a' | 'b', anim: Anim) =>
    cues.push({ do: 'cam', shot: 'wide' }, { do: 'act', who, anim, hold: 1.1 }, { do: 'cam', shot: 'auto' })
  const look = (who: 'a' | 'b', emote: Emote) => cues.push({ do: 'face', who, emote, hold: 1.35 })
  const drop = () => cues.push({ do: 'fx', hold: 2.2 })
  scene(0)
  switch (s.plot) {
    case 'broadcast':
      a('You just told half the city the bridge is closed.')
      b('Both lanes. Until midnight.')
      a('I can see it from the booth. The lights are green.')
      b('Any cars?')
      a('One. A cab with our station logo on it.')
      look('a', 'furious')
      a('You cleared the bridge for a cab?')
      b('We have eleven minutes. Get your coat.')
      a('Who is going to do the traffic report?')
      b('I put yesterday on a loop.')
      scene(1)
      a('The meter is running. Where is the driver?')
      b('Look at the licence on the dash.')
      a('That is my father. He sold this cab in nineteen eighty six.')
      look('b', 'gloomy')
      b('The station bought it. Tonight the station goes off the air.')
      a('You knew?', 'whisper')
      b('I found the notice under a stack of his old tapes.')
      a('He used to drive me to work in this thing.')
      b('I know. He left you one last fare.')
      scene(2)
      a('The ' + s.location + '. His last stop every night.')
      b('He had a standing order here. Paid a month ahead.')
      drop()
      a('Same ' + item + '. Same table.')
      b('There is a microphone under it.', 'whisper')
      a('He did his last broadcast from here?')
      b('So are we. You have thirty seconds.')
      look('a', 'gloomy')
      a('To the one cab on the bridge tonight. You can turn the meter off.')
      b('Ten seconds.')
      a('Both lanes are open. Take the long way home.')
      move('b', 'wave')
      break
    case 'delivery':
      a('Last order of the night. ' + item + '. Paid in full.')
      b('Read the delivery time.')
      a('Eleven forty, yesterday.', 'gloomy')
      b('They tipped us a hundred years.', 'excited')
      look('a', 'panicked')
      a('That is a date, ' + partner + '.')
      b('Well, it worked. You took the order.')
      a('Who signed for it?')
      b('You did. Looks like your handwriting.')
      scene(1)
      a('I keep seeing our tail lights up ahead.', 'whisper')
      b('We passed ourselves about a minute ago.')
      a('Did we wave?')
      move('b', 'wave')
      b('We will in a minute.')
      a('Wait. If they get there first, we can go home.')
      b('They just turned around.', 'panicked')
      look('a', 'furious')
      a('I hate working with me.')
      scene(2)
      b('Here we are. The ' + s.location + '. Eleven thirty nine.')
      a('We made it. Where is the order?')
      b('Look up.', 'whisper')
      drop()
      move('a', 'hop')
      a('It came down with the receipt already signed.')
      b('And a note. Please deliver to the two idiots outside.')
      a('I remember writing that. Last night I was starving.')
      b('So we get the ' + item + '?', 'excited')
      a('Yes. And we owe ourselves a hundred years.')
      b('Keep the change.', 'smug')
      break
    case 'mystery':
      b('At closing time the guard saw the ' + item + ' right here.')
      a('Did he see anyone leave?')
      b('Just the usual crowd. A critic, a plumber, six hundred witnesses.')
      a('And an empty display stand.', 'gloomy')
      move('b', 'shrug')
      b('That is what they all came to see.')
      a('Run that by me again.')
      b('The show is called Absence. Sold out for months.')
      a('Then whoever stole it just made it authentic.')
      scene(1)
      a('Look at this insurance claim. Filed three days before the theft.')
      b('Signed by the artist?')
      a('Signed by the exhibit.', 'whisper')
      look('b', 'panicked')
      b('The ' + item + ' took out a policy on itself?')
      a(s.hasTrinket ? 'Against being dropped. There is a forwarding address.' : 'Against being eaten. There is a forwarding address.')
      b('The ' + s.location + '. Of course.')
      a('Why of course?')
      b('That is where I sent the ransom.')
      scene(2)
      a('You paid a ransom with museum funds?', 'furious')
      b('Look, it was cheaper than hiring you.')
      a('Then why am I here?')
      b('They insisted on a witness.')
      drop()
      look('a', 'smug')
      a('It came back.')
      b('That makes two witnesses. We can close the case.')
      a('You have a bigger problem.')
      b('What?')
      a('In four minutes six hundred people expect to see absolutely nothing.')
      break
    case 'party':
      a('The reservation is for one hundred and two.')
      b('I count two.')
      a('One hundred cancellations in the last minute.', 'panicked')
      b('Did you tell them there would be ' + item + '?')
      move('a', 'nod')
      a('I put it right on the invitation. Come as you are.')
      b('Let me see that.')
      look('b', 'smug')
      b('You invited everyone to your farewell party.')
      a('Exactly. And I am still here.')
      scene(1)
      b('They are sending pictures. I can see all of them.')
      a('Together?')
      b('Every last one. They rented a banner.', 'excited')
      a('What does it say?')
      b('Goodbye. And under that, in smaller letters, stay there.')
      look('a', 'gloomy')
      a('Well. At least they spelled my name right.')
      b('They are at the ' + s.location + '. We can still catch them.')
      scene(2)
      a('Empty. Again.')
      b('There is a delivery slip for a hundred orders of ' + item + '.')
      a('Who is paying for all that?')
      drop()
      b('I think we just got the deposit back.')
      a('Read the address out loud.')
      b('One hundred and two, Farewell Street.')
      look('a', 'furious')
      a('That was the address. You put it in the guest count.')
      b('There is a car outside.')
      a('For two?')
      b('For a hundred and two.', 'giddy')
      move('b', 'dance')
      break
    case 'dance':
      a('The audition is in an hour. Show me the move.')
      move('b', 'dance')
      a('I paid for the exclusive rights to that move.')
      b('You paid me to teach you. There is a difference.')
      a('Then why is it in a commercial for ' + item + '?', 'furious')
      b('Because you sent the rehearsal tape to the wrong address.')
      look('a', 'panicked')
      a('How bad is it?')
      b('You are on every screen in town.')
      scene(1)
      a('I have watched it twelve times. They cut the ending.')
      b('The ending is where you fell over.')
      a('The ending is where I invented this.')
      move('a', 'spin')
      b('Hold it. Do that again. Slower.')
      move('a', 'wiggle')
      b('That is my move backwards.', 'whisper')
      a('They only bought it forwards.')
      scene(2)
      b('Full house at the ' + s.location + '. We are on.')
      a('Watch the sponsor. When the ' + item + ' hits, we turn.')
      drop()
      move('a', 'spin')
      move('b', 'spin')
      b('Nobody clapped.')
      look('a', 'panicked')
      a('They are all facing the other way.')
      b('So are the cameras.', 'gloomy')
      a('Wait. That is the entire crowd doing our move.')
      b('Backwards?')
      a('On three. One. Two.')
      b('Invoice.', 'smug')
      break
    case 'sleep':
      b('Night shift report. For the fifth time, three in the morning is missing.')
      a('You sleep through it every night.')
      b('Then who keeps signing my time card?')
      a('You do. I have seen you do it.', 'sleepy')
      b('With both eyes shut?')
      move('a', 'nod')
      b('Tonight you watch me. I watch the clock.')
      a('Fine. I will need ' + item + '.')
      scene(1)
      a('Two fifty nine. No sudden movements.', 'whisper')
      b('Did you put in the order?')
      a('An hour ago. I kept the receipt.')
      b('It says four.')
      look('a', 'panicked')
      a('That clock just skipped an hour.')
      b('And somebody clocked us both out.')
      a('Look where the order went. The ' + s.location + '.')
      b('We have fifty nine minutes to get there.', 'excited')
      a('Or none.')
      scene(2)
      b('Three on the dot. I can hear somebody typing.', 'whisper')
      a('That is the sound the time clock makes.')
      b('Clock in.')
      move('a', 'bonk')
      drop()
      a('My ' + item + (s.hasTrinket ? '. Still in one piece.' : '. Still fresh.'))
      b('Turn over the receipt.')
      a('One hour meal break. Automatically deducted.')
      look('b', 'furious')
      b('They hid our lunch break in another time zone.')
      a('Want to file a complaint?')
      b('In fifty nine minutes.', 'sleepy')
      break
    case 'share':
      a('When we signed the lease we agreed to split everything in half.')
      b('Rent, utilities, every order of ' + item + '.')
      a('So who has been paying the third share?')
      look('b', 'panicked')
      b('I thought that was a discount.')
      a('There is a signature at the bottom. It says table for three.')
      b('That was our first reservation.')
      a('We had to book for three to get a window.')
      scene(1)
      b('I checked the ledger. The third guest has perfect credit.')
      a('Can we get them to take over the lease?')
      b('They already did. Last Tuesday.')
      move('a', 'shrug')
      a('They owe us our deposit.')
      b('We owe them dinner. They have been paying for years.')
      a('Where do you take somebody who does not exist?')
      b('The ' + s.location + '. I booked a table for two.')
      scene(2)
      a('Only two?')
      b('That was the trick. Leave us off the reservation.')
      drop()
      a('That is our exact order.', 'whisper')
      b('And look. A note on the back of the bill.')
      a('Thanks for saving me a seat all these years.')
      look('b', 'giddy')
      b('They left us the keys.')
      a('Is there a new lease?')
      b('There is. They put the rent up.')
      a('How much?')
      b('A third.', 'smug')
  }
  cues.push({ do: 'cam', shot: 'wide', hold: 1.8 })
  return { ...s, format: 'mangosteen-movie/1', title, cues }
}
