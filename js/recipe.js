// js/recipe.js
// CDN-compatible

import { db } from './firebase-config.js';
import { doc, getDoc, deleteDoc } from "https://www.gstatic.com/firebasejs/10.10.0/firebase-firestore.js";
import { getAllRecipes, deleteRecipe as deleteRecipeOffline } from "./indexedDB.js";

document.addEventListener('DOMContentLoaded', async function() {
    const recipeContainer = document.getElementById('recipe-container');
    if (!recipeContainer) return;

    // Get recipe ID from URL
    const recipeId = new URLSearchParams(window.location.search).get('id');
    if (!recipeId) {
        recipeContainer.innerHTML = 'No recipe ID provided.';
        return;
    }

    let recipe = null;

    try {
        if (navigator.onLine) {
            const docRef = doc(db, 'recipes', recipeId);
            const docSnap = await getDoc(docRef);

            if (docSnap.exists()) {
                recipe = { id: docSnap.id, ...docSnap.data() };
            } else {
                recipeContainer.innerHTML = 'Recipe not found in Firebase.';
                return;
            }
        } else {
            const recipes = await getAllRecipes();
            recipe = recipes.find(r => r.id === recipeId);

            if (!recipe) {
                recipeContainer.innerHTML = 'Recipe not available offline.';
                return;
            }
        }

        const isPagesFolder = window.location.pathname.includes('/pages/');
        const basePath = isPagesFolder ? '../' : '';

        recipeContainer.innerHTML = `
            <h4 class="center-align">${recipe.title}</h4>
            <div class="card">
                <div class="card-content">
                    <h5>Ingredients</h5>
                    <ul class="browser-default">
                        ${recipe.ingredients.map(ing => `<li>${ing}</li>`).join('')}
                    </ul>
                    <h5>Steps</h5>
                    <ol class="browser-default">
                        ${recipe.steps.map(step => `<li>${step}</li>`).join('')}
                    </ol>
                </div>
                <div class="card-action center-align">
                    <a href="${basePath}pages/update-recipe.html?id=${recipeId}" class="btn blue waves-effect waves-light">Edit Recipe</a>
                    <button id="delete-recipe" class="btn red waves-effect waves-light">Delete Recipe</button>
                </div>
            </div>
        `;

        const deleteBtn = document.getElementById('delete-recipe');
        deleteBtn.addEventListener('click', async () => {
            if (!confirm(`Are you sure you want to delete "${recipe.title}"?`)) return;

            try {
                if (navigator.onLine) {
                    await deleteDoc(doc(db, 'recipes', recipeId));
                    M.toast({ html: `Recipe "${recipe.title}" deleted online.`, classes: 'red lighten-1 white-text' });
                } else {
                    await deleteRecipeOffline(recipeId);
                    M.toast({ html: `"${recipe.title}" deleted locally. Will sync online later.`, classes: 'orange lighten-1 white-text' });
                }

                window.location.href = `${basePath}pages/all-recipes.html`;
            } catch (err) {
                console.error(err);
                M.toast({ html: 'Failed to delete recipe', classes: 'red lighten-1 white-text' });
            }
        });

    } catch (err) {
        console.error(err);
        recipeContainer.innerHTML = 'Error loading recipe.';
    }
});
