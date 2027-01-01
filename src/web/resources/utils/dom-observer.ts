/**
 * Shared document.body DOM mutation dispatcher.
 * Consolidates childList observation across theme utilities into a single
 * MutationObserver with microtask batching to prevent observer multiplication
 * and synchronous layout thrashing.
 */

export interface DomMutationSubscriber {
  onAdded?: (elements: ReadonlySet<Element>) => void;
  onRemoved?: (elements: ReadonlySet<Element>) => void;
  onAny?: () => void;
}

const subscribers = new Set<DomMutationSubscriber>();
let observer: MutationObserver | null = null;
let flushScheduled = false;
let pendingAdded = new Set<Element>();
let pendingRemoved = new Set<Element>();
let pendingAny = false;

function flushMutations(): void {
  flushScheduled = false;
  const added = pendingAdded;
  const removed = pendingRemoved;
  const hadAny = pendingAny;

  pendingAdded = new Set<Element>();
  pendingRemoved = new Set<Element>();
  pendingAny = false;

  if (!hadAny && added.size === 0 && removed.size === 0) return;

  for (const subscriber of subscribers) {
    try {
      if (added.size > 0 && subscriber.onAdded) {
        subscriber.onAdded(added);
      }
      if (removed.size > 0 && subscriber.onRemoved) {
        subscriber.onRemoved(removed);
      }
      if (hadAny && subscriber.onAny) {
        subscriber.onAny();
      }
    } catch (error) {
      console.error("Fluent DOM observer subscriber error:", error);
    }
  }
}

function ensureObserver(): void {
  if (observer || typeof MutationObserver === "undefined" || !document.body) return;

  observer = new MutationObserver((mutations) => {
    for (const mutation of mutations) {
      if (mutation.type !== "childList") continue;
      if (mutation.addedNodes.length > 0 || mutation.removedNodes.length > 0) {
        pendingAny = true;
      }
      for (const node of mutation.addedNodes) {
        if (node instanceof Element) {
          pendingAdded.add(node);
        }
      }
      for (const node of mutation.removedNodes) {
        if (node instanceof Element) {
          pendingRemoved.add(node);
        }
      }
    }

    if (!flushScheduled && (pendingAny || pendingAdded.size > 0 || pendingRemoved.size > 0)) {
      flushScheduled = true;
      queueMicrotask(flushMutations);
    }
  });

  observer.observe(document.body, {
    childList: true,
    subtree: true,
  });
}

export function observeDomMutations(subscriber: DomMutationSubscriber): () => void {
  subscribers.add(subscriber);
  ensureObserver();

  return () => {
    subscribers.delete(subscriber);
    if (subscribers.size === 0 && observer) {
      observer.disconnect();
      observer = null;
    }
  };
}
