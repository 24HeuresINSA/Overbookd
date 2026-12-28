import {
  AssignmentPreference,
  DEFAULT_PREFERENCE,
  PagesPreference,
  PlanningPreference,
  Preference,
} from "@overbookd/http";
import { isPageURL, PageURL } from "@overbookd/web-page";
import { existing } from "../../../common/query/existing";
import { DatabaseList, toList } from "../../../common/query/list";
import { PrismaService } from "../../../prisma.service";
import { Preferences } from "../preference.service";

export class PrismaPreferences implements Preferences {
  constructor(private readonly prisma: PrismaService) {}

  async findOne(userId: number): Promise<Preference> {
    const dbPreference = await this.prisma.orm.Preference.select(
      "paperPlanning",
      "assignment",
      "favoritePages",
    )
      .where({ userId })
      .first();
    if (!dbPreference) return DEFAULT_PREFERENCE;

    const pagesPreference = this.toPagePreference(dbPreference.favoritePages);
    return { ...dbPreference, ...pagesPreference };
  }

  async savePlanningPreference(
    userId: number,
    preference: PlanningPreference,
  ): Promise<PlanningPreference> {
    return this.prisma.orm.Preference.select("paperPlanning").upsert({
      create: { userId, favoritePages: [], ...preference },
      update: preference,
    });
  }

  async saveAssignmentPreference(
    userId: number,
    preference: AssignmentPreference,
  ): Promise<AssignmentPreference> {
    return this.prisma.orm.Preference.select("assignment").upsert({
      create: { userId, favoritePages: [], ...preference },
      update: preference,
    });
  }

  async addPageToFavorites(
    userId: number,
    page: PageURL,
  ): Promise<PagesPreference> {
    const { favoritePages } = await this.prisma.transaction(async (orm) => {
      await orm.Preference.createAndCount([{ userId, favoritePages: [] }], {
        onConflict: "skip",
      });
      const preference = orm.Preference.select("favoritePages").where({
        userId,
      });
      const saved = await existing(preference.forUpdate().first());
      return existing(
        preference.updateFirst({
          favoritePages: [...(saved.favoritePages ?? []), page],
        }),
      );
    });
    return this.toPagePreference(favoritePages);
  }

  async removePageFromFavorites(
    userId: number,
    page: PageURL,
  ): Promise<PagesPreference> {
    const currentPreferences = await this.prisma.orm.Preference.select(
      "favoritePages",
    )
      .where({ userId })
      .first();
    if (!currentPreferences) return undefined!;

    const updatedFavoritePages = toList(
      currentPreferences.favoritePages,
    ).filter((favoritePage) => favoritePage !== page);

    const { favoritePages } = await this.prisma.orm.Preference.select(
      "favoritePages",
    ).upsert({
      create: { userId, favoritePages: updatedFavoritePages },
      update: { favoritePages: updatedFavoritePages },
    });
    return this.toPagePreference(favoritePages);
  }

  private toPagePreference(pages: DatabaseList): PagesPreference {
    return { favoritePages: toList(pages).filter((page) => isPageURL(page)) };
  }
}
