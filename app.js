const firebaseConfig = {
  apiKey: "AIzaSyBaASjRvqQdj3hzDxTT1jK9_XIbqvxQ05s",
  authDomain: "lista-compra-31bef.firebaseapp.com",
  projectId: "lista-compra-31bef",
  storageBucket: "lista-compra-31bef.firebasestorage.app",
  messagingSenderId: "536630550105",
  appId: "1:536630550105:web:e54fc1b04da20737d95b48",
  measurementId: "G-X88LZGC06V"
};

firebase.initializeApp(firebaseConfig);
const db = firebase.firestore();

const localData = {
    products: [],
    history: [],
    catalog: []
};

// Data Management
const Storage = {
    getProducts: () => localData.products,
    saveProducts: (products) => {
        localData.products = products;
        db.collection("appData").doc("products").set({ items: products });
    },
    getHistory: () => localData.history,
    saveHistory: (history) => {
        // Limpieza automática: mantener año actual y el anterior. Borrar más antiguos.
        const currentYear = new Date().getFullYear();
        const filteredHistory = history.filter(item => {
            if(!item.date) return true; // si no hay fecha, lo mantenemos por si acaso
            const itemYear = new Date(item.date).getFullYear();
            return itemYear >= (currentYear - 1);
        });

        localData.history = filteredHistory;
        db.collection("appData").doc("history").set({ items: filteredHistory });
    },
    getCatalog: () => localData.catalog,
    saveCatalog: (catalog) => {
        localData.catalog = catalog;
        db.collection("appData").doc("catalog").set({ items: catalog });
    }
};

window.migrateToCloud = () => {
    if(confirm("¿Estás seguro de migrar los datos locales a la nube? Esto sobreescribirá los datos actuales en Firebase.")) {
        const localProds = JSON.parse(localStorage.getItem('ssl_products') || '[]');
        const localHist = JSON.parse(localStorage.getItem('ssl_history') || '[]');
        const localCat = JSON.parse(localStorage.getItem('ssl_catalog') || '[]');
        Storage.saveProducts(localProds);
        Storage.saveHistory(localHist);
        Storage.saveCatalog(localCat);
        alert("Migración completada.");
    }
};

// Config
const CATEGORIES = {
    frescos: '🍎 Frescos',
    congelados: '❄️ Congelados',
    despensa: '🥫 Despensa',
    limpieza: '🧽 Limpieza',
    higiene: '🧼 Higiene',
    mascotas: '🐾 Mascotas',
    varios: '📦 Varios'
};

// UI Elements
const els = {
    navBtnList: document.getElementById('nav-list'),
    navBtnShop: document.getElementById('nav-shop'),
    viewList: document.getElementById('view-list'),
    viewShop: document.getElementById('view-shop'),
    formAdd: document.getElementById('add-product-form'),
    inpName: document.getElementById('prod-name'),
    inpCat: document.getElementById('prod-category'),
    inpQty: document.getElementById('prod-qty'),
    inpEstPrice: document.getElementById('prod-est-price'),
    priceSuggestion: document.getElementById('price-suggestion'),
    catContainer: document.getElementById('categories-container'),
    shopList: document.getElementById('shopping-list'),
    shopDate: document.getElementById('shop-date'),
    modal: document.getElementById('checkout-modal'),
    formCheckout: document.getElementById('checkout-form'),
    checkoutItemName: document.getElementById('checkout-item-name'),
    inpSupermarket: document.getElementById('checkout-supermarket'),
    inpCheckoutSize: document.getElementById('checkout-size'),
    inpCheckoutUnit: document.getElementById('checkout-unit'),
    inpPrice: document.getElementById('checkout-price'),
    btnCancelCheckout: document.getElementById('btn-cancel-checkout'),
    shopSummary: document.getElementById('shop-summary'),
    summaryCategories: document.getElementById('summary-categories'),
    summaryTotal: document.getElementById('summary-total-price'),
    summaryComparison: document.getElementById('summary-comparison'),
    estimatedTotal: document.getElementById('estimated-total'),
    estimatedUnknowns: document.getElementById('estimated-unknowns'),
    btnResetDay: document.getElementById('btn-reset-day'),
    navBtnStats: document.getElementById('nav-stats'),
    viewStats: document.getElementById('view-stats'),
    statsCategoryFilter: document.getElementById('stats-category-filter'),
    monthlyComparisonMsg: document.getElementById('monthly-comparison-msg'),
    monthlyCurrentTotalVal: document.getElementById('monthly-current-total-val'),
    monthlyChart: document.getElementById('monthly-chart'),
    btnAddExtra: document.getElementById('btn-add-extra'),
    checkoutExtraFields: document.getElementById('checkout-extra-fields'),
    checkoutExtraName: document.getElementById('checkout-extra-name'),
    checkoutExtraCategory: document.getElementById('checkout-extra-category'),
    checkoutExtraQty: document.getElementById('checkout-extra-qty'),
    navBtnSupermarkets: document.getElementById('nav-supermarkets'),
    viewSupermarkets: document.getElementById('view-supermarkets'),
    addCatalogForm: document.getElementById('add-catalog-form'),
    catName: document.getElementById('cat-name'),
    catPrice: document.getElementById('cat-price'),
    catSize: document.getElementById('cat-size'),
    catUnit: document.getElementById('cat-unit'),
    catSupermarket: document.getElementById('cat-supermarket'),
    catCategory: document.getElementById('cat-category'),
    supermarketsContainer: document.getElementById('supermarkets-container')
};

