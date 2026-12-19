import { Module } from "@nestjs/common";
import { BorrowModule } from "./borrow/borrow.module";
import { CatalogModule } from "./catalog/catalog.module";
import { DashboardModule } from "./dashboard/dashboard.module";
import { InventoryModule } from "./inventory/inventory.module";

@Module({
  imports: [DashboardModule, CatalogModule, InventoryModule, BorrowModule],
})
export class LogisticModule {}
