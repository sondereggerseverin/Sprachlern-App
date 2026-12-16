import { describe, expect, it } from "vitest";
import { pickVoice, type TtsVoice } from "./voice";

const v = (identifier: string, language: string, quality = "Default"): TtsVoice => ({ identifier, name: identifier, language, quality });

describe("pickVoice", () => {
  const android = [
    v("de-de-x-deb-local", "de-DE", "Enhanced"),
    v("es-us-x-esd-local", "es-US", "Enhanced"),
    v("es-es-x-eed-network", "es-ES", "Enhanced"),
    v("es-es-x-eea-local", "es-ES", "Enhanced"),
    v("es-ES-language", "es-ES"),
  ];

  it("prefers the exact locale and offline enhanced voices", () => {
    expect(pickVoice(android, ["es-ES"])).toEqual({ voice: android[3], exactLocale: true });
  });

  it("follows the locale preference order for Latin America", () => {
    expect(pickVoice(android, ["es-MX", "es-US", "es-419"])?.voice.identifier).toBe("es-us-x-esd-local");
  });

  it("falls back to another variant of the same language", () => {
    const choice = pickVoice([v("es-es-x-eea-local", "es-ES")], ["es-MX", "es-US"]);
    expect(choice).toEqual({ voice: expect.objectContaining({ language: "es-ES" }), exactLocale: false });
  });

  it("never picks a voice of another language", () => {
    expect(pickVoice([v("de-de-x-deb-local", "de-DE", "Enhanced")], ["es-ES"])).toBeNull();
  });

  it("avoids robotic iOS voices", () => {
    const ios = [
      v("com.apple.eloquence.es-ES.Eddy", "es-ES"),
      v("com.apple.voice.compact.es-ES.Monica", "es-ES"),
      v("com.apple.voice.enhanced.es-ES.Monica", "es-ES", "Enhanced"),
    ];
    expect(pickVoice(ios, ["es-ES"])?.voice.identifier).toBe("com.apple.voice.enhanced.es-ES.Monica");
  });

  it("handles underscore tags", () => {
    expect(pickVoice([v("x", "es_MX")], ["es-MX"])?.exactLocale).toBe(true);
  });
});
