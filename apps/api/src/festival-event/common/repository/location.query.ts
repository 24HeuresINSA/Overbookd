import { orm } from "../../../orm";

export const selectLocation = orm.SignaLocation.fragment((locations) =>
  locations.select("id", "name"),
);
