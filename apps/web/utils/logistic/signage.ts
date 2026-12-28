import type { Signage } from "@overbookd/signa";

type WithPotentialImage = {
  image?: string | null;
  imageBlob?: string;
};

export type SignageWithPotentialImage = Signage & WithPotentialImage;
