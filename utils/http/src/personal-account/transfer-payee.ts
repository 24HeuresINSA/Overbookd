import type { User } from "@overbookd/user";

export type TransferPayee = User & { profilePicture?: string | null };
