import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

import { diffManifests } from "../src/diff.js";
import { toMarkdown, toSummary } from "../src/format.js";
import { BREAKING_REASONS, type Manifest } from "../src/types.js";

const here = fileURLToPath(new URL(".", import.meta.url));
const fixture = (name: string): Manifest =>
  JSON.parse(readFileSync(`${here}/../fixtures/${name}`, "utf8")) as Manifest;

describe("diffManifests", () => {
  it("returns no changes on identical manifests", () => {
    const v1 = fixture("manifest-v1.json");
    const r = diffManifests(v1, JSON.parse(JSON.stringify(v1)));
    expect(r.changes).toEqual([]);
    expect(r.breaking).toBe(false);
  });

  it("flags v1 → v2-breaking as BREAKING with the expected reasons", () => {
    const r = diffManifests(fixture("manifest-v1.json"), fixture("manifest-v2-breaking.json"));
    expect(r.breaking).toBe(true);
    const reasons = r.changes.map((c) => c.reason);
    expect(reasons).toContain("bundle-purpose-changed");
    expect(reasons).toContain("bundle-expires-shortened");
    expect(reasons).toContain("item-hash-changed");
    expect(reasons).toContain("item-size-changed");
    expect(reasons).toContain("item-removed");
    expect(reasons).toContain("relationship-removed");
    expect(reasons).toContain("signature-removed");
  });

  it("v1 → v2-nonbreaking flagged as non-breaking with item-added + relationship-added + expires-extended", () => {
    const r = diffManifests(fixture("manifest-v1.json"), fixture("manifest-v2-nonbreaking.json"));
    expect(r.breaking).toBe(false);
    const reasons = r.changes.map((c) => c.reason);
    expect(reasons).toContain("bundle-subject-changed");
    expect(reasons).toContain("bundle-expires-extended");
    expect(reasons).toContain("item-added");
    expect(reasons).toContain("relationship-added");
    expect(r.added.items).toEqual(["tabletop-2026-05-10"]);
    expect(r.removed.items).toEqual([]);
  });

  it("flags bundle-version-changed as BREAKING", () => {
    const v1 = fixture("manifest-v1.json");
    const v2 = JSON.parse(JSON.stringify(v1)) as Manifest;
    v2.evidence_bundle_version = "0.2";
    const r = diffManifests(v1, v2);
    expect(r.changes.some((c) => c.reason === "bundle-version-changed")).toBe(true);
    expect(r.breaking).toBe(true);
  });

  it("flags signature-signer-changed as BREAKING", () => {
    const v1 = fixture("manifest-v1.json");
    const v2 = JSON.parse(JSON.stringify(v1)) as Manifest;
    v2.signature!.signer = "other@example.com";
    const r = diffManifests(v1, v2);
    expect(r.changes.some((c) => c.reason === "signature-signer-changed")).toBe(true);
    expect(r.breaking).toBe(true);
  });

  it("flags signature-added when a signature appears in v2 only", () => {
    const v1 = JSON.parse(JSON.stringify(fixture("manifest-v1.json"))) as Manifest;
    delete v1.signature;
    const v2 = fixture("manifest-v1.json");
    const r = diffManifests(v1, v2);
    expect(r.changes.some((c) => c.reason === "signature-added")).toBe(true);
    expect(r.breaking).toBe(false);
  });

  it("flags bundle-expires-removed and added", () => {
    const v1 = fixture("manifest-v1.json");
    const v2 = JSON.parse(JSON.stringify(v1)) as Manifest;
    delete v2.bundle.expires_at;
    expect(diffManifests(v1, v2).changes.some((c) => c.reason === "bundle-expires-removed")).toBe(true);

    const v3 = JSON.parse(JSON.stringify(v1)) as Manifest;
    delete v3.bundle.expires_at;
    const v4 = fixture("manifest-v1.json");
    expect(diffManifests(v3, v4).changes.some((c) => c.reason === "bundle-expires-added")).toBe(true);
  });

  it("throws on malformed inputs", () => {
    expect(() => diffManifests(null as unknown as Manifest, fixture("manifest-v1.json"))).toThrow();
    expect(() => diffManifests({ bundle: {} } as unknown as Manifest, fixture("manifest-v1.json"))).toThrow();
  });
});

describe("formatters", () => {
  it("toMarkdown highlights BREAKING when applicable", () => {
    const md = toMarkdown(diffManifests(fixture("manifest-v1.json"), fixture("manifest-v2-breaking.json")));
    expect(md).toContain("BREAKING");
    expect(md).toContain("Item content hash changed");
  });

  it("toMarkdown emits 'No changes.' on equivalent manifests", () => {
    const v1 = fixture("manifest-v1.json");
    expect(toMarkdown(diffManifests(v1, JSON.parse(JSON.stringify(v1))))).toContain("No changes");
  });

  it("toSummary returns 'no changes' or 'BREAKING N changes'", () => {
    const v1 = fixture("manifest-v1.json");
    expect(toSummary(diffManifests(v1, JSON.parse(JSON.stringify(v1))))).toBe("no changes");
    expect(toSummary(diffManifests(fixture("manifest-v1.json"), fixture("manifest-v2-breaking.json")))).toMatch(/^BREAKING \d+ changes$/);
  });
});

describe("BREAKING_REASONS catalogue", () => {
  it("includes the integrity-and-scope transitions", () => {
    expect(BREAKING_REASONS.has("item-hash-changed")).toBe(true);
    expect(BREAKING_REASONS.has("item-removed")).toBe(true);
    expect(BREAKING_REASONS.has("signature-removed")).toBe(true);
    expect(BREAKING_REASONS.has("bundle-expires-shortened")).toBe(true);
  });
  it("does NOT mark pure additions as breaking", () => {
    expect(BREAKING_REASONS.has("item-added")).toBe(false);
    expect(BREAKING_REASONS.has("signature-added")).toBe(false);
    expect(BREAKING_REASONS.has("bundle-expires-extended")).toBe(false);
  });
});
