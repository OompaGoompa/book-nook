# Contributing to Books & Paws

Start with the [roadmap](ROADMAP.md). A new theme, a tabletop prop or a filter test can be developed entirely in the browser. You only need Apple signing tools for a native device installation.

## Run your own copy

Anyone can [fork Book Nook](https://github.com/OompaGoompa/book-nook/fork) and submit a pull request. Clone your fork with the URL under **Code**. Open the project folder in a terminal with Node.js 24 and pnpm 11.25.0 installed.

```sh
pnpm install --frozen-lockfile
pnpm dev
```

Open the local link printed by Vite. Test the empty library first, then use **••• → Settings → Load sample books** to try a full room. Each browser profile and phone has its own library. GitHub shares the app source. To move a library between devices, use **Settings → Export library** and transfer the backup privately.

## Make a change together

1. Pick a [roadmap task](ROADMAP.md). Check for an existing issue and leave a comment before starting so someone else can work on another task. Discuss changes to storage, new services or large dependencies first.
2. Use **Sync fork** on GitHub, then start from the latest main branch. For example, for the autumn theme, run the following commands.

```sh
git switch main
git pull --ff-only
git switch -c room/autumn-theme
```

3. Edit the code, format the files you touched with Prettier and run the [verification commands](README.md#verify). Include a regression test for a bug. For visual work, check desktop, a narrow phone screen, keyboard controls and both graphics settings.
4. Review your changes. Stage only the files you meant to share. For a change limited to the editor, use these commands.

```sh
git status --short
git add src/ui/Editor.tsx
git diff --cached
git commit -m "Add an autumn room theme"
git push -u origin room/autumn-theme
```

5. On GitHub, open a pull request from your fork into **OompaGoompa/book-nook** on **main**. Link the issue, explain what changed for readers, and include screenshots with sample books. Ask the other contributor to try it and review the checks before merging.

## Find the right file

| If you want to change | Start here |
| --- | --- |
| Themes, swatches and furniture controls | [Editor.tsx](src/ui/Editor.tsx) |
| Furniture models and placement rules | [models.ts](src/scene/models.ts) and [placement.ts](src/placement.ts) |
| Pet behavior, appearance and portraits | [companions.ts](src/companions.ts), [companion.tsx](src/scene/companion.tsx) and [PetFace.tsx](src/ui/PetFace.tsx) |
| Touch gestures and zoom | [Scene.tsx](src/scene/Scene.tsx) and [gesture.ts](src/scene/gesture.ts) |
| Cover search and editing | [providers.ts](src/providers.ts) and [Covers.tsx](src/ui/Covers.tsx) |
| Saved books and migrations | [model.ts](src/model.ts) and [storage.ts](src/storage.ts) |
| iPhone builds and release checks | [iPhone guide](ios/README.md) |

Read the [architecture and extension guides](docs/ARCHITECTURE.md) for details. Keep an offline path for core actions. Never commit private library exports, downloaded jackets, signing credentials or provisioning profiles. Use code-generated or CC0 assets and list each in [ASSETS.md](ASSETS.md).

Contributions use the [MIT license](LICENSE). Follow our [code of conduct](CODE_OF_CONDUCT.md).
