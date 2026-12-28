import { ForbiddenException, Injectable } from "@nestjs/common";
import { existing } from "../common/query/existing";
import { IS_NOT_DELETED } from "../common/query/not-deleted.query";
import { PrismaService } from "../prisma.service";
import { CreateLocationRequestDto } from "./dto/create-location.request.dto";
import { UpdateLocationRequestDto } from "./dto/update-location.request.dto";

@Injectable()
export class LocationService {
  constructor(private prisma: PrismaService) {}

  async findAll() {
    return this.prisma.orm.SignaLocation.orderBy(({ name }) =>
      name.asc(),
    ).all();
  }

  findOne(id: number) {
    return this.prisma.orm.SignaLocation.where({ id }).first();
  }

  create(location: CreateLocationRequestDto) {
    return this.prisma.orm.SignaLocation.create(location);
  }

  update(id: number, location: UpdateLocationRequestDto) {
    return existing(
      this.prisma.orm.SignaLocation.where({ id }).updateFirst(location),
    );
  }

  async remove(id: number) {
    const location = await this.prisma.orm.SignaLocation.select("id")
      .where({ id })
      .include("festivalActivities", (activities) =>
        activities.select("id").where(IS_NOT_DELETED),
      )
      .include("festivalTasks", (tasks) =>
        tasks.select("id").where(IS_NOT_DELETED),
      )
      .first();
    const { festivalActivities, festivalTasks } = location!;

    if (festivalActivities.length > 0 || festivalTasks.length > 0) {
      const activitiesTitles = festivalActivities.map(({ id }) => `FA ${id}`);
      const tasksTitles = festivalTasks.map(({ id }) => `FT ${id}`);
      const allLinkedTitles = [...activitiesTitles, ...tasksTitles].join(", ");
      const errorMessage = `Impossible de supprimer le lieu, il est lié à : ${allLinkedTitles}`;
      throw new ForbiddenException(errorMessage);
    }

    return existing(this.prisma.orm.SignaLocation.where({ id }).deleteFirst());
  }
}
