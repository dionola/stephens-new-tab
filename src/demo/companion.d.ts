// Types for the companion's browser-safe modules used by the demo.
declare module "*/companion/lib/router.mjs" {
  export function createRouter(p: any): (req: {
    method: string;
    url: URL;
    body: () => Promise<any>;
    signal?: AbortSignal;
  }) => Promise<{ status: number; json?: any; stream?: AsyncIterable<unknown>; found: boolean }>;
}
declare module "*/companion/lib/mockCore.mjs" {
  export function createMockProviders(opts?: {
    base?: string;
    films?: unknown[];
    tracks?: unknown[];
    assetUrl?: (kind: string, id: string) => string;
    port?: number;
  }): any;
  export function mockAsset(kind: string, id: string): string;
}
