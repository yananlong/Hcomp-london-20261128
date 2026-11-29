// Live builds (npm run live): true once a newer build of Glance is on disk than the one this panel
// started with. The panel then offers "Update now"; it never reloads by itself, because a reload
// turns the camera off and loses the calibration.
import { useEffect, useState } from "react";

const read = () => fetch(chrome.runtime.getURL("build.json"), { cache: "no-store" }).then((r) => (r.ok ? r.json() : null)).catch(() => null);

export function useNewBuild() {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    let mine = null, id = 0, live = true;
    read().then((b) => {
      if (!b?.live || !live) return; // not a live build (public/build.json says live: false)
      mine = b.id;
      id = setInterval(async () => { const n = await read(); if (n?.live && n.id !== mine) { setReady(true); clearInterval(id); } }, 5000);
    });
    return () => { live = false; clearInterval(id); };
  }, []);
  return ready;
}

export const updateNow = () => chrome.runtime.reload();
