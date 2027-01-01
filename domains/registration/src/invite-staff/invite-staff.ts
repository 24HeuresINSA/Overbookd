import {
  formatDateWithExplicitMonthAndDay,
  ONE_SECOND_IN_MS,
} from "@overbookd/time";
import { REGISTER_URL } from "@overbookd/web-page";
import { jwtDecode } from "jwt-decode";

export type StaffInvitationPayload = {
  exp?: number;
  sub?: string;
};

export const TOKEN = "token";
export const LINK_EXPIRED = "Le lien a expiré";
export const JWT_EXPIRES_IN = "30d" as const;
export const STAFF_INVITATION_JWT_SUBJECT = "staff-invitation" as const;

type LinkGeneration = {
  domain: string;
  token: string;
};

export class InviteStaff {
  static byLink({ domain, token }: LinkGeneration): URL {
    const baseUrl = new URL(`https://${domain}${REGISTER_URL}`);
    baseUrl.searchParams.append(TOKEN, token);
    return baseUrl;
  }

  static isTokenExpired(token: string): string {
    try {
      const { exp, sub } = jwtDecode<StaffInvitationPayload>(token);
      if (sub !== STAFF_INVITATION_JWT_SUBJECT || typeof exp !== "number") {
        return LINK_EXPIRED;
      }
      const expirationInMs = exp * ONE_SECOND_IN_MS;

      if (InviteStaff.isPast(expirationInMs)) return LINK_EXPIRED;

      const expirationDate = formatDateWithExplicitMonthAndDay(expirationInMs);
      return `Le lien expire le ${expirationDate}`;
    } catch {
      return LINK_EXPIRED;
    }
  }

  static isLinkExpired(link: URL): string {
    const token = link.searchParams.get(TOKEN);
    if (!token) return LINK_EXPIRED;
    return InviteStaff.isTokenExpired(token);
  }

  private static isPast(expirationInMs: number) {
    return expirationInMs < Date.now();
  }
}