let currentCheckoutId = null;
let monthlyChartInstance = null;

// Initialization
let loadedCount = 0;
let dataLoaded = false;
function checkAllLoaded() {
    loadedCount++;
    if(loadedCount === 3) {
        dataLoaded = true;
        initApp();
    } else if (dataLoaded) {
        // Real-time update from another device
        renderList();
        renderShopList();
        renderShopSummary();
        renderStats();
        renderSupermarkets();
    }
}

document.addEventListener('DOMContentLoaded', () => {
    db.collection("appData").doc("products").onSnapshot((docSnap) => {
        localData.products = docSnap.exists ? (docSnap.data().items || []) : [];
        checkAllLoaded();
    });
    db.collection("appData").doc("history").onSnapshot((docSnap) => {
        localData.history = docSnap.exists ? (docSnap.data().items || []) : [];
        checkAllLoaded();
    });
    db.collection("appData").doc("catalog").onSnapshot((docSnap) => {
        localData.catalog = docSnap.exists ? (docSnap.data().items || []) : [];
        checkAllLoaded();
    });
});

function initApp() {
    els.shopDate.valueAsDate = new Date();
    bindEvents();
    renderList();
    renderShopList();
    renderShopSummary();
    renderStats();
    renderSupermarkets();
}

// Navigation
function switchView(view) {
    els.navBtnList.classList.remove('active');
    els.navBtnShop.classList.remove('active');
    if(els.navBtnStats) els.navBtnStats.classList.remove('active');
    if(els.navBtnSupermarkets) els.navBtnSupermarkets.classList.remove('active');
    
    els.viewList.classList.remove('active');
    els.viewShop.classList.remove('active');
    if(els.viewStats) els.viewStats.classList.remove('active');
    if(els.viewSupermarkets) els.viewSupermarkets.classList.remove('active');

    if(view === 'list') {
        els.navBtnList.classList.add('active');
        els.viewList.classList.add('active');
        renderList();
    } else if (view === 'shop') {
        els.navBtnShop.classList.add('active');
        els.viewShop.classList.add('active');
        renderShopList();
        renderShopSummary();
    } else if (view === 'stats') {
        if(els.navBtnStats) els.navBtnStats.classList.add('active');
        if(els.viewStats) els.viewStats.classList.add('active');
        renderStats();
    } else if (view === 'supermarkets') {
        if(els.navBtnSupermarkets) els.navBtnSupermarkets.classList.add('active');
        if(els.viewSupermarkets) els.viewSupermarkets.classList.add('active');
        renderSupermarkets();
    }
}

// History Analysis
function getProductStats(productName) {
    const history = Storage.getHistory();
    const catalog = Storage.getCatalog();
    
    // Normalize history
    const combined = history.filter(h => h.productName.toLowerCase() === productName.toLowerCase());

    // Normalize catalog
    const catItems = catalog.filter(c => c.name.toLowerCase() === productName.toLowerCase()).map(c => {
        const cSize = parseFloat(c.size) || 1;
        const cPrice = parseFloat(c.price) || 0;
        return {
            productName: c.name,
            category: c.category,
            date: new Date().toISOString(), // catalog acts as most current ref
            supermarket: c.supermarket,
            price: cSize > 0 ? (cPrice / cSize) : 0, // unit price
            totalPrice: cPrice,
            qty: 1,
            size: cSize,
            unit: c.unit || 'ud'
        };
    });

    const productHistory = [...combined, ...catItems];
    
    if (productHistory.length === 0) return null;

    // Find latest and cheapest
    productHistory.sort((a, b) => new Date(b.date) - new Date(a.date));
    const latest = productHistory[0];
    
    const cheapest = [...productHistory].sort((a, b) => a.price - b.price)[0];
    const mostExpensive = [...productHistory].sort((a, b) => b.price - a.price)[0];

    let savings = 0;
    if(mostExpensive.price > cheapest.price) {
        savings = mostExpensive.price - cheapest.price;
    }

    return { latest, cheapest, savings, unit: cheapest.unit || 'ud' };
}

