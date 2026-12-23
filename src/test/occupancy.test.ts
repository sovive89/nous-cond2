import { describe, expect, it } from "vitest";

import { getOccupancyPercentage, visibleOccupancyAreas } from "@/lib/occupancy";

describe("Ocupação", () => {
  it("calcula a ocupação demonstrativa da academia como 48%", () => {
    expect(getOccupancyPercentage(12, 25)).toBe(48);
  });

  it("não calcula divisão por zero quando a capacidade é zero", () => {
    expect(getOccupancyPercentage(0, 0)).toBe(0);
  });

  it("remove áreas de uso exclusivamente reservado dos indicadores", () => {
    const areas = [
      { name: "Academia", reservation_only: false },
      { name: "Salão de Festas", reservation_only: true },
    ];
    expect(visibleOccupancyAreas(areas)).toEqual([{ name: "Academia", reservation_only: false }]);
  });
});
