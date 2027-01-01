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

export class EmailAlreadyUsed extends RegistrationError {
  constructor() {
    super([
      "Un compte avec cette adresse mail existe déjà. Si tu n'arrives pas à te connecter, contacte dsi@24heures.org",
    ]);
  }
}

export class AlreadyRegistered extends RegistrationError {
  constructor() {
    super(["Tu es déjà inscrit·e"]);
  }
}

export class AlreadyHasApplication extends RegistrationError {
  constructor() {
    super(["Tu as déjà une candidature en cours"]);
  }
}
