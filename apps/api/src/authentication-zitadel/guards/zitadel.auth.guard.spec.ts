import { ExecutionContext } from "@nestjs/common";
import { Reflector } from "@nestjs/core";
import { AuthGuard } from "@nestjs/passport";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { PrismaService } from "../../prisma.service";
import { ConnectedZitadelUser } from "../zitadel-types";
import { ZitadelAuthGuard } from "./zitadel.auth.guard";

const zitadelUser: ConnectedZitadelUser = {
  sub: "Z2",
  given_name: "New",
  family_name: "Account",
  nickname: undefined,
  email: "  Old.Email@Example.COM ",
  phone_number: undefined,
  picture: undefined,
  zitadelRoles: [],
};

describe("ZitadelAuthGuard", () => {
  const findFirst = vi.fn();
  const request = { user: zitadelUser, headers: {}, query: {} };
  const context = {
    getHandler: vi.fn(),
    getClass: vi.fn(),
    switchToHttp: () => ({ getRequest: () => request }),
  } as unknown as ExecutionContext;
  let guard: ZitadelAuthGuard;

  beforeEach(() => {
    vi.spyOn(AuthGuard("zitadel").prototype, "canActivate").mockResolvedValue(
      true,
    );
    findFirst.mockResolvedValue(null);
    const reflector = {
      getAllAndOverride: vi.fn().mockReturnValue(false),
    } as unknown as Reflector;
    const prisma = { user: { findFirst } } as unknown as PrismaService;
    guard = new ZitadelAuthGuard(reflector, prisma);
  });

  afterEach(() => {
    vi.restoreAllMocks();
    findFirst.mockReset();
  });

  it("only matches the normalized email on accounts without a Zitadel id", async () => {
    await guard.canActivate(context);

    expect(findFirst).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          OR: [
            { email: "old.email@example.com", zitadelId: null },
            { zitadelId: "Z2" },
          ],
        },
      }),
    );
  });
});
