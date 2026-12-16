import { ArgumentsHost, Catch, ForbiddenException } from "@nestjs/common";
import { BaseExceptionFilter } from "@nestjs/core";
import { PrismaClientKnownRequestError } from "../generated/prisma/internal/prismaNamespace";
import { PAST_EDITION_TRANSACTIONS } from "./past-edition-transactions";

const ROW_LEVEL_SECURITY_VIOLATION = "42501";

function isRowLevelSecurityViolation(
  exception: PrismaClientKnownRequestError,
): boolean {
  const cause = (
    exception.meta?.driverAdapterError as { cause?: { code?: string } }
  )?.cause;
  return cause?.code === ROW_LEVEL_SECURITY_VIOLATION;
}

@Catch(PrismaClientKnownRequestError)
export class PastEditionWriteFilter extends BaseExceptionFilter {
  catch(exception: PrismaClientKnownRequestError, host: ArgumentsHost) {
    if (!isRowLevelSecurityViolation(exception)) {
      return super.catch(exception, host);
    }
    const isTransaction = exception.meta?.modelName === "Transaction";
    const message = isTransaction
      ? PAST_EDITION_TRANSACTIONS
      : "Cette modification ne correspond pas à l'édition consultée";
    return super.catch(new ForbiddenException(message), host);
  }
}
