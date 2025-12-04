// URL del servidor JSON
const SERVER_URL = 'http://localhost:3008/preciosBaseR9/1';

// Variables globales
let PRECIOS_BASE = null;
let PRECIOS_EDITADOS = null;
let currentRange = "R9_510_1000";
let currentPrices = {};
let serverConnected = false;
let editMode = false;
let realTimeMode = true;
let dropdownVisible = false;
let pricesDropdownVisible = false;
let unsavedChanges = false;

// Elementos del DOM
const ivaInput = document.getElementById('iva');
const ivaDisplay = document.getElementById('iva-display');
const largoInput = document.getElementById('largo');
const anchoInput = document.getElementById('ancho');
const altoInput = document.getElementById('alto');
const modelSelect = document.getElementById('model');
const clientInput = document.getElementById('client');
const quantityInput = document.getElementById('quantity');
const calculateBtn = document.getElementById('calculate-btn');
const clearBtn = document.getElementById('clear-btn');
const clearAllBtn = document.getElementById('clear-all-btn');
const pricesBtn = document.getElementById('prices-btn');
const serverStatusBtn = document.getElementById('server-status-btn');
const rangeOptions = document.querySelectorAll('.range-option');
const priceRows = document.querySelectorAll('.price-row');
const totalPriceElement = document.getElementById('total-price');
const unitPriceElement = document.getElementById('unit-price');
const displayQuantityElement = document.getElementById('display-quantity');
const selectedModelElement = document.getElementById('selected-model');
const errorMessage = document.getElementById('error-message');
const successMessage = document.getElementById('success-message');
const warningMessage = document.getElementById('warning-message');
const intermediateResults = document.getElementById('intermediate-results');
const lmLargoElement = document.getElementById('lm-largo');
const lmAnchoElement = document.getElementById('lm-ancho');
const areaResultElement = document.getElementById('area-result');
const ivaResultElement = document.getElementById('iva-result');
const increaseBtn = document.getElementById('increase-btn');
const decreaseBtn = document.getElementById('decrease-btn');

// Elementos dropdown servidor
const serverStatusDropdown = document.getElementById('server-status-dropdown');
const dropdownIndicator = document.getElementById('dropdown-indicator');
const dropdownStatus = document.getElementById('dropdown-status');
const dropdownLastCheck = document.getElementById('dropdown-last-check');
const dropdownResponseTime = document.getElementById('dropdown-response-time');
const dropdownPricesLoaded = document.getElementById('dropdown-prices-loaded');
const refreshStatusBtn = document.getElementById('refresh-status-btn');

// Elementos dropdown precios
const pricesDropdown = document.getElementById('prices-dropdown');
const pricesDropdownContainer = document.getElementById('prices-dropdown-container');
const dropdownPricesStatus = document.getElementById('dropdown-prices-status');
const dropdownLastUpdate = document.getElementById('dropdown-last-update');
const dropdownEditMode = document.getElementById('dropdown-edit-mode');
const dropdownTotalModels = document.getElementById('dropdown-total-models');
const dropdownSaveStatus = document.getElementById('dropdown-save-status');
const editControls = document.getElementById('edit-controls');
const dropdownEnableEditBtn = document.getElementById('dropdown-enable-edit-btn');
const dropdownSaveBtn = document.getElementById('dropdown-save-btn');
const dropdownCancelBtn = document.getElementById('dropdown-cancel-btn');
const dropdownRefreshBtn = document.getElementById('dropdown-refresh-btn');

// ==================== INICIALIZACIÓN ====================
document.addEventListener('DOMContentLoaded', function() {
    checkServerConnection();
    setActiveRange(currentRange);
    clearAllFields();
    updateIvaDisplay();
    clientInput.focus();
    setupEventListeners();
    startRealTimeMode();
});

