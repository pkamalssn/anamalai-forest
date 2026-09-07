# Agent instructions

## Start here

1. Read `README.md`, `docs/STATUS.md`, and `CONTRIBUTING.md`.
   Read `docs/RESUME.md` for the current task and recovery procedure.
2. Inspect `git status`, the current branch, recent commits, and remote URLs before editing.
3. Preserve work already present. Use a separate branch or worktree when another change is in progress.
4. Read the files relevant to the task. Do not rewrite the stack or regenerate assets as routine cleanup.

## Project rules

- The goal is an explorable, realistic forest inspired by Tamil Nadu's Anamalai hills. Visual quality is the priority; object counts alone do not prove realism.
- The app is static. `dist/` contains authored source and must stay tracked.
- Keep the existing Site identity in `.openai/hosting.json`. Never create a replacement Site for this project.
- Use the available Sites skills for Site changes and publishing. GitHub synchronization alone does not deploy the Site.
- Respect the user's private repository and private Site audience. Verify the destination before uploading.
- Preserve controls, touch support, audio opt-in, and quality settings unless the task changes them.
- Preserve deterministic geometry seeds unless a scene change calls for new placement. The sky particles and audio are not seeded.
- Use local asset files. Keep their sources, license information, sizes, and hashes current in `dist/assets/manifest.json`.
- Do not label the photographed foliage as a verified local species.
- Keep Three.js behavior and license intact. The existing vendor delta only changes punctuation in documentation comments.
- Use plain, concise English. Do not use em dashes in tracked text, including code comments, docs, commit messages, or PR text.

## Make and review changes

- Use a branch such as `fix/leaf-shadows`, `feat/forest-stream`, or `chore/asset-audit`.
- Keep each commit focused. Describe what changed and why it matters.
- Do not force-push shared branches, delete history, or reset another person's work.
- Run `node scripts/check-repo.mjs` before committing. For scene changes, also run `node scripts/check-scene.mjs`.
- Review `git diff --check` and the complete diff, including new files.
- A geometry check does not compile WebGL shaders or establish visual quality. Never describe browser testing, reference parity, or frame rates as verified without evidence.
- Follow the environment's browser-testing instructions. If browser testing cannot run, record the limitation in the PR and `docs/STATUS.md`.
- Update the relevant docs in the same change. Use `CHANGELOG.md` for changes, `docs/STATUS.md` for current evidence and next work, and `README.md` for stable setup instructions.

## Finish the task

- Checkpoint each coherent work slice, and at least every 15 minutes of active editing. Update `docs/RESUME.md` before committing. Mark incomplete checkpoints explicitly and record failing checks.
- Push checkpoints to a verified private remote before beginning the next substantial slice. A local commit alone is not a durable backup. Verify the remote commit after the push.
- If a connection is unavailable, record the exact unsynced commit and use the existing private Sites source remote when available. Report which destination remains unsynced.
- Before context compaction or a session handoff, record the task, current branch and commit, completed work, remaining defects, validation, remote sync state, and the next concrete action. Keep this short and factual.
- Resume from files and remote evidence. Never restart or regenerate completed work solely because the chat ended. Never promise uninterrupted execution or unlimited context.
- Keep recovery output short. Do not print binary/base64 payloads or full remote trees into the conversation. Reuse existing blob hashes; batch text changes into one Git tree when using the connector.
- Once the requested slice is saved and verified, deliver its live URL and PR promptly. Avoid another broad investigation unless a concrete defect remains.

- Push the branch and use a PR after the initial repository import. Do not merge without authorization already present in the task or conversation.
- Keep the initial import exception narrow: importing the existing project into the new private repo is authorized.
- Verify the pushed commit and files. A local commit or a successful upload call alone is not proof of a complete sync.
- Do not claim repository rules, required checks, or reviews are enforced unless GitHub settings confirm them.
- When publishing is authorized, record the source commit, saved Site version, and successful deployment status. Keep saved code distinct from live code.
- End with the result, validation, and any remaining blocker. State which repository, branch, or PR holds unfinished work.
