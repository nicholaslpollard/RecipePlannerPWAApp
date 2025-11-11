// js/add-recipe.js
// CDN

import { db } from './firebase-config.js';
import { collection, addDoc, serverTimestamp } 
  from "https://www.gstatic.com/firebasejs/10.10.0/firebase-firestore.js";
import { saveRecipe as saveRecipeOffline } from './indexedDB.js';
import { syncOfflineRecipes } from './sync.js';

const M = window.M; // Materialize

export function initAddRecipe() {
  console.log("add-recipe.js initialized");

  const addRecipeForm = document.getElementById('add-recipe-form');
  if (!addRecipeForm) return;

  // Attempt sync on page load if online
  syncOfflineRecipes().catch(err => console.error('Sync failed on load:', err));

  // Attempt sync when browser goes online
  window.addEventListener('online', () => {
    syncOfflineRecipes().catch(err => console.error('Sync failed on reconnect:', err));
  });

  // Form submission
  addRecipeForm.addEventListener('submit', async (e) => {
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

    const newRecipe = {
      id: 'r' + Date.now(),
      title,
      ingredients,
      steps,
    };

    try {
      if (navigator.onLine) {
        const recipeCopy = { ...newRecipe };
        delete recipeCopy.id; // Firebase generates ID
        await addDoc(collection(db, 'recipes'), { ...recipeCopy, createdAt: serverTimestamp() });
        M.toast({ html: `Recipe "${title}" added successfully online!`, classes: 'teal lighten-1 white-text' });
        console.log('Added recipe online:', newRecipe);
      } else {
        await saveRecipeOffline(newRecipe);
        M.toast({ html: `You are offline. Recipe "${title}" saved locally.`, classes: 'blue lighten-1 white-text' });
        console.log('Saved recipe offline:', newRecipe);
      }

      // Notify service worker
      if ('serviceWorker' in navigator && navigator.serviceWorker.controller) {
        navigator.serviceWorker.controller.postMessage({ type: 'UPDATE_RECIPES', recipes: [newRecipe] });
      }

    } catch (err) {
      console.error('Error saving recipe:', err);
      try {
        await saveRecipeOffline(newRecipe);
        M.toast({ html: `Saved "${title}" offline due to error.`, classes: 'orange lighten-1 white-text' });
        console.log('Fallback offline save:', newRecipe);
      } catch (err2) {
        console.error('Failed offline save too:', err2);
        M.toast({ html: `Failed to save recipe "${title}".`, classes: 'red lighten-1 white-text' });
      }
    }

    addRecipeForm.reset();
  });
}

// Automatically initialize when imported
initAddRecipe();
