class RecipeService {
    static async getDailyRecipes(date, diet = 'all') {
        const dateSeed = this.getDateSeed(date);

        try {
            const [simpleRecipes, mediumRecipes, gourmetRecipes] = await Promise.all([
                RecipeDatabase.getRecipesByDifficulty('simple', diet),
                RecipeDatabase.getRecipesByDifficulty('medium', diet),
                RecipeDatabase.getRecipesByDifficulty('gourmet', diet)
            ]);

            return {
                simple: this.selectRecipe(simpleRecipes, dateSeed),
                medium: this.selectRecipe(mediumRecipes, dateSeed + 1),
                gourmet: this.selectRecipe(gourmetRecipes, dateSeed + 2),
                date: date.toISOString()
            };
        } catch (error) {
            console.error('Error getting daily recipes:', error);
            return this.getFallbackRecipes();
        }
    }

    static async getWeeklyRecipes(weekStart, diet = 'all') {
        const weeklyRecipes = {};

        for (let i = 0; i < 7; i++) {
            const dayDate = new Date(weekStart);
            dayDate.setDate(weekStart.getDate() + i);

            weeklyRecipes[dayDate.toISOString().split('T')[0]] =
                await this.getDailyRecipes(dayDate, diet);
        }

        return weeklyRecipes;
    }

    static getDateSeed(date) {
        const dateStr = date.toISOString().split('T')[0]; // YYYY-MM-DD
        let hash = 0;
        for (let i = 0; i < dateStr.length; i++) {
            hash = ((hash << 5) - hash) + dateStr.charCodeAt(i);
            hash |= 0; // Convert to 32bit integer
        }
        return Math.abs(hash);
    }

    static selectRecipe(recipes, seed) {
        if (recipes.length === 0) return null;
        const index = seed % recipes.length;
        return recipes[index];
    }

    static getFallbackRecipes() {
        // Return fallback recipes if database is empty
        return {
            simple: {
                title: "Omelette nature",
                difficulty: "simple",
                prepTime: 10,
                cost: 2.0,
                servings: 1,
                ingredients: ["2 œufs", "Sel", "Poivre", "Beurre"],
                steps: ["Battre les œufs", "Cuire à feu moyen", "Assaisonner"]
            },
            medium: {
                title: "Pâtes sauce tomate",
                difficulty: "medium",
                prepTime: 20,
                cost: 3.5,
                servings: 2,
                ingredients: ["200g pâtes", "Sauce tomate", "Basilic"],
                steps: ["Cuire les pâtes", "Chauffer la sauce", "Mélanger"]
            },
            gourmet: {
                title: "Salade composée",
                difficulty: "gourmet",
                prepTime: 15,
                cost: 4.0,
                servings: 1,
                ingredients: ["Laitue", "Tomate", "Concombre", "Vinaigrette"],
                steps: ["Laver les légumes", "Couper en morceaux", "Assaisonner"]
            }
        };
    }

    static calculateNutrition(recipe) {
        // Simple nutrition estimation
        const baseCalories = recipe.ingredients.length * 80;
        return {
            calories: baseCalories,
            protein: Math.round(baseCalories * 0.15),
            carbs: Math.round(baseCalories * 0.55),
            fat: Math.round(baseCalories * 0.30)
        };
    }

    static aggregateIngredients(weeklyRecipes) {
        const ingredientMap = new Map();

        Object.values(weeklyRecipes).forEach(dailyRecipes => {
            Object.values(dailyRecipes).forEach(recipe => {
                if (recipe && recipe.ingredients) {
                    recipe.ingredients.forEach(ingredient => {
                        const normalized = ingredient.toLowerCase().trim();
                        ingredientMap.set(normalized, (ingredientMap.get(normalized) || 0) + 1);
                    });
                }
            });
        });

        return Array.from(ingredientMap.entries()).map(([ingredient, count]) => ({
            ingredient,
            count
        }));
    }
}