import { describe, expect, it } from "vitest";
import { notesFromSubjects } from "../../../scripts/release-notes.mjs";
import { parseNotes } from "./shipped";

describe("release notes", () => {
  const subjects = [
    "feat(landing): public landing page and shared design tokens",
    "fix(privacy): drop id_token from the logout URL",
    "fix(image): patch Alpine packages",
    "chore: bump deps",
    "ci: pin actions",
    "fix(ci): lowercase GHCR image name",
    "Initial commit from Create Next App",
    "feat!: sign-in, invite only",
  ];

  it("keeps only what users care about, with readable kinds", () => {
    expect(notesFromSubjects(subjects)).toBe(
      [
        "- feature: Public landing page and shared design tokens",
        "- privacy: Drop id_token from the logout URL",
        "- fix: Patch Alpine packages",
        "- feature: Sign-in, invite only",
        "",
      ].join("\n"),
    );
  });

  it("still says something when only maintenance happened", () => {
    expect(notesFromSubjects(["chore: bump deps"])).toBe("- ops: Maintenance release\n");
  });

  it("round-trips through the page parser and ignores anything else in the body", () => {
    const body = `## What changed\n${notesFromSubjects(subjects)}\n**Full Changelog**: v0.1.0...v0.2.0`;
    expect(parseNotes(body)).toEqual([
      { kind: "feature", what: "Public landing page and shared design tokens" },
      { kind: "privacy", what: "Drop id_token from the logout URL" },
      { kind: "fix", what: "Patch Alpine packages" },
      { kind: "feature", what: "Sign-in, invite only" },
    ]);
  });
});

describe("health", () => {
  it("builds the OIDC discovery URL with or without a trailing slash", async () => {
    const { discoveryUrl } = await import("./health");
    const want = "http://auth.localhost/application/o/platform-web/.well-known/openid-configuration";
    expect(discoveryUrl("http://auth.localhost/application/o/platform-web/")).toBe(want);
    expect(discoveryUrl("http://auth.localhost/application/o/platform-web")).toBe(want);
  });
});
