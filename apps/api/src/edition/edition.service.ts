import { NotFoundException, StreamableFile } from "@nestjs/common";
import {
  EditionNotFound,
  type Edition,
  type EditionDates,
  type EditionSettings,
  type ManageEditions,
} from "@overbookd/edition";
import type { EditionWithLogo } from "@overbookd/http";
import { RequestHydratedUser } from "../authentication-zitadel/request-hydrated-user";
import { PrismaService } from "../prisma.service";
import { FileService } from "../utils/file.service";

export class EditionService {
  constructor(
    private readonly manageEditions: ManageEditions,
    private readonly prisma: PrismaService,
    private readonly files: FileService,
  ) {}

  async visibleBy(user: RequestHydratedUser): Promise<EditionWithLogo[]> {
    const [current, ...past] = await this.manageEditions.all();
    if (!user.canBrowsePastEditions) return this.withLogos([current]);
    const visiblePast = user.canSeeHiddenEditions
      ? past
      : past.filter(({ isHidden }) => !isHidden);
    return this.withLogos([current, ...visiblePast]);
  }

  async current(): Promise<EditionWithLogo> {
    return this.withLogo(await this.manageEditions.current());
  }

  async startNext(dates: EditionDates): Promise<EditionWithLogo> {
    return this.withLogo(await this.manageEditions.startNext(dates));
  }

  async reschedule(dates: EditionDates): Promise<EditionWithLogo> {
    return this.withLogo(await this.manageEditions.reschedule(dates));
  }

  async configure(
    id: Edition["id"],
    { isReadOnly, isHidden, name }: EditionSettings,
  ): Promise<EditionWithLogo> {
    if (isReadOnly !== undefined) {
      await this.manageEditions.setReadOnly(id, isReadOnly);
    }
    if (isHidden !== undefined) {
      await this.manageEditions.setHidden(id, isHidden);
    }
    if (name !== undefined) {
      await this.manageEditions.rename(id, name);
    }
    const edition = await this.manageEditions.find(id);
    return this.withLogo(edition);
  }

  async setLogo(id: Edition["id"], logo: string): Promise<EditionWithLogo> {
    const edition = await this.findLogo(id);
    if (edition.logo) this.files.deleteFile(edition.logo);
    await this.prisma.edition.update({ where: { id }, data: { logo } });
    return { ...(await this.manageEditions.find(id)), hasLogo: true };
  }

  async streamLogo(
    id: Edition["id"],
    user: RequestHydratedUser,
  ): Promise<StreamableFile> {
    const { logo, isHidden } = await this.findLogo(id);
    const canSee = !isHidden || user.canSeeHiddenEditions;
    if (!logo || !canSee) {
      throw new NotFoundException("Cette édition n'a pas de logo");
    }
    return this.files.streamFile(logo);
  }

  private async findLogo(id: Edition["id"]) {
    const edition = await this.prisma.edition.findUnique({
      where: { id },
      select: { logo: true, isHidden: true },
    });
    if (!edition) throw new EditionNotFound(id);
    return edition;
  }

  private async withLogo(edition: Edition): Promise<EditionWithLogo> {
    const [withLogo] = await this.withLogos([edition]);
    return withLogo;
  }

  private async withLogos(editions: Edition[]): Promise<EditionWithLogo[]> {
    const logos = await this.prisma.edition.findMany({
      where: { id: { in: editions.map(({ id }) => id) }, logo: { not: null } },
      select: { id: true },
    });
    const idsWithLogo = logos.map(({ id }) => id);
    return editions.map((edition) => ({
      ...edition,
      hasLogo: idsWithLogo.includes(edition.id),
    }));
  }
}
