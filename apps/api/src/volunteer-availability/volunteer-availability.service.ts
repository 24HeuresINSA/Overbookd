import { ForbiddenException, Injectable } from "@nestjs/common";
import { VOLUNTEER } from "@overbookd/registration";
import {
  Edition,
  IProvidePeriod,
  Period,
  formatDateWithMinutes,
} from "@overbookd/time";
import {
  PeriodOrchestrator,
  PeriodWithError,
} from "@overbookd/volunteer-availability";
import { IsolationLevel } from "@prisma/orm-postgres/runtime";
import { selectAvailabilities } from "../common/query/charisma.query";
import { selectUserWithProfilePicture } from "../common/query/user.query";
import { required } from "../orm";
import { PrismaService } from "../prisma.service";
import { CreateOverClicScoreRequestDto } from "./dto/create-overclic-score.request.dto";
import { OverClicScoreResponseDto } from "./dto/overclic-score.response.dto";

const HIGH_SCORES_LIMIT = 10;

@Injectable()
export class VolunteerAvailabilityService {
  constructor(private readonly prisma: PrismaService) {}

  async addAvailabilities(
    userId: number,
    periods: IProvidePeriod[],
  ): Promise<IProvidePeriod[]> {
    const previousAvailabilityPeriods =
      await this.findUserAvailabilities(userId);
    const periodOrchestrator = PeriodOrchestrator.init(
      previousAvailabilityPeriods,
    );
    const newPeriodsAdded = periodOrchestrator.areNewPeriodsAdded(periods);
    periods.map((period) => periodOrchestrator.addPeriod(Period.init(period)));

    this.checkPeriodsErrors(periodOrchestrator);

    const updatedAvailabilityPeriods = periodOrchestrator.availabilityPeriods;

    await this.updateVolunteer(
      userId,
      updatedAvailabilityPeriods,
      newPeriodsAdded,
    );
    return this.findUserAvailabilities(userId);
  }

  async findUserAvailabilities(userId: number): Promise<IProvidePeriod[]> {
    return this.prisma.orm.VolunteerAvailability.with(selectAvailabilities)
      .where({ userId })
      .all();
  }

  async saveOverClicScore(
    userId: number,
    score: CreateOverClicScoreRequestDto,
  ): Promise<OverClicScoreResponseDto[]> {
    await this.prisma.orm.OverClicScore.create({ ...score, userId });
    return this.findOverClicHighScores();
  }

  async findOverClicHighScores(): Promise<OverClicScoreResponseDto[]> {
    return this.prisma.orm.OverClicScore.orderBy([
      ({ score }) => score.desc(),
      ({ createdAt }) => createdAt.asc(),
    ])
      .limit(HIGH_SCORES_LIMIT)
      .include("user", (user) =>
        required(user.with(selectUserWithProfilePicture)),
      )
      .all();
  }

  async addAvailabilitiesWithoutCheck(
    userId: number,
    newPeriods: IProvidePeriod[],
  ): Promise<IProvidePeriod[]> {
    const periodOrchestrator = PeriodOrchestrator.init();
    newPeriods.map((period) =>
      periodOrchestrator.addPeriod(Period.init(period)),
    );

    this.checkPeriodsErrors(periodOrchestrator);

    const updatedAvailabilityPeriods = periodOrchestrator.availabilityPeriods;

    await this.updateVolunteer(userId, updatedAvailabilityPeriods);
    return this.findUserAvailabilities(userId);
  }

  private async updateVolunteer(
    userId: number,
    updatedAvailabilityPeriods: IProvidePeriod[],
    resetApplicationRejection: boolean = false,
  ) {
    const availabilities = updatedAvailabilityPeriods.map(({ start, end }) => ({
      start,
      end,
      userId,
    }));

    await this.prisma.transaction(
      async (orm) => {
        await orm.VolunteerAvailability.where({ userId }).deleteAndCount();
        await orm.VolunteerAvailability.createAndCount(availabilities);
        if (!resetApplicationRejection) return;
        await orm.MembershipApplication.where({
          userId,
          edition: Edition.current,
          membership: VOLUNTEER,
        }).updateAndCount({ isRejected: false });
      },
      { isolationLevel: IsolationLevel.Serializable },
    );
  }

  private checkPeriodsErrors(periodOrchestrator: PeriodOrchestrator): void {
    if (periodOrchestrator.errors.length > 0) {
      const errors = periodOrchestrator.errors
        .map(buildPeriodOrchestratorErrorMessage)
        .join("\n");
      throw new ForbiddenException(errors);
    }
  }
}

function buildPeriodOrchestratorErrorMessage({
  start,
  end,
  message,
}: PeriodWithError): string {
  const startString = formatDateWithMinutes(start);
  const endString = formatDateWithMinutes(end);
  return `[${startString}-${endString}]${message}`;
}
