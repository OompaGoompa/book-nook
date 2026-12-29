# Book Nook roadmap

The first priority is a library that opens reliably on iPhone and keeps every book safe. Next, readers should be able to put on an audiobook they own, relax in their room and save a thought without losing their place.

**New here?** Start with [a reading-room theme](#first-contribution). For each task, open or claim one GitHub issue, link it from your pull request, and check the box here when the change lands. The milestones below are proposals with no promised dates.

## Available in 1.6.0

- [x] Start with an empty bookcase, add a personal book or load the optional demo from Settings. Existing libraries stay intact.
- [x] Meet Ember the fox, Mochi the panda and Pip the raccoon. All six pets can dance and give a high five.
- [x] Drag freely, nudge and preview a turn with one undo step per gesture. Switch on Snap for grid placement.
- [x] Save a searchable text note in each book’s details and carry it through a JSON backup.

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

## Reading journal and personal audiobooks

**The first listening session** should take three steps. Open a book, attach a file from your device and tap Play. Return to the room while it plays. Mark a favorite moment, add a note, and pick up there tomorrow, offline. These features are planned.

| Order | Work | How to check it |
| --- | --- | --- |
| J1 | **Reading journal.** Add dated entries with an optional page or chapter. Keep the current Notes field and existing Goodreads text searchable. | Edit and delete an entry, cancel a deletion and restore a pre-journal backup. Search results should include both kinds of notes. |
| A1 | **Attach local audio.** Start with one DRM-free MP3 per book. Use a file picker, show the size before copying and handle insufficient storage. Keep media in device storage, separate from the library JSON. | Cancel an import, try a damaged file, then attach a valid one. Reopen offline. Removing audio leaves notes, progress metadata, cover and the original file intact. |
| A2 | **Listen in the room.** Add a collapsible player with play, pause, seeking, 15-second skips, speed and a sleep timer. Store progress by book and file. | Switch books, quit mid-chapter and resume both offline within two seconds of their last positions. Changing rooms keeps a single player running. |
| J2 | **Notes at a moment.** Tap a bookmark to capture the current time before typing. Link journal entries to the file and timestamp. | Tap a saved note to return to that exact passage. Keep the text readable when the file is missing. Offer to reconnect the correct file. |
| A3 | **Long books and chapters.** Support ordered MP3 tracks and compatible M4A and M4B files. Read chapter markers when available. | Check track order, gap handling and seeking across a boundary on iPhone and web. Stream a long test file without decoding the whole book into memory. |
| A4 | **Listen with the screen locked.** Test native background audio, lock-screen controls, headphones and interruption recovery on a signed iPhone. | Lock the screen, disconnect headphones and take a call. Confirm playback pauses safely and resumes only when intended. Document browser limitations separately. |

Keep audio private and account-free. Use generated spoken test clips or CC0 recordings for development and document their licenses. Never commit personal files or recordings. Before A1 ships, explain what a backup includes, support relinking on a new device, and show which titles are missing audio. Investigate a separate optional media archive after testing large transfers.

## First contribution

- [ ] **C1 · Add a cozy autumn theme.** In [Editor.tsx](src/ui/Editor.tsx), add a palette for walls, curtains, seating and rug. Keep lighting and floor choices unique when adding a theme. Show before and after screenshots at 390 × 844. Confirm Undo restores all colors and reload preserves the new theme.
- [ ] **C2 · Add a tabletop decoration.** Try a little ceramic vase. Follow the [decoration guide](docs/ARCHITECTURE.md#add-a-decoration). Check placement on a table, recoloring, duplication, deletion and restore. Record the model in [ASSETS.md](ASSETS.md).
- [ ] **C3 · Find books missing a real cover.** Add a “Generated covers only” filter in [Search.tsx](src/ui/Search.tsx) and [filters.ts](src/filters.ts). Include it in saved presets. Check that adding a photo removes that book from the results in both the list and the room. Add a phone test in [library.spec.ts](tests/library.spec.ts).

## Covers, rooms and pets

- [ ] **P1 · Teach a pet its own trick.** Add a species-specific reaction, an accessible text response and a reduced-motion version. Check the camera near both walls and verify that closing a visit restores the saved pose.
- [ ] **P2 · Add a reading companion.** Let one pet settle by your chair during a listening session. Keep the saved layout unchanged and stop animations when idle.

- [ ] **B1 · Review covers in batches.** After Goodreads import, show candidate editions for books without covers. Let readers approve or skip each one, resume interrupted work and keep custom photos untouched. Test offline reload.
- [ ] **B2 · Scan ISBNs.** Offer camera scanning from Add book. Preserve manual entry when camera access is declined, and ask before adding a duplicate.
- [ ] **D1 · Decorate individual shelf spaces.** Place a small prop between books without overlap. Preserve its row through resize, undo, export and restore.
- [ ] **D2 · Extend wall placement.** Mount a picture on the left wall, keep the window clear and test collisions with rotated furniture.

## Later

- [ ] Explore multi-file glTF, animation playback and editable materials. Current imports require a self-contained file.
- [ ] Evaluate GPU texture compression against the measurements from R2.
- [ ] Decide how to handle edits in two tabs before considering optional sync. Keep offline use and account-free setup available.

See [Contributing](CONTRIBUTING.md) for the branch workflow, checks and file map.