// Events
function bindEvents() {
    els.navBtnList.addEventListener('click', () => switchView('list'));
    els.navBtnShop.addEventListener('click', () => switchView('shop'));
    if(els.navBtnStats) els.navBtnStats.addEventListener('click', () => switchView('stats'));
    if(els.navBtnSupermarkets) els.navBtnSupermarkets.addEventListener('click', () => switchView('supermarkets'));
    
    if(els.statsCategoryFilter) {
        els.statsCategoryFilter.addEventListener('change', renderStats);
    }

    if(els.addCatalogForm) {
        els.addCatalogForm.addEventListener('submit', (e) => {
            e.preventDefault();
            const name = els.catName.value.trim();
            if (!name) return; // Prevent empty submissions (e.g. from double clicks)
            
            const catalog = Storage.getCatalog();
            catalog.push({
                id: Date.now().toString() + Math.random().toString(36).substring(2, 7),
                name: name,
                price: parseFloat(els.catPrice.value) || 0,
                size: parseFloat(els.catSize.value) || 1,
                unit: els.catUnit.value || 'ud',
                supermarket: els.catSupermarket.value,
                category: els.catCategory.value
            });
            Storage.saveCatalog(catalog);
            els.catName.value = '';
            if(els.catPrice) els.catPrice.value = '';
            if(els.catSize) els.catSize.value = '';
            renderSupermarkets();
        });
    }

    els.shopDate.addEventListener('change', () => {
        renderShopList();
        renderShopSummary();
    });

    els.inpName.addEventListener('input', (e) => {
        const stats = getProductStats(e.target.value.trim());
        if(stats) {
            let msg = `Último: ${stats.latest.price.toFixed(2)}€/${stats.unit} en ${stats.latest.supermarket}. `;
            if(stats.savings > 0) {
                msg += `<span class="savings-badge">🔥 Ahorra ${stats.savings.toFixed(2)}€/${stats.unit} yendo a ${stats.cheapest.supermarket} (${stats.cheapest.price.toFixed(2)}€/${stats.unit})</span>`;
            } else {
                msg += `Mejor precio histórico en ${stats.cheapest.supermarket}.`;
            }
            els.priceSuggestion.innerHTML = msg;
            els.priceSuggestion.classList.remove('hidden');
        } else {
            els.priceSuggestion.classList.add('hidden');
        }
    });

    els.formAdd.addEventListener('submit', (e) => {
        e.preventDefault();
        const products = Storage.getProducts();
        const newProduct = {
            id: Date.now().toString(),
            name: els.inpName.value.trim(),
            category: els.inpCat.value,
            qty: parseFloat(els.inpQty.value),
            estimatedPrice: parseFloat(els.inpEstPrice.value) || 0,
            purchased: false
        };
        products.push(newProduct);
        Storage.saveProducts(products);
        
        els.inpName.value = '';
        els.inpQty.value = 1;
        els.inpEstPrice.value = '';
        els.priceSuggestion.classList.add('hidden');
        renderList();
        renderShopList();
    });

    els.formCheckout.addEventListener('submit', (e) => {
        e.preventDefault();
        if(!currentCheckoutId) return;

        const history = Storage.getHistory();
        const itemPrice = parseFloat(els.inpPrice.value);
        const size = parseFloat(els.inpCheckoutSize.value);
        const unitPrice = itemPrice / size;
        
        if (currentCheckoutId === 'EXTRA') {
            const extraName = els.checkoutExtraName.value.trim();
            const extraQty = parseFloat(els.checkoutExtraQty.value);
            if (!extraName) return; // name is required for extra
            
            history.push({
                id: Date.now().toString(),
                productName: extraName,
                category: els.checkoutExtraCategory.value,
                date: els.shopDate.value,
                supermarket: els.inpSupermarket.value,
                price: unitPrice,
                totalPrice: itemPrice * extraQty,
                qty: extraQty,
                size: size,
                unit: els.inpCheckoutUnit.value
            });
            Storage.saveHistory(history);

            const catalog = Storage.getCatalog();
            const catItem = catalog.find(c => c.name.toLowerCase() === extraName.toLowerCase() && c.supermarket === els.inpSupermarket.value);
            if (catItem) {
                catItem.price = itemPrice;
                catItem.size = size;
                catItem.unit = els.inpCheckoutUnit.value;
                Storage.saveCatalog(catalog);
            }
        } else {
            const products = Storage.getProducts();
            const prodIndex = products.findIndex(p => p.id === currentCheckoutId);
            
            if(prodIndex > -1) {
                const product = products[prodIndex];
                
                history.push({
                    id: Date.now().toString(),
                    productName: product.name,
                    category: product.category,
                    date: els.shopDate.value,
                    supermarket: els.inpSupermarket.value,
                    price: unitPrice,
                    totalPrice: itemPrice * product.qty,
                    qty: product.qty,
                    size: size,
                    unit: els.inpCheckoutUnit.value
                });
                Storage.saveHistory(history);

                const catalog = Storage.getCatalog();
                const catItem = catalog.find(c => c.name.toLowerCase() === product.name.toLowerCase() && c.supermarket === els.inpSupermarket.value);
                if (catItem) {
                    catItem.price = itemPrice;
                    catItem.size = size;
                    catItem.unit = els.inpCheckoutUnit.value;
                    Storage.saveCatalog(catalog);
                }

                // Remove from active list
                products.splice(prodIndex, 1);
                Storage.saveProducts(products);
            }
        }

        closeModal();
        renderShopList();
        renderList(); // Update main list too (will filter out purchased)
        renderShopSummary();
    });

    els.btnCancelCheckout.addEventListener('click', closeModal);

    els.btnResetDay.addEventListener('click', () => {
        if(confirm(`⚠️ ¿Estás seguro de que quieres borrar TODAS las compras registradas en la fecha ${els.shopDate.value}? Esta acción no se puede deshacer.`)) {
            let history = Storage.getHistory();
            history = history.filter(h => h.date !== els.shopDate.value);
            Storage.saveHistory(history);
            renderShopSummary();
            renderShopList();
            renderList();
        }
    });

    if (els.btnAddExtra) {
        els.btnAddExtra.addEventListener('click', () => {
            openCheckoutModal('EXTRA');
        });
    }
}