// ==================== EVENT LISTENERS ====================
function setupEventListeners() {
    // Rangos R9
    rangeOptions.forEach(option => {
        option.addEventListener('click', function() {
            const range = this.getAttribute('data-range');
            setActiveRange(range);
            if (Object.keys(currentPrices).length > 0) {
                recalculateWithNewRange(range);
            }
        });
    });
    
    // Botones principales
    calculateBtn.addEventListener('click', function() {
        if (calculatePrices()) {
            successMessage.style.display = 'flex';
            setTimeout(() => successMessage.style.display = 'none', 3000);
        }
    });
    
    clearBtn.addEventListener('click', clearInputFields);
    clearAllBtn.addEventListener('click', clearAllFields);
    
    // Cantidad
    increaseBtn.addEventListener('click', function() {
        quantityInput.value = parseInt(quantityInput.value) + 1;
        if (realTimeMode) calculateRealTime();
    });
    
    decreaseBtn.addEventListener('click', function() {
        if (parseInt(quantityInput.value) > 1) {
            quantityInput.value = parseInt(quantityInput.value) - 1;
            if (realTimeMode) calculateRealTime();
        }
    });
    
    quantityInput.addEventListener('input', function() {
        if (parseInt(this.value) < 1) this.value = 1;
        if (parseInt(this.value) > 9999) this.value = 9999;
        if (realTimeMode) calculateRealTime();
    });
    
    // IVA
    ivaInput.addEventListener('input', function() {
        updateIvaDisplay();
        if (realTimeMode) calculateRealTime();
    });
    
    // Dimensiones y modelo
    largoInput.addEventListener('input', () => { if (realTimeMode) calculateRealTime(); });
    anchoInput.addEventListener('input', () => { if (realTimeMode) calculateRealTime(); });
    altoInput.addEventListener('input', () => { if (realTimeMode) calculateRealTime(); });
    modelSelect.addEventListener('change', () => { if (realTimeMode) calculateRealTime(); });
    
    // Dropdowns
    serverStatusBtn.addEventListener('click', toggleServerStatusDropdown);
    pricesBtn.addEventListener('click', togglePricesDropdown);
    
    refreshStatusBtn.addEventListener('click', function(e) {
        e.stopPropagation();
        checkServerConnection();
        updateServerStatusDropdown();
    });
    
    dropdownEnableEditBtn.addEventListener('click', enableEditMode);
    dropdownSaveBtn.addEventListener('click', savePriceChanges);
    dropdownCancelBtn.addEventListener('click', cancelEditMode);
    
    dropdownRefreshBtn.addEventListener('click', function(e) {
        e.stopPropagation();
        checkServerConnection();
        loadPricesIntoDropdown();
    });
    
    // Cerrar dropdowns al hacer clic fuera
    document.addEventListener('click', function(e) {
        if (!serverStatusBtn.contains(e.target) && !serverStatusDropdown.contains(e.target)) {
            serverStatusDropdown.style.display = 'none';
            dropdownVisible = false;
        }
        
        if (!pricesBtn.contains(e.target) && !pricesDropdown.contains(e.target)) {
            if (editMode && unsavedChanges) {
                if (confirm('Tiene cambios sin guardar. ¿Desea cerrar?')) {
                    pricesDropdown.style.display = 'none';
                    pricesDropdownVisible = false;
                    cancelEditMode();
                }
            } else {
                pricesDropdown.style.display = 'none';
                pricesDropdownVisible = false;
            }
        }
    });
    
    // Tecla ESC para cerrar dropdowns
    document.addEventListener('keydown', function(e) {
        if (e.key === 'Escape') {
            if (dropdownVisible) {
                serverStatusDropdown.style.display = 'none';
                dropdownVisible = false;
            }
            if (pricesDropdownVisible) {
                if (editMode && unsavedChanges) {
                    if (confirm('Cambios sin guardar. ¿Cerrar?')) {
                        pricesDropdown.style.display = 'none';
                        pricesDropdownVisible = false;
                        cancelEditMode();
                    }
                } else {
                    pricesDropdown.style.display = 'none';
                    pricesDropdownVisible = false;
                }
            }
        }
    });
    
    // Advertencia antes de salir si hay cambios sin guardar
    window.addEventListener('beforeunload', function(e) {
        if (unsavedChanges) {
            e.preventDefault();
            e.returnValue = 'Cambios sin guardar. ¿Salir?';
            return e.returnValue;
        }
    });
}

