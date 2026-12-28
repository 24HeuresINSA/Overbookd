import { Charisma } from "@overbookd/charisma";
import { StaffCandidate, VolunteerCandidate } from "@overbookd/http";
import { Membership, STAFF, VOLUNTEER } from "@overbookd/registration";
import {
  CHARISMA_PERIOD,
  MinimalCharismaPeriod,
} from "../../../../common/query/charisma.query";
import { PrismaService } from "../../../../prisma.service";
import { EnrollCandidatesRepository } from "./enroll-candidates";
import {
  ApplicationStatus,
  DatabaseEnrollableVolunteer,
  DatabaseStaffCandidate,
  isCandidateFor,
  selectStaffCandidates,
  selectVolunteerCandidates,
} from "./enroll-candidates.query";

const PENDING = { isRejected: false };
const REJECTED = { isRejected: true };

export class PrismaEnrollCandidates implements EnrollCandidatesRepository {
  constructor(private readonly prisma: PrismaService) {}

  findStaffCandidates(): Promise<StaffCandidate[]> {
    return this.findStaffs(PENDING);
  }

  countStaffCandidates(): Promise<number> {
    return this.count(STAFF);
  }

  findRejectedStaffCandidates(): Promise<StaffCandidate[]> {
    return this.findStaffs(REJECTED);
  }

  findVolunteerCandidates(): Promise<VolunteerCandidate[]> {
    return this.findVolunteers(PENDING);
  }

  countVolunteerCandidates(): Promise<number> {
    return this.count(VOLUNTEER);
  }

  findRejectedVolunteerCandidates(): Promise<VolunteerCandidate[]> {
    return this.findVolunteers(REJECTED);
  }

  private async findStaffs(
    status: ApplicationStatus,
  ): Promise<StaffCandidate[]> {
    const candidates = await this.prisma.orm.User.with(
      selectStaffCandidates(status),
    )
      .where(isCandidateFor(STAFF, status))
      .orderBy(({ id }) => id.asc())
      .all();
    return candidates.map(formatToStaffCandidate);
  }

  private async findVolunteers(
    status: ApplicationStatus,
  ): Promise<VolunteerCandidate[]> {
    const [volunteers, charismaPeriods] = await Promise.all([
      this.prisma.orm.User.with(selectVolunteerCandidates(status))
        .where(isCandidateFor(VOLUNTEER, status))
        .orderBy(({ id }) => id.asc())
        .all(),
      this.selectCharismaPeriods(),
    ]);
    return volunteers.map((volunteer) =>
      formatToEnrollableVolunteer(volunteer, charismaPeriods),
    );
  }

  private async count(membership: Membership): Promise<number> {
    const { candidates } = await this.prisma.orm.User.where(
      isCandidateFor(membership, PENDING),
    ).aggregate((user) => ({ candidates: user.count() }));
    return candidates;
  }

  private async selectCharismaPeriods(): Promise<MinimalCharismaPeriod[]> {
    return this.prisma.orm.CharismaPeriod.select(...CHARISMA_PERIOD).all();
  }
}

function formatToEnrollableVolunteer(
  volunteer: DatabaseEnrollableVolunteer,
  charismaPeriods: MinimalCharismaPeriod[],
): VolunteerCandidate {
  const charisma = Charisma.init()
    .addAvailabilities(volunteer.availabilities, charismaPeriods)
    .calculate();
  return {
    ...formatToStaffCandidate(volunteer),
    nickname: volunteer.nickname,
    charisma,
    availabilities: volunteer.availabilities,
    mobilePhone: volunteer.phoneNumber,
    comment: volunteer.comment === null ? undefined : volunteer.comment,
    birthDate: volunteer.birthDate,
    note: volunteer.note === null ? undefined : volunteer.note,
  };
}

function formatToStaffCandidate(staff: DatabaseStaffCandidate): StaffCandidate {
  return {
    ...staff,
    teams: staff.teams.map(({ team }) => team.code),
    candidatedAt: staff.membershipApplications.at(0)!.candidatedAt,
  };
}
