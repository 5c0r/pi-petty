const menuKeybindings = {
	up: "tui.select.up",
	down: "tui.select.down",
	enter: "tui.select.confirm",
	escape: "tui.select.cancel",
} as const;

const kittyArrow = /^\x1b\[1;1(?::1)?([ABCD])$/;
const sgr = /\x1b\[[\d;:]*m/y;
const graphemes = new Intl.Segmenter(undefined, { granularity: "grapheme" });
const combiningMark = /^\p{Mark}$/u;
const emojiPresentation = /\p{Emoji_Presentation}/u;
const emojiVariation = /\uFE0F/u;
const extendedPictographic = /\p{Extended_Pictographic}/u;
const wideRanges = [
	[0x1100, 0x115f],
	[0x231a, 0x231b],
	[0x2329, 0x232a],
	[0x2e80, 0xa4cf],
	[0xac00, 0xd7a3],
	[0xf900, 0xfaff],
	[0xfe10, 0xfe19],
	[0xfe30, 0xfe6f],
	[0xff00, 0xff60],
	[0xffe0, 0xffe6],
	[0x16fe0, 0x16fe4],
	[0x17000, 0x187f7],
	[0x18800, 0x18cd5],
	[0x18d00, 0x18d08],
	[0x1b000, 0x1b2fb],
	[0x1f200, 0x1f251],
	[0x20000, 0x3fffd],
] as const;

type HostKeybindings = {
	matches?: (data: string, action: string) => boolean;
	matchesId?: (id: string, action: string) => boolean;
};

function isWideCodePoint(codePoint: number): boolean {
	let low = 0;
	let high: number = wideRanges.length;
	while (low < high) {
		const middle = (low + high) >>> 1;
		const range = wideRanges[middle];
		if (codePoint < range[0]) high = middle;
		else if (codePoint > range[1]) low = middle + 1;
		else return true;
	}
	return false;
}

function graphemeWidth(grapheme: string): number {
	let width = 0;
	for (const character of grapheme) {
		const codePoint = character.codePointAt(0)!;
		if (codePoint === 0x20e3) return 2;
		if (codePoint === 0x200d || codePoint === 0xfe0e || codePoint === 0xfe0f || combiningMark.test(character)) continue;
		if (isWideCodePoint(codePoint) || emojiPresentation.test(character)) return 2;
		width = 1;
	}
	return width && emojiVariation.test(grapheme) && extendedPictographic.test(grapheme) ? 2 : width;
}

function keyId(data: string): string | undefined {
	switch (data) {
		case "\r":
		case "\n":
		case "\x1b[13;1u":
			return "enter";
		case "\x1b":
		case "\x1b[27;1u":
			return "escape";
		case "\x7f":
		case "\x08":
		case "\x1b[127;1u":
			return "backspace";
		case "\x1b[A":
		case "\x1bOA":
			return "up";
		case "\x1b[B":
		case "\x1bOB":
			return "down";
		case "\x1b[C":
		case "\x1bOC":
			return "right";
		case "\x1b[D":
		case "\x1bOD":
			return "left";
		case "r":
		case "\x1b[114;1u":
			return "r";
	}
	const match = kittyArrow.exec(data);
	if (!match) return undefined;
	switch (match[1]) {
		case "A": return "up";
		case "B": return "down";
		case "C": return "right";
		case "D": return "left";
	}
	return undefined;
}

/** Match the common menu keys without importing the removed upstream pi-tui package. */
export function matchesPetKey(data: string, key: string, keybindings?: unknown): boolean {
	const id = keyId(data);
	const action = menuKeybindings[key as keyof typeof menuKeybindings];
	if (action && keybindings && typeof keybindings === "object") {
		const bindings = keybindings as HostKeybindings;
		if (id && typeof bindings.matchesId === "function" && bindings.matchesId(id, action)) return true;
		if (typeof bindings.matches === "function" && bindings.matches(data, action)) return true;
	}
	return id === key;
}

/** Clip a row by terminal cells while keeping complete graphemes and ANSI SGR codes. */
export function truncatePetLine(text: string, width: number): string {
	const maxWidth = Math.max(0, Math.floor(width));
	let columns = 0;
	let end = 0;
	let skipUntil = 0;
	let sawSgr = false;
	for (const { index, segment } of graphemes.segment(text)) {
		if (index < skipUntil) continue;
		if (segment.charCodeAt(0) === 0x1b) {
			sgr.lastIndex = index;
			const match = sgr.exec(text);
			if (match) {
				end = sgr.lastIndex;
				skipUntil = end;
				sawSgr = true;
				continue;
			}
		}
		const segmentWidth = graphemeWidth(segment);
		if (columns + segmentWidth > maxWidth) {
			return text.slice(0, index) + (sawSgr ? "\x1b[0m" : "");
		}
		columns += segmentWidth;
		end = index + segment.length;
	}
	return end === text.length ? text : text.slice(0, end);
}
