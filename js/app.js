class RecipeApp {
    constructor() {
        this.currentDate = new Date();
        this.currentWeek = this.getWeekStart(new Date());
        this.currentDiet = 'all';
        this.currentView = 'day';
        this.user = null;
        this.weeklyRecipes = {};
        this.init();
    }

    async init() {
        await this.initDatabase();
        this.setupEventListeners();
        this.setupAuth();
        this.loadContent();
        this.registerServiceWorker();
        this.setupInstallPrompt();
    }

    async initDatabase() {
        try {
            await RecipeDatabase.init();
            console.log('Database initialized successfully');
        } catch (error) {
            console.error('Database initialization failed:', error);
        }
    }

    setupAuth() {
        // Check existing session
        const savedUser = localStorage.getItem('recipeAppUser');
        if (savedUser) {
            this.user = JSON.parse(savedUser);
            this.updateAuthUI();
        }
    }

    handleGoogleSignIn(response) {
        const user = {
            id: response.credential,
            name: response.name,
            email: response.email,
            avatar: response.picture
        };

        this.user = user;
        localStorage.setItem('recipeAppUser', JSON.stringify(user));
        this.updateAuthUI();

        // Sync preferences to cloud if needed
        this.syncUserPreferences();
    }

    updateAuthUI() {
        const signedOut = document.getElementById('signedOut');
        const signedIn = document.getElementById('signedIn');
        const userName = document.getElementById('userName');
        const userAvatar = document.getElementById('userAvatar');

        if (this.user) {
            signedOut.style.display = 'none';
            signedIn.style.display = 'flex';
            userName.textContent = this.user.name;
            userAvatar.src = this.user.avatar;
        } else {
            signedOut.style.display = 'block';
            signedIn.style.display = 'none';
        }
    }

    setupEventListeners() {
        // Diet filter
        document.getElementById('dietFilter').addEventListener('change', (e) => {
            this.currentDiet = e.target.value;
            this.loadContent();
        });

        // Day navigation
        document.getElementById('prevDay').addEventListener('click', () => {
            this.currentDate.setDate(this.currentDate.getDate() - 1);
            this.loadDayView();
        });

        document.getElementById('nextDay').addEventListener('click', () => {
            this.currentDate.setDate(this.currentDate.getDate() + 1);
            this.loadDayView();
        });

        // View toggle
        document.getElementById('dayViewBtn').addEventListener('click', () => {
            this.switchView('day');
        });

        document.getElementById('weekViewBtn').addEventListener('click', () => {
            this.switchView('week');
        });

        // Week navigation
        document.getElementById('prevWeek').addEventListener('click', () => {
            this.currentWeek.setDate(this.currentWeek.getDate() - 7);
            this.loadWeekView();
        });

        document.getElementById('nextWeek').addEventListener('click', () => {
            this.currentWeek.setDate(this.currentWeek.getDate() + 7);
            this.loadWeekView();
        });

        // Week actions
        document.getElementById('generateWeekBtn').addEventListener('click', () => {
            this.generateWeeklyMealPlan();
        });

        document.getElementById('shoppingListBtn').addEventListener('click', () => {
            this.generateShoppingList();
        });

        // Sign out
        document.getElementById('signOutBtn').addEventListener('click', () => {
            this.signOut();
        });
    }

    switchView(view) {
        this.currentView = view;

        // Update buttons
        document.getElementById('dayViewBtn').classList.toggle('active', view === 'day');
        document.getElementById('weekViewBtn').classList.toggle('active', view === 'week');

        // Show/hide views
        document.getElementById('dayView').classList.toggle('active', view === 'day');
        document.getElementById('weekView').classList.toggle('active', view === 'week');

        if (view === 'week') {
            this.loadWeekView();
        } else {
            this.loadDayView();
        }
    }

    async loadContent() {
        if (this.currentView === 'day') {
            await this.loadDayView();
        } else {
            await this.loadWeekView();
        }
    }

    async loadDayView() {
        this.updateDateDisplay();

        try {
            const recipes = await RecipeService.getDailyRecipes(this.currentDate, this.currentDiet);
            this.displayRecipes(recipes);
            this.displayUpcomingRecipes();
        } catch (error) {
            console.error('Error loading day view:', error);
            this.displayError('Erreur de chargement des recettes');
        }
    }

    async loadWeekView() {
        this.updateWeekDisplay();

        try {
            this.weeklyRecipes = await RecipeService.getWeeklyRecipes(this.currentWeek, this.currentDiet);
            this.displayWeeklyRecipes();
        } catch (error) {
            console.error('Error loading week view:', error);
            this.displayError('Erreur de chargement du planning de la semaine');
        }
    }

    updateDateDisplay() {
        const dateStr = this.currentDate.toLocaleDateString('fr-FR', {
            weekday: 'long',
            year: 'numeric',
            month: 'long',
            day: 'numeric'
        });
        document.getElementById('currentDate').textContent = dateStr;
    }

    updateWeekDisplay() {
        const weekEnd = new Date(this.currentWeek);
        weekEnd.setDate(this.currentWeek.getDate() + 6);

        document.getElementById('currentWeek').textContent =
            `Semaine du ${this.currentWeek.toLocaleDateString('fr-FR')} au ${weekEnd.toLocaleDateString('fr-FR')}`;
    }

    displayRecipes(recipes) {
        this.displayRecipe('simple', recipes.simple);
        this.displayRecipe('medium', recipes.medium);
        this.displayRecipe('gourmet', recipes.gourmet);
    }

    displayRecipe(level, recipe) {
        const container = document.getElementById(level + 'Recipe');

        if (!recipe) {
            container.innerHTML = '<p>Aucune recette disponible pour ce régime</p>';
            return;
        }

        const nutrition = RecipeService.calculateNutrition(recipe);

        container.innerHTML = `
            <h4>${recipe.title}</h4>
            <div class="recipe-meta">
                <span>⏱ ${recipe.prepTime} min</span>
                <span>👥 ${recipe.servings} pers.</span>
                <span class="budget-info">💰 €${recipe.cost?.toFixed(2) || '2.50'}</span>
                <span class="quick-prep">🔥 ${nutrition.calories} kcal</span>
            </div>
            <h5>📋 Ingrédients:</h5>
            <ul class="ingredients-list">
                ${recipe.ingredients.map(ing => `<li>${ing}</li>`).join('')}
            </ul>
            <h5>👨‍🍳 Préparation:</h5>
            <ol class="steps-list">
                ${recipe.steps.map(step => `<li>${step}</li>`).join('')}
            </ol>
        `;
    }

    displayWeeklyRecipes() {
        for (let i = 0; i < 7; i++) {
            const dayDate = new Date(this.currentWeek);
            dayDate.setDate(this.currentWeek.getDate() + i);
            const dateKey = dayDate.toISOString().split('T')[0];
            const recipes = this.weeklyRecipes[dateKey];

            this.displayDayRecipes(i, recipes);
        }
    }

    displayDayRecipes(dayIndex, recipes) {
        const dayElement = document.querySelector(`[data-day="${dayIndex}"]`);

        if (!recipes || !recipes.simple) {
            dayElement.innerHTML = '<p>Aucune recette disponible</p>';
            return;
        }

        dayElement.innerHTML = `
            <div class="day-recipe-item">
                <span class="recipe-difficulty difficulty-simple">⚡ Simple</span>
                <strong>${recipes.simple.title}</strong>
                <div class="recipe-meta">
                    <span>⏱ ${recipes.simple.prepTime} min</span>
                    <span class="budget-info">€${recipes.simple.cost?.toFixed(2) || '2.50'}</span>
                </div>
            </div>
            <div class="day-recipe-item">
                <span class="recipe-difficulty difficulty-medium">⚖️ Standard</span>
                <strong>${recipes.medium.title}</strong>
                <div class="recipe-meta">
                    <span>⏱ ${recipes.medium.prepTime} min</span>
                    <span class="budget-info">€${recipes.medium.cost?.toFixed(2) || '4.00'}</span>
                </div>
            </div>
            <div class="day-recipe-item">
                <span class="recipe-difficulty difficulty-gourmet">👑 Gourmet</span>
                <strong>${recipes.gourmet.title}</strong>
                <div class="recipe-meta">
                    <span>⏱ ${recipes.gourmet.prepTime} min</span>
                    <span class="budget-info">€${recipes.gourmet.cost?.toFixed(2) || '6.00'}</span>
                </div>
            </div>
        `;
    }

    async displayUpcomingRecipes() {
        const upcomingContainer = document.getElementById('upcomingRecipes');
        upcomingContainer.innerHTML = '';

        for (let i = 1; i <= 3; i++) {
            const date = new Date(this.currentDate);
            date.setDate(date.getDate() + i);

            try {
                const recipes = await RecipeService.getDailyRecipes(date, this.currentDiet);
                const dayElement = document.createElement('div');
                dayElement.className = 'upcoming-day';

                dayElement.innerHTML = `
                    <strong>${date.toLocaleDateString('fr-FR', { weekday: 'short', day: 'numeric', month: 'short' })}</strong>
                    <div>${recipes.simple?.title || 'N/A'}</div>
                    <div class="recipe-meta">
                        <span>⏱ ${recipes.simple?.prepTime || '?'} min</span>
                        <span class="budget-info">€${recipes.simple?.cost?.toFixed(2) || '?'}</span>
                    </div>
                `;

                upcomingContainer.appendChild(dayElement);
            } catch (error) {
                console.error('Error loading upcoming recipe:', error);
            }
        }
    }

    async generateWeeklyMealPlan() {
        // Show loading state
        const generateBtn = document.getElementById('generateWeekBtn');
        const originalText = generateBtn.innerHTML;
        generateBtn.innerHTML = '🔄 Génération...';
        generateBtn.disabled = true;

        try {
            // Force regeneration by using a different seed approach
            this.currentWeek = new Date(this.currentWeek); // Refresh date object
            this.weeklyRecipes = await RecipeService.getWeeklyRecipes(this.currentWeek, this.currentDiet);

            // Save plan if user is logged in
            if (this.user) {
                await RecipeDatabase.saveWeeklyPlan(this.user.id, this.currentWeek, this.weeklyRecipes);
            }

            this.displayWeeklyRecipes();

            // Show success message
            this.showNotification('Nouveau planning de la semaine généré ! 🎉');

        } catch (error) {
            console.error('Error generating weekly plan:', error);
            this.showNotification('Erreur lors de la génération du planning 😞', 'error');
        } finally {
            generateBtn.innerHTML = originalText;
            generateBtn.disabled = false;
        }
    }

    async generateShoppingList() {
        if (Object.keys(this.weeklyRecipes).length === 0) {
            this.showNotification('Veuillez d\'abord générer un planning de semaine', 'error');
            return;
        }

        const aggregatedIngredients = RecipeService.aggregateIngredients(this.weeklyRecipes);
        this.displayShoppingList(aggregatedIngredients);
    }

    displayShoppingList(ingredients) {
        const modal = document.getElementById('shoppingListModal');
        const content = document.getElementById('shoppingListContent');

        // Calculate total cost estimate
        const totalCost = Object.values(this.weeklyRecipes).reduce((total, dayRecipes) => {
            return total + (dayRecipes.simple?.cost || 0) + (dayRecipes.medium?.cost || 0) + (dayRecipes.gourmet?.cost || 0);
        }, 0);

        content.innerHTML = `
            <div class="shopping-header">
                <p><strong>Budget estimé pour la semaine: €${totalCost.toFixed(2)}</strong></p>
            </div>
            <div class="shopping-list">
                ${ingredients.map((item, index) => `
                    <div class="shopping-item">
                        <input type="checkbox" id="item-${index}">
                        <label for="item-${index}">
                            ${item.ingredient} ${item.count > 1 ? `<small>(x${item.count})</small>` : ''}
                        </label>
                    </div>
                `).join('')}
            </div>
        `;

        modal.style.display = 'block';
    }

    getWeekStart(date) {
        const start = new Date(date);
        const day = start.getDay();
        const diff = start.getDate() - day + (day === 0 ? -6 : 1); // Adjust when Sunday
        start.setDate(diff);
        start.setHours(0, 0, 0, 0);
        return start;
    }

    signOut() {
        this.user = null;
        localStorage.removeItem('recipeAppUser');
        this.updateAuthUI();
        this.showNotification('Déconnexion réussie');
    }

    syncUserPreferences() {
        if (this.user) {
            // Sync user preferences to cloud storage
            const preferences = {
                diet: this.currentDiet,
                lastSync: new Date().toISOString()
            };

            RecipeDatabase.saveUserPreferences(this.user.id, preferences)
                .then(() => console.log('Preferences synced for user:', this.user.email))
                .catch(error => console.error('Failed to sync preferences:', error));
        }
    }

    showNotification(message, type = 'success') {
        // Create notification element
        const notification = document.createElement('div');
        notification.className = `notification ${type}`;
        notification.innerHTML = `
            <span>${message}</span>
            <button onclick="this.parentElement.remove()">×</button>
        `;

        // Add styles
        notification.style.cssText = `
            position: fixed;
            top: 20px;
            right: 20px;
            background: ${type === 'error' ? '#f44336' : '#4CAF50'};
            color: white;
            padding: 15px 20px;
            border-radius: 5px;
            box-shadow: 0 4px 12px rgba(0,0,0,0.3);
            z-index: 1001;
            display: flex;
            align-items: center;
            gap: 10px;
        `;

        document.body.appendChild(notification);

        // Auto remove after 5 seconds
        setTimeout(() => {
            if (notification.parentElement) {
                notification.remove();
            }
        }, 5000);
    }

    displayError(message) {
        const errorDiv = document.createElement('div');
        errorDiv.className = 'error-message';
        errorDiv.textContent = message;
        errorDiv.style.cssText = `
            background: #ffebee;
            color: #c62828;
            padding: 15px;
            border-radius: 5px;
            margin: 10px 0;
            border-left: 4px solid #c62828;
        `;

        // Insert at the beginning of main
        const main = document.querySelector('main');
        main.insertBefore(errorDiv, main.firstChild);
    }

    async registerServiceWorker() {
        if ('serviceWorker' in navigator) {
            try {
                await navigator.serviceWorker.register('/sw.js');
                console.log('Service Worker registered');
            } catch (error) {
                console.log('Service Worker registration failed:', error);
            }
        }
    }

    setupInstallPrompt() {
        let deferredPrompt;
        const installBtn = document.getElementById('installBtn');

        window.addEventListener('beforeinstallprompt', (e) => {
            e.preventDefault();
            deferredPrompt = e;
            installBtn.style.display = 'block';
        });

        installBtn.addEventListener('click', async () => {
            if (!deferredPrompt) return;

            deferredPrompt.prompt();
            const { outcome } = await deferredPrompt.userChoice;

            if (outcome === 'accepted') {
                installBtn.style.display = 'none';
                this.showNotification('Application installée ! 🎉');
            }
            deferredPrompt = null;
        });

        window.addEventListener('appinstalled', () => {
            installBtn.style.display = 'none';
            deferredPrompt = null;
        });
    }
}

// Global functions for HTML callbacks
function handleGoogleSignIn(response) {
    if (window.recipeApp) {
        window.recipeApp.handleGoogleSignIn(response);
    }
}

function closeModal() {
    document.getElementById('shoppingListModal').style.display = 'none';
}

function printShoppingList() {
    const shoppingContent = document.getElementById('shoppingListContent').innerHTML;
    const printWindow = window.open('', '_blank');
    printWindow.document.write(`
        <!DOCTYPE html>
        <html>
        <head>
            <title>Liste de courses</title>
            <style>
                body { font-family: Arial, sans-serif; padding: 20px; }
                .shopping-item { margin: 10px 0; }
                .shopping-header { margin-bottom: 20px; }
            </style>
        </head>
        <body>
            <h1>🛒 Liste de courses</h1>
            ${shoppingContent}
        </body>
        </html>
    `);
    printWindow.document.close();
    printWindow.print();
}

// Initialize app when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    window.recipeApp = new RecipeApp();
});