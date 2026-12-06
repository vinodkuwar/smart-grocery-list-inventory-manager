import { Module } from "@nestjs/common";
import { HouseholdsModule } from "../households/households.module";
import { ShoppingListController } from "./shopping-list.controller";
import { ShoppingListService } from "./shopping-list.service";

@Module({ imports: [HouseholdsModule], controllers: [ShoppingListController], providers: [ShoppingListService] })
export class ShoppingListModule {}
