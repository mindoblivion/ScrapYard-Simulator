/** Test helper: read a repo file (relative to src/ui/__tests__) from disk.
 * vitest stubs CSS imports to '' (even with ?raw), and the web tsconfig has no
 * Node types, so node:fs is loaded untyped. */
export async function readSource(rel: string): Promise<string> {
  const fs = (await import(/* @vite-ignore */ 'node:fs' as string)) as {
    readFileSync: (p: URL, enc: string) => string;
  };
  return fs.readFileSync(new URL(rel, import.meta.url), 'utf8');
}
