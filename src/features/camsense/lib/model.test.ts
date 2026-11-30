import { describe, it, expect } from "vitest";
import { precisionFromSearch } from "./model";

describe("precisionFromSearch", () => {
  it("reads fp32 or fp16 from the query string", () => {
    expect(precisionFromSearch("?camsense-precision=fp32")).toBe("fp32");
    expect(precisionFromSearch("?a=1&camsense-precision=fp16")).toBe("fp16");
  });

  it("ignores a missing or unknown value", () => {
    expect(precisionFromSearch("")).toBeUndefined();
    expect(precisionFromSearch("?camsense-precision=int4")).toBeUndefined();
  });
});
