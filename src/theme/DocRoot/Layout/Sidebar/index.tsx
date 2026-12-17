import { useEffect, useRef, type ComponentProps } from "react";
import OriginalSidebar from "@theme-original/DocRoot/Layout/Sidebar";

const SIDEBAR_WIDTH_KEY = "iiitians-doc-sidebar-width";
const MIN_WIDTH = 220;
const MAX_WIDTH = 480;
const DESKTOP_BREAKPOINT = 997;

function SidebarResizeHandle() {
  const handleRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const handle = handleRef.current;
    const sidebar = document.querySelector<HTMLElement>(".theme-doc-sidebar-container");
    if (!handle || !sidebar) return;

    const root = document.documentElement;
    let cleanupDrag = () => {};

    const maximumWidth = () => Math.min(MAX_WIDTH, Math.floor(window.innerWidth * 0.45));
    const applyWidth = (width: number) => {
      const boundedWidth = Math.round(
        Math.max(MIN_WIDTH, Math.min(maximumWidth(), width))
      );
      root.style.setProperty("--doc-sidebar-width", `${boundedWidth}px`);
      handle.setAttribute("aria-valuenow", String(boundedWidth));
      handle.setAttribute("aria-valuemax", String(maximumWidth()));
    };

    const updatePosition = () => {
      const isDesktop = window.innerWidth >= DESKTOP_BREAKPOINT;
      handle.hidden = !isDesktop;
      if (!isDesktop) return;

      handle.style.left = `${sidebar.getBoundingClientRect().right}px`;
      handle.setAttribute("aria-valuemax", String(maximumWidth()));
    };

    const savedWidth = Number(window.localStorage.getItem(SIDEBAR_WIDTH_KEY));
    if (window.innerWidth >= DESKTOP_BREAKPOINT) {
      applyWidth(
        Number.isFinite(savedWidth) && savedWidth >= MIN_WIDTH
          ? savedWidth
          : sidebar.getBoundingClientRect().width
      );
    }

    const handlePointerDown = (event: PointerEvent) => {
      if (window.innerWidth < DESKTOP_BREAKPOINT) return;
      event.preventDefault();

      const startX = event.clientX;
      const currentWidth = sidebar.getBoundingClientRect().width;
      const previousCursor = document.body.style.cursor;
      const previousUserSelect = document.body.style.userSelect;

      const handlePointerMove = (moveEvent: PointerEvent) => {
        applyWidth(currentWidth + moveEvent.clientX - startX);
      };

      const handlePointerUp = () => {
        document.removeEventListener("pointermove", handlePointerMove);
        document.removeEventListener("pointerup", handlePointerUp);
        document.removeEventListener("pointercancel", handlePointerUp);
        document.body.style.cursor = previousCursor;
        document.body.style.userSelect = previousUserSelect;
        if (cleanupDrag === handlePointerUp) cleanupDrag = () => {};
        window.localStorage.setItem(
          SIDEBAR_WIDTH_KEY,
          root.style.getPropertyValue("--doc-sidebar-width").replace("px", "")
        );
      };

      cleanupDrag();
      cleanupDrag = handlePointerUp;
      document.body.style.cursor = "col-resize";
      document.body.style.userSelect = "none";
      document.addEventListener("pointermove", handlePointerMove);
      document.addEventListener("pointerup", handlePointerUp);
      document.addEventListener("pointercancel", handlePointerUp);
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      const currentWidth = sidebar.getBoundingClientRect().width;
      let nextWidth: number | undefined;

      if (event.key === "ArrowRight") nextWidth = currentWidth + 16;
      if (event.key === "ArrowLeft") nextWidth = currentWidth - 16;
      if (event.key === "Home") nextWidth = MIN_WIDTH;
      if (event.key === "End") nextWidth = maximumWidth();
      if (nextWidth === undefined) return;

      event.preventDefault();
      applyWidth(nextWidth);
      window.localStorage.setItem(
        SIDEBAR_WIDTH_KEY,
        root.style.getPropertyValue("--doc-sidebar-width").replace("px", "")
      );
    };

    handle.addEventListener("pointerdown", handlePointerDown);
    handle.addEventListener("keydown", handleKeyDown);

    const observer = new ResizeObserver(updatePosition);
    observer.observe(sidebar);
    window.addEventListener("resize", updatePosition);
    updatePosition();

    return () => {
      cleanupDrag();
      observer.disconnect();
      window.removeEventListener("resize", updatePosition);
      handle.removeEventListener("pointerdown", handlePointerDown);
      handle.removeEventListener("keydown", handleKeyDown);
    };
  }, []);

  return (
    <button
      ref={handleRef}
      className="group fixed top-[var(--ifm-navbar-height)] bottom-0 z-20 w-3 -ml-1.5 border-0 bg-transparent p-0 cursor-col-resize touch-none [left:var(--doc-sidebar-width)] focus-visible:outline-none max-[996px]:hidden"
      type="button"
      role="separator"
      aria-label="Resize documentation sidebar"
      aria-orientation="vertical"
      aria-valuemin={MIN_WIDTH}
      tabIndex={0}
      hidden
    >
      <span className="absolute inset-y-0 left-[5px] w-0.5 bg-transparent transition-colors duration-150 group-hover:bg-[var(--ifm-color-primary)] group-focus-visible:bg-[var(--ifm-color-primary)]" />
    </button>
  );
}

export default function SidebarLayout(props: ComponentProps<typeof OriginalSidebar>) {
  return (
    <>
      <OriginalSidebar {...props} />
      <SidebarResizeHandle />
    </>
  );
}
