# Mangosteen Studio

The studio runs on its own Cloudflare Worker at https://mangosteen-studio.optimuspi.workers.dev. It stores drafts, camera captures, and review decisions in D1 and calls Fireworks through the Worker secret.

## Operations

Install dependencies with `npm ci` at the repository root and again in `studio`. Run these commands inside `studio` with Node 24 or newer and an authenticated Cloudflare CLI. The root deployment is the separate TV application.

```sh
npm test
npm run build
npm run deploy
```

The production D1 binding is in cloudflare.config.ts. Apply schema.sql when provisioning a new database. The optional seed.mjs script imports the four public Moon Juice versions into the configured production library. Their render captures are reconstructed in the browser on first selection. The imported drafts retain the original brief and available revision metadata. The exact historical API requests were not logged.

Set the Worker secret named `FIREWORKS_API_KEY` via Cloudflare's Variables and Secrets panel or the CLI prompt. Do not put credentials in arguments, source files or Vite variables.

```sh
cf workers secrets update FIREWORKS_API_KEY --worker mangosteen-studio --type secret_text
```

Generation is disabled without a production key. Generation sends prompts to Fireworks. Improve also sends the parent recipe, diagnostics and six images. The browser renders and saves the JPEG views. If interrupted, reopen the design to complete capture. Opening a draft from before the back, top and belly cameras adds those three and leaves its original pictures alone.

## Training

Use the review notes to record why you kept or rejected each version. A reset changes the current decision to pending and preserves earlier decisions. Check the prop close-up for floating parts and intersecting shapes even if the bounding boxes passed.

- Approved JSONL contains user and assistant messages. The input combines the original prompt with nonempty revision directions in chronological order. The target is the approved recipe. This is a text dataset. First drafts include GLM's saved thinking as reasoning_content. The studio shows how many approved examples have it. An example without it trains GLM to answer without thinking.
- Full archive starts with a schema record. Each subsequent line contains one attempt with its parent ID, request text, available response, usage, report, review history and JPEG data URLs. Incomplete attempts may lack results or images. Keep this file private. For vision training pair a revision with its parent's frames. Split by the root ID so different versions of a design stay in one partition.

Neither download starts training or sends the collection to another service.
