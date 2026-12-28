# Book Nook roadmap

The first priority is a library that opens reliably on iPhone and keeps every book safe. After that, the biggest improvements are faster cover matching and more ways to make a room feel like home.

**New here?** Start with [a reading-room theme](#first-contribution). For each task, open or claim one GitHub issue, link it from your pull request, and check the box here when the change lands. The milestones below are proposals with no promised dates.

## Available in 1.5.0

- [x] Keep room navigation in a floating bar, search in Books and camera controls in the three-dot menu.

- [x] Use the screen's pixel density on supported phones and share a 4K room photo in either orientation.
- [x] Empty a bookcase with confirmation, keep the books in the library and put them back later.

- [x] Enter a clean full-screen room and exit from a corner button, with a fallback for iPhone web views.
- [x] Name a cat, dog or rabbit, play ball, give a treat or let a companion nap.
- [x] Catch fireflies at dusk or get a surprise pick from the filtered shelves.

- [x] Save reading records, photos and cover art locally. Import Goodreads CSV and restore a full JSON backup.
- [x] Browse by spine or cover, pinch around a book, see its title, and search across the room and book list.
- [x] Move, recolor and swap furnishings. Reset decorations with confirmation while keeping bookcases and book positions.
- [x] Build the offline web app and unsigned iPhone package. Browser checks exercise the embedded web bundle with a simulated native host.

## Next release · iPhone reliability

| Task | How we will know it works |
| --- | --- |
| **R1 · Verify a signed build** | Record the device, iOS version and build number. Test a fresh launch, a cold offline relaunch and an update over an existing installation. Verify a saved photo, title, note and moved plant survive. Record simulator and physical device results separately. |
| **R2 · Stress-test large rooms** | Load 500 different generated covers. Measure startup, peak memory and frame time while panning, switching rooms and opening books on an iPhone and an integrated GPU. Compare both graphics settings. Use the results to decide whether to stream textures. |
| **R3 · Test backups and recovery** | Use sample data to restore a pre-1.2 backup, cancel a furniture reset and reject a corrupt import without losing a book. Test low-storage behavior in Safari and in the installed app. |
| **R4 · Check touch and accessibility** | On compact and tall phones, pinch an off-center spine and pan across two rows. Confirm the title follows the book. Verify VoiceOver can open the same book from the list and reach every editor action. |

A signed iPhone launch is still unverified. Keep R1 open until there is device evidence. Follow the [iPhone guide](ios/README.md) and use sample data for screenshots.

## First contribution

- [ ] **C1 · Add a cozy autumn theme.** In [Editor.tsx](src/ui/Editor.tsx), add a palette for walls, curtains, seating and rug. Keep lighting and floor choices unique when adding a theme. Show before and after screenshots at 390 × 844. Confirm Undo restores all colors and reload preserves the new theme.
- [ ] **C2 · Add a tabletop decoration.** Try a little ceramic vase. Follow the [decoration guide](docs/ARCHITECTURE.md#add-a-decoration). Check placement on a table, recoloring, duplication, deletion and restore. Record the model in [ASSETS.md](ASSETS.md).
- [ ] **C3 · Find books missing a real cover.** Add a “Generated covers only” filter in [Search.tsx](src/ui/Search.tsx) and [filters.ts](src/filters.ts). Include it in saved presets. Check that adding a photo removes that book from the results in both the list and the room. Add a phone test in [library.spec.ts](tests/library.spec.ts).

## After reliability · Covers and rooms

- [ ] **B1 · Review covers in batches.** After Goodreads import, show candidate editions for books without covers. Let readers approve or skip each one, resume interrupted work and keep custom photos untouched. Test offline reload.
- [ ] **B2 · Scan ISBNs.** Offer camera scanning from Add book. Preserve manual entry when camera access is declined, and ask before adding a duplicate.
- [ ] **D1 · Decorate individual shelf spaces.** Place a small prop between books without overlap. Preserve its row through resize, undo, export and restore.
- [ ] **D2 · Extend wall placement.** Mount a picture on the left wall, keep the window clear and test collisions with rotated furniture.

## Later

- [ ] Explore multi-file glTF, animation playback and editable materials. Current imports require a self-contained file.
- [ ] Evaluate GPU texture compression against the measurements from R2.
- [ ] Decide how to handle edits in two tabs before considering optional sync. Keep offline use and account-free setup available.

See [Contributing](CONTRIBUTING.md) for the branch workflow, checks and file map.
