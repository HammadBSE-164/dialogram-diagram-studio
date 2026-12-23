import { describe, expect, it } from "vitest";
import { hasMeaningfulText } from "@/lib/message-validation";

describe("Chat message validation", () => {
  it("rejects punctuation-only placeholders", () => {
    expect(hasMeaningfulText("...")).toBe(false);
    expect(hasMeaningfulText("???")).toBe(false);
    expect(hasMeaningfulText("---")).toBe(false);
    expect(hasMeaningfulText("👍")).toBe(false);
    expect(hasMeaningfulText("   ")).toBe(false);
  });

  it("accepts messages containing words or numbers", () => {
    expect(hasMeaningfulText("Describe the actors")).toBe(true);
    expect(hasMeaningfulText("2 students order food")).toBe(true);
    expect(hasMeaningfulText("...and then the rider delivers it")).toBe(true);
  });
});
