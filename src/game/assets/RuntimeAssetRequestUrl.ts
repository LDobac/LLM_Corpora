const CANONICAL_RUNTIME_ASSET_PREFIX = '/assets/runtime/';

export function resolveRuntimeAssetRequestUrl(
  url: string,
  baseUrl: string = import.meta.env.BASE_URL,
): string {
  if (!url.startsWith(CANONICAL_RUNTIME_ASSET_PREFIX)) return url;

  const normalizedBaseUrl = baseUrl === ''
    ? './'
    : baseUrl.endsWith('/')
      ? baseUrl
      : `${baseUrl}/`;
  return `${normalizedBaseUrl}${url.slice(1)}`;
}
