// js/indexedDB.js

const DB_NAME = "RecipePlannerDB";
const STORE_NAME = "recipes";
const DB_VERSION = 1;

// Open IndexedDB
export function openDB() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = (e) => {
      const db = e.target.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: "id" });
      }
    };

    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject("IndexedDB failed to open");
  });
}

// Save or update a recipe
export async function saveRecipe(recipe) {
  // Ensure each recipe has a local ID
  if (!recipe.id) recipe.id = Date.now().toString();

  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, "readwrite");
    const store = tx.objectStore(STORE_NAME);
    const request = store.put(recipe);

    request.onsuccess = () => resolve(recipe);
    request.onerror = () => reject("Failed to save recipe");
  });
}

// Get all recipes
export async function getAllRecipes() {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, "readonly");
    const store = tx.objectStore(STORE_NAME);
    const request = store.getAll();

    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject("Failed to fetch recipes");
  });
}

// Delete a recipe by ID
export async function deleteRecipe(id) {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, "readwrite");
    const store = tx.objectStore(STORE_NAME);
    const request = store.delete(id);

    request.onsuccess = () => resolve();
    request.onerror = () => reject("Failed to delete recipe");
  });
}

// Mark a recipe for deletion (offline)
export async function markRecipeDeleted(id) {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, "readwrite");
    const store = tx.objectStore(STORE_NAME);
    const getReq = store.get(id);

    getReq.onsuccess = () => {
      const recipe = getReq.result;
      if (!recipe) return resolve();
      recipe._deleted = true;
      const putReq = store.put(recipe);
      putReq.onsuccess = () => resolve();
      putReq.onerror = () => reject("Failed to mark recipe deleted");
    };
    getReq.onerror = () => reject("Failed to get recipe for deletion");
  });
}

// Clear all recipes 
export async function clearRecipes() {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, "readwrite");
    const store = tx.objectStore(STORE_NAME);
    const request = store.clear();

    request.onsuccess = () => resolve();
    request.onerror = () => reject("Failed to clear recipes");
  });
}
