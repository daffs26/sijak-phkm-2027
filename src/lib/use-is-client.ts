"use client";

import { useSyncExternalStore } from "react";

const emptySubscribe = () => () => {};

/**
 * Mengembalikan true saat kode sudah berjalan di browser, false saat SSR.
 * Menghindari setState di dalam useEffect dan menjaga kesesuaian hidrasi React 19.
 */
export function useIsClient(): boolean {
  return useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );
}
