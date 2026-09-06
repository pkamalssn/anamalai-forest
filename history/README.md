# Original history

`pre-github.bundle` is a Git bundle made before the GitHub import. It preserves the original prototype, the photographic texture rebuild, their exact commit IDs, and the `v1-prototype` tag.

Check or restore it with Git:

```sh
git bundle verify history/pre-github.bundle
git clone history/pre-github.bundle recovered-forest
```

Keep this file unchanged. Its SHA-256 and refs are recorded in `manifest.json`. Future work belongs in the normal repository history.

The bundle contains historical snapshots verbatim. Current documentation and style checks apply to the checked-out project, not to rewriting past commits.
