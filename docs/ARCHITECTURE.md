# Architecture

Room links are reciprocal floor objects with a destination room ID. `src/doors.ts` plans both placements before saving either. Deletion reconciles both ends in the same undoable layout. Duplicating a room skips its doors. Room links and friendship counts are optional, so older version 2 libraries open without conversion.

`src/petLife.ts` tracks each pair by sorted pet IDs in its room. Only arrivals count. The paths and listening poses from `src/roam.ts` are transient. A pet's saved floor position stays unchanged. `buyOrClaim` in storage keeps the last confirmed ledger visible until the browser or iPhone finishes writing.

React renders the navigation, editor and dialogs. Tailwind utilities and src/style.css handle layout. The scene uses React Three Fiber, Three.js and Drei OrbitControls. Vite builds a static app and generates a precache manifest from the finished files.

## Data flow

**First launch.** [sample.ts](../src/sample.ts) creates a furnished room with no books. Only the explicit sample action adds demo titles. Tests use [loadDemo](../tests/demo.ts) when a scenario needs full shelves. Older libraries keep their books and poses.

**Room editing.** [Rotation.tsx](../src/ui/Rotation.tsx) and canvas gestures share the placement rules and a scene preview callback. Moving the group also moves attached decorations. A blocked gesture keeps its last valid position. Lifting the pointer commits one history entry and cancellation restores the original transform. The grid is optional. Table and shelf surfaces still support small objects when it is off.

**Room photos.** [quality.ts](../src/scene/quality.ts) caps live pixel density by screen area. The photo button clones the orthographic camera, renders eight tiles with one shadow update, composites a backdrop, and restores the live buffer in a finally block. The photo goes through the existing PNG download or iPhone share path.

**Close-ups.** [Books.tsx](../src/scene/Books.tsx) batches an entire shelf into one indexed mesh. The lifted book temporarily has degenerate triangles. Restoring the indices reuses the same atlas and hit-test offsets. A second pass prioritizes visible faces near the center of the screen with up to 4.1 million extra texels per case. It uploads at most two new faces per frame and disposes the previous textures as the user pans away.

**Reading chair.** [Chair.tsx](../src/scene/Chair.tsx) takes over rendering with a perspective camera while seated. [ChairView.tsx](../src/ui/ChairView.tsx) handles gestures and the book tray. Reading and listening sessions are automatic. The chair camera does not change the saved room. The optional fields in schema 2 leave earlier libraries valid.

**Shelf storage.** In version 2, an order entry can carry an optional `stored` bookcase ID. Automatic placement skips these entries. The optional `skip` list prevents overflow and automatic placements from filling a cleared case. Explicitly moving a book creates a fresh placement. Book records and other rooms are untouched.

**Companions and activities.** Add a species to the pets table in [companions.ts](../src/companions.ts), draw its [portrait](../src/ui/PetFace.tsx) and update the model. The furniture registry builds each pet in [companion.tsx](../src/scene/companion.tsx). The paws, head, ears, eyes and tail animate independently on demand. The optional `petName` field travels with the room item. Reactions and the firefly round are transient. [Activities.tsx](../src/ui/Activities.tsx) manages full-screen controls and [companions.ts](../src/companions.ts) handles surprise picks. The firefly hunt applies a temporary lighting override without writing a room edit.

