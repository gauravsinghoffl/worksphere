
import { describe, it, expect } from "vitest";
import { generateAIResponse } from "../src/services/ai.service.js";

describe("AI service", () => {
  it("returns a response from the mock provider", async () => {
    const result = await generateAIResponse({
      message: "Summarize my project",
    });

    expect(result.provider).toBe("mock");
    expect(result.answer).toContain("Summarize my project");
    expect(result.citations).toEqual([]);
  });

  it("rejects an empty message", async () => {
    await expect(
      generateAIResponse({ message: "" })
    ).rejects.toThrow();
  });

  it("rejects messages longer than 2000 characters", async () => {
    await expect(
      generateAIResponse({ message: "a".repeat(2001) })
    ).rejects.toThrow();
  });
});
