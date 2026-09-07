# Resume the forest work

Updated: 7 September 2026.

## Where things are

- Branch: `feat/shola-forest` on `pkamalssn/anamalai-forest` (private). Local checkout: `/Users/kp/Projects/forest_kp`.
- The branch holds the complete visual rebuild: tree archetypes with buttresses, dense crowns, moss and per tree bark tint, leaf translucency, procedural sky, sun shafts, bloom, and a dense understory with epiphytes and lianas.
- Delivery moved from the ChatGPT Site to Vercel. Deployment has not happened yet because the Vercel CLI was logged in to a different account.

## Next action

1. Log in to the owner's Vercel account (`vercel login`), then from the repository root run `vercel` for a preview and `vercel --prod` when approved. `vercel.json` sets `dist/` as the output directory and there is no build step.
2. Review the preview on a real phone and laptop. Record device, viewport, quality and atmosphere before making a visual claim.
3. Open or update the pull request for `feat/shola-forest` and keep it unmerged until the owner approves.

## How to verify visually

```sh
npm install
python -m http.server 8080 --directory dist &
npm run shots -- shots/latest --views entrance,mid,up,side,far,evening,mist --bench
```

Read the produced jpg files. The tool prints shader errors and frame times. Do not claim a visual result without looking at the images.

## Recovery rules

Read `AGENTS.md`, inspect Git status and the remote, and preserve existing work. Keep the repository private. Run the three checks before committing. Update this file and `docs/STATUS.md` with each coherent slice and push the branch.
