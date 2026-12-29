import { credit, listening, finishTime } from "../tracking";
import { playedSeconds } from "../sessions";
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
  let lastPosition = "";
  function record(
    index: number,
    time: number,
    speed: number,
    duration: number,
  ) {
    const code = [index, Math.floor(time), speed, Math.floor(duration)].join(
      "/",
    );
    if (duration > 0 && code !== lastPosition) {
      lastPosition = code;
      remember(files[0], { index, time, speed, duration });
    }
  }
  let live = true,
    latest = 0;
  function report() {
    if (live) listening(false);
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
        if (live && token === latest) {
          listening(state.playing);
          record(state.index, state.time, state.speed, state.duration);
          update(state);
        }
      } catch {
        report();
      }
    }
    void call("load", {
      keys: files.map((f) => f.key),
      title: book.title,
      saved: resume(files[0], { index: 0, time: 0, speed: 1 }),
    });
    const sync = () => {
      if (!document.hidden) void call("status");
    };
    const timer = setInterval(sync, 750);
    document.addEventListener("visibilitychange", sync);
    return (action: Action, n?: number, position = 0) => {
      if (action === "stop") {
        live = false;
        listening(false);
        clearInterval(timer);
        document.removeEventListener("visibilitychange", sync);
      }
      void call(action, { n, position });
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
  let baseline: { at: number; time: number; rate: number } | undefined;
  function measure(reset = false) {
    const end = Date.now(),
      time = a.currentTime;
    if (baseline && !reset && !a.seeking) {
      const seconds = playedSeconds(
        (end - baseline.at) / 1000,
        time - baseline.time,
        baseline.rate,
      );
      if (seconds) credit({ book: book.id, kind: "listen", end, seconds });
    }
    baseline =
      a.paused || !ready || a.seeking
        ? undefined
        : { at: end, time, rate: a.playbackRate };
  }
  a.onplaying = () => {
    if (live) {
      listening(true);
      measure(true);
    }
  };
  a.onwaiting = () => {
    if (live) {
      measure();
      baseline = undefined;
      listening(false);
    }
  };
  a.onseeking = () => {
    baseline = undefined;
  };
  a.onratechange = () => {
    if (live) measure();
  };
  function state(force = false) {
    if (!live || !ready) return;
    measure();
    if (a.paused) listening(false);
    if (force || Date.now() - last > 1500) {
      record(index, a.currentTime, a.playbackRate, a.duration);
      last = Date.now();
    }
    if (session && a.duration > 0 && Number.isFinite(a.duration)) {
      session.playbackState = a.paused ? "paused" : "playing";
      session.setPositionState?.({
        duration: a.duration,
        playbackRate: a.playbackRate,
        position: Math.max(0, Math.min(a.duration, a.currentTime)),
      });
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
    measure();
    baseline = undefined;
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
  return (action: Action, n = 0, position = 0) => {
    if (action === "stop") {
      flush();
      listening(false);
      finishTime();
      live = false;
      clearInterval(timer);
      window.removeEventListener("pagehide", flush);
      a.pause();
      a.removeAttribute("src");
      a.load();
      URL.revokeObjectURL(url);
      if (session) {
        session.metadata = null;
        session.playbackState = "none";
        session.setPositionState?.();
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
      void load(n, position, !a.paused);
      return;
    }
    if (!ready) return;
    if (action === "play") play();
    if (action === "pause") a.pause();
    if (action === "speed") a.playbackRate = saved.speed = n;
    if (action === "seek") {
      measure();
      baseline = undefined;
    }
    if (action === "seek") a.currentTime = Math.min(a.duration, Math.max(0, n));
    if (action === "sleep") deadline = n;
    state(true);
  };
}