- **src/model.ts** defines the versioned Zod schema. One collection owns every book. Each room has its own items and an ordered list with one reference per book. An empty shelf ID means automatic placement. Version 1 migrates to version 2 by initializing presets and graphics preferences. Never reuse an existing version for an incompatible change.
- **src/storage.ts** opens Dexie, validates the saved state and initializes Zustand. Dexie schema version 1 stores a single snapshot under the current key. A change writes the snapshot in one transaction. A failed write leaves an exportable in-memory copy and displays an error. The layout history stores up to 40 room snapshots in memory. Adding or deleting books and restoring backups clear this history.
- **src/providers.ts** adapts Open Library search results, imports Goodreads CSV and encodes covers as bounded data URLs. **src/art.ts** renders fallback jackets and spines. **src/ui/Covers.tsx** handles editions, clipboard, file and URL input.
- **src/layout.ts** computes row capacity using actual book dimensions, stacking adjacent flat entries. Overflow remains in the collection. **src/placement.ts** checks room bounds and vertical and horizontal overlap, places small objects on surfaces, and moves attached items with their parent.
- **src/scene/** contains the room shell, procedural shape builders, registry, custom glTF loader, case and book renderer. Books share a box template. Batched geometry uses a canvas atlas for the cover, paper and spine. Each case has separate batches for matches and faded entries. The face index identifies the tapped volume. A lifted volume uses a larger cover texture. Instanced bulbs and merged furniture parts keep draw calls down. Frames are requested on demand.
- **src/filters.ts** holds the predicate. **src/main.tsx** computes a single filtered set and routes it to Books and the 3D scene. Search results and details provide a keyboard route around spatial gestures.
- **src/scene/gesture.ts** computes the translation that keeps a pinched point under a moving midpoint. Projected front faces drive the room title card. Furniture dragging previews a candidate transform in the 3D group and commits once on release. **src/placement.ts** handles swaps and resets. A reset keeps the case objects and order records, then repopulates the other objects from the starter room. Optional wallpaper and curtain fields keep older saves readable.
- **src/shelfView.ts** builds temporary centered copies of a case. The Covers view maps up to nine books to display positions. As arranged preserves local coordinates. Neither view writes transforms to storage. **src/scene/Scene.tsx** keeps orbit exclusive to the room and uses bounded pan and zoom on a locked case. **src/ui/Shelves.tsx** provides paging controls and the compact shelf preview. **src/ui/Navigation.tsx** renders the floating bar and room controls. In **src/main.tsx** the Books tab owns search input and the workspace keeps filters across tabs.
- **src/platform.ts** selects the iPhone message bridge in the iOS bundle. **ios/BookNook.m** hosts the local files, saves JSON to Documents and passes exports to the system share sheet. Browser builds use Dexie and file downloads. See **ios/README.md** for release checks.
- **worker.js** is a template. The build inserts the file list and a content hash. Only same-origin shell files are precached. Cover images and custom models travel inside the library data. The dev server does not register the worker.

## Add a decoration

Add one entry to `registry` in [src/scene/models.ts](../src/scene/models.ts). Use a stable kind, a display title, a category, bounding dimensions, default color and a draw function. For example, this entry creates a little ceramic trinket tray.

```ts
tray: {
  title: "Trinket tray", category: "Decor", keywords: "ceramic dish",
  w: 0.48, h: 0.07, d: 0.48, color: "#589584", small: true,
  draw: ({ tube }, color) => {
    tube(color, 0, 0.035, 0, 0.24, 0.07, 0.19);
  },
},
```

- The origin is the middle of the footprint at floor level. Positive y points up, positive z faces the viewer. Mark a prop `small` for tabletop placement, `wall` for back-wall mounting or `surface` for a supporting piece.
- Reuse a category or type a new category name. The editor derives chips, search and import choices directly from the registry. Reserve All for the entire catalog and Pets for companions. Compatible pieces in the same category automatically appear as alternatives. Categories never grant shelf or pet behavior.
- Run `node scripts-catalog.mjs` with Playwright Chromium installed. On Windows with Edge, run `$env:EDGE='1'; node scripts-catalog.mjs` in PowerShell. Commit the generated `src/ui/preview-images.json`. It keeps rendering work off phones. Until regenerated, a new item shows its category in place of a thumbnail.
- Test placement, color, swap, duplicate and save/reload. Document the art in ASSETS.md. The editor test in `tests/catalog.spec.ts` covers search, import, category edits and persistence.

For personal imports, `modelTitle` and `modelCategory` are optional fields on the existing embedded item. Catalog entries are unique by kind in the current room. Older models default to Custom model in Decor. No separate copy of a file is created just to list it.

## Add a book provider

Implement Provider.search(query, signal) from src/providers.ts. Return Hit objects with title and author, optional page count, genres, year and a browser-readable image URL. Forward cancellation to fetch and handle missing fields. Select the adapter in src/ui/Entry.tsx. Update the visible provider name and network disclosure. Add a Playwright route fixture for results with and without covers. Keep provider identifiers and credentials out of exports.

## Add a filter

Add a string key to filterKeys in src/model.ts. Choose a neutral empty value and implement the predicate in matches. Add a labeled control in src/ui/Search.tsx calling change with the previous filters plus the new value. The two views and presets consume that shared object. Test combinations, clearing, restoring and missing fields in src/library.test.ts. If you change the meaning of existing stored values, migrate the backup format.

## Journey

`src/tracking.ts` coordinates reader activity, web audio and native receipts. Both the client session gate and native Time.h hold the first 20 active seconds in memory. They release the interval once on qualification and discard shorter previews. `src/sessions.ts` splits elapsed seconds at local midnight and aggregates by title and date. The version 2 library keeps optional activity rows and a receipt ID alongside legacy unassigned minute totals. Old libraries need no destructive rewrite. The UI derives all periods, goals and rewards from the same rows.

On iPhone, `ios/Time.h` samples real AVPlayer movement and PDF activity, sealing pending time under an ID until the web client confirms that its library save completed. A retry with the same ID is safe. The receipt queue is device-local. Backups include credited activity.

## Reading and listening

**Import.** [ImportFiles.tsx](../src/media/ImportFiles.tsx) accepts one reading copy plus any number of audio tracks for one book. [files.ts](../src/media/files.ts) keeps a small reference per attachment in the version 2 record. Older books can omit these fields. The browser stores Blob objects separately in IndexedDB. On iOS, the native picker requests copies and assigns random keys. Only keys registered locally can be resolved by the native host. Never accept a path from a backup.

**Reader.** [epub.ts](../src/media/epub.ts) requests ZIP ranges on demand and reconstructs a restricted set of text and image elements. It ignores scripts, remote URLs, embedded styles and publisher code. The 16 MiB limit is per decompressed entry. [Reader.tsx](../src/media/Reader.tsx) paginates one section at a time and remembers the section and relative page on the device. The web PDF reader uses a PDF.js range transport and renders one page per canvas. The iPhone app uses PDFKit.

**Placement.** Both 3D dragging and the SVG floor plan use `align` in `src/placement.ts`. Snap candidates use rotated bounds and are validated by the same collision checks as manual moves. The floor plan keeps a local draft until confirmation, so all intermediate moves form one history entry.

**Reader.** The EPUB reader stores the paper index, font and line spacing with the attachment position. The typography is part of the pagination cache key. The turning sheet is inert and is removed after the gesture settles. Native PDFKit retains its own layout.

**Audio.** [Player.tsx](../src/media/Player.tsx) stays mounted when minimized or hidden. [audio.ts](../src/media/audio.ts) controls a single web audio element or sends native requests through the host bridge. [Media.h](../ios/Media.h) owns the iPhone file picker, PDF view, audio queue, audio session, system commands, timer and checkpoints. AVPlayer resolves local tracks asynchronously and reports readiness through the existing status bridge. Only Play requests an audio session and remote commands. Track replacement detaches item observers and cancels the old timer. A suspended web view does not drive native playback. The compact JSON export contains metadata, references and the journal. The full ZIP also stores media and current positions. [backup.ts](../src/media/backup.ts) uses uncompressed ZIP entries, checks signatures and sizes and stages copies under fresh file keys. The native bridge writes bounded chunks and exposes the completed ZIP through the share sheet. Failed restores discard staged copies. The previous library is replaced only after the new files and positions are ready.

**Locations.** Journal entries store the attachment key and either a zero-based track with seconds or a section with a page fraction. EPUB highlights use text offsets in the sanitized section. [chapters.ts](../src/media/chapters.ts) walks MP4 boxes using range reads. Invalid or absent chapter metadata leaves the ordinary player available.
