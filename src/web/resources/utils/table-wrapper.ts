import { observeDomMutations } from "./dom-observer";

const TABLE_SELECTOR = "table.table, table.cbi-section-table, div.table, div.cbi-section-table";
let tableWrappersInitialized = false;

function wrapTable(table: HTMLElement): void {
  const parent = table.parentElement;

  if (!parent || parent.classList.contains("table-wrapper")) {
    return;
  }

  const wrapper = document.createElement("div");
  wrapper.className = "table-wrapper";
  parent.insertBefore(wrapper, table);
  wrapper.append(table);
}

function wrapTables(root: ParentNode): void {
  if (root instanceof HTMLElement && root.matches(TABLE_SELECTOR)) {
    wrapTable(root);
  }

  root.querySelectorAll<HTMLElement>(TABLE_SELECTOR).forEach((table) => {
    wrapTable(table);
  });
}

function cleanupEmptyWrappers(): void {
  document.querySelectorAll<HTMLElement>(".table-wrapper").forEach((wrapper) => {
    if (wrapper.childElementCount === 0 && wrapper.textContent?.trim() === "") {
      wrapper.remove();
    }
  });
}

export function setupTableWrappers(): void {
  if (!document.body || tableWrappersInitialized) {
    return;
  }
  tableWrappersInitialized = true;

  wrapTables(document);

  observeDomMutations({
    onAdded: (added) => {
      for (const el of added) {
        if (el.isConnected) {
          wrapTables(el);
        }
      }
    },
    onRemoved: (removed) => {
      let sawTable = false;
      for (const el of removed) {
        if ((el instanceof HTMLElement && el.matches(TABLE_SELECTOR)) || el.querySelector(TABLE_SELECTOR)) {
          sawTable = true;
          break;
        }
      }
      if (sawTable) {
        cleanupEmptyWrappers();
      }
    },
  });
}
