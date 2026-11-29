"use client";

import { motion, useReducedMotion } from "motion/react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState, useSyncExternalStore, type ComponentProps } from "react";

import { interactionDuration } from "@/lib/motion";

const linkColors = {
  idle: { "--nav-color": "#a1a1a1", "--nav-blend-color": "#5e5e5e" },
  active: { "--nav-color": "#404040", "--nav-blend-color": "#bfbfbf" },
};

const wordmarkColors = {
  idle: linkColors.idle,
  active: { "--nav-color": "#1c1c1c", "--nav-blend-color": "#e0e0e0" },
};

type HeaderAnchorProps = ComponentProps<"a"> & Pick<ComponentProps<typeof Link>, "prefetch" | "scroll"> & {
  href: string;
  scrollTarget?: string;
};

function HeaderAnchor({ href, scrollTarget, prefetch, scroll, ...props }: HeaderAnchorProps) {
  if (href.startsWith("#")) {
    return <a {...props} href={href} data-scroll-target={scrollTarget} />;
  }

  // Keep the same anchor mounted when a route link becomes a scroll target.
  return (
    <Link
      {...props}
      href={href}
      data-scroll-target={scrollTarget}
      prefetch={scrollTarget ? false : prefetch}
      scroll={scroll}
    />
  );
}

const MotionHeaderAnchor = motion.create(HeaderAnchor);

const hoverQuery = "(hover: hover) and (pointer: fine)";

function subscribeToHover(onChange: () => void) {
  const query = window.matchMedia(hoverQuery);
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
}

function supportsHover() {
  return window.matchMedia(hoverQuery).matches;
}

const serverSupportsHover = () => false;

function HeaderLink({ colors = linkColors, ...props }: ComponentProps<typeof MotionHeaderAnchor> & { colors?: typeof linkColors }) {
  const reducedMotion = useReducedMotion();
  const canHover = useSyncExternalStore(subscribeToHover, supportsHover, serverSupportsHover);

  return (
    <MotionHeaderAnchor
      {...props}
      initial={false}
      animate={props["aria-current"] ? "active" : "idle"}
      whileHover={canHover ? "active" : undefined}
      whileFocus={canHover ? "active" : undefined}
      variants={colors}
      transition={{ duration: reducedMotion ? 0 : interactionDuration, ease: "easeOut" }}
    />
  );
}

function getNavPage(pathname: string) {
  if (pathname === "/work" || pathname.startsWith("/weddings/")) return "work";
  if (pathname === "/about" || pathname.startsWith("/about/")) return "about";
  return "home";
}

export function SiteHeader() {
  const pathname = usePathname() || "/";
  const headerRef = useRef<HTMLElement>(null);
  const isHome = pathname === "/";
  const [isContactActive, setIsContactActive] = useState(false);
  const selectedPage = isContactActive ? "enquire" : getNavPage(pathname);

  useEffect(() => {
    const contactSection = document.querySelector("#contact");

    if (!contactSection) {
      return;
    }

    const mobile = window.matchMedia("(max-width: 640px)");
    let observer: IntersectionObserver | undefined;
    let rootMargin = "";

    const observeContact = () => {
      let nextRootMargin = "-45% 0px -45% 0px";
      if (mobile.matches) {
        const headerHeight = headerRef.current?.offsetHeight ?? 0;
        const spaceBelowHeader = Math.max(0, window.innerHeight - headerHeight);
        const bottomInset = Math.floor(Math.min(spaceBelowHeader, contactSection.getBoundingClientRect().height));
        nextRootMargin = `0px 0px -${bottomInset}px 0px`;
      }
      if (rootMargin === nextRootMargin) return;

      rootMargin = nextRootMargin;
      observer?.disconnect();
      observer = new IntersectionObserver(
        ([entry]) => setIsContactActive(entry.isIntersecting),
        { rootMargin },
      );
      observer.observe(contactSection);
    };

    observeContact();
    window.addEventListener("resize", observeContact);
    return () => {
      observer?.disconnect();
      window.removeEventListener("resize", observeContact);
    };
  }, []);

  return (
    <header ref={headerRef} className="site-header">
      <nav className="primary-nav" aria-label="Primary navigation">
        <HeaderLink
          href="/work"
          scrollTarget={pathname === "/work" ? "work-top" : undefined}
          prefetch={true}
          aria-current={selectedPage === "work" ? "page" : undefined}
        >
          Work
        </HeaderLink>
        <HeaderLink
          href="/about"
          scrollTarget={pathname === "/about" ? "about-top" : undefined}
          prefetch={true}
          aria-current={selectedPage === "about" ? "page" : undefined}
        >About</HeaderLink>
      </nav>

      <HeaderLink
        className="wordmark"
        colors={wordmarkColors}
        href="/"
        scrollTarget={isHome ? "top" : undefined}
        scroll={false}
        aria-label="PHM Weddings home"
        aria-current={selectedPage === "home" ? (isHome ? "page" : "true") : undefined}
      >
        <span className="wordmark-label">PHM Weddings</span>
      </HeaderLink>

      <HeaderLink
        className="enquire-link"
        href="#contact"
        scrollTarget="contact"
        aria-current={selectedPage === "enquire" ? "location" : undefined}
      >
        Enquire
        <svg
          className="enquire-icon"
          aria-hidden="true"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M7 7h10v10" />
          <path d="M7 17 17 7" />
        </svg>
      </HeaderLink>
    </header>
  );
}
