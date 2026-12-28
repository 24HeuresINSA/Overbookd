import { orm, required } from "../../../../orm";

export const selectInquiryRequest = orm.FestivalTaskInquiryRequest.fragment(
  (inquiries) =>
    inquiries
      .select("slug", "quantity", "drive")
      .include("catalogItem", (gear) => required(gear.select("name"))),
);

export type DatabaseInquiryRequest = {
  slug: string;
  quantity: number;
  drive: string | null;
  catalogItem: { name: string };
};
