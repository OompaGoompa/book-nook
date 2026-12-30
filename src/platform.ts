import type { Library } from "./model";

type Command =
  | "read"
  | "write"
  | "export"
  | "photo"
  | "startup"
  | "appearance"
  | "display"
  | "media";
type Bridge = {
  postMessage(data: {
    command: Command;
    value: string;
  }): Promise<string | null>;
};

export const iphone = import.meta.env.MODE === "ios";

export async function send(command: Command, value = "") {
  const host = window as Window & {
    webkit?: { messageHandlers?: { bookNook?: Bridge } };
  };
  const bridge = host.webkit?.messageHandlers?.bookNook;
  if (!bridge) throw new Error("iPhone storage is unavailable");
  return bridge.postMessage({ command, value });
}

export let recovery = false;
export const phoneStorage = {
  async get(): Promise<unknown> {
    recovery = (await send("startup")) === "books";
    const saved = await send("read");
    return saved === null ? undefined : JSON.parse(saved);
  },
  async put(data: Library) {
    await send("write", JSON.stringify(data));
  },
};
export async function share(command: "export" | "photo", value: string) {
  try {
    await send(command, value);
  } catch {
    window.alert(
      "Could not share this file. Check free storage and try again.",
    );
  }
}
