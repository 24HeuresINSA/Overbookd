import type { UserWithProfilePicture } from "@overbookd/user";

export type OverClicScore = {
  id: number;
  score: number;
  createdAt: Date;
  user: UserWithProfilePicture;
};

export type CreateOverClicScoreForm = {
  score: number;
};