// ==================== SERVIDOR ====================
async function checkServerConnection() {
    try {
        const startTime = Date.now();
        const response = await fetch(SERVER_URL, {
            method: 'GET',
            headers: { 'Content-Type': 'application/json' },
            mode: 'cors'
        });
        
        const endTime = Date.now();
        const responseTime = endTime - startTime;
        
        if (response.ok) {
            const data = await response.json();
            serverConnected = true;
            PRECIOS_BASE = data.precios || data;
            PRECIOS_EDITADOS = JSON.parse(JSON.stringify(PRECIOS_BASE));
            
            if (data.ivaPorcentaje) {
                ivaInput.value = data.ivaPorcentaje;
                updateIvaDisplay();
            }
            
            warningMessage.style.display = 'none';
            calculateBtn.disabled = false;
            calculateBtn.style.opacity = '1';
            
            updateServerStatusDropdown(true, responseTime);
            if (pricesDropdownVisible) {
                updatePricesDropdownStatus(true, responseTime);
                loadPricesIntoDropdown();
            }
            
            console.log('✅ Servidor conectado correctamente');
            return { connected: true, responseTime, data };
        } else {
            throw new Error('Error en respuesta del servidor');
        }
    } catch (error) {
        console.error('❌ Error al conectar con el servidor:', error);
        serverConnected = false;
        warningMessage.style.display = 'block';
        calculateBtn.disabled = true;
        calculateBtn.style.opacity = '0.6';
        
        updateServerStatusDropdown(false, 0, error.message);
        if (pricesDropdownVisible) {
            updatePricesDropdownStatus(false, 0);
            showPricesDropdownError(error.message);
        }
        
        return { connected: false, error: error.message };
    }
}

// ==================== DROPDOWNS ====================
function toggleServerStatusDropdown() {
    dropdownVisible = !dropdownVisible;
    serverStatusDropdown.style.display = dropdownVisible ? 'flex' : 'none';
    if (dropdownVisible) {
        updateServerStatusDropdown();
        if (pricesDropdownVisible) {
            pricesDropdown.style.display = 'none';
            pricesDropdownVisible = false;
        }
    }
}

function togglePricesDropdown() {
    if (pricesDropdownVisible) {
        if (editMode && unsavedChanges) {
            if (!confirm('Cambios sin guardar. ¿Cerrar?')) return;
            cancelEditMode();
        }
        pricesDropdown.style.display = 'none';
        pricesDropdownVisible = false;
    } else {
        pricesDropdown.style.display = 'flex';
        pricesDropdownVisible = true;
        updatePricesDropdownStatus();
        loadPricesIntoDropdown();
        if (dropdownVisible) {
            serverStatusDropdown.style.display = 'none';
            dropdownVisible = false;
        }
    }
}

function updateServerStatusDropdown(connected = null, responseTime = 0, error = '') {
    const now = new Date();
    const isConnected = connected !== null ? connected : serverConnected;
    
    if (isConnected) {
        dropdownIndicator.className = 'status-indicator-small indicator-connected';
        dropdownStatus.textContent = 'Conectado';
        dropdownStatus.className = 'status-value connected';
        dropdownResponseTime.textContent = `${responseTime} ms`;
        dropdownPricesLoaded.textContent = PRECIOS_BASE ? 'Sí' : 'No';
    } else {
        dropdownIndicator.className = 'status-indicator-small indicator-disconnected';
        dropdownStatus.textContent = 'Desconectado';
        dropdownStatus.className = 'status-value disconnected';
        dropdownResponseTime.textContent = '- ms';
        dropdownPricesLoaded.textContent = 'No';
    }
    
    dropdownLastCheck.textContent = now.toLocaleTimeString('es-ES');
}

function updatePricesDropdownStatus(connected = null, responseTime = 0) {
    const now = new Date();
    const isConnected = connected !== null ? connected : serverConnected;
    
    if (isConnected) {
        dropdownPricesStatus.textContent = 'Conectado';
        dropdownPricesStatus.style.color = 'var(--success-color)';
        dropdownLastUpdate.textContent = now.toLocaleString('es-ES');
        dropdownEditMode.textContent = editMode ? 'Modo Edición' : 'Solo Lectura';
        dropdownEditMode.style.color = editMode ? 'var(--warning-color)' : 'var(--primary-color)';
        
        if (PRECIOS_BASE && PRECIOS_BASE.R9_510_1000) {
            const totalModels = Object.keys(PRECIOS_BASE.R9_510_1000).length;
            dropdownTotalModels.textContent = totalModels;
        }
        
        dropdownEnableEditBtn.disabled = false;
        dropdownRefreshBtn.disabled = false;
    } else {
        dropdownPricesStatus.textContent = 'Desconectado';
        dropdownPricesStatus.style.color = 'var(--danger-color)';
        dropdownLastUpdate.textContent = '-';
        dropdownEditMode.textContent = 'No disponible';
        dropdownEditMode.style.color = 'var(--danger-color)';
        dropdownTotalModels.textContent = '0';
        dropdownEnableEditBtn.disabled = true;
        dropdownRefreshBtn.disabled = false;
    }
    
    updateDropdownSaveStatus();
}

