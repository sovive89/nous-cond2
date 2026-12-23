export function getOccupancyPercentage(currentUsage: number, capacity: number): number {
  if (capacity <= 0) return 0;
  return Math.min(100, Math.max(0, (currentUsage / capacity) * 100));
}

export function visibleOccupancyAreas<T extends { reservation_only: boolean }>(areas: T[]): T[] {
  return areas.filter((area) => !area.reservation_only);
}
