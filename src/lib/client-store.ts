"use client";

// Lightweight client-side persistence for wishlist & recently-viewed.
// Works for guests; syncs are broadcast via a window event so multiple
// components stay in sync within a tab.

const WISHLIST_KEY = "kdm_wishlist";
const RECENT_KEY = "kdm_recent";
const EVT = "kdm-store-change";

function read(key: string): string[] {
  if (typeof window === "undefined") return [];
  try {
    return JSON.parse(localStorage.getItem(key) || "[]");
  } catch {
    return [];
  }
}

function write(key: string, ids: string[]) {
  localStorage.setItem(key, JSON.stringify(ids));
  window.dispatchEvent(new CustomEvent(EVT, { detail: { key } }));
}

export const wishlist = {
  key: WISHLIST_KEY,
  all: () => read(WISHLIST_KEY),
  has: (id: string) => read(WISHLIST_KEY).includes(id),
  toggle: (id: string) => {
    const ids = read(WISHLIST_KEY);
    const next = ids.includes(id) ? ids.filter((x) => x !== id) : [id, ...ids];
    write(WISHLIST_KEY, next);
    return next.includes(id);
  },
  remove: (id: string) => write(WISHLIST_KEY, read(WISHLIST_KEY).filter((x) => x !== id)),
};

export const recentlyViewed = {
  key: RECENT_KEY,
  all: () => read(RECENT_KEY),
  push: (id: string) => {
    const ids = read(RECENT_KEY).filter((x) => x !== id);
    write(RECENT_KEY, [id, ...ids].slice(0, 12));
  },
};

export const STORE_EVENT = EVT;
