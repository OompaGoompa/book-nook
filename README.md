<img src="public/icon512.png" width="100" alt="A midnight blue cat reading an open book by moonlight">

# Books & Paws

An open-source, offline 3D reading room for the web and iPhone. Read your shelves by spine or jacket, look up real covers and arrange a library that stays on your device. No sign-in, backend or API key.

[Run locally](#run-locally) · [Pick a roadmap task](ROADMAP.md) · [Make a first contribution](CONTRIBUTING.md) · [Build for iPhone](ios/README.md)

![A room with wood floors, a sage wall, a shelf of books, a sleeping cat and a window](docs/screenshots/room.png)

## iPhone

Download the [unsigned iPhone build](https://github.com/OompaGoompa/book-nook/releases/tag/v2.10.0). It requires signing and provisioning. Use the [iPhone build and installation guide](ios/README.md) to package and sign the offline app. The native host supports iOS 17.4 and later. Use a JSON backup to transfer your library between the web and iPhone versions.

## My Little World

Tap the **room name** and create a second room. In **Doorways**, choose **Connect** beside a destination. Tap the moonlit door to cross, or use the list of rooms. Each side has its own position and finish under **Edit**. Removing one end unlinks both. Books are shared between rooms. Shelves, pets and furniture stay in their respective rooms.

In **Pets**, choose **Find a playmate** to put a second pet on the floor. Pick a pair and start a playdate. They remember their visits, become close friends after three meetings and best pals at seven. Paths need floor space and room motion. At breakfast pets seek the bowl, and at bedtime they look for a bed. While an audiobook plays in the minimized player, a companion settles on a reachable bed or chair. Visit a pet to choose a trail jacket or sailor suit.

<img src="docs/screenshots/portal.png" width="225" alt="A moon door in the reading room leads to the Man Cave"> <img src="docs/screenshots/koda.png" width="225" alt="Koda the husky wearing a sailor suit"> <img src="docs/screenshots/friends-saved.png" width="225" alt="A saved playdate between two pets">

## Living rooms

Tap a chair to sit facing the bookshelf. Drag to look around, pinch to zoom, or tap **Recenter chair** to return to the shelf. **Read alone** clears the lap blanket and pet.

<img src="docs/screenshots/chair.png" width="225" alt="Reading with Maple in a sunlit room"> <img src="docs/screenshots/cave-chair.png" width="225" alt="The view from the leather chair in the Man Cave"> <img src="docs/screenshots/rewards.png" width="225" alt="Room rewards and reading achievements">

- Try **Pets → Cozy time** or place a bed, yarn ball or treat bowl under **Edit → Objects → Pet care**. Tap the item in the room. Pets need floor space and motion enabled to visit.
- Open a book and tap **Display on table**. Tap the cover to reopen it. Choose **Storm** under **More → Atmosphere**. Tap a TV to change the scene or power it down.
- Open **More → Room rewards**. Earn one coin per minute of reading or listening, three per new game level, and five for completing and collecting the daily challenge. Coins stay in the local library and have no cash value. Apply themes and place the Firefly lamp here, equip the scarf in Pets, or choose the Comet blade at the weapons wall.

### Organize your books

Open **Books → Collections** and choose **Series** for a reading order or **Collector set** for a group of editions. Pick books in sequence, use the arrows to reorder, and optionally enter the total volume count. A book can appear in multiple groups. From a book, tap its collection names or **Add to a collection** to edit membership.

Tap the covers to browse a group in order or tap **Next up** to open the book in progress or first unread volume. Switch to **Room** to highlight the selected books on the shelves. Searching for a collection name also finds its members. Deleting a collection leaves the books and their files in place.

### Put a collector box on a shelf

New collections use a box in the current room when space allows. For an existing series, tap **Box set** in **Books → Collections**, choose a cloth finish, then save. **Find box** takes you to it. Reordering the collection updates its books from left to right. Long series continue in numbered boxes on subsequent rows.

Use **Add a whole series** in a collector set to copy the current order without duplicating books. One book can belong to several collections, but only one box per room. You can switch the displayed box or turn it off without deleting a collection.

Tap any volume and choose **Move box** to move the entire set. For a loose book, choose **Move book** and tap a destination row. Pick a position before another title or at the end, or use the first available spot. Row 1 is the bottom shelf.

### Read or listen to your own files

1. Tap **+ → Import from Files**. Select all the DRM-free files for one title together. EPUBs, PDFs and audio parts share a single book. To add files later, choose a title under **Save files to**, or open that book and tap **Add files to this book**. A matching title or numbered part prompts you to confirm. For existing duplicates, open the entry to keep and use **Combine books**. Check the two books before confirming. The selected entry keeps its shelf position and primary metadata. Both sets of reading files, notes, time, tags and collection memberships stay together. A second audiobook appends to the first, with its saved place as a bookmark. Select several tracks together for one continuous audiobook. Numbered filenames sort naturally. To add more later, open **Add or arrange audio parts → Add parts**. Use the arrows or **Sort by name**, then **Save parts**. Notes and playback progress follow the retained files. The app uses the EPUB title, author and cover when available.
2. Tap **Read EPUB**. The page opens full screen with just the page number. Swipe horizontally to curl the paper. Tap the page or its number to show or hide the controls. The text stays in place when you do. Use the arrows for single-page turns. Tap the section number to jump. The EPUB counter initially shows pages in the current section while the reader measures the book. Whole-book pages depend on screen and text size. PDFs use the page count in the file. Adjust font size or switch the paper between light and dark. In PDFs use **Go to** on iPhone or type a page number on the web. Return to the fitted size to turn pages after zooming.
3. Tap **Listen** and press play. The app accepts unprotected MP3, M4B, M4A, WAV and AAC, subject to the device’s codec support. Use the slider, 15-second skips, speed and sleep timer. The down arrow minimizes the player. Tap it again to leave just the music note. Tap the note to bring it back. The × stops the player.
4. Choose **••• → Settings → Appearance** for System, Light or Dark. Room lighting is independent.

<img src="docs/screenshots/reading.png" alt="EPUB page with type and navigation controls" width="225"> <img src="docs/screenshots/player.png" alt="Dark-mode audiobook player with sleep timer and speed" width="225"> <img src="docs/screenshots/compact-player.png" alt="Compact player in the reading room" width="225">

Audio uses the iPhone playback session and background audio mode. A signed phone check is still required. Web background behavior depends on the browser. M4B and M4A files with a Nero chapter list or QuickTime chapter text track show a chapter picker. Other recordings still have a time slider. Tap **Bookmarks & notes** to save a timestamp. Tap a saved entry to jump back.

In an EPUB, select a passage and tap the bookmark icon to save a highlight. Tap the icon without a selection to save a place or a note. In the iPhone PDF reader, tap **Notes** for the current page. **Continue** in the room reopens your most recent book. Press Play to resume audio. Progress in Books shows the track and time or the current section and page position.

Open **••• → Atmosphere** to follow local time, change window weather, pause pet motion or play gentle procedurally generated sounds. Sound starts off and lasts for the session. Visit a pet three times or interact to earn a bow. At ten hearts a crown becomes available. Pick an accessory in the visit panel. The closest companion curls up by the page while you read an EPUB.

**Back up before updating.** Choose **Settings → Back up with media** to save an unencrypted ZIP containing your library, notes, positions and all attached copies. Keep the app open and allow space for the full archive. Use **Import backup or Goodreads CSV** to choose the ZIP and confirm replacement. The smaller **Export library** JSON only contains metadata, notes and file references. Keep your own originals. Removing an attachment clears the local copy and its position.

### Settle into the room

Tap an armchair or sofa, or open **••• → Reading chair**. Drag to look around, pinch to zoom and tap the background to hide the controls. The Room button stays within reach. Invite a pet, tap it for a cuddle or choose **Read alone**. Use the book tray to pick a title or attach your own file. The music note brings a minimized audiobook back into view.

Open **Atmosphere** for new window scenery, or tap your pet’s name during a visit to pick a personality.

### Make it yours

- Open **Edit → Select in room** to choose an object even when it is hidden behind another. **Move → Floor plan** shows the room from above. Tap a clear space or drag the piece, turn it and choose **Place here**. The placement counts as one undo step. A red outline indicates a collision. Turn Snap on for center and edge guides. Switch it off for fine nudges.
- Tap **Aa** in an EPUB for six paper shades, three typefaces and three line spacings. Drag a page and pull back to cancel. A quick flick or either footer arrow turns a page. Each book remembers its settings, including in media ZIP backups. Native iPhone PDFs use PDFKit’s fixed pages.
- The sleep picker becomes available when the recording is ready. Choose a duration to stop at the displayed time, including across track changes. Choose Off to cancel.
- Look in **Journey** for six reading milestones from 15 minutes to 10 hours. **More → Room rewards** tracks 12 achievements and 13 coin rewards, including eight new room themes.

<img src="docs/screenshots/plan.png" alt="Top-down furniture placement" width="225"> <img src="docs/screenshots/paper.png" alt="Paper, type and spacing options" width="225"> <img src="docs/screenshots/milestones.png" alt="Reading collectibles and progress" width="225">

### Track reading and listening

**Journey** shows your daily goal, streak, calendar and totals by book. Pick a day, compare periods or open the year recap. Earlier chair sessions keep their original totals. They have no book attribution.

- Open an EPUB or PDF to start. Hiding the reader stops credit. After three minutes without interaction, turn a page or interact to resume.
- Press Play to log listening. Pauses and skipped audio earn no time. A minute at double speed counts as one minute. On iPhone the native player records playback while the web view sleeps and syncs when you return.
- Tracking starts automatically after 20 seconds of active reading or listening. Short previews are discarded. When you reach the threshold your first 20 seconds count too. Existing manual-session history stays in your library.
- Earn a pet heart every five minutes with a companion. Find **Moon lantern** under Lighting after 15 total minutes and **Golden hourglass** under Decor after 60.

<img src="docs/screenshots/journey.png" alt="A sleeping cat above the daily goal, automatic sessions and per-book reading history" width="225">

<img src="docs/screenshots/bindings.png" alt="A close view of foil bands and titles on the shelf" width="225">

### Browsing on a phone

Open **Browse shelf → As arranged** and pinch to see the bindings up close. The camera stays square to the shelf. Drag to move along the row or choose **Fit shelf** to return. Low graphics skips the extra close-up textures.

Use the floating bar to switch between **Room** and **Books**. The center **+** adds a book. **Pets** opens your companions and activities, and **Edit** opens the room editor. Tap the room name to switch rooms. Tap **•••** for lighting, camera controls, statistics and settings. Swipe down on a sheet title to close it.

In **Books**, search or filter your library, then return to **Room** to see matching titles highlighted. Tap the match count to refine your selection, or the × beside it to clear it. For a specific book, choose **Find in room** in its details.

<img src="docs/screenshots/welcome.png" alt="Empty room with Add your first book" width="230"> <img src="docs/screenshots/books.png" alt="Books tab with jackets and search" width="230"> <img src="docs/screenshots/options.png" alt="Lighting and camera sheet" width="230">

Tap the **full-screen icon** at the top left to hide the navigation and controls. Tap the top-right icon to leave, or press **F** on a keyboard. On phones without browser full-screen support the app hides its own interface while the browser controls may remain. In a full-screen room, tap the lamp to cycle through morning, evening and night. Use the camera reset icon to see the entire room.

<img src="docs/screenshots/full.png" alt="A close view of the room in full screen" width="240"> <img src="docs/screenshots/kitty.png" alt="Visiting Maple the cat" width="240"> <img src="docs/screenshots/hunt.png" alt="Catching fireflies at night" width="240">

### Room photos

Choose **••• → Screenshot** in the room to save a fresh 4K PNG without the controls. Portrait photos are 2160 × 3840 and landscape photos are 3840 × 2160. The live view adapts to your display. **••• → Settings → Low graphics** reduces the live resolution, turns off shadow maps and saves 1080p photos.

### Empty a bookshelf

Open **Edit → Empty bookshelf**. If you have several bookcases, select a bookcase and open **Details → Empty bookshelf**. The confirmation includes books hidden by filters. You can also remove the decorations on top. Books, covers and notes stay in **Books**.

**Undo** restores the whole edit, including decorations. **Put books back** returns the books that fit, even after a reload. To return just one book, open it in **Books** and choose a row under **Shelf**.

<img src="docs/screenshots/confirm-empty.png" alt="Confirmation with the option to clear the top of the bookcase" width="220"> <img src="docs/screenshots/empty.png" alt="Empty bookcase with all 72 books safely off the shelf" width="220">

### Pets

Tap the paw to visit a pet, catch five fireflies or let the app pick a book from the matching shelves. **Surprise me** favors your Want to read list and avoids repeating a book when another is available. The firefly hunt temporarily switches to night lighting. Tap **Done** to return to your usual lighting.

Tap a pet or choose **Pets → Visit**. Give a treat, play ball, ask for a high five, dance or settle your companion for a nap. Tap its name to rename it. Choose **Style** to switch species or **Edit → Pets** to add a cat, dog, rabbit, fox, panda or raccoon. A pet faces you during a visit and returns to its saved angle afterward. Names travel with backups. Reset furniture replaces pets.

<img src="docs/screenshots/pets.png" alt="Choose a companion from six portraits" width="230"> <img src="docs/screenshots/Fox-paw.png" alt="Ember the fox giving a high five" width="230"> <img src="docs/screenshots/Panda.png" alt="Visiting Mochi the panda" width="230">

<img src="docs/screenshots/Raccoon-paw.png" alt="Pip the raccoon giving a high five" width="230"> <img src="docs/screenshots/move.png" alt="Position and turn a companion in the room editor" width="230">

### Shelf controls

In the room, spread two fingers over the object you want to see. Slide one finger to pan while zoomed in. A gold line and a tappable title card identify the book nearest the center. Pinch back out or tap **Reset camera** to turn the room again.

Tap **Browse shelf** or the wood of a bookcase. **Covers** opens a straight-on, steady view with up to nine jackets at once. Swipe sideways to turn the page. Tap a cover to bring it close, swipe between books or pull down to return. The little stack beside Browse shelf shows up to three jackets, giving priority to saved images. Tap it to open the front book.

Choose **As arranged** for your original rows and stacks. Pinch to zoom, drag to pan, and tap **Fit shelf** to center the entire case. Hold a book for a moment until its label appears before dragging it to move it. Both views preserve the room layout while browsing. **← Room** returns to free orbit.

<img src="docs/screenshots/shelf.png" alt="Cover browsing on a phone" width="240"> <img src="docs/screenshots/book.png" alt="Book detail sheet" width="240"> <img src="docs/screenshots/as-arranged.png" alt="Front view of the original bookshelf" width="240">

### Man Cave

Tap the current room’s name and choose **Man Cave**. You can enter a custom name first. Your books appear on a crowned bookcase in a new layout. The previous room stays in the same menu.

Tap the leather chair to sit with a book or pet. Tap a cabinet to play or the weapons wall to inspect the collection. All activities also appear under **More → Games & collections**.

In **Edit → Objects**, find the cabinets in Games, the display in Walls and the chair in Seating. You can use them in any room. Choose **Edit → Room** for Stone walls, banner colors and Slate flooring. Reset furniture uses the room’s original furniture set while preserving your shelves and books.

<img src="docs/screenshots/man-cave.png" width="225" alt="Moonlit stone library with two glowing arcade cabinets and a leather reading chair">

### Interactive rooms

- **Puzzle box**. New Reading Rooms have one beside the mug. In an existing room, use **More → Games & collections → Place puzzle box** or **Edit → Objects → Games**. It looks for a table or desk first, then an open spot. Move it in Edit and tap Done. Tap the box or its table to play. Draw noncrossing paths, mix paints, swap picture tiles or sort gems. Each box remembers its last game and all five boards.
- **Water Sort**. Select one tube and then another with an empty space and a matching top color, or any empty tube. The entire top layer pours until the other tube fills. Group each color into its own tube. Undo and Restart are available. The first 2,000 levels are tested for distinct starting boards and legal solutions. More levels are generated offline.
- **Weapons wall**. Pick a slot and a design. Drag the model to rotate or double-click to magnify. Keyboard users can focus the model and use the arrow keys to rotate or Home to reset. Choose a finish. Drag between slots or tap the move arrows to swap. Store clears a slot and leaves the design available to equip again. Read or listen for a cumulative 15 and 60 minutes to unlock Moon spear and Sun king.
- **Rune and Nova**. Match pairs, collect stars, break bricks or navigate a maze. Use the directional pad, swipe or press the arrow keys. Hold to travel down a corridor or slide between directions. Drag to move the paddle or hold its left and right controls. Set a cabinet favorite to change its screen. Score in one or two different games to unlock the Solar and Aurora finishes. Arcade rounds restart when closed. Best scores and the level reached with **Next level** persist across both cabinets.
- Tap a lamp to cycle morning, evening and night. Close a game with × or swipe down on its header. Library backups include puzzle progress, collections, favorite games and scores.

<img src="docs/screenshots/water.png" width="200" alt="Glowing bottles in Water Sort"> <img src="docs/screenshots/pad.png" width="200" alt="Moon Maze and its directional pad"> <img src="docs/screenshots/revolvers.png" width="200" alt="Dusk revolvers in the case"> <img src="docs/screenshots/trash.png" width="200" alt="Removing a puzzle box in the room editor">

### Make the room yours

Open **Edit → Objects** and swipe across the categories or tap the magnifier to search all items. Tap a preview to place it. Select a piece in the scene or use the arrow beside the editor title. Try the new **Appliances** category for a tabletop radio, coffee maker, record player or fireplace. The tabletop appliances are decorative.

Use **+** in the item catalog to import a self-contained GLB or glTF up to 12 MB. Choose a name and category and tap **Place model**. The category defaults to the one you were browsing. Change it on a placed model to update its copies in this room. A model is available for reuse while at least one copy remains in that room. Keep the original file. Categories group models for browsing. Imported pieces retain their normal floor and tabletop placement rules.

<img src="docs/screenshots/catalog.png" alt="Appliances with miniature previews in the room editor" width="225"> <img src="docs/screenshots/items.png" alt="The complete catalog with shelves, furniture and plants" width="225">

[Add your own built-in model and category](docs/ARCHITECTURE.md#add-a-decoration).

In **Edit**, tap a furnishing or pick one from the title menu. The red trash button beside the tabs removes the selected piece and anything resting on it. Books stay in your library. Tap Undo to restore the previous layout. Use the back arrow to return to the catalog. Undo, Redo and Done stay in reach as you scroll.

- **Move** lets you drag in the room, nudge with the arrows, resize and turn freestanding pieces. Enable Snap for grid placement and 15-degree turns.
- **Style** shows color choices and previews of compatible replacements. Larger pieces may move or shrink slightly to fit. This tab appears for items with styling options.
- **Details** lets you enter a precise size percentage, duplicate a piece, and adjust bookcase dimensions, rows, material and sorting. Imported pieces have a category selector here.
- **Room** in the main editor has wallpaper, curtains, lighting and coordinated themes.

<img src="docs/screenshots/editor-move.png" width="225" alt="Phone editor with large movement and rotation buttons"> <img src="docs/screenshots/editor-style.png" width="225" alt="Style controls and wall model previews in dark mode">

**Edit → Room → Reset furniture** asks for confirmation before replacing furniture and decorations in this room. This removes imported decorations too. It keeps the books, bookcases, shelf positions, room name, walls, floor, curtains and lighting. If a custom bookcase blocks a starter piece the app tries another position or reports the skipped item. Use Undo to reverse the reset before reloading.

<img src="docs/screenshots/immersive.png" alt="Zoomed room with the centered book title" width="240"> <img src="docs/screenshots/sofa.png" alt="Choosing seating and upholstery" width="240"> <img src="docs/screenshots/midnight.png" alt="Moonlight wallpaper, stars and coordinated furnishings" width="240">

### Notes and listening

Add or edit a book to save a note. Search the text from **Books**. Notes are included in library backups.

## Run locally

Use Node.js 24 and pnpm 11.25.0. From a fresh checkout, run

```sh
pnpm install
pnpm dev
```

Open the URL Vite prints. If you need pnpm, install it with `npm install -g pnpm@11.25.0`. Use a WebGL 2 browser and localhost or HTTPS.

For a built copy on Windows, run `pnpm build` once, then double-click **Open Book Nook.cmd**. The optional launcher needs Python 3 on PATH. It opens the static site at http://127.0.0.1:48216/ and serves only the dist folder. Keep the console open while using it. Use the same address and browser profile each time. Different ports, hostnames and browsers have separate libraries.

## First visit

1. The shelf starts empty. Tap **Add your first book** or try **••• → Settings → Load sample books** for 72 illustrated examples. Remove the samples from the same menu. Updates keep existing libraries.
2. Tap **+** to add a book. Search by title, author or ISBN. Hit **Add** on a result to save it immediately with its available cover, or tap the title to review the metadata first. **Enter manually** works offline.
3. Tap a spine, then its large jacket or **Change cover**. Pick an edition, paste an image, drag in a file, choose a photo, or paste a public HTTPS image URL and press **Find**. Remote servers must permit browser downloads. If one refuses, use a local image. **Use a generated cover** restores the illustrated version. Images are resized locally and saved with the book.
4. In book details, change the pose or choose a row. On touchscreens, hold before dragging. Drag a book onto a different row or before another book. Rows count from the bottom. If space runs out, titles stay in **Books**. Add a bookcase or increase its capacity. To sort a case, select it in **Edit**.
5. Drag to orbit, right-drag to pan, and scroll to zoom. On touchscreens, turn the room when zoomed out and pan with one finger when zoomed in. Tap the focus icon beside a search result to fly to it. Reset the camera to see the room again. Search, filters and presets carry between Room and Books.
6. In **Edit**, drag a piece to place it and fine-tune with the arrows. Choose an object from the selector if it is hard to reach. Small props snap onto furniture tops. Removing a surface removes its props too. Use Undo or Redo, Ctrl/Cmd+Z or Ctrl/Cmd+Shift+Z for layout changes. Choose the room name to create, duplicate or switch layouts.

<img src="docs/screenshots/night.png" alt="Night lighting" width="250">

## Local data and backups

Use **••• → Settings → Export library** regularly. A JSON backup includes all rooms, covers, custom models, presets and reading records. Importing a backup replaces the collection after confirmation. A Goodreads CSV appends titles, shelves, dates, ratings and notes when available. CSV files do not contain cover images. Use Change cover for imported entries.

The site uses IndexedDB on this device. Clearing site data, private browsing or storage eviction can erase books. Avoid simultaneous edits in multiple tabs. Exports are unencrypted. Keep them private. Online lookups send search text to Open Library and fetch images from its cover service. Imported images and notes stay local. Import only trusted self-contained models with embedded resources, up to 12 MB each.

## Verify

```sh
pnpm lint
pnpm typecheck
pnpm test
pnpm build
node ios/web.mjs
pnpm exec playwright install chromium
pnpm e2e
```

Set the environment variable `EDGE=1` to use an installed Microsoft Edge instead of downloading Chromium. Playwright uses ports 59911 and 59912. Build first for the service worker test. The tests use local image fixtures. The iPhone web bundle step enables the simulated host test without Apple signing tools. A signed device launch still needs a separate check.

## Publish a static site

Run `pnpm build`, then serve the contents of `dist/` on an HTTPS static host. The build uses relative paths and works in a subfolder with a trailing slash. Serve JavaScript and the web manifest with appropriate MIME types. Revalidate index.html and sw.js on requests. Use `pnpm preview` to test locally. The production worker precaches the app shell. After the first online visit, allow installation to complete before disconnecting. Use your browser’s Install command or Share → Add to Home Screen on iOS.

For a local container, run

```sh
docker build -t book-nook .
docker run --rm -p 127.0.0.1:8080:80 book-nook
```

Visit http://127.0.0.1:8080/. For remote access, place an HTTPS reverse proxy in front. The container serves static files. Reader data lives on each client.

## Project

[Architecture and extension guides](docs/ARCHITECTURE.md) · [Contributing](CONTRIBUTING.md) · [Conduct](CODE_OF_CONDUCT.md) · [Assets](ASSETS.md) · [Limitations and roadmap](ROADMAP.md) · [MIT license](LICENSE)