function removeProduct(id) {
    let products = Storage.getProducts();
    products = products.filter(p => p.id !== id);
    Storage.saveProducts(products);
    renderList();
    renderShopList();
}

function openCheckoutModal(id) {
    currentCheckoutId = id;
    els.inpSupermarket.value = '';
    els.inpPrice.value = '';
    els.inpCheckoutSize.value = '1';
    els.inpCheckoutUnit.value = 'ud';

    if (id === 'EXTRA') {
        els.checkoutItemName.textContent = "Añadir Compra Extra";
        els.checkoutExtraFields.classList.remove('hidden');
        els.checkoutExtraName.value = '';
        els.checkoutExtraName.required = true;
        els.checkoutExtraQty.value = '1';
        els.modal.classList.remove('hidden');
    } else {
        els.checkoutExtraFields.classList.add('hidden');
        els.checkoutExtraName.required = false;
        const products = Storage.getProducts();
        const product = products.find(p => p.id === id);
        if(product) {
            els.checkoutItemName.textContent = `Comprando: ${product.name} (x${product.qty})`;
            
            // Suggest last price if available
            const stats = getProductStats(product.name);
            if(stats) {
                els.inpSupermarket.value = stats.latest.supermarket;
                els.inpCheckoutSize.value = stats.latest.size || 1;
                els.inpCheckoutUnit.value = stats.latest.unit || 'ud';
                els.inpPrice.value = (stats.latest.price * (stats.latest.size || 1)).toFixed(2);
            }

            els.modal.classList.remove('hidden');
        }
    }
}

function closeModal() {
    els.modal.classList.add('hidden');
    currentCheckoutId = null;
}

function uncheckProduct(id) {
    const products = Storage.getProducts();
    const p = products.find(prod => prod.id === id);
    if(p) p.purchased = false;
    Storage.saveProducts(products);
    renderShopList();
    renderList();
}

