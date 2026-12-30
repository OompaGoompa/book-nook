import { test, expect } from "@playwright/test";

test.use({
  viewport: { width: 390, height: 844 },
  hasTouch: true,
  isMobile: true,
});
test("Browse, search, place and reclassify room models on a phone", async ({
  page: p,
}) => {
  const btn = (name: string) =>
    p.getByRole("button", { name, exact: true }).first();
  const tap = (name: string) => btn(name).tap();
  const shot = async (name: string) => {
    await p
      .locator(".item-cards img")
      .evaluateAll((imgs) =>
        Promise.all(imgs.map((i) => (i as HTMLImageElement).decode())),
      );
    await p.screenshot({ path: "test-results/" + name + ".png" });
  };
  const errors: string[] = [];
  p.on("pageerror", (e) => errors.push(e.message));
  await p.goto("/");
  await tap("Edit room");
  await expect(btn("Moon lantern")).toHaveCount(0);
  await shot("items");
  await tap("Appliances");
  await expect(btn("Daisies")).toHaveCount(0);
  for (const name of [
    "Table radio",
    "Coffee maker",
    "Record player",
    "Fireplace",
    "Television",
  ])
    await expect(btn(name).locator("img")).toHaveCount(1);
  await p.waitForTimeout(350);
  await shot("appliances");
  await tap("Coffee maker");
  await expect(p.locator(".editor h2")).toHaveText("Coffee maker");
  await tap("Style");
  await tap("Table radio");
  await expect(p.locator(".editor h2")).toHaveText("Table radio");
  await tap("Objects");
  await expect(btn("Appliances")).toHaveAttribute("aria-pressed", "true");
  await tap("Search items");
  const search = p.getByRole("searchbox", { name: "Search items" });
  await search.fill("couch");
  await expect(btn("Sofa")).toBeVisible();
  await search.fill("nonesuch");
  await tap("Show all");
  await tap("Plants");
  await tap("Import model");
  await expect(
    p.getByRole("combobox", { name: "Category", exact: true }),
  ).toHaveValue("Plants");
  // A self-contained triangle with no network dependencies.
  const uri =
    "data:application/octet-stream;base64," +
    Buffer.from(new Float32Array([0, 0, 0, 1, 0, 0, 0, 1, 0]).buffer).toString(
      "base64",
    );
  const file = {
    asset: { version: "2.0" },
    scenes: [{ nodes: [0] }],
    scene: 0,
    nodes: [{ mesh: 0 }],
    meshes: [{ primitives: [{ attributes: { POSITION: 0 } }] }],
    accessors: [
      {
        bufferView: 0,
        componentType: 5126,
        type: "VEC3",
        count: 3,
        min: [0, 0, 0],
        max: [1, 1, 0],
      },
    ],
    bufferViews: [{ buffer: 0, byteLength: 36 }],
    buffers: [{ uri, byteLength: 36 }],
  };
  await p.locator(".item-import input[type=file]").setInputFiles({
    name: "Little_leaf.gltf",
    mimeType: "model/gltf+json",
    buffer: Buffer.from(JSON.stringify(file)),
  });
  await expect(p.getByLabel("Item name")).toHaveValue("Little leaf");
  await shot("import-item");
  await tap("Place model");
  await expect(p.locator(".editor h2")).toHaveText("Little leaf");
  await tap("Details");
  await p
    .getByRole("combobox", { name: "Model category" })
    .selectOption("Decor");
  await tap("Done");
  await p.reload();
  await tap("Edit room");
  await tap("Plants");
  await expect(btn("Little leaf")).toHaveCount(0);
  await tap("Decor");
  await expect(btn("Little leaf")).toBeVisible();
  await tap("Little leaf");
  await expect(p.locator(".editor h2")).toHaveText("Little leaf");
  await tap("Objects");
  await p.setViewportSize({ width: 320, height: 568 });
  await shot("items-small");
  expect(
    await p
      .locator(".editor")
      .evaluate((el) => el.scrollWidth <= el.clientWidth + 1),
  ).toBe(true);
  expect(errors).toEqual([]);
});
