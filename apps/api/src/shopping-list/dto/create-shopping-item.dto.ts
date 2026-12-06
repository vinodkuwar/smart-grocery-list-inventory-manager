import { Type } from "class-transformer";
import { IsBoolean, IsNumber, IsOptional, IsString, MaxLength, Min, MinLength } from "class-validator";

export class CreateShoppingItemDto {
  @IsString() @MinLength(1) @MaxLength(100) name!: string;
  @IsOptional() @Type(() => Number) @IsNumber() @Min(0.01) quantity?: number;
  @IsOptional() @IsString() @MaxLength(30) unit?: string;
  @IsOptional() @IsString() @MaxLength(60) category?: string;
  @IsOptional() @Type(() => Number) @IsNumber() @Min(0) price?: number;
  @IsOptional() @IsBoolean() purchased?: boolean;
}