// Rendering
function renderList() {
    const products = Storage.getProducts().filter(p => !p.purchased);
    els.catContainer.innerHTML = '';

    let totalEstimated = 0;
    let unknownCount = 0;

    if(products.length === 0) {
        els.catContainer.innerHTML = '<p style="text-align:center; color:var(--text-muted);">La lista está vacía. Añade productos arriba.</p>';
        if(els.estimatedTotal) els.estimatedTotal.textContent = '0.00€';
        if(els.estimatedUnknowns) els.estimatedUnknowns.textContent = '';
        return;
    }

    products.forEach(p => {
        const stats = getProductStats(p.name);
        if(stats && stats.latest.totalPrice && stats.latest.qty) {
            const costPerItem = stats.latest.totalPrice / stats.latest.qty; 
            totalEstimated += (costPerItem * p.qty);
        } else if (p.estimatedPrice && p.estimatedPrice > 0) {
            totalEstimated += (p.estimatedPrice * p.qty);
        } else {
            unknownCount++;
        }
    });

    if(els.estimatedTotal) els.estimatedTotal.textContent = `${totalEstimated.toFixed(2)}€`;
    if(els.estimatedUnknowns) {
        els.estimatedUnknowns.textContent = unknownCount > 0 ? `+ ${unknownCount} prod. sin estimar` : '';
    }

    const grouped = {};
    products.forEach(p => {
        if(!grouped[p.category]) grouped[p.category] = [];
        grouped[p.category].push(p);
    });

    for(const [catKey, catName] of Object.entries(CATEGORIES)) {
        if(grouped[catKey] && grouped[catKey].length > 0) {
            const block = document.createElement('div');
            block.className = 'category-block';
            
            const header = document.createElement('div');
            header.className = 'category-header';
            header.textContent = catName;
            
            const list = document.createElement('ul');
            list.className = 'product-list';

            grouped[catKey].forEach(p => {
                const li = document.createElement('li');
                li.className = 'product-item';
                li.innerHTML = `
                    <div class="product-info">
                        <span class="product-name">${p.name}</span>
                        <span class="product-meta">Cantidad: ${p.qty}</span>
                    </div>
                    <button class="btn-remove" onclick="removeProduct('${p.id}')">🗑️</button>
                `;
                list.appendChild(li);
            });

            block.appendChild(header);
            block.appendChild(list);
            els.catContainer.appendChild(block);
        }
    }
}

function addSuggestedProduct(name, category) {
    const qtyStr = prompt(`¿Cuántas unidades de "${name}" quieres añadir a la lista?`, '1');
    if (qtyStr === null) return; // user cancelled
    
    const qty = parseFloat(qtyStr);
    if (isNaN(qty) || qty <= 0) {
        alert('Cantidad inválida.');
        return;
    }

    const products = Storage.getProducts();
    let estimatedPrice = 0;
    const stats = getProductStats(name);
    if (stats && stats.latest.totalPrice && stats.latest.qty) {
        estimatedPrice = stats.latest.totalPrice / stats.latest.qty;
    }

    products.push({
        id: Date.now().toString(),
        name: name,
        category: category,
        qty: qty,
        estimatedPrice: estimatedPrice,
        purchased: false
    });
    
    Storage.saveProducts(products);
    alert(`¡"${name}" añadido a la lista con éxito!`);
    
    // Optional: automatically switch to list tab
    // switchView('list');
}

