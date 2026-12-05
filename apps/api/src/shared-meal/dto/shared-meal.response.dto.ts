import { ApiProperty } from "@nestjs/swagger";
import {
  Adherent,
  OnGoingSharedMeal,
  AboutMeal,
  Shotgun,
  PastSharedMeal,
  Expense,
} from "@overbookd/personal-account";

class AboutMealResponseDto implements AboutMeal {
  @ApiProperty()
  menu: string;

  @ApiProperty({ description: "day with moment string" })
  date: string;
}

class AdherentResponseDto implements Adherent {
  @ApiProperty()
  id: number;

  @ApiProperty({ description: "complete name" })
  name: string;

  @ApiProperty({ required: false, description: "profile picture url" })
  profilePicture?: string;
}

class ShotgunResponseDto extends AdherentResponseDto implements Shotgun {
  @ApiProperty({ type: Date, description: "when shotgun occurred" })
  date: Date;

  @ApiProperty({ description: "number of portions requested" })
  portions: number;
}

export class OnGoingSharedMealResponseDto implements OnGoingSharedMeal {
  @ApiProperty()
  id: number;

  @ApiProperty({ description: "when shared meal was created", type: Date })
  createdAt: Date;

  @ApiProperty({ type: AboutMealResponseDto })
  meal: AboutMeal;

  @ApiProperty({
    type: AdherentResponseDto,
    description: "Chef that offer meal",
  })
  chef: Adherent;

  @ApiProperty({ description: "shotguns opened" })
  areShotgunsOpen: boolean;

  @ApiProperty({ description: "allow guests to shotgun multiple portions" })
  areMultipleShotgunsAllowed: boolean;

  @ApiProperty({ description: "shotgun list", type: ShotgunResponseDto })
  shotguns: Shotgun[];

  @ApiProperty({ description: "total portion count" })
  portionCount: number;
}

class ExpenseResponseDto implements Expense {
  @ApiProperty({ description: "total meal amount in cents" })
  amount: number;
}

export class PastSharedMealResponseDto
  extends OnGoingSharedMealResponseDto
  implements PastSharedMeal
{
  @ApiProperty({ type: ExpenseResponseDto })
  expense: Expense;

  @ApiProperty({ description: "when shared meal was closed", type: Date })
  closedAt: Date;
}
