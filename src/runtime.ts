import { DEFAULT_BASE_URL } from "./settings.js";
import {
  forgeSrcWithSettings,
  imageForgeWithSettings,
  type ImageForgeUrlOptions,
  type UrlSettings,
} from "./url-api.js";

export type { ImageForgeUrlOptions } from "./url-api.js";

// The plugin replaces this module with one that holds the resolved settings.
const settings: UrlSettings = { baseUrl: DEFAULT_BASE_URL };

export function imageForge(
  path: string | null | undefined,
  options: ImageForgeUrlOptions = {},
): string | null {
  return imageForgeWithSettings(path, options, settings);
}

/** @internal Called by rewritten JSX. */
export function forgeSrc<T>(src: T, options: ImageForgeUrlOptions): T | string {
  return forgeSrcWithSettings(src, options, settings);
}
