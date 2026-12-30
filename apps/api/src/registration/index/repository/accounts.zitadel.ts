import { Accounts, BaseFulfilledRegistration } from "@overbookd/registration";
import { ZitadelService } from "../../../user/zitadel.service";

export class ZitadelAccounts implements Accounts {
  constructor(private readonly zitadel: ZitadelService) {}

  async exists(email: string): Promise<boolean> {
    const user = await this.zitadel.getZitadelUserByEmail(email);
    return Boolean(user);
  }

  async create(
    personalData: BaseFulfilledRegistration,
    password: string,
  ): Promise<string> {
    const { userId } = await this.zitadel.createZitadelUser({
      profile: {
        givenName: personalData.firstName,
        familyName: personalData.lastName,
        nickName: personalData.nickname,
      },
      email: personalData.email,
      phoneNumber: personalData.mobilePhone,
      dateOfBirth: personalData.birthDate,
      password,
    });
    return userId;
  }
}
