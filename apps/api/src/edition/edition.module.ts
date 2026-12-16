import { Module } from "@nestjs/common";
import { ManageEditions } from "@overbookd/edition";
import { PrismaModule } from "../prisma.module";
import { PrismaService } from "../prisma.service";
import { FileService } from "../utils/file.service";
import { EditionController } from "./edition.controller";
import { EditionService } from "./edition.service";
import { PrismaEditions } from "./repository/editions.prisma";

@Module({
  controllers: [EditionController],
  providers: [
    {
      provide: PrismaEditions,
      useFactory: (prisma: PrismaService) => new PrismaEditions(prisma),
      inject: [PrismaService],
    },
    {
      provide: ManageEditions,
      useFactory: (editions: PrismaEditions) => new ManageEditions(editions),
      inject: [PrismaEditions],
    },
    {
      provide: EditionService,
      useFactory: (manageEditions: ManageEditions, prisma: PrismaService) =>
        new EditionService(manageEditions, prisma, new FileService()),
      inject: [ManageEditions, PrismaService],
    },
  ],
  imports: [PrismaModule],
})
export class EditionModule {}
