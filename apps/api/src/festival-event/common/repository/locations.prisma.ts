import { Location } from "@overbookd/festival-event";
import { PrismaService } from "../../../prisma.service";
import { selectLocation } from "./location.query";

export type Locations = {
  find(id: number): Promise<Location | null>;
};

export class PrismaLocations implements Locations {
  constructor(private readonly prisma: PrismaService) {}

  async find(id: number) {
    return this.prisma.orm.SignaLocation.with(selectLocation)
      .where({ id })
      .first();
  }
}
