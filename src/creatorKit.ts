// The creator kit (decisions of 19 December 2026; wording drafted in the "Whisperspace creator
// kit terms" doc): rules as the Whisperspace SRD under CC BY 4.0, the badge and setting names under
// the Whisperspace Badge Licence, both from Stuart personally. What the builder's export adds to a
// module: a footer on every page (on unless turned off), and on the first page the licence notice
// and the "Compatible with Whisperspace" badge (on unless turned off).
//
// CREATOR_KIT_LIVE: on since 20 December 2026 (Stuart's go-ahead; the lawyer's read of the licence
// wording waits until pre-release). Turning it off stops the export printing the notice and badge.
import { CREATOR_BADGE } from "./creatorBadge";

export { CREATOR_BADGE } from "./creatorBadge";

export const CREATOR_KIT_LIVE = true;

export const CREATOR_LICENSOR = "Stuart Pringle";
export const BADGE_LICENCE_VERSION = "1.0";
export const SRD_VERSION = "1.0";
/** The kit page (badge files, credit lines, the module builder, style guide). */
export const CREATOR_KIT_URL = "https://whisperspace.com/creators";
/** The licences, each version at its own address under it (/licence/badge-1-0, /licence/srd-1-0). */
export const CREATOR_LICENCE_URL = "https://whisperspace.com/licence";

/** The badge's ink: dark on light backgrounds, light on dark ones (never recoloured otherwise). */
export const BADGE_INK = { dark: "#0b1220", light: "#ffffff" } as const;
/** Smallest the badge may print: 20 mm wide. */
export const BADGE_MIN_WIDTH_MM = 20;

/** "{title} · v{version} · Made with Whisperspace · whisperspace.com" (no version: left out). */
export function moduleFooterText(title: string, version?: string | null): string {
  return [title, version ? `v${version.replace(/^v/i, "")}` : null, "Made with Whisperspace", "whisperspace.com"].filter(Boolean).join(" · ");
}

/** The Badge Licence notice for a product (its section 3). */
export function creatorNotice(title: string, creator?: string | null): string {
  return `${title} is an independent production by ${creator?.trim() || "its creator"} and is not affiliated with ${CREATOR_LICENSOR}. It uses the Whisperspace Badge Licence ${BADGE_LICENCE_VERSION}. Whisperspace is a trademark of ${CREATOR_LICENSOR}.`;
}

/** The SRD credit line (CC BY 4.0 attribution). */
export function srdCredit(): string {
  return `This work includes material from the Whisperspace System Reference Document ${SRD_VERSION} by ${CREATOR_LICENSOR}, available at ${CREATOR_LICENCE_URL}, licensed under the Creative Commons Attribution 4.0 International licence (CC BY 4.0).`;
}

/** The badge as an SVG file, in one ink. */
export function creatorBadgeSvg(ink: string = BADGE_INK.dark): string {
  const { width, height, paths } = CREATOR_BADGE;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}" role="img" aria-label="Compatible with Whisperspace">${paths.map((d) => `<path d="${d}" fill="${ink}"/>`).join("")}</svg>`;
}
