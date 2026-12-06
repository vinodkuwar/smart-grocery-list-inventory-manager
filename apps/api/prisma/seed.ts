import "dotenv/config";
import { PrismaClient } from "@prisma/client";
import * as bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  const email = "demo@gather.app";
  const password = await bcrypt.hash("Pantry123!", 12);
  const user = await prisma.user.upsert({
    where: { email },
    update: { name: "Vinod Kuwar", password },
    create: { name: "Vinod Kuwar", email, password },
  });
  let household = await prisma.household.findFirst({ where: { name: "The Morgan Home", members: { some: { userId: user.id } } } });
  if (!household) {
    household = await prisma.household.create({
      data: { name: "The Morgan Home", members: { create: { userId: user.id, role: "ADMIN" } } },
    });
  }

  if (!(await prisma.inventoryItem.count({ where: { householdId: household.id } }))) {
    const inventory = [
      ["Avocados", "Produce", 2, "pcs", 3, 1.25, 3, "Fruit bowl"],
      ["Whole milk", "Dairy", 1, "L", 1, 2.49, 2, "Fridge"],
      ["Sourdough bread", "Bakery", 1, "loaf", 1, 4.5, 1, "Counter"],
      ["Free-range eggs", "Dairy", 8, "pcs", 4, 4.25, 12, "Fridge"],
      ["Baby spinach", "Produce", 1, "bag", 1, 3.49, 5, "Fridge"],
      ["Penne pasta", "Pantry", 3, "packs", 1, 2.1, 200, "Pantry"],
      ["Cherry tomatoes", "Produce", 1, "box", 2, 3.2, 6, "Fridge"],
      ["Olive oil", "Pantry", 1, "bottle", 1, 8.75, 240, "Pantry"],
    ] as const;
    await prisma.inventoryItem.createMany({
      data: inventory.map(([name, category, quantity, unit, minimumStock, purchasePrice, expiryDays, location]) => ({
        householdId: household!.id, name, category, quantity, unit, minimumStock, purchasePrice, location,
        expiryDate: new Date(Date.now() + expiryDays * 86400000),
      })),
    });
  }

  if (!(await prisma.shoppingListItem.count({ where: { householdId: household.id } }))) {
    await prisma.shoppingListItem.createMany({
      data: [
        { householdId: household.id, name: "Oat milk", quantity: 2, unit: "cartons", category: "Dairy & alternatives", price: 3.4 },
        { householdId: household.id, name: "Avocados", quantity: 3, unit: "pcs", category: "Produce", price: 1.25 },
        { householdId: household.id, name: "Lemons", quantity: 4, unit: "pcs", category: "Produce", price: 0.6 },
        { householdId: household.id, name: "Dish soap", quantity: 1, unit: "bottle", category: "Household", price: 3.99, purchased: true },
      ],
    });
  }

  const recipes = [
    { name: "Creamy tomato penne", description: "A cozy, weeknight pasta with fresh tomatoes and a silky sauce.", instructions: "Boil penne until al dente. Saute tomatoes in olive oil, fold in spinach, then toss with pasta and a splash of pasta water.", prepTime: 25, servings: 2, ingredients: [["Penne pasta", 200, "g"], ["Cherry tomatoes", 1, "box"], ["Olive oil", 1, "tbsp"], ["Baby spinach", 1, "handful"]] },
    { name: "Green goddess toast", description: "Crunchy sourdough topped with creamy avocado and greens.", instructions: "Toast sourdough. Mash ripe avocado with a squeeze of lemon, season, and layer with baby spinach.", prepTime: 10, servings: 2, ingredients: [["Sourdough bread", 2, "slices"], ["Avocados", 1, "pcs"], ["Baby spinach", 1, "handful"], ["Lemon", 1, "pcs"]] },
    { name: "Garden omelette", description: "Fluffy eggs packed with fresh greens and cherry tomatoes.", instructions: "Whisk eggs with milk. Cook gently in a buttered pan, add spinach and tomatoes, fold and serve warm.", prepTime: 15, servings: 1, ingredients: [["Free-range eggs", 2, "pcs"], ["Baby spinach", 1, "handful"], ["Cherry tomatoes", 5, "pcs"], ["Whole milk", 2, "tbsp"]] },
  ];
  for (const recipe of recipes) {
    await prisma.recipe.upsert({
      where: { id: recipe.name.toLowerCase().replace(/[^a-z0-9]+/g, "-") },
      update: {},
      create: {
        id: recipe.name.toLowerCase().replace(/[^a-z0-9]+/g, "-"),
        name: recipe.name,
        description: recipe.description,
        instructions: recipe.instructions,
        prepTime: recipe.prepTime,
        servings: recipe.servings,
        ingredients: { create: recipe.ingredients.map(([name, quantity, unit]) => ({ name, quantity, unit })) },
      },
    });
  }

  console.log(`Seed complete. Demo user: ${email}`);
}

main()
  .catch((error: unknown) => { console.error(error); process.exitCode = 1; })
  .finally(async () => { await prisma.$disconnect(); });
