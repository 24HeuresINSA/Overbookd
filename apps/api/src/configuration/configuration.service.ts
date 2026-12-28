import { ForbiddenException, Injectable } from "@nestjs/common";
import {
  Configuration,
  ConfigurationKey,
  canReadConfiguration,
  canWriteConfiguration,
} from "@overbookd/configuration";
import { RequestHydratedUser } from "../authentication-zitadel/request-hydrated-user";
import { JsonValue } from "../orm";
import { PrismaService } from "../prisma.service";

@Injectable()
export class ConfigurationService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll(user?: RequestHydratedUser): Promise<Configuration[]> {
    const config = await this.prisma.orm.Configuration.all();
    if (user?.isAdmin) return config;
    return config.filter((c) => canReadConfiguration(c.key, user?.permissions));
  }

  async findOne(
    key: ConfigurationKey,
    user?: RequestHydratedUser,
  ): Promise<Configuration> {
    if (!user?.isAdmin && !canReadConfiguration(key, user?.permissions)) {
      return { key, value: null };
    }
    const config = await this.prisma.orm.Configuration.where({ key }).first();
    return {
      key,
      value: config?.value ?? null,
    };
  }

  async upsert(
    configuration: Configuration,
    user?: RequestHydratedUser,
  ): Promise<Configuration> {
    if (
      !user?.isAdmin &&
      !canWriteConfiguration(configuration.key, user?.permissions)
    ) {
      throw new ForbiddenException(
        "Tu n'es pas autorisé à modifier cette configuration",
      );
    }

    const { key } = configuration;
    const value = configuration.value as JsonValue;
    return this.prisma.orm.Configuration.upsert({
      create: { key, value },
      update: { value },
    });
  }
}
