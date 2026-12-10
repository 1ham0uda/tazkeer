import { describe, expect, it } from "vitest";
import { counterLabel } from "@tazkeer/core/tasbih/label";

describe("tasbih counter label", () => {
  it("shows the first counter's default name in the current language", () => {
    expect(counterLabel({ id: "main", label: "Tasbih" }, "تسبيح")).toBe("تسبيح");
    expect(counterLabel({ id: "main", label: "تسبيح" }, "Tasbih")).toBe("Tasbih");
  });
  it("keeps names the person typed", () => {
    expect(counterLabel({ id: "main", label: "TEST_TEXT_DO_NOT_SHIP" }, "تسبيح")).toBe("TEST_TEXT_DO_NOT_SHIP");
    expect(counterLabel({ id: "x1", label: "Tasbih" }, "تسبيح")).toBe("Tasbih");
  });
});
