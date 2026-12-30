export class RegistrationError extends Error {
  constructor(
    readonly reasons: string[],
    errorMessage: string = "Erreur lors de l'inscription",
  ) {
    super(`${errorMessage}:\n${reasons.join("\n")}`);
  }
}

export class NotFulfilledRegistration extends RegistrationError {
  constructor(reasons: string[]) {
    super(reasons, "L'inscription n'est pas complète");
  }
}

export class NotNewAccountRegistration extends RegistrationError {
  constructor() {
    super(["Connecte-toi pour finaliser l'inscription de ton compte"]);
  }
}

export class AccountAlreadyExists extends RegistrationError {
  constructor() {
    super([
      "Un compte avec cet email existe déjà, connecte-toi pour finaliser ton inscription",
    ]);
  }
}

export class RegistrationAlreadyCompleted extends RegistrationError {
  constructor() {
    super(["Ton inscription est déjà finalisée"]);
  }
}
