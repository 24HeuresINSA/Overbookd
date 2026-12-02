import type { OfferMeal, UpdateMealMenu } from "@overbookd/http";
import type {
  Adherent,
  RecordExpense,
  OnGoingSharedMeal,
  PastSharedMeal,
  SharedMeal,
} from "@overbookd/personal-account";
import { HttpClient } from "~/utils/http/http-client";

export class MealSharingRepository {
  private static readonly basePath = "shared-meals";

  static offer(meal: OfferMeal) {
    return HttpClient.post<SharedMeal>(this.basePath, meal);
  }

  static all() {
    return HttpClient.get<SharedMeal[]>(this.basePath);
  }

  static allOnGoing() {
    return HttpClient.get<OnGoingSharedMeal[]>(`${this.basePath}/on-going`);
  }

  static allPast() {
    return HttpClient.get<PastSharedMeal[]>(`${this.basePath}/past`);
  }

  static myPast() {
    return HttpClient.get<PastSharedMeal[]>(`${this.basePath}/past/mine`);
  }

  static shotgun(mealId: SharedMeal["id"]) {
    return HttpClient.post<SharedMeal>(`${this.basePath}/${mealId}/shotgun`);
  }

  static removePortion(mealId: SharedMeal["id"], guestId: Adherent["id"]) {
    return HttpClient.post<SharedMeal>(
      `${this.basePath}/${mealId}/shotgun/${guestId}/remove-portion`,
    );
  }

  static cancelShotgun(mealId: SharedMeal["id"], guestId: Adherent["id"]) {
    return HttpClient.delete<SharedMeal>(
      `${this.basePath}/${mealId}/shotgun/${guestId}`,
    );
  }

  static recordExpense(mealId: SharedMeal["id"], expense: RecordExpense) {
    return HttpClient.post<PastSharedMeal>(
      `${this.basePath}/${mealId}/expense`,
      expense,
    );
  }

  static cancelMeal(mealId: SharedMeal["id"]) {
    return HttpClient.delete<void>(`${this.basePath}/${mealId}`);
  }

  static closeShotguns(mealId: SharedMeal["id"]) {
    return HttpClient.post<SharedMeal>(
      `${this.basePath}/${mealId}/close-shotguns`,
    );
  }

  static openShotguns(mealId: SharedMeal["id"]) {
    return HttpClient.post<SharedMeal>(
      `${this.basePath}/${mealId}/open-shotguns`,
    );
  }

  static updateMenu(mealId: SharedMeal["id"], update: UpdateMealMenu) {
    return HttpClient.patch<SharedMeal>(
      `${this.basePath}/${mealId}/menu`,
      update,
    );
  }

  static allowMultipleShotguns(mealId: SharedMeal["id"]) {
    return HttpClient.post<SharedMeal>(
      `${this.basePath}/${mealId}/allow-multiple-shotguns`,
    );
  }

  static disallowMultipleShotguns(mealId: SharedMeal["id"]) {
    return HttpClient.post<SharedMeal>(
      `${this.basePath}/${mealId}/disallow-multiple-shotguns`,
    );
  }
}
