import { Injectable } from "@nestjs/common";
import {
  InventoryRecord,
  InventoryRecordIdentifier,
  InventoryRecords,
} from "@overbookd/logistic";
import { PrismaService } from "../../../prisma.service";
import { convertGearToApiContract, SELECT_GEAR } from "../../common/gear.query";
import { SELECT_STORAGE } from "../storage/repositories/storage.query";

type DatabaseInventoryRecord = Omit<InventoryRecord, "gear"> & {
  gear: Parameters<typeof convertGearToApiContract>[0];
};

@Injectable()
export class PrismaInventoryRepository implements InventoryRecords {
  private readonly SELECT_RECORD = {
    storage: { select: SELECT_STORAGE },
    quantity: true,
    comment: true,
    updatedAt: true,
    gear: {
      select: SELECT_GEAR,
    },
  };

  constructor(private readonly prismaService: PrismaService) {}

  async findAll(): Promise<InventoryRecord[]> {
    const records = await this.prismaService.inventoryRecord.findMany({
      select: this.SELECT_RECORD,
    });
    return records.map((record) => this.toInventoryRecord(record));
  }

  async findByGearId(gearId: number): Promise<InventoryRecord[]> {
    const records = await this.prismaService.inventoryRecord.findMany({
      select: this.SELECT_RECORD,
      where: {
        gearId,
      },
    });
    return records.map((record) => this.toInventoryRecord(record));
  }

  async add(record: InventoryRecord): Promise<InventoryRecord> {
    const addedRecord = await this.prismaService.inventoryRecord.create({
      data: this.toDatabaseRecord(record),
      select: this.SELECT_RECORD,
    });
    return this.toInventoryRecord(addedRecord);
  }

  async update(
    { gearId, storage }: InventoryRecordIdentifier,
    record: InventoryRecord,
  ): Promise<InventoryRecord> {
    const updatedRecord = await this.prismaService.inventoryRecord.update({
      where: { gearId_storageSlug: { gearId, storageSlug: storage } },
      data: this.toDatabaseRecord(record),
      select: this.SELECT_RECORD,
    });
    return this.toInventoryRecord(updatedRecord);
  }

  async remove({ gearId, storage }: InventoryRecordIdentifier): Promise<void> {
    await this.prismaService.inventoryRecord.deleteMany({
      where: { gearId, storageSlug: storage },
    });
  }

  private toDatabaseRecord(record: InventoryRecord) {
    const { gear, storage, quantity, comment, updatedAt } = record;
    return {
      gearId: gear.id,
      storageSlug: storage.slug,
      quantity,
      comment: comment ?? null,
      updatedAt,
    };
  }

  private toInventoryRecord(record: DatabaseInventoryRecord): InventoryRecord {
    return { ...record, gear: convertGearToApiContract(record.gear) };
  }
}
