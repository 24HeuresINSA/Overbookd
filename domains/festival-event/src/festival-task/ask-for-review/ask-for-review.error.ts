import { ReadyForReviewError } from "../../common/ready-for-review.error";
import { Draft } from "../festival-task";
import { InReviewSpecification } from "./in-review-specification";

export class AskForReviewError extends ReadyForReviewError {
  constructor(task: Draft) {
    super(InReviewSpecification.generateErrors(task), "FT");
  }
}
