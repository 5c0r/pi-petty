import { expect, test } from "bun:test";
import { matchesPetKey, truncatePetLine } from "./pet-compat";

test("menu keys match legacy, Kitty, and host-configured navigation", () => {
	expect(matchesPetKey("\x1b[A", "up")).toBe(true);
	expect(matchesPetKey("\x1bOB", "down")).toBe(true);
	expect(matchesPetKey("\x1b[1;1C", "right")).toBe(true);
	expect(matchesPetKey("\x1b[1;5A", "up")).toBe(false);
	expect(matchesPetKey("\x1b[13;1u", "enter")).toBe(true);
	expect(matchesPetKey("\x1b[27;1u", "escape")).toBe(true);
	expect(matchesPetKey("r", "r")).toBe(true);

	const ompKeybindings = {
		matchesId: (id: string, action: string) => id === "up" && action === "tui.select.up",
	};
	const piKeybindings = {
		matches: (data: string, action: string) => data === "x" && action === "tui.select.down",
	};
	expect(matchesPetKey("\x1b[A", "up", ompKeybindings)).toBe(true);
	expect(matchesPetKey("x", "down", piKeybindings)).toBe(true);
});

test("menu clipping respects terminal columns, graphemes, and SGR styling", () => {
	expect(truncatePetLine("ab界", 3)).toBe("ab");
	expect(truncatePetLine("A👨‍👩‍👧‍👦B", 3)).toBe("A👨‍👩‍👧‍👦");
	expect(truncatePetLine("\x1b[31m猫猫\x1b[39m", 2)).toBe("\x1b[31m猫\x1b[0m");
});
