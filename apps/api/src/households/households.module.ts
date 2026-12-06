import { Module } from "@nestjs/common";
import { HouseholdAccessService } from "../common/household.service";
import { HouseholdsController } from "./households.controller";
import { HouseholdsService } from "./households.service";

@Module({
  controllers: [HouseholdsController],
  providers: [HouseholdsService, HouseholdAccessService],
  exports: [HouseholdAccessService],
})
export class HouseholdsModule {}
