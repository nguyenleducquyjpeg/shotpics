"use client";

import { useEffect, useState, type ReactNode } from "react";

interface MasonryGridProps<T> {
  items: T[];
  getKey: (item: T) => string;
  renderItem: (item: T, index: number) => ReactNode;
  maxCols?: 4;
}

/**
 * iOS Safari-safe responsive masonry grid using flexbox columns instead of CSS column-count.
 * Prevents WebKit memory spikes & column-reflow crashes on iPhone / Messenger browsers.
 */
export function MasonryGrid<T>({
  items,
  getKey,
  renderItem,
}: MasonryGridProps<T>) {
  const [colCount, setColCount] = useState(2);

  useEffect(() => {
    function updateCols() {
      const w = window.innerWidth;
      if (w >= 1024) setColCount(4);
      else if (w >= 640) setColCount(3);
      else setColCount(2);
    }
    updateCols();
    window.addEventListener("resize", updateCols);
    return () => window.removeEventListener("resize", updateCols);
  }, []);

  const columns: { item: T; index: number }[][] = Array.from(
    { length: colCount },
    () => []
  );

  items.forEach((item, index) => {
    columns[index % colCount].push({ item, index });
  });

  return (
    <div className="flex items-start gap-2.5 sm:gap-3">
      {columns.map((col, colIdx) => (
        <div key={colIdx} className="flex min-w-0 flex-1 flex-col gap-2.5 sm:gap-3">
          {col.map(({ item, index }) => (
            <div key={getKey(item)}>{renderItem(item, index)}</div>
          ))}
        </div>
      ))}
    </div>
  );
}
