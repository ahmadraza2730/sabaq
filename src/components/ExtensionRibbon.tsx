"use client";

import { useEffect, useState } from "react";

const URL = "https://chromewebstore.google.com/detail/fixforflex/lpoiadgibcikiljlhhaampdcbdnjicga";
const KEY = "sabaq:ribbon-fixforflex";

function Message() {
  return (
    <span className="flex shrink-0 items-center gap-3 pr-12">
      <span className="rounded bg-white/20 px-1.5 py-0.5 text-[11px] font-bold">New</span>
      <span>
        <span className="font-bold">FixForFlex</span> for Chrome: Flex in a clean dark design, with your marks, a grade chart and a grade planner.
      </span>
      <span className="font-bold underline underline-offset-2">Add to Chrome, free</span>
    </span>
  );
}

/** A thin scrolling strip at the top of every page that links to the FixForFlex extension. */
export function ExtensionRibbon() {
  const [hidden, setHidden] = useState(false);

  useEffect(() => {
    try {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      if (localStorage.getItem(KEY) === "hidden") setHidden(true);
    } catch {}
  }, []);

  if (hidden) return null;

  return (
    <div className="ribbon relative flex h-9 items-center overflow-hidden bg-[linear-gradient(90deg,var(--color-ultra),var(--color-ultra-2))] text-sm text-white">
      <a href={URL} target="_blank" rel="noopener noreferrer" className="ribbon-track flex h-full min-w-0 flex-1 items-center" aria-label="Get FixForFlex, the Flex portal extension, on the Chrome Web Store">
        <span className="ribbon-move flex items-center" aria-hidden="true">
          <Message />
          <Message />
          <Message />
          <Message />
        </span>
      </a>
      <button
        type="button"
        onClick={() => {
          setHidden(true);
          try {
            localStorage.setItem(KEY, "hidden");
          } catch {}
        }}
        aria-label="Hide this message"
        className="relative z-10 grid h-full w-9 shrink-0 cursor-pointer place-items-center bg-black/15 text-base hover:bg-black/30"
      >
        ×
      </button>
    </div>
  );
}
