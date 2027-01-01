import { describe, expect, it } from "vitest";
import { resolveSettings } from "../src/settings.js";

describe("resolveSettings", () => {
  it("applies defaults", () => {
    expect(resolveSettings({}, {})).toEqual({
      baseUrl: "https://img.repl.net",
      service: undefined,
      prefix: "if-",
    });
  });

  it("prefers options to the environment and treats an empty service as unset", () => {
    const environment = {
      IMAGEFORGE_BASE_URL: "https://env.test",
      IMAGEFORGE_SERVICE: "env",
    };
    expect(resolveSettings({}, environment)).toMatchObject({
      baseUrl: "https://env.test",
      service: "env",
    });
    expect(
      resolveSettings(
        { baseUrl: "https://option.test", service: "option" },
        environment,
      ),
    ).toMatchObject({ baseUrl: "https://option.test", service: "option" });
    expect(resolveSettings({ service: "" }, environment).service).toBe(
      undefined,
    );
    expect(
      resolveSettings({}, { IMAGEFORGE_SERVICE: "" }).service,
    ).toBeUndefined();
  });
});
