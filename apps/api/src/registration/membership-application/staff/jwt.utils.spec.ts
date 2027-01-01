import { JwtService } from "@nestjs/jwt";
import jwt from "jsonwebtoken";
import { describe, expect, it } from "vitest";
import { jwtConstants } from "../../../jwt-constants";
import { SecretService } from "../../../user/planning/secret.service";
import {
  checkStaffInvitationTokenValidity,
  createStaffInvitationToken,
} from "./jwt.utils";

describe("Staff invitation JWT utils", () => {
  it("should accept a valid staff invitation token", () => {
    const token = createStaffInvitationToken();
    expect(checkStaffInvitationTokenValidity(token)).toBe(true);
  });

  it("should reject a planning subscription secret", async () => {
    const jwtService = new JwtService({
      secret: jwtConstants.secret,
      signOptions: { expiresIn: "90d" },
    });
    const secretService = new SecretService(jwtService);
    const planningSecret = await secretService.generateSecret(42);

    expect(checkStaffInvitationTokenValidity(planningSecret)).toBe(false);
  });

  it("should reject a token with another subject", () => {
    const foreignToken = jwt.sign({}, jwtConstants.secret, {
      expiresIn: "30d",
      subject: "other",
    });
    expect(checkStaffInvitationTokenValidity(foreignToken)).toBe(false);
  });
});
