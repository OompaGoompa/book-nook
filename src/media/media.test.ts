import { test, expect } from "vitest";
import { initial } from "../sample";
import { updateBooks, blank, migrate } from "../model";
import { groupFiles, clock } from "./files";
test("natural ordering of audio parts keeps a single matching reading copy", () => {
  const f = (name: string) => ({ name, size: 123 });
  const { ebook, audio } = groupFiles(
    ["Part 21.MP3", "Text.epub", "Part 2.mp3", "Part 1.mp3"].map(f),
  );
  expect(ebook?.name).toBe("Text.epub");
  expect(audio.map((a) => a.name)).toEqual([
    "Part 1.mp3",
    "Part 2.mp3",
    "Part 21.MP3",
  ]);
  expect(groupFiles([f("other.PDF"), f("first.epub")])).toMatchObject({
    ebook: f("first.epub"),
    copies: [f("other.PDF")],
  });
  expect(() => groupFiles([f("book.exe")])).toThrow();
  expect(() => groupFiles([{ name: "book.m4b", size: 0 }])).toThrow();
  expect(clock(72 * 3600 + 145)).toBe("72:02:25");
});
test("old libraries remain valid and metadata round-trips without embedding audio bytes", () => {
  const data = initial();
  const book = { ...blank(), title: "Listening", notes: "My place" };
  const before = updateBooks(data, [book]);
  expect(migrate(before)).toEqual(before);
  const audio = [
    { key: crypto.randomUUID(), name: "Chapter.m4b", size: 4_500_000_000 },
  ];
  const withAudio = updateBooks(before, [{ ...book, audio }]);
  expect(migrate(JSON.parse(JSON.stringify(withAudio)))).toEqual(withAudio);
  expect(() =>
    migrate(
      updateBooks(before, [
        { ...book, audio: [{ ...audio[0], key: "../../library.json" }] },
      ]),
    ),
  ).toThrow();
  expect(migrate(before).books[0].notes).toBe(book.notes);
});
