import { ApiProperty } from "@nestjs/swagger";
import { RecordExpense } from "@overbookd/personal-account";
import { IsNotEmpty, IsNumber, IsOptional, IsString } from "class-validator";

export class RecordExpenseRequestDto implements RecordExpense {
  @ApiProperty({ description: "expense amount in cents", type: Number })
  @IsNumber()
  amount: number;

  @ApiProperty({
    description: "Final menu of the shared meal",
    required: false,
  })
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  menu?: string;
}
