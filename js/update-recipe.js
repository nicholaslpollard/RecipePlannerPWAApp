// js/update-recipe.js
// CDN-compatible

import { db } from './firebase-config.js'; // centralized Firebase config
import { doc, getDoc, updateDoc, deleteDoc, serverTimestamp } from "https://www.gstatic.com/firebasejs/10.10.0/firebase-firestore.js";
import { getAllRecipes, saveRecipe as saveRecipeOffline, deleteRecipe as deleteRecipeOffline } from "./indexedDB.js";
import { syncOfflineRecipes } from "./sync.js";

const M = window.M;

document.addEventListener('DOMContentLoaded', async () => {
    const form = document.getElementById('update-recipe-form');
    const deleteBtn = document.getElementById('delete-recipe');
    if (!form || !deleteBtn) return;

    const recipeId = new URLSearchParams(window.location.search).get('id');
    if (!recipeId) {
        M.toast({ html: 'No recipe ID provided.', classes: 'red lighten-1 white-text' });
        return;
    }

    let recipe = null;

    async function loadRecipe() {
        try {
            if (navigator.onLine) {
                const docRef = doc(db, 'recipes', recipeId);
                const docSnap = await getDoc(docRef);
                if (docSnap.exists()) {
                    recipe = { id: docSnap.id, ...docSnap.data() };
                } else {
                    M.toast({ html: 'Recipe not found online.', classes: 'red lighten-1 white-text' });
                    return;
                }
                // Sync any offline recipes first
                syncOfflineRecipes();
            } else {
                const recipes = await getAllRecipes();
                recipe = recipes.find(r => r.id === recipeId);
                if (!recipe) {
                    M.toast({ html: 'Recipe not available offline.', classes: 'red lighten-1 white-text' });
                    return;
                }
            }

            // Populate form fields
            document.getElementById('recipe-title').value = recipe.title;
            document.getElementById('recipe-ingredients').value = recipe.ingredients.join('\n');
            document.getElementById('recipe-steps').value = recipe.steps.join('\n');
            M.updateTextFields();
        } catch (err) {
            console.error(err);
            M.toast({ html: 'Error loading recipe.', classes: 'red lighten-1 white-text' });
        }
    }

    // Sync offline recipes when back online
    window.addEventListener('online', () => syncOfflineRecipes());

    // Update recipe
    form.addEventListener('submit', async (e) => {
        e.preventDefault();

        const title = document.getElementById('recipe-title').value.trim();
        const ingredients = document.getElementById('recipe-ingredients').value
            .split('\n').map(i => i.trim()).filter(i => i);
        const steps = document.getElementById('recipe-steps').value
            .split('\n').map(s => s.trim()).filter(s => s);

        if (!title || ingredients.length === 0 || steps.length === 0) {
            M.toast({ html: 'Please fill in all fields.', classes: 'red lighten-1 white-text' });
            return;
        }

        const updatedRecipe = { ...recipe, title, ingredients, steps };

        try {
            if (navigator.onLine) {
                const docRef = doc(db, 'recipes', recipeId);
                await updateDoc(docRef, { ...updatedRecipe, updatedAt: serverTimestamp() });
                M.toast({ html: 'Recipe updated online!', classes: 'teal lighten-1 white-text' });
                syncOfflineRecipes();
            } else {
                await saveRecipeOffline(updatedRecipe);
                M.toast({ html: 'You are offline. Recipe saved locally.', classes: 'blue lighten-1 white-text' });

                if ('serviceWorker' in navigator && navigator.serviceWorker.controller) {
                    navigator.serviceWorker.controller.postMessage({
                        type: 'UPDATE_RECIPES',
                        recipes: [updatedRecipe]
                    });
                }
            }
        } catch (err) {
            console.error(err);
            M.toast({ html: 'Failed to update recipe.', classes: 'red lighten-1 white-text' });
        }
    });

    // Delete recipe
    deleteBtn.addEventListener('click', async () => {
        if (!recipe || !recipe.id) return;

        const confirmed = confirm('Are you sure you want to delete this recipe?');
        if (!confirmed) return;

        try {
            if (navigator.onLine) {
                const docRef = doc(db, 'recipes', recipe.id);
                await deleteDoc(docRef);
                M.toast({ html: 'Recipe deleted online!', classes: 'teal lighten-1 white-text' });
            } else {
                await deleteRecipeOffline(recipe.id);
                M.toast({ html: 'You are offline. Recipe deleted locally.', classes: 'blue lighten-1 white-text' });
            }

            if ('serviceWorker' in navigator && navigator.serviceWorker.controller) {
                navigator.serviceWorker.controller.postMessage({
                    type: 'DELETE_RECIPE',
                    id: recipe.id
                });
            }

            window.location.href = 'all-recipes.html';
        } catch (err) {
            console.error('Failed to delete recipe:', err);
            M.toast({ html: 'Failed to delete recipe.', classes: 'red lighten-1 white-text' });
        }
    });

    loadRecipe();
});