function renderSupermarkets() {
    if(!els.supermarketsContainer) return;
    els.supermarketsContainer.innerHTML = '';

    const history = Storage.getHistory();
    const catalog = Storage.getCatalog();
    
    // 1. Gather all prices to find min and max per product
    const productPrices = {}; // name -> { min, max }
    
    const recordPrice = (name, price) => {
        if(typeof price !== 'number' || isNaN(price) || price <= 0) return;
        const lowerName = name.toLowerCase();
        if(!productPrices[lowerName]) {
            productPrices[lowerName] = { min: price, max: price };
        } else {
            if(price < productPrices[lowerName].min) productPrices[lowerName].min = price;
            if(price > productPrices[lowerName].max) productPrices[lowerName].max = price;
        }
    };
    
    // Grouping: super -> category -> lowerName -> { details }
    const grouped = {};
    
    const addProductToGroup = (superm, category, name, price, isCatalog, catalogId = null) => {
        if(!name || !name.trim()) return; // Ignore corrupted blank entries
        
        if(!grouped[superm]) grouped[superm] = {};
        if(!grouped[superm][category]) grouped[superm][category] = {};
        
        const lowerName = name.trim().toLowerCase();
        
        if(!grouped[superm][category][lowerName]) {
            grouped[superm][category][lowerName] = {
                name: name,
                price: price,
                isCatalog: isCatalog,
                catalogId: catalogId
            };
        } else {
            // Keep the lowest valid price for display
            if(price > 0 && (grouped[superm][category][lowerName].price === 0 || price < grouped[superm][category][lowerName].price)) {
                grouped[superm][category][lowerName].price = price;
            }
            if(isCatalog) {
                grouped[superm][category][lowerName].isCatalog = true;
                grouped[superm][category][lowerName].catalogId = catalogId;
            }
        }
        recordPrice(name, price);
    };
    
    // Process History
    history.forEach(h => {
        const superm = h.supermarket || 'Varios';
        const cat = h.category || 'varios';
        const unitPrice = h.price || 0;
        addProductToGroup(superm, cat, h.productName, unitPrice, false);
    });

    // Process Catalog
    catalog.forEach(c => {
        const superm = c.supermarket || 'Varios';
        const cat = c.category || 'varios';
        const cSize = parseFloat(c.size) || 1;
        const cPrice = parseFloat(c.price) || 0;
        const unitPrice = cSize > 0 ? (cPrice / cSize) : 0;
        addProductToGroup(superm, cat, c.name, unitPrice, true, c.id);
    });

    const superKeys = Object.keys(grouped).sort();
    
    if (superKeys.length === 0) {
        els.supermarketsContainer.innerHTML = '<p style="text-align:center; color:var(--text-muted);">Aún no hay supermercados registrados. Realiza compras o añade productos manuales al catálogo.</p>';
        return;
    }

    superKeys.forEach(superm => {
        const block = document.createElement('div');
        block.className = 'glass-panel';
        block.style.padding = '15px';
        block.style.marginBottom = '15px';
        
        const header = document.createElement('h3');
        header.style.margin = '0';
        header.style.cursor = 'pointer';
        header.style.display = 'flex';
        header.style.justifyContent = 'space-between';
        header.style.color = 'var(--primary)';
        header.style.fontSize = '1.15rem';
        header.innerHTML = `<span>🏪 ${superm}</span> <span>▼</span>`;
        
        const content = document.createElement('div');
        content.className = 'hidden';
        content.style.marginTop = '15px';

        header.addEventListener('click', () => {
            content.classList.toggle('hidden');
            header.innerHTML = `<span>🏪 ${superm}</span> <span>${content.classList.contains('hidden') ? '▼' : '▲'}</span>`;
        });

        block.appendChild(header);
        block.appendChild(content);

        const catKeys = Object.keys(CATEGORIES).filter(k => k !== 'congelados');
        catKeys.push('congelados');

        catKeys.forEach(catKey => {
            if(grouped[superm][catKey]) {
                const products = Object.values(grouped[superm][catKey]);
                if(products.length > 0) {
                    const catDiv = document.createElement('div');
                    catDiv.style.marginBottom = '12px';
                    catDiv.innerHTML = `<h4 style="margin-bottom: 6px; color: var(--text-muted); font-size: 0.9rem;">${CATEGORIES[catKey]}</h4>`;
                    
                    const pillsDiv = document.createElement('div');
                    pillsDiv.style.display = 'flex';
                    pillsDiv.style.flexWrap = 'wrap';
                    pillsDiv.style.gap = '8px';

                    products.sort((a,b) => a.name.localeCompare(b.name));

                    products.forEach(p => {
                        const wrapper = document.createElement('div');
                        wrapper.style.display = 'flex';
                        wrapper.style.alignItems = 'stretch';
                        
                        const btn = document.createElement('button');
                        btn.textContent = `${p.name} (+)`;
                        btn.style.padding = '8px 14px';
                        btn.style.borderRadius = p.isCatalog ? '20px 0 0 20px' : '20px';
                        btn.style.border = '1px solid rgba(255,255,255,0.1)';
                        btn.style.background = 'rgba(255,255,255,0.05)';
                        btn.style.color = 'var(--text-light)';
                        btn.style.cursor = 'pointer';
                        btn.style.fontSize = '0.9rem';
                        btn.style.transition = 'all 0.2s';
                        
                        // Price coloring logic
                        const prices = productPrices[p.name.toLowerCase()];
                        if(prices && prices.min !== prices.max && p.price > 0) {
                            if(p.price === prices.min) {
                                btn.style.background = 'rgba(16, 185, 129, 0.2)'; // Green
                                btn.style.borderColor = 'var(--primary)';
                            } else if(p.price === prices.max) {
                                btn.style.background = 'rgba(239, 68, 68, 0.2)'; // Red
                                btn.style.borderColor = 'var(--danger)';
                            }
                        }

                        btn.onmouseover = () => btn.style.filter = 'brightness(1.2)';
                        btn.onmouseout = () => btn.style.filter = 'brightness(1)';
                        
                        btn.addEventListener('click', () => {
                            addSuggestedProduct(p.name, catKey);
                        });
                        
                        wrapper.appendChild(btn);

                        if(p.isCatalog) {
                            const delBtn = document.createElement('button');
                            delBtn.textContent = 'x';
                            delBtn.style.padding = '8px 10px';
                            delBtn.style.borderRadius = '0 20px 20px 0';
                            delBtn.style.border = '1px solid rgba(255,255,255,0.1)';
                            delBtn.style.borderLeft = 'none';
                            delBtn.style.background = 'rgba(239, 68, 68, 0.2)';
                            delBtn.style.color = 'var(--danger)';
                            delBtn.style.cursor = 'pointer';
                            delBtn.style.transition = 'all 0.2s';
                            
                            delBtn.onmouseover = () => delBtn.style.background = 'rgba(239, 68, 68, 0.4)';
                            delBtn.onmouseout = () => delBtn.style.background = 'rgba(239, 68, 68, 0.2)';
                            
                            delBtn.addEventListener('click', () => {
                                if(confirm(`¿Eliminar "${p.name}" del catálogo manual?`)) {
                                    let currentCat = Storage.getCatalog();
                                    currentCat = currentCat.filter(c => c.id !== p.catalogId);
                                    Storage.saveCatalog(currentCat);
                                    renderSupermarkets();
                                }
                            });
                            
                            wrapper.appendChild(delBtn);
                        }
                        
                        pillsDiv.appendChild(wrapper);
                    });
                    
                    catDiv.appendChild(pillsDiv);
                    content.appendChild(catDiv);
                }
            }
        });

        els.supermarketsContainer.appendChild(block);
    });
}

