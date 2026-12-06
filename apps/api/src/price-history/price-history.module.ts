import { Module } from "@nestjs/common";
import { HouseholdsModule } from "../households/households.module";
import { PriceHistoryController } from "./price-history.controller";
import { PriceHistoryService } from "./price-history.service";

@Module({ imports: [HouseholdsModule], controllers: [PriceHistoryController], providers: [PriceHistoryService] })
export class PriceHistoryModule {}
