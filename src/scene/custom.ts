import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import * as T from "three";
import { clean } from "./shapes";
export async function parseModel(url: string) {
  if (!url.startsWith("data:application/octet-stream;base64,"))
    throw Error("Embedded files only");
  const bytes = Uint8Array.from(atob(url.split(",")[1]), (c) =>
    c.charCodeAt(0),
  );
  const mgr = new T.LoadingManager();
  mgr.setURLModifier((url) => {
    if (!/^(data:|blob:)/.test(url)) throw Error("Embed model dependencies");
    return url;
  });
  const obj = (await new GLTFLoader(mgr).parseAsync(bytes.buffer, "")).scene;
  const bounds = new T.Box3().setFromObject(obj),
    size = bounds.getSize(new T.Vector3()),
    center = bounds.getCenter(new T.Vector3());
  if (!Number.isFinite(center.y) || !size.length()) throw Error("Empty model");
  const group = new T.Group();
  obj.position.sub(new T.Vector3(center.x, bounds.min.y, center.z));
  group.add(obj);
  group.scale.setScalar(1 / Math.max(...size.toArray()));
  return group;
}
export async function fromFile(file: File) {
  if (file.size > 12000000) throw Error("12 MB limit");
  const url = await new Promise<string>((resolve, reject) => {
    const r = new FileReader();
    r.onerror = reject;
    r.onload = () =>
      resolve(
        "data:application/octet-stream;base64," +
          String(r.result).split(",")[1],
      );
    r.readAsDataURL(file);
  });
  clean(await parseModel(url));
  return url;
}
