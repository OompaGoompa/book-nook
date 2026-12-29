# Architecture

React renders the navigation, editor and dialogs. Tailwind utilities and src/style.css handle layout. The scene uses React Three Fiber, Three.js and Drei OrbitControls. Vite builds a static app and generates a precache manifest from the finished files.

## Data flow

**First launch.** [sample.ts](../src/sample.ts) creates a furnished room with no books. Only the explicit sample action adds demo titles. Tests use [loadDemo](../tests/demo.ts) when a scenario needs full shelves. Older libraries keep their books and poses.

**Room editing.** [Rotation.tsx](../src/ui/Rotation.tsx) and canvas gestures share the placement rules and a scene preview callback. Moving the group also moves attached decorations. A blocked gesture keeps its last valid position. Lifting the pointer commits one history entry and cancellation restores the original transform. The grid is optional. Table and shelf surfaces still support small objects when it is off.

**Room photos.** [quality.ts](../src/scene/quality.ts) caps live pixel density by screen area. The photo button clones the orthographic camera, renders eight tiles with one shadow update, composites a backdrop, and restores the live buffer in a finally block. The photo goes through the existing PNG download or iPhone share path.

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

Write a Draw function in src/scene/models.ts using the Shapes helpers. Set the origin at the middle of the footprint with the base at y = 0. Positive y is up and positive z faces the viewer. Register a stable kind and a single Spec in registry, including title, dimensions, color and draw. Mark a prop small to allow tabletop placement, wall for back-wall mounting or surface for a supporting piece. The editor and bounds checker read the same entry. Test one instance, a duplicate and a save/reload. Document the art in ASSETS.md.

## Add a book provider

Implement Provider.search(query, signal) from src/providers.ts. Return Hit objects with title and author, optional page count, genres, year and a browser-readable image URL. Forward cancellation to fetch and handle missing fields. Select the adapter in src/ui/Entry.tsx. Update the visible provider name and network disclosure. Add a Playwright route fixture for results with and without covers. Keep provider identifiers and credentials out of exports.

## Add a filter

Add a string key to filterKeys in src/model.ts. Choose a neutral empty value and implement the predicate in matches. Add a labeled control in src/ui/Search.tsx calling change with the previous filters plus the new value. The two views and presets consume that shared object. Test combinations, clearing, restoring and missing fields in src/library.test.ts. If you change the meaning of existing stored values, migrate the backup format.

## Reading and listening

**Import.** [ImportFiles.tsx](../src/media/ImportFiles.tsx) accepts one reading copy plus any number of audio tracks for one book. [files.ts](../src/media/files.ts) keeps a small reference per attachment in the version 2 record. Older books can omit these fields. The browser stores Blob objects separately in IndexedDB. On iOS, the native picker requests copies and assigns random keys. Only keys registered locally can be resolved by the native host. Never accept a path from a backup.

**Reader.** [epub.ts](../src/media/epub.ts) requests ZIP ranges on demand and reconstructs a restricted set of text and image elements. It ignores scripts, remote URLs, embedded styles and publisher code. The 16 MiB limit is per decompressed entry. [Reader.tsx](../src/media/Reader.tsx) paginates one section at a time and remembers the section and relative page on the device. The web PDF reader uses a PDF.js range transport and renders one page per canvas. The iPhone app uses PDFKit.

**Audio.** [Player.tsx](../src/media/Player.tsx) stays mounted when minimized or hidden. [audio.ts](../src/media/audio.ts) controls a single web audio element or sends native requests through the host bridge. [Media.h](../ios/Media.h) owns the iPhone file picker, PDF view, audio queue, audio session, system commands, timer and checkpoints. A suspended web view does not drive native playback. The compact JSON export contains metadata, references and the journal. The full ZIP also stores media and current positions. [backup.ts](../src/media/backup.ts) uses uncompressed ZIP entries, checks signatures and sizes and stages copies under fresh file keys. The native bridge writes bounded chunks and exposes the completed ZIP through the share sheet. Failed restores discard staged copies. The previous library is replaced only after the new files and positions are ready.

**Locations.** Journal entries store the attachment key and either a zero-based track with seconds or a section with a page fraction. EPUB highlights use text offsets in the sanitized section. [chapters.ts](../src/media/chapters.ts) walks MP4 boxes using range reads. Invalid or absent chapter metadata leaves the ordinary player available.
