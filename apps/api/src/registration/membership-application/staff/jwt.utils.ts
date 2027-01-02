import {
  JWT_EXPIRES_IN,
  STAFF_INVITATION_JWT_SUBJECT,
} from "@overbookd/registration";
import jwt from "jsonwebtoken";
import { jwtConstants } from "../../../jwt-constants";

export function checkStaffInvitationTokenValidity(token: string): boolean {
  try {
    jwt.verify(token, jwtConstants.secret, {
      subject: STAFF_INVITATION_JWT_SUBJECT,
    });
    return true;
  } catch (_) {
    return false;
  }
}

export function createStaffInvitationToken(): string {
  return jwt.sign({}, jwtConstants.secret, {
    expiresIn: JWT_EXPIRES_IN,
    subject: STAFF_INVITATION_JWT_SUBJECT,
  });
}