function showPricesDropdownError(errorMessage) {
    pricesDropdownContainer.innerHTML = `
        <div style="text-align: center; padding: 40px 20px;">
            <div style="font-size: 50px; color: var(--danger-color); margin-bottom: 15px;">
                <i class="fas fa-exclamation-triangle"></i>
            </div>
            <h3 style="font-size: 18px; margin-bottom: 12px; color: var(--primary-color);">Servidor Desconectado</h3>
            <p style="font-size: 14px; color: var(--gray-color); margin-bottom: 15px;">
                No se puede conectar a localhost:3008
            </p>
            <p style="font-size: 12px; color: #999; margin-bottom: 20px;">
                Error: ${errorMessage}
            </p>
            <p style="font-size: 13px; color: var(--gray-color);">
                Inicie el servidor JSON en puerto 3008
            </p>
        </div>
    `;
}

function loadPricesIntoDropdown() {
    if (!PRECIOS_BASE) {
        showPricesDropdownError('No hay datos de precios');
        return;
    }
    
    const preciosAMostrar = editMode ? PRECIOS_EDITADOS : PRECIOS_BASE;
    
    pricesDropdownContainer.innerHTML = `
        <div class="prices-dropdown-grid">
            ${Object.entries(preciosAMostrar).map(([range, prices]) => `
                <div class="price-dropdown-card">
                    <div class="price-dropdown-header">
                        <div class="price-dropdown-title">
                            <i class="fas fa-layer-group"></i>
                            ${getRangeName(range)}
                        </div>
                        <span style="font-size: 11px; color: var(--gray-color);">
                            ${Object.keys(prices).length} modelos
                        </span>
                    </div>
                    <div class="price-dropdown-items">
                        ${Object.entries(prices).map(([model, price]) => `
                            <div class="price-dropdown-item">
                                <span class="price-dropdown-model">${model}</span>
                                ${editMode ? 
                                    `<input type="number" class="price-edit-input" value="${price}" 
                                           min="0" step="1" data-range="${range}" data-model="${model}"
                                           data-original="${price}"
                                           onchange="window.markPriceChanged(this)">` : 
                                    `<span class="price-dropdown-value">$${price.toLocaleString()}</span>`
                                }
                            </div>
                        `).join('')}
                    </div>
                </div>
            `).join('')}
        </div>
    `;
}

function getRangeName(range) {
    switch(range) {
        case 'R9_510_1000': return 'Rango 510 - 1,000';
        case 'R9_1010_2000': return 'Rango 1,010 - 2,000';
        case 'R9_2000_PLUS': return 'Rango 2,000+';
        default: return range;
    }
}

// ==================== MODO EDICIÓN ====================
function enableEditMode() {
    if (!serverConnected || !PRECIOS_BASE) {
        alert('Servidor no conectado');
        return;
    }
    
    editMode = true;
    unsavedChanges = false;
    dropdownEditMode.textContent = 'Modo Edición';
    dropdownEditMode.style.color = 'var(--warning-color)';
    editControls.style.display = 'flex';
    dropdownEnableEditBtn.style.display = 'none';
    PRECIOS_EDITADOS = JSON.parse(JSON.stringify(PRECIOS_BASE));
    updateDropdownSaveStatus();
    loadPricesIntoDropdown();
}

function cancelEditMode() {
    editMode = false;
    unsavedChanges = false;
    dropdownEditMode.textContent = 'Solo Lectura';
    dropdownEditMode.style.color = 'var(--primary-color)';
    editControls.style.display = 'none';
    dropdownEnableEditBtn.style.display = 'flex';
    if (PRECIOS_BASE) {
        PRECIOS_EDITADOS = JSON.parse(JSON.stringify(PRECIOS_BASE));
    }
    updateDropdownSaveStatus();
    loadPricesIntoDropdown();
}

