import type { UserWithTeams } from "@overbookd/user";

export type Consumer = UserWithTeams & { email: string; balance: number };
