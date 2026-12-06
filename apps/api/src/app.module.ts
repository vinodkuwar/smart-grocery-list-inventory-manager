import "dotenv/config";
import { Module } from "@nestjs/common";
import { PassportModule } from "@nestjs/passport";
import { AuthModule } from "./auth/auth.module";
import { DashboardModule } from "./dashboard/dashboard.module";
import { HouseholdsModule } from "./households/households.module";
import { InventoryModule } from "./inventory/inventory.module";
import { PriceHistoryModule } from "./price-history/price-history.module";
import { PrismaModule } from "./prisma/prisma.module";
import { RecipesModule } from "./recipes/recipes.module";
import { ShoppingListModule } from "./shopping-list/shopping-list.module";
import { UsersModule } from "./users/users.module";

@Module({
  imports: [
    PrismaModule,
    PassportModule.register({ defaultStrategy: "jwt" }),
    AuthModule,
    DashboardModule,
    UsersModule,
    HouseholdsModule,
    InventoryModule,
    ShoppingListModule,
    RecipesModule,
    PriceHistoryModule,
  ],
})
export class AppModule {}