function updateDropdownSaveStatus() {
    if (!editMode) {
        dropdownSaveStatus.innerHTML = '<i class="fas fa-check-circle"></i> <span>Sin cambios</span>';
        dropdownSaveStatus.className = 'save-status-indicator saved';
        dropdownSaveBtn.disabled = true;
        return;
    }
    
    if (unsavedChanges) {
        dropdownSaveStatus.innerHTML = '<i class="fas fa-exclamation-triangle"></i> <span>Sin guardar</span>';
        dropdownSaveStatus.className = 'save-status-indicator changed';
        dropdownSaveBtn.disabled = false;
    } else {
        dropdownSaveStatus.innerHTML = '<i class="fas fa-check-circle"></i> <span>Guardado</span>';
        dropdownSaveStatus.className = 'save-status-indicator saved';
        dropdownSaveBtn.disabled = true;
    }
}

// Función global para marcar precios cambiados
window.markPriceChanged = function(inputElement) {
    if (!editMode) return;
    
    const range = inputElement.dataset.range;
    const model = inputElement.dataset.model;
    const newValue = parseFloat(inputElement.value);
    
    if (!isNaN(newValue) && newValue >= 0) {
        PRECIOS_EDITADOS[range][model] = newValue;
        unsavedChanges = true;
        updateDropdownSaveStatus();
        inputElement.classList.add('edited');
    }
};

async function savePriceChanges() {
    if (!serverConnected || !PRECIOS_EDITADOS || !editMode) {
        alert('No se puede guardar');
        return;
    }
    
    try {
        dropdownSaveBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Guardando...';
        dropdownSaveBtn.disabled = true;
        
        const dataToSend = {
            id: 1,
            precios: PRECIOS_EDITADOS,
            ultimaActualizacion: new Date().toISOString()
        };
        
        const response = await fetch(SERVER_URL, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(dataToSend)
        });
        
        if (response.ok) {
            PRECIOS_BASE = JSON.parse(JSON.stringify(PRECIOS_EDITADOS));
            unsavedChanges = false;
            showNotification('✅ Cambios guardados exitosamente', 'success');
            updateDropdownSaveStatus();
            const now = new Date();
            dropdownLastUpdate.textContent = now.toLocaleString('es-ES');
            if (realTimeMode) calculateRealTime();
            console.log('✅ Precios actualizados en servidor');
        } else {
            throw new Error('Error al guardar');
        }
    } catch (error) {
        console.error('Error:', error);
        showNotification('❌ Error al guardar cambios', 'error');
    } finally {
        dropdownSaveBtn.innerHTML = '<i class="fas fa-save"></i> Guardar Cambios';
        dropdownSaveBtn.disabled = !unsavedChanges;
    }
}

function showNotification(message, type) {
    const notif = document.createElement('div');
    notif.style.cssText = `
        position: fixed;
        top: 80px;
        right: 30px;
        padding: 12px 20px;
        border-radius: 8px;
        color: white;
        font-weight: 700;
        z-index: 10000;
        font-size: 14px;
        box-shadow: 0 5px 20px rgba(0,0,0,0.3);
        animation: slideIn 0.3s ease;
    `;
    
    if (type === 'success') {
        notif.style.background = 'linear-gradient(135deg, #27ae60, #2ecc71)';
    } else {
        notif.style.background = 'linear-gradient(135deg, #e74c3c, #ff6b6b)';
    }
    
    notif.textContent = message;
    document.body.appendChild(notif);
    
    setTimeout(() => {
        if (notif.parentNode) notif.parentNode.removeChild(notif);
    }, 3000);
}

// ==================== CÁLCULOS ====================
function startRealTimeMode() {
    const inputs = [largoInput, anchoInput, altoInput, ivaInput, quantityInput, modelSelect];
    inputs.forEach(input => {
        input.addEventListener('input', () => { if (realTimeMode) calculateRealTime(); });
        input.addEventListener('change', () => { if (realTimeMode) calculateRealTime(); });
    });
    setTimeout(calculateRealTime, 100);
}

