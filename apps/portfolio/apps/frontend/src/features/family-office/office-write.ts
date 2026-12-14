type OfficeStorage = Pick<Storage, "getItem" | "setItem" | "removeItem">;

export function writeOffice(store: OfficeStorage, rows: [string, unknown][]) {
  const records = rows.map(([key, data]) => ({ key, value: JSON.stringify(data), prior: store.getItem(key) }));
  const written: typeof records = [];
  try {
    for (const row of records) {
      if (row.prior === row.value) continue;
      store.setItem(row.key, row.value);
      written.push(row);
    }
  } catch (error) {
    for (const { key, prior } of written.reverse()) {
      if (prior === null) store.removeItem(key);
      else store.setItem(key, prior);
    }
    throw error;
  }
  if (typeof window !== "undefined")
    for (const { key } of written) {
      window.dispatchEvent(new CustomEvent("familybizness:record-updated", { detail: { key } }));
    }
}
