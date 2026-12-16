import {
  ADMIN,
  CAMION,
  CONDUCTEUR,
  CONDUCTEUR_FEN,
  FEN,
  HARD,
  PERSONNE,
  VIEUX,
  VOITURE,
} from "@overbookd/team-code";
import {
  EditionNameTooLong,
  CurrentEditionAlwaysVisible,
  CurrentEditionAlwaysWritable,
  EditionError,
  EditionNotFound,
  OrgaWeekAfterEvent,
} from "./edition.error.js";

export type Edition = {
  id: number;
  name: string | null;
  isReadOnly: boolean;
  isHidden: boolean;
  eventStart: Date | null;
  orgaWeekStart: Date | null;
};

export const EDITION_NAME_MAX_LENGTH = 30;

export type EditionDates = {
  eventStart: Date;
  orgaWeekStart: Date;
};

export type TeamCarryOver = {
  from: string[];
  to: string;
};

const DRIVING_TEAMS = [CONDUCTEUR, CONDUCTEUR_FEN, VOITURE, CAMION, FEN];

const TEAMS_CARRIED_OVER: TeamCarryOver[] = [
  { from: [ADMIN], to: ADMIN },
  { from: [HARD, VIEUX], to: VIEUX },
  { from: [HARD, VIEUX], to: PERSONNE },
  ...DRIVING_TEAMS.map((team) => ({ from: [team], to: team })),
];

export type EditionSettings = Partial<
  Pick<Edition, "isReadOnly" | "isHidden" | "name">
>;

export type Editions = {
  /** latest edition first */
  all(): Promise<Edition[]>;
  latest(): Promise<Edition>;
  find(id: Edition["id"]): Promise<Edition | undefined>;
  save(edition: Edition): Promise<Edition>;
  startAfter(
    previous: Edition,
    next: Edition,
    teamsCarriedOver: TeamCarryOver[],
  ): Promise<Edition>;
};

export class ManageEditions {
  constructor(private readonly editions: Editions) {}

  all(): Promise<Edition[]> {
    return this.editions.all();
  }

  current(): Promise<Edition> {
    return this.editions.latest();
  }

  async find(id: Edition["id"]): Promise<Edition> {
    const edition = await this.editions.find(id);
    if (!edition) throw new EditionNotFound(id);
    return edition;
  }

  async startNext(dates: EditionDates): Promise<Edition> {
    checkDates(dates);
    const latest = await this.editions.latest();
    const previous = { ...latest, isReadOnly: true };
    const next: Edition = {
      id: latest.id + 1,
      name: null,
      isReadOnly: false,
      isHidden: false,
      ...dates,
    };
    return this.editions.startAfter(previous, next, TEAMS_CARRIED_OVER);
  }

  async reschedule(dates: EditionDates): Promise<Edition> {
    checkDates(dates);
    const current = await this.editions.latest();
    return this.editions.save({ ...current, ...dates });
  }

  async setReadOnly(id: Edition["id"], isReadOnly: boolean): Promise<Edition> {
    const edition = await this.findPast(id, new CurrentEditionAlwaysWritable());
    return this.editions.save({ ...edition, isReadOnly });
  }

  async rename(id: Edition["id"], name: string | null): Promise<Edition> {
    const edition = await this.find(id);
    const trimmed = name?.trim() ?? "";
    if (trimmed.length > EDITION_NAME_MAX_LENGTH) {
      throw new EditionNameTooLong(EDITION_NAME_MAX_LENGTH);
    }
    return this.editions.save({ ...edition, name: trimmed || null });
  }

  async setHidden(id: Edition["id"], isHidden: boolean): Promise<Edition> {
    const edition = await this.findPast(id, new CurrentEditionAlwaysVisible());
    return this.editions.save({ ...edition, isHidden });
  }

  private async findPast(
    id: Edition["id"],
    onCurrent: EditionError,
  ): Promise<Edition> {
    const [edition, current] = await Promise.all([
      this.find(id),
      this.editions.latest(),
    ]);
    if (edition.id === current.id) throw onCurrent;
    return edition;
  }
}

function checkDates({ eventStart, orgaWeekStart }: EditionDates): void {
  if (orgaWeekStart >= eventStart) throw new OrgaWeekAfterEvent();
}
