import assert from "node:assert/strict";
import { test } from "node:test";
import { Response } from "express";
import { frontendConfig } from "./config.js";

const resWithConfig = (general: Record<string, unknown> | null): Response =>
  ({
    locals: general ? { config: { general } } : {},
  }) as unknown as Response;

test("frontendConfig leaves UI elements visible when hide_* keys are absent", () => {
  const config = frontendConfig(resWithConfig({ domain: "example.com" }));
  assert.equal(config.hideFediverse, false);
  assert.equal(config.hideOpenStreetMap, false);
});

test("frontendConfig hides UI elements when hide_* keys are true", () => {
  const config = frontendConfig(
    resWithConfig({
      domain: "example.com",
      is_federated: true,
      hide_fediverse: true,
      hide_openstreetmap: true,
    }),
  );
  assert.equal(config.hideFediverse, true);
  assert.equal(config.hideOpenStreetMap, true);
  // Hiding the Fediverse address must not switch off federation.
  assert.equal(config.isFederated, true);
});

test("frontendConfig defaults hide_* to false when there is no config", () => {
  const config = frontendConfig(resWithConfig(null));
  assert.equal(config.hideFediverse, false);
  assert.equal(config.hideOpenStreetMap, false);
});
