import { Type } from "class-transformer";
import { IsDateString, IsNumber, IsOptional, IsString, MaxLength, Min, MinLength } from "class-validator";

export class CreateInventoryDto {
  @IsString() @MinLength(1) @MaxLength(100) name!: string;
  @IsString() @MinLength(1) @MaxLength(60) category!: string;
  @Type(() => Number) @IsNumber() @Min(0.01) quantity!: number;
  @IsString() @MinLength(1) @MaxLength(30) unit!: string;
  @IsOptional() @Type(() => Number) @IsNumber() @Min(0) minimumStock?: number;
  @IsOptional() @Type(() => Number) @IsNumber() @Min(0) purchasePrice?: number;
  @IsDateString() expiryDate!: string;
  @IsOptional() @IsString() @MaxLength(80) location?: string;
}
