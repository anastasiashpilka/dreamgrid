

let _pendingTrackerFilter: string | null = null;

export function setPendingTrackerFilter(category: string): void {
  _pendingTrackerFilter = category;
}

export function consumePendingTrackerFilter(): string | null {
  const val = _pendingTrackerFilter;
  _pendingTrackerFilter = null;
  return val;
}
