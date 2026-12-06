import { Injectable, NotFoundException } from "@nestjs/common";
import { HouseholdAccessService } from "../common/household.service";
import { PrismaService } from "../prisma/prisma.service";

@Injectable()
export class RecipesService {
  constructor(private readonly prisma: PrismaService, private readonly access: HouseholdAccessService) {}

  async list(userId: string) {
    const householdId = await this.access.getDefaultHouseholdId(userId);
    const [recipes, inventory] = await Promise.all([
      this.prisma.recipe.findMany({ include: { ingredients: true }, orderBy: { name: "asc" } }),
      this.prisma.inventoryItem.findMany({ where: { householdId }, select: { name: true } }),
    ]);
    const available = new Set(inventory.map((item) => item.name.toLowerCase()));
    return recipes.map((recipe) => {
      const missingIngredients = recipe.ingredients.filter((ingredient) => !available.has(ingredient.name.toLowerCase())).map((ingredient) => ingredient.name);
      return { ...recipe, missingIngredients, availableCount: recipe.ingredients.length - missingIngredients.length };
    });
  }

  async get(id: string) {
    const recipe = await this.prisma.recipe.findUnique({ where: { id }, include: { ingredients: true } });
    if (!recipe) throw new NotFoundException("Recipe not found.");
    return recipe;
  }
}