function renderShopList() {
    const products = Storage.getProducts();
    els.shopList.innerHTML = '';

    if(products.length === 0) {
        els.shopList.innerHTML = '<p style="text-align:center; color:var(--text-muted);">No hay productos pendientes en la lista.</p>';
        return;
    }

    const grouped = {};
    products.forEach(p => {
        if(!grouped[p.category]) grouped[p.category] = [];
        grouped[p.category].push(p);
    });

    // Custom order for categories, ensuring "congelados" is always last
    const catKeys = Object.keys(CATEGORIES).filter(k => k !== 'congelados');
    catKeys.push('congelados');

    catKeys.forEach(catKey => {
        if(grouped[catKey] && grouped[catKey].length > 0) {
            const block = document.createElement('div');
            block.className = 'category-block';
            block.style.marginBottom = '15px';
            
            const header = document.createElement('div');
            header.className = 'category-header';
            header.textContent = CATEGORIES[catKey];
            
            const listContainer = document.createElement('div');

            grouped[catKey].forEach(p => {
                const stats = getProductStats(p.name);
                let badgeHtml = '';
                
                if(stats && stats.cheapest) {
                    badgeHtml = `<div class="best-price-badge">🌟 Mejor precio histórico: ${stats.cheapest.supermarket} (${stats.cheapest.price.toFixed(2)}€/${stats.unit})</div>`;
                }

                const div = document.createElement('div');
                div.className = 'shopping-item';
                div.style.marginBottom = '0';
                div.style.borderRadius = '0';
                div.style.border = 'none';
                div.style.borderBottom = '1px solid rgba(255, 255, 255, 0.05)';
                
                div.innerHTML = `
                    <button class="check-btn" onclick="openCheckoutModal('${p.id}')"></button>
                    <div class="shop-item-details">
                        <div class="product-name">${p.name}</div>
                        <div class="product-meta">Cant: ${p.qty}</div>
                        ${badgeHtml}
                    </div>
                `;
                listContainer.appendChild(div);
            });

            block.appendChild(header);
            block.appendChild(listContainer);
            els.shopList.appendChild(block);
        }
    });
}

function renderShopSummary() {
    const history = Storage.getHistory();
    const targetDate = els.shopDate.value;
    
    // Filter purchases for selected date
    const dayPurchases = history.filter(h => h.date === targetDate);
    
    if(dayPurchases.length === 0) {
        els.shopSummary.style.display = 'none';
        return;
    }

    els.shopSummary.style.display = 'block';

    // Calculate totals by category
    const catTotals = {};
    let dayTotal = 0;

    dayPurchases.forEach(p => {
        // Find category from history or default to varios
        const cat = p.category || 'varios';
        if(!catTotals[cat]) catTotals[cat] = 0;
        const pTotal = p.totalPrice || p.price; // fallback for older entries
        catTotals[cat] += pTotal;
        dayTotal += pTotal;
    });

    els.summaryCategories.innerHTML = '';
    for(const [catKey, catName] of Object.entries(CATEGORIES)) {
        if(catTotals[catKey]) {
            els.summaryCategories.innerHTML += `
                <div style="display:flex; justify-content:space-between; background: rgba(255,255,255,0.02); padding: 5px 10px; border-radius: 5px;">
                    <span>${catName}</span>
                    <strong>${catTotals[catKey].toFixed(2)}€</strong>
                </div>
            `;
        }
    }

    els.summaryTotal.textContent = `${dayTotal.toFixed(2)}€`;

    // Compare with previous purchase day
    const allDates = [...new Set(history.map(h => h.date))].sort();
    const currentDateIndex = allDates.indexOf(targetDate);
    
    if(currentDateIndex > 0) {
        const prevDate = allDates[currentDateIndex - 1];
        const prevPurchases = history.filter(h => h.date === prevDate);
        let prevTotal = 0;
        prevPurchases.forEach(p => prevTotal += (p.totalPrice || p.price));

        const diff = dayTotal - prevTotal;
        
        let diffHtml = '';
        if(diff > 0) {
            diffHtml = `Gastaste <span style="color: var(--danger); font-weight:bold;">${diff.toFixed(2)}€ más</span> que tu compra anterior el ${prevDate}.`;
        } else if (diff < 0) {
            diffHtml = `¡Ahorraste <span style="color: var(--primary); font-weight:bold;">${Math.abs(diff).toFixed(2)}€</span> comparado con tu compra del ${prevDate}! 🎉`;
        } else {
            diffHtml = `Gastaste exactamente lo mismo que el ${prevDate}.`;
        }
        els.summaryComparison.innerHTML = diffHtml;
    } else {
        els.summaryComparison.innerHTML = `<span style="color: var(--text-muted);">Esta es tu primera compra registrada.</span>`;
    }
}

