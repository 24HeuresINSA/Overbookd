import { Module } from "@nestjs/common";
import { InventoryManager } from "@overbookd/logistic";
import { PrismaService } from "../../../src/prisma.service";
import { PrismaCatalogGears } from "../catalog/gear/repositories/catalog-gears.prisma";
import { InventoryController } from "./inventory.controller";
import { InventoryService } from "./inventory.service";
import { PrismaInventoryRepository } from "./repositories/inventory.repository.prisma";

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
      provide: InventoryManager,
      useFactory: (
        records: PrismaInventoryRepository,
        gears: PrismaCatalogGears,
      ) => new InventoryManager(records, gears),
      inject: [PrismaInventoryRepository, PrismaCatalogGears],
    },
    {
      provide: InventoryService,
      useFactory: (inventory: InventoryManager) =>
        new InventoryService(inventory),
      inject: [InventoryManager],
    },
  ],
  controllers: [InventoryController],
  exports: [InventoryService],
})
export class InventoryModule {}
