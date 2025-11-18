class RecipeDatabase {
    static DB_NAME = 'RecipesDB';
    static DB_VERSION = 2;
    static db = null;

    static async init() {
        return new Promise((resolve, reject) => {
            const request = indexedDB.open(this.DB_NAME, this.DB_VERSION);

            request.onerror = () => reject(request.error);
            request.onsuccess = () => {
                this.db = request.result;
                this.checkInitialData().then(resolve);
            };

            request.onupgradeneeded = (event) => {
                const db = event.target.result;
                const oldVersion = event.oldVersion;

                if (oldVersion < 1) {
                    // Initial schema
                    if (!db.objectStoreNames.contains('recipes')) {
                        const store = db.createObjectStore('recipes', { keyPath: 'id', autoIncrement: true });
                        store.createIndex('diet', 'diet', { unique: false });
                        store.createIndex('difficulty', 'difficulty', { unique: false });
                        store.createIndex('prepTime', 'prepTime', { unique: false });
                    }

                    if (!db.objectStoreNames.contains('userPrefs')) {
                        db.createObjectStore('userPrefs', { keyPath: 'id' });
                    }
                }

                if (oldVersion < 2) {
                    // Add cost index for student features
                    const transaction = event.target.transaction;
                    const recipeStore = transaction.objectStore('recipes');
                    if (!recipeStore.indexNames.contains('cost')) {
                        recipeStore.createIndex('cost', 'cost', { unique: false });
                    }
                }
            };
        });
    }

    static async checkInitialData() {
        const count = await this.getRecipeCount();
        if (count === 0) {
            await this.loadSampleRecipes();
        }
    }

    static async getRecipeCount() {
        return new Promise((resolve, reject) => {
            const transaction = this.db.transaction(['recipes'], 'readonly');
            const store = transaction.objectStore('recipes');
            const request = store.count();

            request.onsuccess = () => resolve(request.result);
            request.onerror = () => reject(request.error);
        });
    }

    static async loadSampleRecipes() {
        const sampleRecipes = this.getSampleRecipes();
        const transaction = this.db.transaction(['recipes'], 'readwrite');
        const store = transaction.objectStore('recipes');

        sampleRecipes.forEach(recipe => store.put(recipe));

        return transaction.complete;
    }

    static getSampleRecipes() {
        return [
            // Simple recipes
            {
                id: 1,
                title: "Omelette aux herbes",
                difficulty: "simple",
                diet: "vegetarian",
                prepTime: 10,
                cost: 2.5,
                servings: 1,
                ingredients: ["2 œufs", "1 c.à.s herbes fraîches", "Sel", "Poivre", "1 c.à.s d'huile d'olive"],
                steps: [
                    "Battre les œufs dans un bol avec du sel et du poivre",
                    "Ajouter les herbes fraîches",
                    "Chauffer l'huile dans une poêle",
                    "Verser les œufs et cuire 3-4 minutes"
                ]
            },
            {
                id: 2,
                title: "Pâtes à l'ail et huile d'olive",
                difficulty: "simple",
                diet: "vegetarian",
                prepTime: 15,
                cost: 3.0,
                servings: 2,
                ingredients: ["200g pâtes", "2 gousses d'ail", "4 c.à.s huile d'olive", "Persil", "Sel"],
                steps: [
                    "Cuire les pâtes selon instructions",
                    "Émincer finement l'ail",
                    "Faire revenir l'ail dans l'huile d'olive",
                    "Mélanger avec les pâtes cuites"
                ]
            },
            {
                id: 3,
                title: "Salade de thon rapide",
                difficulty: "simple",
                diet: "all",
                prepTime: 8,
                cost: 4.0,
                servings: 1,
                ingredients: ["1 boîte de thon", "1 tomate", "1/4 d'oignon rouge", "1 c.à.s mayonnaise", "Jus de citron"],
                steps: [
                    "Égoutter le thon",
                    "Couper la tomate et l'oignon en dés",
                    "Mélanger tous les ingrédients",
                    "Ajouter le jus de citron"
                ]
            },

            // Medium recipes
            {
                id: 4,
                title: "Poulet curry coco",
                difficulty: "medium",
                diet: "all",
                prepTime: 25,
                cost: 6.5,
                servings: 2,
                ingredients: ["2 filets de poulet", "1 oignon", "2 c.à.s pâte de curry", "200ml lait de coco", "Riz basmati"],
                steps: [
                    "Cuire le riz selon instructions",
                    "Couper le poulet en dés",
                    "Faire revenir l'oignon et le poulet",
                    "Ajouter la pâte de curry puis le lait de coco",
                    "Laisser mijoter 15 minutes"
                ]
            },
            {
                id: 5,
                title: "Risotto aux champignons",
                difficulty: "medium",
                diet: "vegetarian",
                prepTime: 30,
                cost: 5.5,
                servings: 2,
                ingredients: ["200g riz arborio", "300g champignons", "1 oignon", "1L bouillon", "50g parmesan"],
                steps: [
                    "Préparer le bouillon chaud",
                    "Faire revenir oignon et champignons",
                    "Ajouter le riz et remuer",
                    "Ajouter le bouillon progressivement",
                    "Incorporer le parmesan à la fin"
                ]
            },

            // Gourmet recipes
            {
                id: 6,
                title: "Saumon en croûte d'herbes",
                difficulty: "gourmet",
                diet: "all",
                prepTime: 40,
                cost: 12.0,
                servings: 2,
                ingredients: ["2 filets de saumon", "Pain chapelure", "Herbes fraîches", "1 citron", "Beurre"],
                steps: [
                    "Préchauffer le four à 180°C",
                    "Mélanger chapelure et herbes",
                    "Enrober le saumon du mélange",
                    "Cuire 20 minutes au four",
                    "Servir avec des quartiers de citron"
                ]
            },
            {
                id: 7,
                title: "Lasagnes végétariennes",
                difficulty: "gourmet",
                diet: "vegetarian",
                prepTime: 60,
                cost: 8.0,
                servings: 4,
                ingredients: ["Pâtes à lasagne", "500g épinards", "400g ricotta", "Sauce tomate", "Mozzarella"],
                steps: [
                    "Préchauffer le four à 190°C",
                    "Préparer la farce aux épinards et ricotta",
                    "Monter les lasagnes en alternant couches",
                    "Cuire 40 minutes au four"
                ]
            },
            // Add more sample recipes as needed...
            {
                id: 8,
                title: "Wrap avocat et légumes",
                difficulty: "simple",
                diet: "vegan",
                prepTime: 10,
                cost: 3.5,
                servings: 1,
                ingredients: ["1 tortilla", "1/2 avocat", "Concombre", "Carotte râpée", "Sauce tahini"],
                steps: [
                    "Écraser l'avocat sur la tortilla",
                    "Ajouter les légumes coupés en julienne",
                    "Arroser de sauce tahini",
                    "Rouler le wrap fermement"
                ]
            },
            {
                id: 9,
                title: "Soupe de lentilles",
                difficulty: "simple",
                diet: "vegan",
                prepTime: 25,
                cost: 4.0,
                servings: 3,
                ingredients: ["200g lentilles", "1 carotte", "1 oignon", "2 gousses d'ail", "Bouillon végétal"],
                steps: [
                    "Faire revenir oignon et ail",
                    "Ajouter carotte et lentilles",
                    "Couvrir de bouillon et cuire 20min",
                    "Mixer si souhaité"
                ]
            }
        ];
    }

    static async getRecipesByDifficulty(difficulty, diet = 'all') {
        return new Promise((resolve, reject) => {
            const transaction = this.db.transaction(['recipes'], 'readonly');
            const store = transaction.objectStore('recipes');
            const index = store.index('difficulty');
            const request = index.getAll(difficulty);

            request.onsuccess = () => {
                let recipes = request.result;

                // Filter by diet
                if (diet !== 'all') {
                    if (diet === 'student') {
                        // Student filter: quick and cheap
                        recipes = recipes.filter(recipe =>
                            recipe.prepTime <= 30 && recipe.cost <= 5
                        );
                    } else {
                        recipes = recipes.filter(recipe => recipe.diet === diet);
                    }
                }

                resolve(recipes);
            };
            request.onerror = () => reject(request.error);
        });
    }

    static async getAllRecipes() {
        return new Promise((resolve, reject) => {
            const transaction = this.db.transaction(['recipes'], 'readonly');
            const store = transaction.objectStore('recipes');
            const request = store.getAll();

            request.onsuccess = () => resolve(request.result);
            request.onerror = () => reject(request.error);
        });
    }

    static async saveUserPreferences(userId, preferences) {
        return new Promise((resolve, reject) => {
            const transaction = this.db.transaction(['userPrefs'], 'readwrite');
            const store = transaction.objectStore('userPrefs');

            const userPrefs = {
                id: userId,
                preferences: preferences,
                lastSync: new Date().toISOString()
            };

            const request = store.put(userPrefs);
            request.onsuccess = () => resolve();
            request.onerror = () => reject(request.error);
        });
    }

    static async getUserPreferences(userId) {
        return new Promise((resolve, reject) => {
            const transaction = this.db.transaction(['userPrefs'], 'readonly');
            const store = transaction.objectStore('userPrefs');
            const request = store.get(userId);

            request.onsuccess = () => resolve(request.result?.preferences || {});
            request.onerror = () => reject(request.error);
        });
    }

    static async saveWeeklyPlan(userId, weekStart, recipes) {
        return new Promise((resolve, reject) => {
            const transaction = this.db.transaction(['userPrefs'], 'readwrite');
            const store = transaction.objectStore('userPrefs');

            const weeklyPlan = {
                id: `weekly_${userId}_${weekStart.toISOString().split('T')[0]}`,
                userId: userId,
                weekStart: weekStart.toISOString(),
                recipes: recipes,
                createdAt: new Date().toISOString()
            };

            const request = store.put(weeklyPlan);
            request.onsuccess = () => resolve();
            request.onerror = () => reject(request.error);
        });
    }

    static async getWeeklyPlan(userId, weekStart) {
        return new Promise((resolve, reject) => {
            const transaction = this.db.transaction(['userPrefs'], 'readonly');
            const store = transaction.objectStore('userPrefs');
            const planId = `weekly_${userId}_${weekStart.toISOString().split('T')[0]}`;
            const request = store.get(planId);

            request.onsuccess = () => resolve(request.result?.recipes || null);
            request.onerror = () => reject(request.error);
        });
    }
}