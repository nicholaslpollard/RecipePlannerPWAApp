// js/buy-list.js
// CDN-compatible version for browser

import { db } from './firebase-config.js'; // centralized Firebase config
import { collection, getDocs } from "https://www.gstatic.com/firebasejs/10.10.0/firebase-firestore.js";
import { getAllRecipes } from "./indexedDB.js";

const M = window.M;

document.addEventListener('DOMContentLoaded', async function() {
    const recipeSelection = document.getElementById('recipe-selection');
    const generateBtn = document.getElementById('generate-list');
    const groceryListSection = document.getElementById('grocery-list');
    const groceryItemsTbody = document.getElementById('grocery-items');

    if (!recipeSelection || !generateBtn || !groceryListSection || !groceryItemsTbody) return;

    let recipesData = [];

    // Load recipes from Firebase or IndexedDB
    try {
        if (navigator.onLine) {
            const snapshot = await getDocs(collection(db, 'recipes'));
            recipesData = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
        } else {
            recipesData = await getAllRecipes();
        }
    } catch (err) {
        console.error(err);
        recipesData = [];
    }

    recipeSelection.innerHTML = '';

    if (!recipesData.length) {
        recipeSelection.innerHTML = `<p class="center-align">No recipes available. Please add recipes first.</p>`;
    } else {
        const isPagesFolder = window.location.pathname.includes('/pages/');
        const basePath = isPagesFolder ? '' : 'pages/';

        recipesData.forEach(recipe => {
            const col = document.createElement('div');
            col.className = 'col s12 m6';
            col.innerHTML = `
                <div class="card">
                    <div class="card-content">
                        <span class="card-title">${recipe.title}</span>
                        <p><strong>Ingredients:</strong> ${recipe.ingredients.join(', ')}</p>
                        <div class="input-field">
                            <input type="number" min="0" value="0" id="portions-${recipe.id}">
                            <label for="portions-${recipe.id}" class="active">Number of Portions</label>
                        </div>
                    </div>
                    <div class="card-action">
                        <a href="${basePath}update-recipe.html?id=${recipe.id}" class="btn-small blue waves-effect waves-light">Edit</a>
                    </div>
                </div>
            `;
            recipeSelection.appendChild(col);
        });
    }

    // Load cached grocery list from localStorage
    const cachedGrocery = JSON.parse(localStorage.getItem('groceryList')) || [];
    if (cachedGrocery.length) {
        groceryListSection.style.display = 'block';
        groceryItemsTbody.innerHTML = '';
        cachedGrocery.forEach(item => {
            const tr = document.createElement('tr');
            tr.innerHTML = `<td>${item.ingredient}</td><td><input type="number" min="0" value="${item.quantity}" class="ingredient-qty"></td>`;
            groceryItemsTbody.appendChild(tr);
        });
    }

    // Generate grocery list based on portions
    generateBtn.addEventListener('click', () => {
        const groceryMap = {};

        recipesData.forEach(recipe => {
            const portionInput = document.getElementById(`portions-${recipe.id}`);
            const portions = portionInput ? parseInt(portionInput.value) || 0 : 0;
            if (portions > 0) {
                recipe.ingredients.forEach(ing => {
                    groceryMap[ing] = (groceryMap[ing] || 0) + portions;
                });
            }
        });

        groceryItemsTbody.innerHTML = '';
        const groceryList = [];
        Object.entries(groceryMap).forEach(([ing, qty]) => {
            const tr = document.createElement('tr');
            tr.innerHTML = `<td>${ing}</td><td><input type="number" min="0" value="${qty}" class="ingredient-qty"></td>`;
            groceryItemsTbody.appendChild(tr);
            groceryList.push({ ingredient: ing, quantity: qty });
        });

        localStorage.setItem('groceryList', JSON.stringify(groceryList));
        groceryListSection.style.display = 'block';
        M.toast({html: 'Buy list updated', classes: 'teal lighten-1 white-text'});
    });
});
