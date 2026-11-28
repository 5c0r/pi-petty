/**
 * Ambient declarations for host-resolved modules.
 *
 * The entry imports getAgentDir from the Pi coding-agent root: Pi resolves it
 * natively, and OMP remaps the earendil-works scope to its bundled host copy.
 * TUI compatibility helpers are implemented locally; no Pi TUI module is
 * imported because its component API is not provided by OMP.
 *
 * This dir intentionally carries no node_modules, so tsc needs these
 * minimal shapes.
 */


declare module "@earendil-works/pi-coding-agent" {
	export function getAgentDir(): string;
}

/** Narrow Node filesystem surface shared by both host runtimes. */
declare module "node:fs" {
	export const constants: { O_RDONLY: number; O_NONBLOCK: number };
	export function openSync(path: string, flags: number): number;
	export function closeSync(fd: number): void;
	export function fstatSync(fd: number): { size: number; isFile(): boolean };
	export function readSync(fd: number, buffer: Uint8Array, offset: number, length: number, position: number | null): number;
	export function readFileSync(path: string, encoding: "utf8"): string;
	export function mkdirSync(path: string, options: { recursive: true; mode?: number }): string | undefined;
	export function mkdtempSync(prefix: string): string;
	export function writeFileSync(path: string, data: string, options: { encoding: "utf8"; mode?: number }): void;
	export function renameSync(from: string, to: string): void;
	export function rmSync(path: string, options: { recursive?: boolean; force?: boolean }): void;
}
declare module "node:path" {
	export function join(...paths: string[]): string;
}

declare var process: { stdout: { rows?: number; columns?: number } };