function calculateRealTime() {
    if (!serverConnected || !PRECIOS_BASE) return;
    if (!validateInputs(true)) return;
    
    const iva = parseFloat(ivaInput.value) || 1.2;
    const largo = parseFloat(largoInput.value);
    const ancho = parseFloat(anchoInput.value);
    const alto = parseFloat(altoInput.value);
    const quantity = parseInt(quantityInput.value) || 1;
    const selectedModel = modelSelect.value;
    
    // FÓRMULAS EXACTAS DEL EXCEL
    const lmLargoTotal = (largo + ancho) * 2 + 5.2;
    const lmAnchoTotal = ancho + alto + 1.6;
    const area = (lmLargoTotal * lmAnchoTotal) / 10000;
    
    const basePriceForRange = PRECIOS_BASE[currentRange];
    currentPrices = {};
    
    for (const model in basePriceForRange) {
        const precioBase = basePriceForRange[model];
        const precioUnitario = (precioBase + 1) * iva * area;
        const precioTotal = precioUnitario * quantity;
        
        currentPrices[model] = {
            unitario: precioUnitario,
            total: precioTotal
        };
    }
    
    updatePriceDisplay();
    
    const selectedPrice = currentPrices[selectedModel];
    if (selectedPrice) {
        unitPriceElement.textContent = formatCurrency(selectedPrice.unitario);
        totalPriceElement.textContent = formatCurrency(selectedPrice.total);
        selectedModelElement.textContent = selectedModel;
        displayQuantityElement.textContent = `${quantity} ${quantity === 1 ? 'unidad' : 'unidades'}`;
    }
}

function calculatePrices() {
    if (!serverConnected || !PRECIOS_BASE) {
        errorMessage.textContent = 'Servidor no disponible';
        errorMessage.style.display = 'flex';
        return false;
    }
    
    errorMessage.style.display = 'none';
    intermediateResults.style.display = 'none';
    
    if (!validateInputs()) {
        errorMessage.style.display = 'flex';
        return false;
    }
    
    const iva = parseFloat(ivaInput.value) || 1.2;
    const largo = parseFloat(largoInput.value);
    const ancho = parseFloat(anchoInput.value);
    const alto = parseFloat(altoInput.value);
    const quantity = parseInt(quantityInput.value) || 1;
    const selectedModel = modelSelect.value;
    
    // FÓRMULAS EXACTAS
    const lmLargoTotal = (largo + ancho) * 2 + 5.2;
    const lmAnchoTotal = ancho + alto + 1.6;
    const area = (lmLargoTotal * lmAnchoTotal) / 10000;
    
    showIntermediateResults(lmLargoTotal, lmAnchoTotal, area, iva);
    
    const basePriceForRange = PRECIOS_BASE[currentRange];
    currentPrices = {};
    
    for (const model in basePriceForRange) {
        const precioBase = basePriceForRange[model];
        const precioUnit = (precioBase + 1) * iva * area;
        const precioTot = precioUnit * quantity;
        
        currentPrices[model] = {
            unitario: precioUnit,
            total: precioTot
        };
    }
    
    updatePriceDisplay();
    
    const selectedPrice = currentPrices[selectedModel];
    if (selectedPrice) {
        unitPriceElement.textContent = formatCurrency(selectedPrice.unitario);
        totalPriceElement.textContent = formatCurrency(selectedPrice.total);
        selectedModelElement.textContent = selectedModel;
        displayQuantityElement.textContent = `${quantity} ${quantity === 1 ? 'unidad' : 'unidades'}`;
    }
    
    return true;
}

function showIntermediateResults(lmLargo, lmAncho, area, iva) {
    lmLargoElement.textContent = `${lmLargo.toFixed(2)} cm`;
    lmAnchoElement.textContent = `${lmAncho.toFixed(2)} cm`;
    areaResultElement.textContent = `${area.toFixed(6)} m²`;
    ivaResultElement.textContent = iva.toFixed(2);
    intermediateResults.style.display = 'block';
}

function validateInputs(silent = false) {
    const iva = parseFloat(ivaInput.value);
    const largo = parseFloat(largoInput.value);
    const ancho = parseFloat(anchoInput.value);
    const alto = parseFloat(altoInput.value);
    const quantity = parseInt(quantityInput.value);
    
    if (isNaN(iva) || iva < 1 || iva > 2) {
        if (!silent) errorMessage.textContent = 'IVA entre 1 y 2';
        return false;
    }
    if (isNaN(largo) || largo <= 0) {
        if (!silent) errorMessage.textContent = 'Largo debe ser positivo';
        return false;
    }
    if (isNaN(ancho) || ancho <= 0) {
        if (!silent) errorMessage.textContent = 'Ancho debe ser positivo';
        return false;
    }
    if (isNaN(alto) || alto <= 0) {
        if (!silent) errorMessage.textContent = 'Alto debe ser positivo';
        return false;
    }
    if (isNaN(quantity) || quantity < 1 || quantity > 9999) {
        if (!silent) errorMessage.textContent = 'Cantidad entre 1 y 9999';
        return false;
    }
    
    return true;
}

