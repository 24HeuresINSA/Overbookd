import { LogisticError } from "../../logistic.error";

class InventoryStorageError extends LogisticError {}

export class StorageNameRequired extends InventoryStorageError {
  constructor() {
    super("Le nom du lieu de stockage est obligatoire");
  }
}

export class StorageAlreadyExists extends InventoryStorageError {
  constructor(name: string) {
    super(`Le lieu de stockage "${name}" existe déjà`);
  }
}

export class StorageNotFound extends InventoryStorageError {
  constructor(slug: string) {
    super(`Le lieu de stockage "${slug}" n'existe pas`);
  }
}

export class StorageNotEmpty extends InventoryStorageError {
  constructor(name: string) {
    super(
      `Impossible de supprimer le lieu de stockage "${name}", il contient encore du matos`,
    );
  }
}
