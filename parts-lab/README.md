# Mangosteen TV parts lab

Run `npm ci` and `npm run dev` from the project root. Open [the studio](http://localhost:4448/parts-lab.html) in a WebGL browser. The lab is a development page. Replaying saved designs uses no API credits.

Select Moss FM for the original hand-authored radio and puppet. Switch between the Moon Juice versions while keeping the same camera to inspect GLM's edits. Play animates the host. Expand Recipe JSON to see the design. The review text comes from the model and can misdescribe the geometry.

## Make another show

Keep Vite running. Use a second terminal with Node, Chrome installed and FIREWORKS_API_KEY in the environment. Each generate command makes one paid inference request. Rendering and tests run locally.

```sh
npm run lab:generate -- nightshift create
npm run lab:render -- nightshift/v1
npm run lab:generate -- nightshift revise
npm run lab:render -- nightshift/v2
npm run lab:test
```

Use a fresh lowercase slug per run. Add an optional quoted direction after create or revise. To iterate, alternate revise and render with the next version number. Render uses TV_URL if set. A revision sends the previous recipe, bounding-box warnings and six PNGs to Fireworks along with the design brief and any direction. Render a version again before revising it if it predates the back, top and belly views. Keep the recipe and its renders together in runs. The key stays in Node.

## How a recipe becomes 3D

- schema.mjs constrains Fireworks output and local Ajv validation. The model selects the anatomy, colors and markings of the TV puppet rig and composes a set from the existing scenery library.
- For the prop, the model places 5–28 individual solids. Coordinates are center positions in millimetres. Y points up, positive Z faces the camera, and the base rests at Y = 0. Disc axes follow Z and post axes follow Y.
- build.mjs passes the recipe through the CAD workstation schema, builds each solid with @khr3/cad and checks mesh integrity. Contact warnings use axis-aligned bounds, which can overestimate contact on rounded edges. These are visual props without fabrication guarantees.
- stage.mjs builds the same 3D scene for the viewer and the camera exports. views.mjs lists the cameras and tells GLM what each picture shows. The first midnight draft deliberately remains available as a regression case for disconnected controls.

## Puppet recipes

![Matched face and antler renders](./puppet-comparison.png)

The smallest versioned host picks a name and one of the entries in the TV species registry.

```json
{"version":"puppet/1","name":"Fern","species":"deer"}
```

Only specify differences from that base. For example, this deer has custom eyes, wider antlers and a scarf.

```json
{
  "version":"puppet/1",
  "name":"Juniper",
  "species":"deer",
  "eyes":{"style":"big","size":1.15,"spacing":0.48},
  "antlers":{"branches":2,"length":1.17,"spread":0.65,"color":"#dbb577"},
  "wear":"scarf"
}
```

The `puppet` export in schema.mjs defines the available choices. Eye size multiplies the style radius, with a cap for close-set eyes. Spacing is the distance from the center to each eye as a fraction of the head half-width. Branch count is per side. Antler length and spread scale with the head. Use `"antlers":"none"` to remove a rack and `"markings":[]` to remove preset markings. Species-specific details such as Blitz's nose still come from the rig.

Both the studio Worker and local generator request the new format. Archive readers still accept earlier recipes. The legacy host adapter preserves the old body selection. All hosts use the updated eyes.

With the development server running, run `node scripts/puppet-proof.mjs` from the repo root. It checks every rig across the expression table, tests which eye layer is visible at the center in two moods, checks blinks and antler counts, and writes matching portrait and expression sheets to `dist/puppet-proof`. The sheets use the same lighting and camera as the baseline from commit 015043f.

See the [wildlife recipes and prompt pairs](../training/wildlife/README.md) for twelve hand-authored designs that also appear in the TV picker.
