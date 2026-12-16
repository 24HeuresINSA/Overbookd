import { Module } from "@nestjs/common";
import { PrepareFestivalActivity } from "@overbookd/festival-event";
import { FestivalActivityCommonModule } from "../../common/festival-activity-common.module";
import { PrismaAdherents } from "../../common/repository/adherents.prisma";
import { PrismaInquiries } from "../../common/repository/inquiries.prisma";
import { InquirySectionService } from "./inquiry-section.service";

@Module({
  providers: [
    {
      provide: InquirySectionService,
      useFactory: (
        inquiries: PrismaInquiries,
        prepare: PrepareFestivalActivity,
        adherents: PrismaAdherents,
      ) => new InquirySectionService(inquiries, prepare, adherents),
      inject: [PrismaInquiries, PrepareFestivalActivity, PrismaAdherents],
    },
  ],
  imports: [FestivalActivityCommonModule],
  exports: [InquirySectionService],
})
export class InquirySectionModule {}
