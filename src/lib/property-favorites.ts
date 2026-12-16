export type SavedFavorite = {
  id: string;
  addedAt: number;
};

export const PROPERTY_FAVORITES_STORAGE_KEY = "jido-favorites";

export function normalizePropertyFavorites(
  favorites: SavedFavorite[]
): SavedFavorite[] {
  const byId = new Map<string, SavedFavorite>();
  for (const item of favorites) {
    if (!item?.id) continue;
    const existing = byId.get(item.id);
    if (!existing) {
      byId.set(item.id, item);
      continue;
    }
    byId.set(item.id, {
      id: item.id,
      addedAt: Math.max(existing.addedAt, item.addedAt),
    });
  }
  return [...byId.values()];
}

export function readPropertyFavorites(): SavedFavorite[] {
  if (typeof window === "undefined") return [];
  try {
    const saved = localStorage.getItem(PROPERTY_FAVORITES_STORAGE_KEY);
    if (!saved) return [];
    const parsed = JSON.parse(saved);
    if (!Array.isArray(parsed)) return [];
    const items = parsed.flatMap((item) => {
      if (typeof item === "string") return [{ id: item, addedAt: 0 }];
      if (item && typeof item === "object" && typeof item.id === "string") {
        return [
          {
            id: item.id,
            addedAt: typeof item.addedAt === "number" ? item.addedAt : 0,
          },
        ];
      }
      return [];
    });
    return normalizePropertyFavorites(items);
  } catch {
    return [];
  }
}

export function writePropertyFavorites(favorites: SavedFavorite[]) {
  if (typeof window === "undefined") return;
  const normalized = normalizePropertyFavorites(favorites);
  localStorage.setItem(
    PROPERTY_FAVORITES_STORAGE_KEY,
    JSON.stringify(normalized)
  );
}

const favoriteListeners = new Set<() => void>();

function onStorageSync(event: StorageEvent) {
  if (
    event.key !== PROPERTY_FAVORITES_STORAGE_KEY &&
    event.key !== null
  ) {
    return;
  }
  notifyPropertyFavoritesChange();
}

export function subscribePropertyFavorites(listener: () => void) {
  favoriteListeners.add(listener);
  if (typeof window !== "undefined") {
    window.addEventListener("storage", onStorageSync);
  }
  return () => {
    favoriteListeners.delete(listener);
    if (typeof window !== "undefined" && favoriteListeners.size === 0) {
      window.removeEventListener("storage", onStorageSync);
    }
  };
}

export function notifyPropertyFavoritesChange() {
  refreshClientSnapshotCache();
  for (const listener of favoriteListeners) {
    listener();
  }
}

const PROPERTY_FAVORITES_SERVER_SNAPSHOT: SavedFavorite[] = [];

let cachedClientSnapshot: SavedFavorite[] = PROPERTY_FAVORITES_SERVER_SNAPSHOT;
let cachedClientSnapshotKey = "";

function refreshClientSnapshotCache() {
  const next = readPropertyFavorites();
  const key = JSON.stringify(next);
  if (key === cachedClientSnapshotKey) {
    return cachedClientSnapshot;
  }
  cachedClientSnapshotKey = key;
  cachedClientSnapshot = next;
  return cachedClientSnapshot;
}

export function getPropertyFavoritesSnapshot(): SavedFavorite[] {
  if (typeof window === "undefined") {
    return PROPERTY_FAVORITES_SERVER_SNAPSHOT;
  }
  return refreshClientSnapshotCache();
}

export function getPropertyFavoritesServerSnapshot(): SavedFavorite[] {
  return PROPERTY_FAVORITES_SERVER_SNAPSHOT;
}