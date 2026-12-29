import { iphone } from "../platform";
import type { Book } from "../model";
import { native, remember, resume, webBlob } from "./files";

export const idle = {
  time: 0,
  duration: 0,
  index: 0,
  speed: 1,
  playing: false,
  deadline: 0,
  error: "",
};
export type Playback = typeof idle;
type Action = "play" | "pause" | "seek" | "speed" | "track" | "sleep" | "stop";
export function player(book: Book, update: (state: Playback) => void) {
  const files = book.audio!;
  let live = true,
    latest = 0;
  function report() {
    if (live)
      update({
        ...idle,
        error:
          "Could not play this file. Please attach an unlocked, supported copy.",
      });
  }
  if (iphone) {
    async function call(op: string, extra: object = {}) {
      const token = ++latest;
      try {
        const state = await native<Playback>(op, extra);
        if (live && token === latest) update(state);
      } catch {
        report();
      }
    }
    void call("load", { keys: files.map((f) => f.key), title: book.title });
    const sync = () => {
      if (!document.hidden) void call("status");
    };
    const timer = setInterval(sync, 750);
    document.addEventListener("visibilitychange", sync);
    return (action: Action, n?: number) => {
      if (action === "stop") {
        live = false;
        clearInterval(timer);
        document.removeEventListener("visibilitychange", sync);
      }
      void call(action, { n });
    };
  }
  const a = new Audio();
  a.preload = "metadata";
  const saved = resume(files[0], { time: 0, index: 0, speed: 1 });
  let index = saved.index,
    deadline = 0,
    ready = false,
    url = "",
    last = 0;
  const session = navigator.mediaSession;
  function state(force = false) {
    if (!live || !ready) return;
    if (force || Date.now() - last > 1500) {
      remember(files[0], { time: a.currentTime, index, speed: a.playbackRate });
      last = Date.now();
    }
    update({
      time: a.currentTime,
      duration: Number.isFinite(a.duration) ? a.duration : 0,
      index,
      speed: a.playbackRate,
      playing: !a.paused,
      deadline,
      error: "",
    });
  }
  function play() {
    void a.play().catch(() => {
      if (live && ready) report();
    });
  }
  async function load(i: number, position: number, autoplay: boolean) {
    const token = ++latest;
    a.pause();
    ready = false;
    index = i;
    try {
      const file = await webBlob(files[i]);
      if (!live || token !== latest) return;
      URL.revokeObjectURL(url);
      const type = /\.m4[ab]$/i.test(files[i].name) ? "audio/mp4" : file.type;
      url = URL.createObjectURL(file.slice(0, file.size, type));
      a.onloadedmetadata = () => {
        if (!live || token !== latest) return;
        ready = true;
        a.playbackRate = saved.speed;
        a.currentTime = Math.min(position, a.duration || 0);
        state(true);
        if (autoplay) play();
      };
      a.src = url;
      a.load();
    } catch {
      report();
    }
  }
  a.ontimeupdate = () => state();
  a.onplay = a.onpause = a.onseeked = () => state(true);
  a.onerror = () => {
    if (live) report();
  };
  a.onended = () => {
    const next = index + 1;
    void load(next % files.length, 0, next < files.length);
  };
  const flush = () => state(true);
  window.addEventListener("pagehide", flush);
  const timer = setInterval(() => {
    if (deadline && Date.now() / 1000 >= deadline) {
      deadline = 0;
      a.pause();
      state(true);
    }
  }, 500);
  void load(index, saved.time, false);
  if (session) {
    session.metadata = new MediaMetadata({
      title: book.title,
      artist: book.author,
    });
    session.setActionHandler("play", play);
    session.setActionHandler("pause", () => a.pause());
    session.setActionHandler("seekbackward", () => {
      a.currentTime = Math.max(0, a.currentTime - 15);
    });
    session.setActionHandler("seekforward", () => {
      a.currentTime = Math.min(a.duration, a.currentTime + 15);
    });
  }
  return (action: Action, n = 0) => {
    if (action === "stop") {
      flush();
      live = false;
      clearInterval(timer);
      window.removeEventListener("pagehide", flush);
      a.pause();
      a.removeAttribute("src");
      a.load();
      URL.revokeObjectURL(url);
      if (session) {
        session.metadata = null;
        for (const key of [
          "play",
          "pause",
          "seekbackward",
          "seekforward",
        ] as const)
          session.setActionHandler(key, null);
      }
      return;
    }
    if (action === "track") {
      void load(n, 0, !a.paused);
      return;
    }
    if (!ready) return;
    if (action === "play") play();
    if (action === "pause") a.pause();
    if (action === "speed") a.playbackRate = saved.speed = n;
    if (action === "seek") a.currentTime = Math.min(a.duration, Math.max(0, n));
    if (action === "sleep") deadline = n;
    state(true);
  };
}
