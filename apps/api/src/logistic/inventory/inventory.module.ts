import { Module } from "@nestjs/common";
import { InventoryManager, InventoryStorageManager } from "@overbookd/logistic";
import { PrismaService } from "../../../src/prisma.service";
import { PrismaCatalogGears } from "../catalog/gear/repositories/catalog-gears.prisma";
import { InventoryController } from "./inventory.controller";
import { InventoryService } from "./inventory.service";
import { PrismaInventoryRepository } from "./repositories/inventory.repository.prisma";
import { PrismaInventoryStorages } from "./storage/repositories/storages.prisma";
import { InventoryStorageController } from "./storage/storage.controller";
import { InventoryStorageService } from "./storage/storage.service";

@Module({
  providers: [
    PrismaService,
    PrismaInventoryRepository,
    {
      provide: PrismaCatalogGears,
      useFactory: (prisma: PrismaService) => new PrismaCatalogGears(prisma),
      inject: [PrismaService],
    },
    {
      provide: PrismaInventoryStorages,
      useFactory: (prisma: PrismaService) =>
        new PrismaInventoryStorages(prisma),
      inject: [PrismaService],
    },
    {
      provide: InventoryManager,
      useFactory: (
        records: PrismaInventoryRepository,
        gears: PrismaCatalogGears,
        storages: PrismaInventoryStorages,
      ) => new InventoryManager(records, gears, storages),
      inject: [
        PrismaInventoryRepository,
        PrismaCatalogGears,
        PrismaInventoryStorages,
      ],
    },
    {
      provide: InventoryStorageManager,
      useFactory: (storages: PrismaInventoryStorages) =>
        new InventoryStorageManager(storages),
      inject: [PrismaInventoryStorages],
    },
    {
      provide: InventoryService,
      useFactory: (inventory: InventoryManager) =>
        new InventoryService(inventory),
      inject: [InventoryManager],
    },
    {
      provide: InventoryStorageService,
      useFactory: (storages: InventoryStorageManager) =>
        new InventoryStorageService(storages),
      inject: [InventoryStorageManager],
    },
  ],
  controllers: [InventoryController, InventoryStorageController],
  exports: [InventoryService],
})
export class InventoryModule {}
