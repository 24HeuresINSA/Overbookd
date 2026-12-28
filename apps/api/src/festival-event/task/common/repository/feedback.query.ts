import { selectUserIdentifier } from "../../../../common/query/user.query";
import { orm, required } from "../../../../orm";

export const selectFeedback = orm.FestivalTaskFeedback.fragment((feedbacks) =>
  feedbacks
    .select("content", "publishedAt")
    .include("author", (author) => required(author.with(selectUserIdentifier)))
    .orderBy(({ publishedAt }) => publishedAt.asc()),
);
