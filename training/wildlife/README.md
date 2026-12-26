# Wildlife prompt pairs

These are original, hand-authored review candidates. They use the local writer's two-message JSONL format. The assistant content is a JSON string. Both datasets teach selection and assembly with existing Mangosteen geometry. The model would still need the TV renderer to see the result.

## Cast

[See all 59 new puppets](cast.png) and [the two new sets](sets.png). The [compact host pairs](hosts.jsonl) teach one emoji and a requested name per example. For example, the input “🐝 Cast this emoji as Bumble. Return a Mangosteen TV puppet/1 host JSON using the default anatomy.” produces `{"version":"puppet/1","name":"Bumble","species":"bee"}`. Use the ordinary writer loader for these standalone hosts.

## Scenes and props

Each [full recipe pair](recipes.jsonl) includes the input prompt, puppet, scenery, sign, pedestal and 5–28 measured CAD solids. The first two emoji also work alone in the TV picker. TV uses its own story, lighting and sets. Parts Lab uses the exact set and wardrobe in the answer.

![Twelve Parts Lab designs in the order listed below](front.jpg)

| TV input | Parts Lab design | Prop |
|---|---|---|
| 🪿🥯 | [Bread Pond](http://localhost:4448/parts-lab.html?design=wild-bagel/v1) | Cream cheese bagel |
| 🐒📷 | [Canopy Cam](http://localhost:4448/parts-lab.html?design=wild-camera/v1) | Mint camera |
| 🐓⏰ | [Early Call](http://localhost:4448/parts-lab.html?design=wild-clock/v1) | Twin bell clock |
| 🫍🍦 | [Soft Serve](http://localhost:4448/parts-lab.html?design=wild-icecream/v1) | Vanilla swirl |
| 🦤🧃 | [Juice Jet](http://localhost:4448/parts-lab.html?design=wild-juice/v1) | Juice box |
| 🫌🏮 | [Light Flight](http://localhost:4448/parts-lab.html?design=wild-lantern/v1) | Festival lantern |
| 🐀🥛 | [Midnight Milk](http://localhost:4448/parts-lab.html?design=wild-milk/v1) | Milk carton |
| 🦑🍙 | [Rice Island](http://localhost:4448/parts-lab.html?design=wild-onigiri/v1) | Onigiri |
| 🐝🍰 | [Berry Break](http://localhost:4448/parts-lab.html?design=wild-shortcake/v1) | Strawberry shortcake |
| 🦘🧳 | [Long Weekend](http://localhost:4448/parts-lab.html?design=wild-suitcase/v1) | Suitcase |
| 🐻‍❄️🧸 | [Cub Club](http://localhost:4448/parts-lab.html?design=wild-teddy/v1) | Teddy bear |
| 🐯🏆 | [Stripe Cup](http://localhost:4448/parts-lab.html?design=wild-trophy/v1) | Trophy |

Inspect the [angle](angle.jpg), [prop](prop.jpg), [back](back.jpg), [top](top.jpg) and [underside](belly.jpg) in the same order. To render an individual design at full size, start Vite with `npm run dev` and run `npm run lab:render -- wild-camera/v1`.

## Rebuild and review

Edit the prompts and recipes in `parts-lab/runs/wild-*/v1.json` or the cast in `src/engine/critters.ts`. From the root, run the following commands.

```sh
node training/wildlife/export.mjs
node training/wildlife/export.mjs --check
node scripts/bake-snacks.mjs --wildlife
node scripts/test-emoji.mjs
```

The last check needs Vite. The exporter validates host and generation schemas, rebuilds each recipe and checks that the emoji cast and prop match. It never marks a Studio record approved. Contact checks use bounding boxes. Review the renders and copy only accepted rows to private files under `.training`. Run the two tasks separately using [the local writer instructions](../README.md), with `--recipes` only for full scenes. The current development splits are 48/11 hosts and 10/2 recipes. These small, templated samples are useful for checking format and wiring. Collect varied requests and independent evaluation prompts before drawing conclusions about generalization.
