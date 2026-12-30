import { test, expect, type Page } from "@playwright/test";
import { ZipWriter, Uint8ArrayWriter, TextReader } from "@zip.js/zip.js";
import { join } from "node:path";
test.use({
  viewport: { width: 390, height: 844 },
  hasTouch: true,
  isMobile: true,
});
const button = (p: Page, name: string) =>
  p.getByRole("button", { name, exact: true }).first();
async function readerControls(p: Page) {
  const buttonArea = p.locator(".reader-folio");
  await expect(buttonArea).toBeVisible();
  if ((await buttonArea.getAttribute("aria-expanded")) === "false")
    await buttonArea.tap();
  await expect(button(p, "Close reader")).toBeVisible();
}
async function start(p: Page) {
  await p.goto("/");
  await button(p, "Add book").tap();
  return p.getByLabel("Choose book files");
}
async function shot(p: Page, name: string) {
  await p.waitForTimeout(600);
  await p.screenshot({ path: "test-results/" + name + ".png" });
}
async function sample() {
  const zip = new ZipWriter(new Uint8ArrayWriter(), { useWebWorkers: false });
  const add = (p: string, s: string) => zip.add(p, new TextReader(s));
  await add(
    "META-INF/container.xml",
    '<container><rootfiles><rootfile full-path="OEBPS/book.opf"/></rootfiles></container>',
  );
  await add(
    "OEBPS/book.opf",
    '<package xmlns:dc="http://purl.org/dc/elements/1.1/"><metadata><dc:title>Moon Garden</dc:title><dc:creator>June Reed</dc:creator></metadata><manifest><item id="one" href="ch1.xhtml"/><item id="two" href="ch2.xhtml"/></manifest><spine><itemref idref="one"/><itemref idref="two"/></spine></package>',
  );
  await add(
    "OEBPS/ch1.xhtml",
    '<html xmlns="http://www.w3.org/1999/xhtml"><body><h1>The night garden</h1><script>window.unsafe=true</script>' +
      Array.from(
        { length: 200 },
        (_, i) =>
          "<p>At dusk the garden gate swung open. A little fox was sleeping beneath the cedar, his nose tucked into his tail. Soft rain settled over the valley. " +
          (i + 1) +
          "</p>",
      ).join("") +
      "</body></html>",
  );
  await add("OEBPS/ch2.xhtml", "<html><body><h1>Daybreak</h1></body></html>");
  return {
    name: "Reading.epub",
    mimeType: "application/epub+zip",
    buffer: Buffer.from(await zip.close()),
  };
}
function silentWav() {
  const n = 8000 * 95,
    b = Buffer.alloc(44 + n, 128);
  b.write("RIFF", 0);
  b.writeUInt32LE(n + 36, 4);
  b.write("WAVEfmt ", 8);
  b.writeUInt32LE(16, 16);
  b.writeUInt16LE(1, 20);
  b.writeUInt16LE(1, 22);
  b.writeUInt32LE(8000, 24);
  b.writeUInt32LE(8000, 28);
  b.writeUInt16LE(1, 32);
  b.writeUInt16LE(8, 34);
  b.write("data", 36);
  b.writeUInt32LE(n, 40);
  return { name: "The Blue Valley.wav", mimeType: "audio/wav", buffer: b };
}
test("audio parts stay together with their notes and listening position after reordering", async ({
  page: p,
}) => {
  const input = await start(p);
  const part = (n: number) => ({
    ...silentWav(),
    name: "Moon Garden Part " + n + ".wav",
  });
  await input.setInputFiles([part(3), part(1)]);
  await button(p, "Listen · 2 tracks").tap();
  const track = p.getByLabel("Track", { exact: true });
  await track.selectOption("1");
  await expect(button(p, "Play audio")).toBeEnabled();
  await button(p, "Forward 15 seconds").tap();
  await expect(p.getByLabel("Audio position")).toHaveValue("15");
  await button(p, "Bookmarks & notes").tap();
  await p.getByLabel("Note", { exact: true }).fill("Keep this spot");
  await button(p, "Save note").tap();
  await button(p, "Stop listening").tap();
  const open = async () => {
    await button(p, "Books").tap();
    await p.locator(".library .book").first().click();
  };
  await open();
  await button(p, "Add or arrange audio parts").tap();
  await p.getByLabel("Choose audio parts").setInputFiles(part(2));
  await expect(p.locator(".track-editor li")).toHaveCount(3);
  await button(p, "Sort by name").tap();
  await button(p, "Move part 1 down").tap();
  await expect(p.locator(".track-editor li b")).toHaveText(
    [2, 1, 3].map((n) => part(n).name),
  );
  await shot(p, "parts");
  await button(p, "Save parts").tap();
  await expect(button(p, "Listen · 3 tracks")).toBeVisible();
  await p.reload();
  await open();
  await button(p, "Add or arrange audio parts").tap();
  await button(p, "Remove part 3").tap();
  await button(p, "Cancel").tap();
  await button(p, "Listen · 3 tracks").tap();
  await expect(button(p, "Play audio")).toBeEnabled();
  await expect(track).toHaveValue("2");
  await expect(p.getByLabel("Audio position")).toHaveValue("15");
  await track.selectOption("0");
  await button(p, "Bookmarks & notes").tap();
  await p.getByText("Keep this spot").tap();
  await expect(track).toHaveValue("2");
  await expect(p.getByLabel("Audio position")).toHaveValue("15");
});
function samplePdf() {
  let pdf = "%PDF-1.4\n";
  const offsets = [0];
  for (const obj of [
    "/Type /Catalog /Pages 2 0 R",
    "/Type /Pages /Kids [3 0 R 4 0 R] /Count 2",
    ...Array(2).fill(
      "/Type /Page /Parent 2 0 R /Resources << >> /MediaBox [0 0 200 300]",
    ),
  ]) {
    offsets.push(pdf.length);
    pdf += offsets.length - 1 + " 0 obj\n<< " + obj + " >>\nendobj\n";
  }
  const xref = pdf.length;
  pdf +=
    "xref\n0 5\n0000000000 65535 f \n" +
    offsets
      .slice(1)
      .map((n) => String(n).padStart(10, "0") + " 00000 n \n")
      .join("") +
    "trailer\n<< /Size 5 /Root 1 0 R >>\nstartxref\n" +
    xref +
    "\n%%EOF\n";
  return {
    name: "Two Pages.pdf",
    mimeType: "application/pdf",
    buffer: Buffer.from(pdf),
  };
}
test("one shelf entry holds EPUB, PDF and parts added later", async ({
  page: p,
}) => {
  const input = await start(p);
  const tap = (name: string) => button(p, name).tap();
  const part = (n: number) => ({
    ...silentWav(),
    name: "Moon Garden Part " + n + ".wav",
  });
  await input.setInputFiles([part(2), samplePdf(), await sample(), part(1)]);
  await expect(button(p, "Listen · 2 tracks")).toBeVisible();
  await p.getByRole("button", { name: /^Read PDF/ }).tap();
  await readerControls(p);
  await tap("Next section");
  await expect(p.locator(".bp-page-count")).toHaveText("Page 2 of 2");
  await readerControls(p);
  await tap("Close reader");
  await p.getByRole("button", { name: /^Read EPUB/ }).tap();
  await expect(p.locator(".bp-prose h1")).toContainText("The night garden");
  await readerControls(p);
  await tap("Close reader");
  await tap("Close");
  await tap("Add book");
  await input.setInputFiles(part(3));
  await expect(p.getByText("Already on your shelf?")).toBeVisible();
  await shot(p, "match");
  await tap("Add files to this book");
  await expect(button(p, "Listen · 3 tracks")).toBeVisible();
  await tap("Close");
  await tap("Add book");
  await p.getByLabel("Save files to").selectOption({ index: 1 });
  await input.setInputFiles({ ...silentWav(), name: "Afterword.wav" });
  await expect(button(p, "Listen · 4 tracks")).toBeVisible();
  await p.reload();
  await expect(p.locator(".heading small")).toContainText("1 book ·");
  await shot(p, "one-shelf");
  await tap("Books");
  await expect(p.locator(".library .book")).toHaveCount(1);
  await p.locator(".library .book").first().tap();
  await expect(button(p, "Listen · 4 tracks")).toBeVisible();
  await shot(p, "one-book");
  await p.getByRole("button", { name: /^Read PDF/ }).tap();
  await expect(p.locator(".bp-page-count")).toHaveText("Page 2 of 2");
  await readerControls(p);
  await tap("Close reader");
  await tap("Close");
  await tap("Add book");
  await input.setInputFiles({ ...silentWav(), name: "Companion.wav" });
  await tap("Combine books");
  await p.getByLabel("Bring files from").selectOption({ index: 1 });
  await shot(p, "combine");
  p.once("dialog", (d) => d.accept());
  await tap("Combine into one book");
  await expect(button(p, "Listen · 5 tracks")).toBeVisible();
  await p.reload();
  await tap("Books");
  await expect(p.locator(".library .book")).toHaveCount(1);
});
test("PDF pages persist in the room and reader", async ({ page: p }) => {
  const input = await start(p);
  await input.setInputFiles(samplePdf());
  await button(p, "Read PDF").tap();
  const label = p.locator(".bp-page-count");
  await expect(label).toHaveText("Page 1 of 2");
  await readerControls(p);
  await button(p, "Next section").tap();
  await expect(label).toHaveText("Page 2 of 2");
  await readerControls(p);
  await button(p, "Close reader").tap();
  await p.reload();
  await expect(p.locator(".bp-continue")).toContainText("Page 2 / 2");
  await p.locator(".bp-continue").tap();
  await expect(label).toHaveText("Page 2 of 2");
});
test("EPUB omits previews and counts qualified reading", async ({
  page: p,
}) => {
  await p.clock.install();
  const picker = await start(p);
  await picker.setInputFiles(await sample());
  const read = async (ms: number) => {
    await button(p, "Read EPUB").tap();
    await expect(p.locator(".bp-prose h1")).toContainText("The night garden");
    await p.clock.fastForward(ms);
    await readerControls(p);
    await button(p, "Close reader").tap();
    await button(p, "Close").tap();
    await button(p, "Journey").tap();
    return Number(
      await p.getByLabel("Tracked time").getAttribute("data-seconds"),
    );
  };
  expect(await read(5000)).toBe(0);
  await button(p, "Books").tap();
  await p.locator(".library .book").first().click();
  const time = await read(21000);
  expect(time).toBeGreaterThanOrEqual(21);
  expect(time).toBeLessThan(30);
});
test("Journey stops idle EPUB time and celebrates a completed book", async ({
  page: p,
}) => {
  await p.clock.install();
  const input = await start(p);
  await input.setInputFiles(await sample());
  await button(p, "Read EPUB").tap();
  await expect(p.locator(".bp-prose h1")).toContainText("The night garden");
  await p.clock.fastForward(7 * 60 * 1000);
  await readerControls(p);
  await button(p, "Close reader").tap();
  await button(p, "Close").tap();
  await button(p, "Journey").tap();
  const elapsed = Number(
    await p.getByLabel("Tracked time").getAttribute("data-seconds"),
  );
  expect(elapsed).toBeGreaterThanOrEqual(180);
  expect(elapsed).toBeLessThan(190);
  await p.locator(".j-row").first().tap();
  await button(p, "Mark as finished").tap();
  await expect(p.getByText("Book finished!", { exact: false })).toBeVisible();
  await button(p, "Year in books").tap();
  await expect(p.getByText("1 book finished")).toBeVisible();
  await shot(p, "finished-recap");
});
test("flexible EPUB turns reveal distinct pages and unwind backwards", async ({
  page: p,
}) => {
  const input = await start(p);
  await input.setInputFiles(await sample());
  await button(p, "Read EPUB").tap();
  await expect(p.locator(".bp-prose h1")).toBeVisible();
  const page = p.locator(".bp-page-count");
  const c = await p.context().newCDPSession(p);
  const touch = (
    type: "touchStart" | "touchMove" | "touchEnd" | "touchCancel",
    x?: number,
  ) =>
    c.send("Input.dispatchTouchEvent", {
      type,
      touchPoints: x === undefined ? [] : [{ x, y: 575 }],
    });
  async function drag(x: number, end: number, name: string) {
    await touch("touchStart", x);
    await touch("touchMove", (x + end) / 2);
    await touch("touchMove", end);
    const fold = p.locator(".turn-sheet");
    await expect(fold).toHaveCount(1);
    await expect
      .poll(() =>
        p.evaluate(() =>
          Math.abs(
            document.querySelector(".bp-prose")!.scrollLeft -
              document.querySelector(".turn-copy")!.scrollLeft,
          ),
        ),
      )
      .toBeGreaterThan(250);
    await shot(p, name);
    const rect = (await fold.boundingBox())!;
    await expect(p.locator(".bp-reader header")).toBeHidden();
    expect(rect.y).toBeGreaterThanOrEqual(0);
    expect(rect.y + rect.height).toBeLessThanOrEqual(
      (await page.boundingBox())!.y,
    );
  }
  const settled = async (n: number) => {
    await expect(p.locator(".turn-sheet")).toHaveCount(0);
    await expect(page).toHaveText(new RegExp("^Page " + n + " of "));
  };
  const prose = p.locator(".bp-prose");
  const height = (await prose.boundingBox())!.height;
  expect(height).toBeGreaterThan(755);
  await expect(p.locator(".bp-reader footer")).toBeHidden();
  await shot(p, "clean-page");
  await prose.tap();
  await expect(button(p, "Close reader")).toBeVisible();
  await shot(p, "reader-tools");
  expect((await prose.boundingBox())!.height).toBe(height);
  await prose.tap();
  await expect(button(p, "Close reader")).toBeHidden();
  await drag(343, 183, "curl-forward");
  await touch("touchEnd");
  await settled(2);
  await drag(43, 202, "curl-cancel");
  await touch("touchCancel");
  await settled(2);
  await expect
    .poll(() => p.locator(".bp-prose").evaluate((el) => el.scrollLeft))
    .toBeGreaterThan(250);
  await readerControls(p);
  await button(p, "Night reading").tap();
  await button(p, "Hide reader controls").tap();
  await drag(43, 211, "curl-back");
  await touch("touchEnd");
  await settled(1);
  await expect
    .poll(() => p.locator(".bp-prose").evaluate((el) => el.scrollLeft))
    .toBe(0);
  await p.emulateMedia({ reducedMotion: "reduce" });
  await readerControls(p);
  await button(p, "Next section").tap();
  await settled(2);
});
test("EPUB pages turn and resume after reload", async ({ page: p }) => {
  const input = await start(p);
  await shot(p, "import");
  await input.setInputFiles(await sample());
  await expect(p.getByRole("heading", { name: "Moon Garden" })).toBeVisible();
  await shot(p, "attached");
  await button(p, "Read EPUB").tap();
  await expect(p.locator(".bp-prose h1")).toContainText("The night garden");
  await expect(p.locator(".bp-prose script")).toHaveCount(0);
  await readerControls(p);
  await button(p, "Page appearance").tap();
  await button(p, "Sage").tap();
  await button(p, "Airy").tap();
  await shot(p, "paper");
  await button(p, "Done").tap();
  await shot(p, "read");
  const c = await p.context().newCDPSession(p);
  for (const x of [318, 272, 184, 53])
    await c.send("Input.dispatchTouchEvent", {
      type: x === 318 ? "touchStart" : "touchMove",
      touchPoints: [{ x, y: 400 }],
    });
  await c.send("Input.dispatchTouchEvent", {
    type: "touchEnd",
    touchPoints: [],
  });
  await expect(p.getByText(/Page 2 of/)).toBeVisible();
  await expect(p.locator(".bp-page-count")).toHaveText(/^Page 2 of \d+$/);
  await shot(p, "turned");
  await readerControls(p);
  await button(p, "Close reader").tap();
  await p.reload();
  await button(p, "Books").tap();
  await p.locator(".library .book").first().click();
  await button(p, "Read EPUB").tap();
  await expect(p.getByText(/Page 2 of/)).toBeVisible();
  await expect(p.locator(".bp-reader")).toHaveCSS(
    "background-color",
    "rgb(222, 234, 222)",
  );
  await readerControls(p);
  await p.getByLabel("Section", { exact: true }).fill("2");
  await p.keyboard.press("Enter");
  await expect(p.locator(".bp-prose h1")).toHaveText("Daybreak");
  const label = p.locator(".bp-page-count");
  await expect(label).toHaveText(/^Page (\d+) of \1$/);
  const before = Number((await label.innerText()).split(" ")[1]);
  expect(before).toBeGreaterThan(2);
  await button(p, "Larger text or page").tap();
  await expect
    .poll(async () =>
      Number((await label.innerText()).match(/^Page (\d+) of \1$/)?.[1] ?? 0),
    )
    .toBeGreaterThan(before);
  const end = await label.innerText();
  await shot(p, "epub-global");
  await readerControls(p);
  await button(p, "Close reader").tap();
  await expect(p.locator(".detail .bp-progress")).toContainText(
    end.replace(" of ", " / "),
  );
  await button(p, "Close").tap();
  await button(p, "Room").tap();
  await expect(p.locator(".bp-continue")).toContainText(
    end.replace(" of ", " / "),
  );
  await p.reload();
  await p.locator(".bp-continue").tap();
  await expect(label).toHaveText(end);
});
test("reader and player share a volume, with compact playback controls", async ({
  page: p,
}) => {
  const input = await start(p);
  await input.setInputFiles([await sample(), silentWav()]);
  await expect(button(p, "Read EPUB")).toBeVisible();
  await button(p, "Listen").tap();
  await button(p, "Play audio").tap();
  await button(p, "Forward 15 seconds").tap();
  await p.getByLabel("Speed").selectOption("1.5");
  await p.getByLabel("Sleep timer").selectOption("15");
  await shot(p, "listen");
  await button(p, "Minimize player").tap();
  await button(p, "Skip forward 15 seconds").tap();
  await p.waitForTimeout(2300);
  await shot(p, "compact");
  await button(p, "Hide audio controls").tap();
  await button(p, "Show audio controls").tap();
  await button(p, "Pause").tap();
  await button(p, "Open player").tap();
  expect(
    Number(await p.getByLabel("Audio position").inputValue()),
  ).toBeGreaterThanOrEqual(30);
  await button(p, "Stop listening").tap();
  await p.reload();
  await button(p, "Books").tap();
  await p.locator(".library .book").first().click();
  await button(p, "Listen").tap();
  await expect(button(p, "Play audio")).toBeEnabled();
  expect(
    Number(await p.getByLabel("Audio position").inputValue()),
  ).toBeGreaterThanOrEqual(30);
});
test("full media ZIP restores highlighted text, timed notes and room resume on a fresh device", async ({
  page: p,
  browser,
}) => {
  const input = await start(p);
  await input.setInputFiles([await sample(), silentWav()]);
  await button(p, "Read EPUB").tap();
  await p.locator(".bp-prose h1").evaluate((el) => {
    const range = document.createRange();
    range.selectNodeContents(el);
    const s = window.getSelection()!;
    s.removeAllRanges();
    s.addRange(range);
  });
  await button(p, "Bookmarks & notes").tap();
  await p.getByLabel("Note", { exact: true }).fill("A lovely beginning");
  await button(p, "Save highlight").tap();
  await expect(p.locator(".bp-prose mark")).toHaveText("The night garden");
  await readerControls(p);
  await button(p, "Close reader").tap();
  await button(p, "Listen").tap();
  await button(p, "Forward 15 seconds").tap();
  await button(p, "Bookmarks & notes").tap();
  await p.getByLabel("Note", { exact: true }).fill("Remember this moment");
  await button(p, "Save note").tap();
  await button(p, "Stop listening").tap();
  await shot(p, "continue");
  for (const n of ["More", "Settings"]) await button(p, n).tap();
  const download = p.waitForEvent("download");
  await button(p, "Back up with media").tap();
  const path = await (await download).path();
  const q = await browser.newPage({
    baseURL: new URL(p.url()).origin,
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    isMobile: true,
  });
  await q.goto("/");
  for (const n of ["More", "Settings"]) await button(q, n).tap();
  q.on("dialog", (d) => d.accept());
  await q.locator('input[accept*=".zip"]').setInputFiles({
    name: "backup.zip",
    mimeType: "application/zip",
    buffer: await (await import("node:fs/promises")).readFile(path),
  });
  await q.locator(".bp-continue").tap();
  await expect(button(q, "Play audio")).toBeEnabled();
  await button(q, "Back 15 seconds").tap();
  await button(q, "Bookmarks & notes").tap();
  await q.getByText("Remember this moment").tap();
  await expect(q.getByLabel("Audio position")).toHaveValue("15");
  await button(q, "Stop listening").tap();
  await button(q, "Books").tap();
  await q.locator(".library .book").first().click();
  await button(q, "Read EPUB").tap();
  await expect(q.locator(".bp-prose mark")).toHaveText("The night garden");
  await readerControls(q);
  await button(q, "Bookmarks & notes").tap();
  await expect(q.getByText("A lovely beginning")).toBeVisible();
  await shot(q, "restored-notes");
  await q.close();
});
test("sleep stops playback across a track change and can be cancelled", async ({
  page: p,
}) => {
  await p.clock.install();
  const input = await start(p);
  await input.setInputFiles([
    silentWav(),
    { ...silentWav(), name: "Track two.wav" },
  ]);
  await button(p, "Listen · 2 tracks").tap();
  await button(p, "Play audio").tap();
  const timer = p.getByLabel("Sleep timer");
  await timer.selectOption("10");
  await timer.selectOption("0");
  await p.clock.fastForward(601000);
  await expect(button(p, "Pause")).toBeVisible();
  await timer.selectOption("15");
  await p.getByLabel("Track", { exact: true }).selectOption("1");
  await expect(button(p, "Pause")).toBeVisible();
  await p.clock.fastForward(901000);
  await expect(button(p, "Play audio")).toBeVisible();
  await expect(timer).toHaveValue("0");
  await shot(p, "cutoff");
});
test("Listen plays two MP3 tracks and recovers from a bad file", async ({
  page: p,
}) => {
  const errors: string[] = [];
  p.on("pageerror", (e) => errors.push(e.message));
  const picker = await start(p);
  const frame = Buffer.alloc(417);
  frame.writeUInt32BE(0xfffb9000);
  const buffer = Buffer.concat(Array(1800).fill(frame));
  await picker.setInputFiles(
    ["Part 2.mp3", "Part 1.mp3"].map((name) => ({
      name,
      mimeType: "audio/mpeg",
      buffer,
    })),
  );
  await button(p, "Listen · 2 tracks").tap();
  await button(p, "Play audio").tap();
  const value = async () =>
    Number(await p.getByLabel("Audio position").inputValue());
  await expect.poll(value).toBeGreaterThan(0);
  await button(p, "Forward 15 seconds").tap();
  await expect.poll(value).toBeGreaterThan(14);
  await p.getByLabel("Track", { exact: true }).selectOption("1");
  await expect.poll(value).toBeLessThan(15);
  await expect.poll(value).toBeGreaterThan(0);
  await button(p, "Pause").tap();
  await shot(p, "mp3");
  await button(p, "Stop listening").tap();
  await button(p, "Journey").tap();
  const recorded = Number(
    await p.getByLabel("Tracked time").getAttribute("data-seconds"),
  );
  expect(recorded).toBe(0);
  await p.waitForTimeout(1150);
  expect(
    Number(await p.getByLabel("Tracked time").getAttribute("data-seconds")),
  ).toEqual(recorded);
  await shot(p, "journey-mp3");
  await button(p, "Room").tap();
  await button(p, "Add book").tap();
  await picker.setInputFiles({
    name: "Broken.mp3",
    mimeType: "audio/mpeg",
    buffer: Buffer.from("broken"),
  });
  await button(p, "Listen").tap();
  await expect(p.getByRole("alert")).toBeVisible();
  await button(p, "Stop listening").tap();
  await expect(button(p, "Add book")).toBeVisible();
  expect(errors).toEqual([]);
});
const fixtures = process.env.BOOK_FILES;
if (process.env.CHAPTER_FILES) {
  for (const name of ["nero", "quicktime"])
    test(name + " embedded chapter navigation", async ({ page: p }) => {
      const input = await start(p);
      await input.setInputFiles(
        join(process.env.CHAPTER_FILES!, name + ".m4b"),
      );
      await button(p, "Listen").tap();
      const select = p.getByLabel("Chapter", { exact: true });
      await expect(select.locator("option").last()).toContainText(
        "Moonlit Garden",
      );
      await expect(button(p, "Play audio")).toBeEnabled();
      await select.selectOption({ index: 1 });
      await expect(p.getByLabel("Audio position")).toHaveValue("60");
      await shot(p, "chapters-" + name);
    });
}
if (fixtures) {
  test("three-hour M4B, MP3 queue and long PDF", async ({ page: p }) => {
    const input = await start(p);
    await input.setInputFiles(join(fixtures, "Moon Garden.m4b"));
    await button(p, "Listen").tap();
    await expect(button(p, "Play audio")).toBeEnabled();
    await p.getByLabel("Audio position").press("End");
    await button(p, "Back 15 seconds").tap();
    await button(p, "Play audio").tap();
    await shot(p, "long");
    expect(
      Number(await p.getByLabel("Audio position").inputValue()),
    ).toBeGreaterThan(10700);
    await button(p, "Stop listening").tap();
    await button(p, "Add book").tap();
    await p
      .getByLabel("Choose book files")
      .setInputFiles(
        ["Part 10.mp3", "Part 2.mp3"].map((n) => join(fixtures, n)),
      );
    await button(p, "Listen · 2 tracks").tap();
    await expect(
      p.getByLabel("Track", { exact: true }).locator("option").first(),
    ).toContainText("Part 2");
    await button(p, "Play audio").tap();
    await p.getByLabel("Track", { exact: true }).selectOption("1");
    await expect(button(p, "Pause")).toBeVisible();
    await button(p, "Stop listening").tap();
    await button(p, "Add book").tap();
    await p
      .getByLabel("Choose book files")
      .setInputFiles(join(fixtures, "Field Guide.pdf"));
    await button(p, "Read PDF").tap();
    await expect(p.locator(".bp-prose canvas")).toBeVisible();
    await readerControls(p);
    await p.getByLabel("Page", { exact: true }).fill("499");
    await p.keyboard.press("Enter");
    await expect(
      p.locator('.bp-prose canvas[aria-label="Page 499"]'),
    ).toBeVisible();
    await shot(p, "pdf");
  });
}
test("dark mode follows the system and a manual choice survives reload", async ({
  page: p,
}) => {
  await p.emulateMedia({ colorScheme: "dark" });
  await p.goto("/");
  await expect(p.locator("html")).toHaveClass(/dark/);
  for (const n of ["More", "Settings", "Light"]) await button(p, n).tap();
  await expect(p.locator("html")).not.toHaveClass(/dark/);
  await button(p, "Dark").tap();
  await shot(p, "dark-settings");
  await button(p, "Close").tap();
  await p.emulateMedia({ colorScheme: "light" });
  await p.reload();
  await expect(p.locator("html")).toHaveClass(/dark/);
  await p.locator("canvas").first().waitFor();
  await p.waitForTimeout(1200);
  await shot(p, "dark-home");
  await button(p, "Add book").tap();
  await p
    .getByLabel("Choose book files")
    .setInputFiles([await sample(), silentWav()]);
  await button(p, "Read EPUB").tap();
  await expect(p.locator(".bp-reader")).toHaveClass(/bp-night/);
  await expect(p.locator(".bp-prose h1")).toBeVisible();
  await shot(p, "dark-page");
  await readerControls(p);
  await button(p, "Close reader").tap();
  await button(p, "Listen").tap();
  await expect(button(p, "Play audio")).toBeEnabled();
  await shot(p, "dark-player");
});
