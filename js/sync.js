// js/sync.js
import { db } from './firebase-config.js';
import { collection, addDoc, serverTimestamp } from "https://www.gstatic.com/firebasejs/10.10.0/firebase-firestore.js";
import { 
    getAllRecipes, 
    saveRecipe, 
    clearRecipes, 
    markRecipeDeleted 
} from './indexedDB.js';

export async function syncOfflineRecipes() {
    if (!navigator.onLine) return;

    const offlineRecipes = await getAllRecipes();
    if (!offlineRecipes.length) return;

    console.log('Syncing offline recipes:', offlineRecipes);

    for (let recipe of offlineRecipes) {
        try {
            // Handle deletions first
            if (recipe._deleted) {
                if (recipe.firebaseId) {
                    const recipeRef = doc(db, 'recipes', recipe.firebaseId);
                    await deleteDoc(recipeRef);
                    console.log(`Deleted recipe from Firebase: ${recipe.title}`);
                }
                // Remove from IndexedDB
                const dbRecipes = offlineRecipes.filter(r => r.id !== recipe.id);
                await clearRecipes();
                for (let r of dbRecipes) {
                    await saveRecipe(r);
                }
                continue; // skip to next recipe
            }

            // create/update
            if (!recipe.firebaseId) {
                // New offline recipe create in Firebase
                const docRef = doc(collection(db, 'recipes')); // generate new ID
                recipe.firebaseId = docRef.id; // store Firebase ID
            }

            const recipeRef = doc(db, 'recipes', recipe.firebaseId);
            await setDoc(recipeRef, { ...recipe, updatedAt: serverTimestamp() }, { merge: true });

            // Save the Firebase ID back to IndexedDB so future edits use it
            await saveRecipe(recipe);

        } catch (err) {
            console.error('Failed to sync recipe to Firebase:', err);
        }
    }

    if (offlineRecipes.length > 0 && 'M' in window) {
        const M = window.M;
        M.toast({ html: `Synced ${offlineRecipes.length} recipe(s) to Firebase`, classes: 'teal lighten-1 white-text' });
    }
}
