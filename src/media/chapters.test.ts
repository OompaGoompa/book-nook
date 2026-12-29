import { expect, test } from "vitest";
import { chapters } from "./chapters";

function box(name: string, ...parts: Buffer[]) {
  const body = Buffer.concat(parts);
  const header = Buffer.alloc(8);
  header.writeUInt32BE(body.length + 8);
  header.write(name, 4);
  return Buffer.concat([header, body]);
}
function sample(time: number, name: string) {
  const text = Buffer.from(name);
  const prefix = Buffer.alloc(9);
  prefix.writeBigUInt64BE(BigInt(time * 10000000));
  prefix[8] = text.length;
  return Buffer.concat([prefix, text]);
}
test("seeks past the data and decodes long M4B chapter times", async () => {
  const audio = box("mdat", Buffer.alloc(4096));
  const list = box(
    "chpl",
    Buffer.from([1, 0, 0, 0, 0, 0, 0, 0, 2]),
    sample(0, "Garden"),
    sample(14401, "Lumière"),
  );
  const file = Buffer.concat([audio, box("moov", box("udta", list))]);
  const result = await chapters(
    { key: "", name: "test.m4b", size: file.length },
    async (_, index, length) => {
      expect(length).toBeLessThan(512);
      return file.subarray(index, index + length);
    },
  );
  expect(result).toEqual([
    { title: "Garden", time: 0 },
    { title: "Lumière", time: 14401 },
  ]);
});
test("bad metadata leaves the ordinary player available", async () => {
  expect(
    await chapters(
      { key: "", name: "test.m4b", size: 128 },
      async () => new Uint8Array([0, 0, 0, 3, 1, 2, 3, 4]),
    ),
  ).toEqual([]);
});
