import { Injectable } from "@nestjs/common";
import { InventoryRecord, InventoryRecords } from "@overbookd/logistic";
import { all } from "@prisma/orm-postgres/orm-client";
import { orm, required } from "../../../orm";
import { PrismaService } from "../../../prisma.service";
import { convertGearToApiContract, selectGear } from "../../common/gear.query";

const selectRecord = orm.InventoryRecord.fragment((records) =>
  records
    .select("storage", "quantity", "comment")
    .include("gear", (gear) => required(gear.with(selectGear))),
);

@Injectable()
export class PrismaInventoryRepository implements InventoryRecords {
  constructor(private readonly prismaService: PrismaService) {}

  async findAll(): Promise<InventoryRecord[]> {
    const records =
      await this.prismaService.orm.InventoryRecord.with(selectRecord).all();
    return records.map((record) => ({
      ...record,
      gear: convertGearToApiContract(record.gear),
    }));
  }

  async findByGearId(gearId: number): Promise<InventoryRecord[]> {
    const records = await this.prismaService.orm.InventoryRecord.with(
      selectRecord,
    )
      .where({ gearId })
      .all();
    return records.map((r) => ({
      storage: r.storage,
      quantity: r.quantity,
      comment: r.comment,
      gear: convertGearToApiContract(r.gear),
    }));
  }

  async getStorages(): Promise<string[]> {
    const storages = await this.prismaService.orm.InventoryRecord.select(
      "storage",
    )
      .distinct("storage")
      .all();
    return storages.map(({ storage }) => storage);
  }

  async replaceAll(records: InventoryRecord[]): Promise<void> {
    await this.prismaService.transaction(async (orm) => {
      await orm.InventoryRecord.where(all()).deleteAndCount();
      await orm.InventoryRecord.createAndCount(
        records.map(({ storage, quantity, comment, gear }) => ({
          quantity,
          storage,
          comment,
          gearId: gear.id,
        })),
      );
    });
  }
}
