/** "Two-Handed, Resist (Ballistic 1, Blade 1)" as its parts: a comma inside brackets doesn't split. */
export function splitList(text: string): string[] {
  const out: string[] = [];
  let depth = 0;
  let current = "";
  for (const char of text) {
    if (char === "(") depth += 1;
    if (char === ")") depth = Math.max(0, depth - 1);
    if (char === "," && depth === 0) {
      out.push(current);
      current = "";
    } else current += char;
  }
  return [...out, current].map((part) => part.trim()).filter(Boolean);
}
