import type { EditionDates } from "@overbookd/edition";
import type { EditionWithLogo } from "@overbookd/http";
import { HttpClient } from "~/utils/http/http-client";
import { ImageRepository } from "~/utils/http/image.repository";

export class EditionRepository {
  private static readonly basePath = "editions";

  static getVisible() {
    return HttpClient.get<EditionWithLogo[]>(this.basePath);
  }

  static getCurrent() {
    return HttpClient.get<EditionWithLogo>(`${this.basePath}/current`);
  }

  static startNext(dates: EditionDates) {
    return HttpClient.post<EditionWithLogo>(this.basePath, dates);
  }

  static reschedule(dates: EditionDates) {
    return HttpClient.patch<EditionWithLogo>(`${this.basePath}/current`, dates);
  }

  static configure(
    id: number,
    settings: Partial<
      Pick<EditionWithLogo, "isReadOnly" | "isHidden" | "name">
    >,
  ) {
    return HttpClient.patch<EditionWithLogo>(
      `${this.basePath}/${id}`,
      settings,
    );
  }

  static uploadLogo(id: number, logo: FormData) {
    return HttpClient.post<EditionWithLogo>(
      `${this.basePath}/${id}/logo`,
      logo,
    );
  }

  static getLogo(id: number): Promise<string | Error> {
    return ImageRepository.getImage(`${this.basePath}/${id}/logo`);
  }
}
