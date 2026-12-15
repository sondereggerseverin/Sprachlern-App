import { describe, expect, it } from "vitest";
import { z } from "zod";
import * as app from "../../../packages/schema/src/studio";
import * as fn from "./schemas";

describe("studio contract", () => {
  it("is identical in the app and the edge function", () => {
    for (const name of ["StudioRequestSchema", "PartnerReplySchema", "HintSchema", "ReviewSchema"] as const) {
      expect(z.toJSONSchema(fn[name]), name).toEqual(z.toJSONSchema(app[name]));
    }
  });
});
