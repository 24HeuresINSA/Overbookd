import { ONE_DAY_IN_MS, ONE_SECOND_IN_MS } from "@overbookd/time";
import { jwtDecode } from "jwt-decode";
import { describe, expect, it } from "vitest";
import {
  InviteStaff,
  LINK_EXPIRED,
  STAFF_INVITATION_JWT_SUBJECT,
  StaffInvitationPayload,
  TOKEN,
} from "./invite-staff";

function createToken(
  expirationInMs: number,
  extraClaims: Record<string, unknown> = { sub: STAFF_INVITATION_JWT_SUBJECT },
) {
  const header = btoa(JSON.stringify({ alg: "HS256", typ: "JWT" }));
  const payload = btoa(
    JSON.stringify({
      exp: Math.floor(expirationInMs / 1000),
      ...extraClaims,
    }),
  );
  const signature = "signature";
  return `${header}.${payload}.${signature}`;
}

const domain = "test.com";

describe("Invite staff", () => {
  describe("when inviting staff", () => {
    const token = createToken(Date.now() + 30 * ONE_DAY_IN_MS);
    const link = InviteStaff.byLink({ domain, token });
    it("should expose a link", () => {
      expect(link instanceof URL).toBe(true);
    });
    it("should expose url according to given domain", () => {
      expect(link.host).toBe(domain);
    });
    it("should expose a jwt token as parameter", () => {
      const tokenFromLink = link.searchParams.get(TOKEN);
      expect(() => jwtDecode(tokenFromLink ?? "")).not.toThrow();
    });
    it("should generate a jwt token with a 30 days expiration", () => {
      const now = Date.now();
      const in29Days = now + 29 * ONE_DAY_IN_MS;
      const in31Days = now + 31 * ONE_DAY_IN_MS;

      const link = InviteStaff.byLink({ domain, token });
      const tokenFromLink = link.searchParams.get(TOKEN);
      const { exp } = jwtDecode<StaffInvitationPayload>(tokenFromLink ?? "");
      const expirationInMs = (exp ?? 0) * ONE_SECOND_IN_MS;

      expect(expirationInMs).toBeGreaterThan(in29Days);
      expect(expirationInMs).toBeLessThan(in31Days);
    });
  });
  describe("when checking link expiration", () => {
    describe("when link is not expired yet", () => {
      const token = createToken(Date.now() + 30 * ONE_DAY_IN_MS);
      const validLink = InviteStaff.byLink({ domain, token });
      const expireText = new RegExp(
        "Le lien expire le [1-9][0-9]? [a-zéû]+ 2[0-9]{3}",
      );
      it("should indicate when link will expire", () => {
        expect(InviteStaff.isLinkExpired(validLink)).toMatch(expireText);
      });
    });
    describe("when link is not a valid link", () => {
      it("should consider link as expired", () => {
        const invalidLink = new URL(`https://${domain}`);
        expect(InviteStaff.isLinkExpired(invalidLink)).toBe(LINK_EXPIRED);

        const linkWithInvalidToken = new URL(
          `https://${domain}?${TOKEN}=vdtqfdqwda.adgqeugfkabd.fdaghuida`,
        );
        expect(InviteStaff.isLinkExpired(linkWithInvalidToken)).toBe(
          LINK_EXPIRED,
        );
      });
    });
    describe("when token is not a staff invitation token", () => {
      it("should consider link as expired", () => {
        const tokenWithoutSubject = createToken(
          Date.now() + 30 * ONE_DAY_IN_MS,
          {},
        );
        const link = InviteStaff.byLink({ domain, token: tokenWithoutSubject });
        expect(InviteStaff.isLinkExpired(link)).toBe(LINK_EXPIRED);
      });
    });
    describe("when link is expired", () => {
      it("should indicate link as expired", () => {
        const expiredToken =
          "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJleHAiOjE2OTI3NDg4MDB9.AHZulnYZM0aRLcWZEsQu6aJY3mc4L-InYzk3gJYLQI8";
        const expiredLink = new URL(
          `https://${domain}?${TOKEN}=${expiredToken}`,
        );
        expect(InviteStaff.isLinkExpired(expiredLink)).toBe(LINK_EXPIRED);

        const expiredStaffToken = createToken(Date.now() - ONE_DAY_IN_MS);
        const expiredStaffLink = InviteStaff.byLink({
          domain,
          token: expiredStaffToken,
        });
        expect(InviteStaff.isLinkExpired(expiredStaffLink)).toBe(LINK_EXPIRED);
      });
    });
  });
});
