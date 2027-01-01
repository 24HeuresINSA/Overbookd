import { ConflictException } from "@nestjs/common";
import {
  BaseFulfilledRegistration,
  EmailAlreadyUsed,
  NewAccountRegistration,
  OidcAccounts,
} from "@overbookd/registration";
import { ZitadelService } from "../../../user/zitadel.service";

export class ZitadelOidcAccounts implements OidcAccounts {
  constructor(private readonly zitadel: ZitadelService) {}

  async create(form: NewAccountRegistration): Promise<string> {
    try {
      const newZitadelUser = await this.zitadel.createZitadelUser({
        profile: {
          givenName: form.firstName,
          familyName: form.lastName,
          nickName: form.nickname,
        },
        email: form.email,
        phoneNumber: form.mobilePhone,
        dateOfBirth: form.birthDate,
        password: form.password,
      });
      return newZitadelUser.userId;
    } catch (error) {
      if (error instanceof ConflictException) {
        throw new EmailAlreadyUsed();
      }
      throw error;
    }
  }

  async update(oidcId: string, form: BaseFulfilledRegistration): Promise<void> {
    await this.zitadel.updateZitadelUser(oidcId, {
      profile: {
        givenName: form.firstName,
        familyName: form.lastName,
        nickName: form.nickname,
      },
      phoneNumber: form.mobilePhone,
      dateOfBirth: form.birthDate,
    });
  }
}
