import { getEffectiveDocumentDirection, getPhysicalLeftFromInlineStart, getRectInlineStart, getViewportInlineSize, type InlineGeometry } from "./direction";

/**
 * Setup dynamic positioning and portaling for interface badge tooltips
 * using a single global tooltip instance to avoid DOM clipping and listener leaks.
 */
let globalTooltip: HTMLElement | null = null;
let activeContainer: HTMLElement | null = null;
let listenersBound = false;
let scrollListenerAttached = false;

const IFACEBOX_SCOPE_SELECTOR = 'td[data-name="_ifacebox"] .ifacebox-body, .td[data-name="_ifacebox"] .ifacebox-body';

function hideTooltip(): void {
  activeContainer = null;
  if (globalTooltip && globalTooltip.style.display !== "none") {
    globalTooltip.style.display = "none";
    globalTooltip.style.opacity = "0";
  }
  if (scrollListenerAttached) {
    window.removeEventListener("scroll", hideTooltip, true);
    scrollListenerAttached = false;
  }
}

function showTooltipForContainer(container: HTMLElement): void {
  if (container === activeContainer) return;

  const localTooltip = container.querySelector(".cbi-tooltip") as HTMLElement | null;
  if (!localTooltip) {
    hideTooltip();
    return;
  }

  activeContainer = container;

  if (!globalTooltip) {
    globalTooltip = document.createElement("div");
    globalTooltip.id = "fluent-global-tooltip";
    globalTooltip.className = "cbi-tooltip ifacebadge large";
    globalTooltip.setAttribute("role", "tooltip");
    globalTooltip.style.position = "absolute";
    globalTooltip.style.zIndex = "10000";
    globalTooltip.style.pointerEvents = "none";
    globalTooltip.style.display = "none";
    document.body.appendChild(globalTooltip);
  }

  // Clone content safely without duplicating DOM IDs
  globalTooltip.innerHTML = localTooltip.innerHTML;
  globalTooltip.querySelectorAll("[id]").forEach((el) => {
    el.removeAttribute("id");
  });

  // Temporarily show with opacity 0 to measure dimensions
  globalTooltip.style.display = "block";
  globalTooltip.style.opacity = "0";

  const parentRect = container.getBoundingClientRect();
  const tooltipRect = globalTooltip.getBoundingClientRect();
  const direction = getEffectiveDocumentDirection();
  const viewportInlineSize = getViewportInlineSize();

  // Position calculation
  const top = window.scrollY + parentRect.bottom + 6;
  const parentInlineCenter = getRectInlineStart(parentRect, direction, viewportInlineSize) + parentRect.width / 2;
  let tooltipInlineStart = parentInlineCenter - tooltipRect.width / 2;

  // Screen boundary checks
  const padding = 10;
  if (tooltipInlineStart < padding) {
    tooltipInlineStart = padding;
  }
  if (tooltipInlineStart + tooltipRect.width > viewportInlineSize - padding) {
    tooltipInlineStart = viewportInlineSize - tooltipRect.width - padding;
  }

  const tooltipInlineGeometry: InlineGeometry = {
    inlineStart: tooltipInlineStart,
    inlineSize: tooltipRect.width,
  };
  const tooltipPhysicalLeft = getPhysicalLeftFromInlineStart(tooltipInlineGeometry, direction, viewportInlineSize);

  globalTooltip.style.top = `${top}px`;
  globalTooltip.style.left = `${window.scrollX + tooltipPhysicalLeft}px`;

  // Force reflow and animate opacity
  void globalTooltip.offsetWidth;
  globalTooltip.style.opacity = "1";

  // Set arrow pointer position dynamically
  const arrowInlineStart = parentInlineCenter - tooltipInlineStart;
  const arrowPhysicalLeft = direction === "rtl" ? tooltipRect.width - arrowInlineStart : arrowInlineStart;
  globalTooltip.style.setProperty("--arrow-left", `${arrowPhysicalLeft}px`);

  if (!scrollListenerAttached) {
    window.addEventListener("scroll", hideTooltip, true);
    scrollListenerAttached = true;
  }
}

function findIfaceTooltipContainer(target: EventTarget | null): HTMLElement | null {
  if (!(target instanceof Element)) return null;
  const container = target.closest(".cbi-tooltip-container") as HTMLElement | null;
  if (!container?.closest(IFACEBOX_SCOPE_SELECTOR)) return null;
  return container;
}

export function setupIfaceboxTooltips(): void {
  if (listenersBound) return;
  listenersBound = true;

  document.addEventListener(
    "mouseover",
    (e) => {
      const container = findIfaceTooltipContainer(e.target);
      if (!container) {
        if (activeContainer) hideTooltip();
        return;
      }
      showTooltipForContainer(container);
    },
    true,
  );

  document.addEventListener(
    "focusin",
    (e) => {
      const container = findIfaceTooltipContainer(e.target);
      if (container) {
        showTooltipForContainer(container);
      }
    },
    true,
  );

  document.addEventListener(
    "focusout",
    (e) => {
      if (activeContainer && e.target instanceof Node && activeContainer.contains(e.target)) {
        const nextFocus = e.relatedTarget as Node | null;
        if (!nextFocus || !activeContainer.contains(nextFocus)) {
          hideTooltip();
        }
      }
    },
    true,
  );
}
