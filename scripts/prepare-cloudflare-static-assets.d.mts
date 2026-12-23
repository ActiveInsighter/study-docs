export const CLOUDFLARE_DYNAMIC_REDIRECT_LIMIT: 100;
export const CLOUDFLARE_STATIC_REDIRECT_LIMIT: 2000;
interface Rule {
  source: string;
  destination: string;
}
export function buildCloudflareRedirects(rewrites: Rule[], staticRedirects?: Rule[]): string;
export function buildMindMapLegacyRedirects(routes: Record<string, string>): Rule[];
export function buildChoiceAnalysisLegacyRedirects(): Rule[];
export function canonicalizeAssetNames(outputRoot: string): Promise<{ renamed: number; rewrites: Rule[] }>;
export function buildCloudflareHeaders(): string;
export function buildCloudflareAssetsIgnore(): string;
export function prepareCloudflareStaticAssets(outputRoot?: string): Promise<void>;
