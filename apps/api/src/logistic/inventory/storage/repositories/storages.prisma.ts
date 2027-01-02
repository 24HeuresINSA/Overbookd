import type {
  FindInventoryStorages,
  InventoryStorage,
  InventoryStorages,
} from "@overbookd/logistic";
import { PrismaService } from "../../../../prisma.service";
import { SELECT_STORAGE } from "./storage.query";

export class PrismaInventoryStorages
  implements InventoryStorages, FindInventoryStorages
{
  constructor(private readonly prisma: PrismaService) {}

  findAll(): Promise<InventoryStorage[]> {
    return this.prisma.inventoryStorage.findMany({
      select: SELECT_STORAGE,
      orderBy: { name: "asc" },
    });
  }

  find(slug: InventoryStorage["slug"]): Promise<InventoryStorage | undefined> {
    return this.prisma.inventoryStorage.findUnique({
      select: SELECT_STORAGE,
      where: { slug },
    });
  }

  async hasGear(slug: InventoryStorage["slug"]): Promise<boolean> {
    const records = await this.prisma.inventoryRecord.count({
      where: { storageSlug: slug },
    });
    return records > 0;
  }

  add(storage: InventoryStorage): Promise<InventoryStorage> {
    return this.prisma.inventoryStorage.create({
      select: SELECT_STORAGE,
      data: storage,
    });
  }

  update(
    slug: InventoryStorage["slug"],
    storage: InventoryStorage,
  ): Promise<InventoryStorage> {
    return this.prisma.inventoryStorage.update({
      select: SELECT_STORAGE,
      where: { slug },
      data: storage,
    });
  }

  async remove(slug: InventoryStorage["slug"]): Promise<void> {
    await this.prisma.inventoryStorage.delete({ where: { slug } });
  }
}
