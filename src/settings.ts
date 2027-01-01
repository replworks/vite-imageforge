export const DEFAULT_BASE_URL = "https://img.repl.net";
export const DEFAULT_PREFIX = "if-";

export interface ImageForgeOptions {
  /** The address of Image Forge. Default: `IMAGEFORGE_BASE_URL`, then `https://img.repl.net`. */
  baseUrl?: string;
  /** The service name registered with Image Forge. Default: `IMAGEFORGE_SERVICE`. When unset, original images are used. */
  service?: string;
  /** The prefix of the class tokens. Default: `if-`. */
  prefix?: string;
}

export interface ImageForgeSettings {
  baseUrl: string;
  service?: string;
  prefix: string;
}

export function resolveSettings(
  options: ImageForgeOptions,
  environment: Record<string, string | undefined>,
): ImageForgeSettings {
  return {
    baseUrl:
      options.baseUrl || environment.IMAGEFORGE_BASE_URL || DEFAULT_BASE_URL,
    service: (options.service ?? environment.IMAGEFORGE_SERVICE) || undefined,
    prefix: options.prefix || DEFAULT_PREFIX,
  };
}
