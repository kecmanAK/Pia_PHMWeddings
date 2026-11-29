"use client";

import { animate, type AnimationPlaybackControls } from "motion";
import { MotionConfig, useReducedMotion } from "motion/react";
import { useEffect, useLayoutEffect, type ReactNode } from "react";

import { anchorScrollDuration, anchorScrollEase, interactionDuration } from "@/lib/motion";

let workReturnSlug: string | undefined;

export function WorkReturnScroll() {
  useLayoutEffect(() => {
    const slug = workReturnSlug;
    workReturnSlug = undefined;
    if (!slug || window.location.pathname !== "/work") return;

    if (window.location.hash) {
      const url = new URL(window.location.href);
      url.hash = "";
      window.history.replaceState(null, "", url);
    }

    const work = document.getElementById("work-top");
    const wedding = document.getElementById(slug);
    const target = wedding && work?.contains(wedding) ? wedding : work;
    target?.scrollIntoView({ block: "start", behavior: "instant" });
  }, []);

  return null;
}

function AnchorScroll() {
  const reducedMotion = useReducedMotion();

  useEffect(() => {
    let animation: AnimationPlaybackControls | undefined;
    const stop = () => animation?.stop();
    const clearWorkReturn = () => { workReturnSlug = undefined; };

    const onClick = (event: MouseEvent) => {
      if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const link = event.target instanceof Element ? event.target.closest("a") : null;
      if (!link || link.download || (link.target && link.target !== "_self")) return;
      stop();

      const currentUrl = new URL(window.location.href);
      const url = new URL(link.href, currentUrl);
      workReturnSlug = url.origin === currentUrl.origin && url.pathname === "/work"
        ? link.dataset.workReturn
        : undefined;
      if (url.origin !== currentUrl.origin || url.pathname !== currentUrl.pathname) return;

      const scrollTarget = link.dataset.scrollTarget;
      let targetId = scrollTarget;
      if (targetId === undefined) {
        if (url.search !== currentUrl.search || !url.hash) return;
        try {
          targetId = decodeURIComponent(url.hash.slice(1));
        } catch {
          return;
        }
      }

      const target = document.getElementById(targetId);
      if (!target) return;

      event.preventDefault();
      if (scrollTarget !== undefined) {
        if (currentUrl.hash) {
          currentUrl.hash = "";
          window.history.replaceState(null, "", currentUrl);
        }
      } else if (url.href !== currentUrl.href) {
        window.history.pushState(null, "", url);
      }
      const top = target.getBoundingClientRect().top + window.scrollY;
      if (reducedMotion) {
        window.scrollTo({ top, behavior: "instant" });
        return;
      }

      animation = animate(window.scrollY, top, {
        duration: anchorScrollDuration,
        ease: anchorScrollEase,
        onUpdate: (value) => {
          if (window.location.pathname !== url.pathname) {
            stop();
            return;
          }
          window.scrollTo({ top: value, behavior: "instant" });
        },
      });
    };

    document.addEventListener("click", onClick, true);
    window.addEventListener("popstate", clearWorkReturn);
    window.addEventListener("wheel", stop, { passive: true });
    window.addEventListener("touchstart", stop, { passive: true });
    window.addEventListener("keydown", stop);
    return () => {
      stop();
      document.removeEventListener("click", onClick, true);
      window.removeEventListener("popstate", clearWorkReturn);
      window.removeEventListener("wheel", stop);
      window.removeEventListener("touchstart", stop);
      window.removeEventListener("keydown", stop);
    };
  }, [reducedMotion]);

  return null;
}

export function MotionProvider({ children }: { children: ReactNode }) {
  return (
    <MotionConfig reducedMotion="user" transition={{ duration: interactionDuration, ease: "easeOut" }}>
      <AnchorScroll />
      {children}
    </MotionConfig>
  );
}
