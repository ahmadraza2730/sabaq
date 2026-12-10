"use client";

import { useEffect, useState } from "react";

const URL = "https://chromewebstore.google.com/detail/fixforflex/lpoiadgibcikiljlhhaampdcbdnjicga";
const KEY = "sabaq:ribbon-fixforflex";

function Message() {
  return (
    <span className="flex shrink-0 items-center gap-2 pr-10">
      <span className="font-bold">FixForFlex</span>
      <span>Flex in a clean dark design, with a grade chart and planner.</span>
      <span className="font-bold underline underline-offset-2">Add to Chrome</span>
    </span>
  );
}

/** A small floating pill in the bottom-right corner, with scrolling text that links to the FixForFlex extension. */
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
    <div className="ribbon fixed bottom-20 right-3 z-40 flex h-11 w-[min(17rem,calc(100vw-1.5rem))] md:w-[22rem] items-center overflow-hidden rounded-full bg-[linear-gradient(90deg,var(--color-ultra),var(--color-ultra-2))] text-sm text-white shadow-[0_12px_30px_-10px_color-mix(in_srgb,var(--color-ultra)_70%,transparent)] md:bottom-5 md:right-5">
      <span className="relative z-10 grid h-full shrink-0 place-items-center bg-black/15 px-3 text-[11px] font-bold">New</span>
      <a
        href={URL}
        target="_blank"
        rel="noopener noreferrer"
        className="ribbon-track flex h-full min-w-0 flex-1 items-center overflow-hidden"
        aria-label="Get FixForFlex, the Flex portal extension, on the Chrome Web Store"
      >
        <span className="ribbon-move flex items-center pl-3" aria-hidden="true">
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
        className="relative z-10 grid h-full w-10 shrink-0 cursor-pointer place-items-center bg-black/15 text-base hover:bg-black/30"
      >
        ×
      </button>
    </div>
  );
}
