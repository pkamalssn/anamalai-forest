# Resume the forest work

Updated: 7 September 2026.

## Where things are

- Branch: `main` on `pkamalssn/anamalai-forest` at `d165e56`, plus the public-readiness cleanup on `chore/public-cleanup`.
- The branch holds the complete visual rebuild: tree archetypes with buttresses, dense crowns, moss and per tree bark tint, leaf translucency, procedural sky, sun shafts, bloom, and a dense understory with epiphytes and lianas.
- Live at https://anamalai-forest.vercel.app on Vercel (project `anamalai-forest`, account pkamalssn). Deploy with `vercel deploy --prod --yes` from the repository root; the project is linked through `.vercel/`, which is not tracked.

## Next action

1. Review the live site on a real phone and laptop. Record device, viewport, quality and atmosphere before making a visual claim.
2. Handle the owner's visual feedback on a new branch with a pull request; deploy to production only when asked.

## How to verify visually

```sh
npm install
python -m http.server 8080 --directory dist &
npm run shots -- shots/latest --views entrance,mid,up,side,far,evening,mist --bench
```

Read the produced jpg files. The tool prints shader errors and frame times. Do not claim a visual result without looking at the images.

## Recovery rules

Read `AGENTS.md`, inspect Git status and the remote, and preserve existing work. Keep the repository private. Run the three checks before committing. Update this file and `docs/STATUS.md` with each coherent slice and push the branch.
