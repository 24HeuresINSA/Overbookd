export class EditionError extends Error {}

export class EditionAccessDenied extends EditionError {}

export class EditionNotFound extends EditionError {
  constructor(id: number) {
    super(`La ${id}e édition n'existe pas`);
  }
}

export class CurrentEditionAlwaysWritable extends EditionError {
  constructor() {
    super("L'édition en cours ne peut pas passer en lecture seule");
  }
}

export class CurrentEditionAlwaysVisible extends EditionError {
  constructor() {
    super("L'édition en cours ne peut pas être masquée");
  }
}

export class EditionNameTooLong extends EditionError {
  constructor(maxLength: number) {
    super(`Le nom d'une édition ne peut pas dépasser ${maxLength} caractères`);
  }
}

export class OrgaWeekAfterEvent extends EditionError {
  constructor() {
    super("La semaine orga doit commencer avant la manif");
  }
}