function recalculateWithNewRange(newRange) {
    const iva = parseFloat(ivaInput.value) || 1.2;
    const largo = parseFloat(largoInput.value);
    const ancho = parseFloat(anchoInput.value);
    const alto = parseFloat(altoInput.value);
    const quantity = parseInt(quantityInput.value) || 1;
    
    if (isNaN(largo) || isNaN(ancho) || isNaN(alto)) return;
    
    // FÓRMULAS EXACTAS
    const lmLargoTotal = (largo + ancho) * 2 + 5.2;
    const lmAnchoTotal = ancho + alto + 1.6;
    const area = (lmLargoTotal * lmAnchoTotal) / 10000;
    
    const basePriceForRange = PRECIOS_BASE[newRange];
    currentPrices = {};
    
    for (const model in basePriceForRange) {
        const precioBase = basePriceForRange[model];
        const precioUnitario = (precioBase + 1) * iva * area;
        const precioTotal = precioUnitario * quantity;
        
        currentPrices[model] = {
            unitario: precioUnitario,
            total: precioTotal
        };
    }
    
    updatePriceDisplay();
    
    const selectedModel = modelSelect.value;
    const selectedPrice = currentPrices[selectedModel];
    if (selectedPrice) {
        unitPriceElement.textContent = formatCurrency(selectedPrice.unitario);
        totalPriceElement.textContent = formatCurrency(selectedPrice.total);
        selectedModelElement.textContent = selectedModel;
        displayQuantityElement.textContent = `${quantity} ${quantity === 1 ? 'unidad' : 'unidades'}`;
    }
}

function updatePriceDisplay() {
    priceRows.forEach(row => {
        const modelName = row.dataset.model;
        const priceElement = row.querySelector('.price-value');
        
        if (currentPrices[modelName] && priceElement) {
            priceElement.textContent = formatCurrency(currentPrices[modelName].total);
        }
    });
}

// ==================== UTILIDADES ====================
function setActiveRange(range) {
    currentRange = range;
    rangeOptions.forEach(option => {
        if (option.getAttribute('data-range') === range) {
            option.classList.add('active');
        } else {
            option.classList.remove('active');
        }
    });
}

function updateIvaDisplay() {
    const ivaValue = parseFloat(ivaInput.value) || 1.2;
    ivaDisplay.textContent = ivaValue.toFixed(2);
}

function clearInputFields() {
    largoInput.value = "";
    anchoInput.value = "";
    altoInput.value = "";
    intermediateResults.style.display = 'none';
    largoInput.focus();
    resetPrices();
}

function clearAllFields() {
    clientInput.value = "";
    ivaInput.value = "1.2";
    largoInput.value = "";
    anchoInput.value = "";
    altoInput.value = "";
    quantityInput.value = "1";
    modelSelect.value = "C450K";
    updateIvaDisplay();
    intermediateResults.style.display = 'none';
    errorMessage.style.display = 'none';
    successMessage.style.display = 'none';
    resetPrices();
    setActiveRange("R9_510_1000");
    currentRange = "R9_510_1000";
    clientInput.focus();
}

function resetPrices() {
    priceRows.forEach(row => {
        const priceElement = row.querySelector('.price-value');
        if (priceElement) priceElement.textContent = "$0.00";
    });
    totalPriceElement.textContent = "$0.00";
    unitPriceElement.textContent = "$0.00";
    selectedModelElement.textContent = "C450K";
    displayQuantityElement.textContent = "1 unidad";
    currentPrices = {};
}

function formatCurrency(value) {
    if (isNaN(value)) return "$0.00";
    const roundedValue = Math.round(value * 100) / 100;
    return new Intl.NumberFormat('es-CO', {
        style: 'currency',
        currency: 'COP',
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
    }).format(roundedValue);
}

// ==================== CONSOLA ====================
console.log('%c🧮 Calculadora CT CJ 2019 Iniciada', 'color: #2c5aa0; font-size: 16px; font-weight: bold;');
console.log('%c✅ Sistema en tiempo real activado', 'color: #27ae60; font-size: 12px;');
console.log('%c📡 Conectando al servidor...', 'color: #17a2b8; font-size: 12px;');