function renderStats() {
    if (!els.monthlyChart) return;
    
    const history = Storage.getHistory();
    const filter = els.statsCategoryFilter ? els.statsCategoryFilter.value : 'global';
    
    let filteredHistory = history;
    if (filter !== 'global') {
        filteredHistory = history.filter(h => h.category === filter);
    }

    const monthlyTotals = {};
    filteredHistory.forEach(h => {
        const month = h.date.substring(0, 7); // YYYY-MM
        if(!monthlyTotals[month]) monthlyTotals[month] = 0;
        monthlyTotals[month] += (h.totalPrice || h.price || 0);
    });

    const sortedMonths = Object.keys(monthlyTotals).sort();
    const data = sortedMonths.map(m => monthlyTotals[m]);

    if(els.monthlyCurrentTotalVal) {
        const currentMonth = new Date().toISOString().substring(0, 7);
        const currentTotal = monthlyTotals[currentMonth] || 0;
        els.monthlyCurrentTotalVal.textContent = currentTotal.toFixed(2) + '€';
    }

    if(els.monthlyComparisonMsg) {
        if (sortedMonths.length >= 2) {
            const lastMonth = sortedMonths[sortedMonths.length - 1];
            const prevMonth = sortedMonths[sortedMonths.length - 2];
            const diff = monthlyTotals[lastMonth] - monthlyTotals[prevMonth];
            let diffHtml = '';
            if (diff > 0) {
                diffHtml = `En <strong>${lastMonth}</strong> gastaste <span style="color: var(--danger); font-weight:bold;">${diff.toFixed(2)}€ más</span> que en ${prevMonth}.`;
            } else if (diff < 0) {
                diffHtml = `En <strong>${lastMonth}</strong> <span style="color: var(--primary); font-weight:bold;">ahorraste ${Math.abs(diff).toFixed(2)}€</span> respecto a ${prevMonth}! 🎉`;
            } else {
                diffHtml = `El gasto en ${lastMonth} fue idéntico al de ${prevMonth}.`;
            }
            els.monthlyComparisonMsg.innerHTML = diffHtml;
        } else if (sortedMonths.length === 1) {
            els.monthlyComparisonMsg.innerHTML = `<span style="color: var(--text-muted);">Solo hay datos de un mes (${sortedMonths[0]}). Continúa usando la app para comparar.</span>`;
        } else {
            els.monthlyComparisonMsg.innerHTML = `<span style="color: var(--text-muted);">No hay datos suficientes para mostrar estadísticas de esta categoría.</span>`;
        }
    }

    if (monthlyChartInstance) {
        monthlyChartInstance.destroy();
    }

    monthlyChartInstance = new Chart(els.monthlyChart, {
        type: 'line',
        data: {
            labels: sortedMonths,
            datasets: [{
                label: `Gasto Mensual (€) - ${filter === 'global' ? 'Total Global' : CATEGORIES[filter] || filter}`,
                data: data,
                borderColor: '#10b981',
                backgroundColor: 'rgba(16, 185, 129, 0.2)',
                borderWidth: 2,
                pointBackgroundColor: '#3b82f6',
                pointRadius: 4,
                fill: true,
                tension: 0.3
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            scales: {
                y: {
                    beginAtZero: true,
                    grid: { color: 'rgba(255, 255, 255, 0.1)' },
                    ticks: { color: '#94a3b8' }
                },
                x: {
                    grid: { color: 'rgba(255, 255, 255, 0.1)' },
                    ticks: { color: '#94a3b8' }
                }
            },
            plugins: {
                legend: { labels: { color: '#f8fafc' } }
            }
        }
    });
}

window.removeProduct = removeProduct;
window.openCheckoutModal = openCheckoutModal;
window.uncheckProduct = uncheckProduct;
