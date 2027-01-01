// This module is also embedded in the virtual runtime module, so it must not import anything.

export interface ImageForgeUrlOptions {
  w?: number | string | null;
  h?: number | string | null;
  fit?: string | null;
  q?: number | string | null;
  f?: string | null;
}

export interface UrlSettings {
  baseUrl: string;
  service?: string;
}

const optionOrder = ["w", "h", "fit", "q", "f"] as const;

/** The URL of a path for a direct call: a Forge URL when a width and a service are given. */
export function imageForgeWithSettings(
  path: string | null | undefined,
  options: ImageForgeUrlOptions,
  settings: UrlSettings,
): string | null {
  if (!path) {
    return null;
  }

  if (/^(?:https?:|data:|blob:|\/\/)/i.test(path)) {
    return path;
  }

  const rootPath = path.startsWith("/") ? path : `/${path}`;
  if (options.w == null || !settings.service) {
    return rootPath;
  }

  const query = optionOrder
    .filter((name) => options[name] != null)
    .map((name) => `${name}=${String(options[name])}`)
    .join("&");
  const source = rootPath.replace(/#.*$/s, "");
  const separator = source.includes("?") ? "&" : "?";

  return `${settings.baseUrl}/${settings.service}${source}${separator}${query}`;
}

/** The `src` of a rewritten element: only a path that starts with a single `/` changes. */
export function forgeSrcWithSettings<T>(
  src: T,
  options: ImageForgeUrlOptions,
  settings: UrlSettings,
): T | string {
  return settings.service && typeof src === "string" && /^\/(?!\/)/.test(src)
    ? imageForgeWithSettings(src, options, settings)!
    : src;
}
