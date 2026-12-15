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

test("frontendConfig uses the default footer when footer_html is absent", () => {
  const config = frontendConfig(resWithConfig({ domain: "example.com" }));
  assert.equal(config.customFooter, false);
  assert.equal(config.footerHtml, null);
});

test("frontendConfig uses the default footer when there is no config", () => {
  const config = frontendConfig(resWithConfig(null));
  assert.equal(config.customFooter, false);
  assert.equal(config.footerHtml, null);
});

test("frontendConfig substitutes placeholders in footer_html", () => {
  const config = frontendConfig(
    resWithConfig({
      domain: "example.com",
      site_name: "My Events",
      footer_html:
        "<b>{{siteName}}</b> on Gathio {{ version }} &amp; {{version}}",
    }),
  );
  assert.equal(config.customFooter, true);
  assert.equal(
    config.footerHtml,
    `<b>My Events</b> on Gathio ${config.version} &amp; ${config.version}`,
  );
});

test("frontendConfig hides the footer line when footer_html is empty", () => {
  const config = frontendConfig(
    resWithConfig({ domain: "example.com", footer_html: "" }),
  );
  assert.equal(config.customFooter, true);
  assert.equal(config.footerHtml, "");
});
