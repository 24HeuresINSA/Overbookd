import { Injectable } from "@nestjs/common";
import { existing } from "../common/query/existing";
import { BY_PERIOD } from "../common/query/period.query";
import { PrismaService } from "../prisma.service";
import { CharismaPeriodResponseDto } from "./dto/charisma-period.response.dto";
import { CreateCharismaPeriodRequestDto } from "./dto/create-charisma-period.request.dto";
import { UpdateCharismaPeriodRequestDto } from "./dto/update-charisma-period.request.dto";

@Injectable()
export class CharismaPeriodService {
  constructor(private prisma: PrismaService) {}

  async createCharismaPeriod(
    charismaPeriod: CreateCharismaPeriodRequestDto,
  ): Promise<CharismaPeriodResponseDto> {
    return this.prisma.orm.CharismaPeriod.create({
      ...charismaPeriod,
      start: new Date(charismaPeriod.start),
      end: new Date(charismaPeriod.end),
    });
  }

  async updateCharismaPeriod(
    id: number,
    { start, end, ...charismaPeriod }: UpdateCharismaPeriodRequestDto,
  ): Promise<CharismaPeriodResponseDto> {
    return existing(
      this.prisma.orm.CharismaPeriod.where({ id }).updateFirst({
        ...charismaPeriod,
        start: start && new Date(start),
        end: end && new Date(end),
      }),
    );
  }

  async findAllCharismaPeriods(): Promise<CharismaPeriodResponseDto[]> {
    return this.prisma.orm.CharismaPeriod.orderBy(BY_PERIOD).all();
  }

  async findOneCharismaPeriod(
    id: number,
  ): Promise<CharismaPeriodResponseDto | null> {
    return this.prisma.orm.CharismaPeriod.where({ id }).first();
  }

  async deleteCharismaPeriod(id: number): Promise<void> {
    await existing(this.prisma.orm.CharismaPeriod.where({ id }).deleteFirst());
  }
}
