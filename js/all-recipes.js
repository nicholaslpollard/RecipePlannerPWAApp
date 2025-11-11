// js/all-recipes.js
import { getAllRecipes as getOfflineRecipes, deleteRecipe as deleteOfflineRecipe } from './indexedDB.js';
import { collection, getDocs, doc, deleteDoc } from "https://www.gstatic.com/firebasejs/10.10.0/firebase-firestore.js";
import { syncOfflineRecipes } from './sync.js';

const M = window.M;

export function initAllRecipes(db) {
    console.log('all-recipes.js initialized');

    const allRecipesContainer = document.getElementById('recipe-list');
    if (!allRecipesContainer) return;

    async function loadRecipes() {
        let recipes = [];

        if (navigator.onLine) {
            try {
                const querySnapshot = await getDocs(collection(db, 'recipes'));
                recipes = querySnapshot.docs.map(docSnap => ({ id: docSnap.id, ...docSnap.data() }));
                syncOfflineRecipes(); // sync any offline changes when online
            } catch (err) {
                console.error('Failed to fetch recipes from Firebase:', err);
                recipes = await getOfflineRecipes();
            }
        } else {
            recipes = await getOfflineRecipes();
        }

        return recipes;
    }

    async function renderRecipes() {
        const recipes = await loadRecipes();
        allRecipesContainer.innerHTML = '';

        if (!recipes.length) {
            allRecipesContainer.innerHTML = `<p class="center-align">No recipes saved yet.</p>`;
            return;
        }

        const isPagesFolder = window.location.pathname.includes('/pages/');
        const basePath = isPagesFolder ? '../' : '';

        recipes.forEach(recipe => {
            const recipeId = recipe.id;
            const col = document.createElement('div');
            col.className = 'col s12 m6 l4';
            col.innerHTML = `
                <div class="card" id="recipe-card-${recipeId}">
                    <div class="card-content">
                        <span class="card-title">${recipe.title}</span>
                        <p><strong>Ingredients:</strong> ${recipe.ingredients.join(', ')}</p>
                        <p><strong>Steps:</strong> ${recipe.steps.length} step(s)</p>
                    </div>
                    <div class="card-action">
                        <a href="${basePath}pages/recipe.html?id=${recipeId}">View Recipe</a>
                        <a href="${basePath}pages/update-recipe.html?id=${recipeId}" class="blue-text">Edit</a>
                        <a href="#" class="delete-recipe red-text">Delete</a>
                    </div>
                </div>
            `;
            allRecipesContainer.appendChild(col);

            // Delete button
            col.querySelector('.delete-recipe').addEventListener('click', async e => {
                e.preventDefault();
                if (!confirm(`Are you sure you want to delete "${recipe.title}"?`)) return;

                try {
                    if (navigator.onLine) {
                        await deleteDoc(doc(db, 'recipes', recipeId));
                        M.toast({ html: `Recipe "${recipe.title}" deleted online.`, classes: 'red lighten-1 white-text' });
                    } else {
                        await deleteOfflineRecipe(recipeId);
                        M.toast({ html: `"${recipe.title}" deleted locally. Will sync online later.`, classes: 'orange lighten-1 white-text' });
                    }
                    col.remove();
                } catch (err) {
                    console.error(err);
                    M.toast({ html: 'Failed to delete recipe', classes: 'red lighten-1 white-text' });
                }
            });
        });
    }

    window.addEventListener('online', () => syncOfflineRecipes());
    renderRecipes();
}
