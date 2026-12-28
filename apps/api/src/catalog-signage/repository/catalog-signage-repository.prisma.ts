import { ForbiddenException, StreamableFile } from "@nestjs/common";
import { Signage, SignageError, SignageForm } from "@overbookd/signa";
import { SlugifyService } from "@overbookd/slugify";
import { existing } from "../../common/query/existing";
import { PrismaService } from "../../prisma.service";
import { FileService } from "../../utils/file.service";
import { CatalogSignageRepository } from "../catalog-signage.service";

export class PrismaCatalogSignageRepository implements CatalogSignageRepository {
  constructor(
    private readonly prisma: PrismaService,
    private readonly fileService: FileService,
  ) {}

  async findAll(): Promise<Signage[]> {
    return this.prisma.orm.CatalogSignage.all();
  }

  async create(signage: SignageForm): Promise<Signage> {
    const slug = SlugifyService.apply(signage.name);
    const homonym = await this.prisma.orm.CatalogSignage.where({
      slug,
    }).first();
    if (homonym) {
      throw new SignageError("La signalisation avec ce nom existe déjà");
    }
    return this.prisma.orm.CatalogSignage.create({ ...signage, slug });
  }

  async update(id: number, signage: SignageForm): Promise<Signage> {
    const slug = SlugifyService.apply(signage.name);
    return existing(
      this.prisma.orm.CatalogSignage.where({ id }).updateFirst({
        ...signage,
        slug,
      }),
    );
  }

  async remove(id: number): Promise<void> {
    const signage = await this.prisma.orm.CatalogSignage.select("image")
      .where({ id })
      .include("festivalActivityRequests", (requests) =>
        requests.select("faId"),
      )
      .first();

    if (signage?.festivalActivityRequests.length) {
      const faIds = signage.festivalActivityRequests
        .map(({ faId }) => `FA ${faId}`)
        .join(", ");
      throw new ForbiddenException(
        `Impossible de supprimer la signalisation, elle est liée à : ${faIds}`,
      );
    }

    if (signage?.image) this.fileService.deleteFile(signage.image);
    await existing(this.prisma.orm.CatalogSignage.where({ id }).deleteFirst());
  }

  async findSignageImage(id: number): Promise<string | null> {
    const signage = await this.prisma.orm.CatalogSignage.select("image")
      .where({ id })
      .first();
    return signage!.image;
  }

  async uploadImage(id: number, image: string): Promise<Signage> {
    const signage = await this.prisma.orm.CatalogSignage.where({
      id,
    }).first();
    if (!signage) {
      throw new SignageError("La signalisation n'existe pas");
    }
    const { image: currentImage } = signage;
    if (currentImage) {
      this.fileService.deleteFile(currentImage);
    }
    return existing(
      this.prisma.orm.CatalogSignage.where({ id }).updateFirst({
        ...signage,
        image: image.toString(),
      }),
    );
  }

  async deleteImage(id: number): Promise<void> {
    const signage = await this.prisma.orm.CatalogSignage.where({
      id,
    }).first();
    if (!signage?.image) return;

    await this.fileService.deleteFile(signage.image);
    await existing(
      this.prisma.orm.CatalogSignage.where({ id }).updateFirst({ image: null }),
    );
  }

  async streamSignageImage(id: number): Promise<StreamableFile> {
    const image = await this.findSignageImage(id);
    if (!image) {
      throw new SignageError("L'image n'a pas été trouvée");
    }
    return this.fileService.streamFile(image);
  }
}
