let vehicleData = null;
let currentCategory = null;
let selectedMods = {};
let totalCost = 0;
let activeSubmenu = null;
let colorData = {
    primaryColor: null,
    secondaryColor: null,
    pearlColor: null,
    wheelColor: null
};

let originalVehicleState = null; 
let hasUnsavedChanges = false;  

const modNames = {
    // Rendimiento
    11: "Motor",
    12: "Frenos",
    13: "Transmisión",
    15: "Suspensión",
    16: "Blindaje",
    18: "Turbo",
    
    // Exterior
    0: "Alerón",
    1: "Parachoques Delantero",
    2: "Parachoques Trasero",
    3: "Faldones Laterales",
    4: "Escape",
    5: "Jaula",
    6: "Parrilla",
    7: "Capó",
    8: "Aleta",
    9: "Techo",
    10: "Ornamentos",
    
    // Ruedas
    23: "Ruedas",
    
    // Colores
    100: "Color Primario",
    101: "Color Secundario",
    102: "Color Personalizado Primario",
    103: "Color Personalizado Secundario",
    104: "Color Perlado",
    105: "Color de Ruedas",
    
    // Luces
    110: "Neones",
    111: "Color de Neones",
    120: "Faros Xenón",
    121: "Color de Xenón",
    
    // Otros
    130: "Humo de Neumáticos",
    140: "Tintado de Ventanas",
    150: "Tipo de Ruedas",
    160: "Livery",
    170: "Tipo de Placa"
};


const modTypesToCategory = {
    // Rendimiento
    11: "performance", 12: "performance", 13: "performance", 
    15: "performance", 16: "performance", 18: "performance",
    
    // Exterior
    0: "exterior", 1: "exterior", 2: "exterior", 3: "exterior", 
    4: "exterior", 5: "exterior", 6: "exterior", 7: "exterior", 
    8: "exterior", 9: "exterior", 10: "exterior",
    
    // Colores
    100: "colors", 101: "colors", 102: "colors", 103: "colors", 
    104: "colors", 105: "colors", 130: "colors",
    
    // Ruedas
    23: "wheels", 150: "wheels",
    
    // Luces
    110: "lights", 111: "lights", 120: "lights", 121: "lights",
    
    // Otros
    140: "exterior", 160: "exterior", 170: "exterior"
};

const predefinedOptions = {
    // Tipo de ventanas tintadas
    140: [
        { id: 0, name: "Ninguno" },
        { id: 1, name: "Tinte Puro Negro" },
        { id: 2, name: "Tinte Oscuro" },
        { id: 3, name: "Tinte Claro" },
        { id: 4, name: "Tinte Verde" },
        { id: 5, name: "Extra Oscuro" },
        { id: 6, name: "Degradado" }
    ],
    
    // Tipos de ruedas
    150: [
        { id: 0, name: "Estándar" },
        { id: 1, name: "Deportivas" },
        { id: 2, name: "Muscle" },
        { id: 3, name: "Lowrider" },
        { id: 4, name: "SUV" },
        { id: 5, name: "Offroad" },
        { id: 6, name: "Tuner" },
        { id: 7, name: "Motocicleta" },
        { id: 8, name: "High End" }
    ],
    
    // Tipos de placas
    170: [
        { id: 0, name: "Azul sobre Blanco 1" },
        { id: 1, name: "Amarillo sobre Negro" },
        { id: 2, name: "Amarillo sobre Azul" },
        { id: 3, name: "Azul sobre Blanco 2" },
        { id: 4, name: "Azul sobre Blanco 3" },
        { id: 5, name: "Negro sobre Blanco" }
    ],
    
    // Colores de faros xenón
    121: [
        { id: -1, name: "Predeterminado" },
        { id: 0, name: "Blanco" },
        { id: 1, name: "Azul" },
        { id: 2, name: "Azul Eléctrico" },
        { id: 3, name: "Verde Menta" },
        { id: 4, name: "Verde Lima" },
        { id: 5, name: "Amarillo" },
        { id: 6, name: "Dorado" },
        { id: 7, name: "Ámbar" },
        { id: 8, name: "Rojo" },
        { id: 9, name: "Rosa" },
        { id: 10, name: "Rosa Fuerte" },
        { id: 11, name: "Púrpura" },
        { id: 12, name: "Violeta Oscuro" }
    ]
};

const wheelStyleCounts = {
    0: 25,  // Estándar (Sport)
    1: 25,  // Deportivas (Sport) 
    2: 18,  // Muscle
    3: 15,  // Lowrider
    4: 19,  // SUV
    5: 10,  // Offroad
    6: 20,  // Tuner
    7: 13,  // Motocicleta (Bike)
    8: 20   // High End
};

const gtaColorPalette = [
    // Negros (0-11)
    { id: 0, rgb: "12,12,12", name: "Negro Metálico" },
    { id: 1, rgb: "28,29,33", name: "Negro Grafito" },
    { id: 2, rgb: "50,50,50", name: "Negro Acero" },
    { id: 3, rgb: "95,95,95", name: "Plata Oscura" },
    { id: 4, rgb: "156,161,163", name: "Plata" },
    { id: 5, rgb: "214,218,220", name: "Plata Azul" },
    { id: 6, rgb: "153,157,160", name: "Gris Acero" },
    { id: 7, rgb: "119,123,124", name: "Plata Sombra" },
    { id: 8, rgb: "199,203,204", name: "Plata Piedra" },
    { id: 9, rgb: "152,161,163", name: "Plata Medianoche" },
    { id: 10, rgb: "99,115,128", name: "Metal Pistola" },
    { id: 11, rgb: "99,98,92", name: "Gris Antracita" },
    
    // Negros Mate (12-23)
    { id: 12, rgb: "27,32,39", name: "Negro Mate" },
    { id: 13, rgb: "149,149,149", name: "Gris Mate" },
    { id: 14, rgb: "171,171,171", name: "Gris Claro Mate" },
    { id: 15, rgb: "41,41,41", name: "Negro Util Mate" },
    { id: 16, rgb: "64,64,64", name: "Negro Util Poly Mate" },
    { id: 17, rgb: "31,31,31", name: "Negro Desgastado Mate" },
    { id: 18, rgb: "37,37,37", name: "Grafito Desgastado Mate" },
    { id: 19, rgb: "71,71,71", name: "Gris Desgastado Mate" },
    { id: 20, rgb: "117,117,117", name: "Plata Desgastada Mate" },
    { id: 21, rgb: "169,169,169", name: "Plata Azul Desgastada Mate" },
    { id: 22, rgb: "147,147,147", name: "Sombra Plata Desgastada Mate" },
    { id: 23, rgb: "184,184,184", name: "Gris Desgastado Mate" },
    
    // Rojos (27-38)
    { id: 27, rgb: "182,17,27", name: "Rojo" },
    { id: 28, rgb: "201,31,31", name: "Rojo Torino" },
    { id: 29, rgb: "229,75,52", name: "Rojo Fórmula" },
    { id: 30, rgb: "242,125,32", name: "Rojo Llama" },
    { id: 31, rgb: "145,0,8", name: "Rojo Gracia" },
    { id: 32, rgb: "123,21,17", name: "Rojo Granate" },
    { id: 33, rgb: "150,87,60", name: "Rojo Desierto" },
    { id: 34, rgb: "110,15,42", name: "Rojo Cabernet" },
    { id: 35, rgb: "224,57,41", name: "Rojo Caramelo" },
    { id: 36, rgb: "255,133,85", name: "Naranja Amanecer" },
    { id: 37, rgb: "212,173,87", name: "Oro Clásico" },
    { id: 38, rgb: "247,161,0", name: "Naranja" },
    
    // Amarillos (39-42)
    { id: 39, rgb: "255,242,0", name: "Amarillo" },
    { id: 40, rgb: "240,200,80", name: "Amarillo Bus" },
    { id: 41, rgb: "255,255,150", name: "Amarillo Taxi" },
    { id: 42, rgb: "237,190,85", name: "Oro Galaxia" },
    
    // Verdes (43-55)
    { id: 43, rgb: "0,94,51", name: "Verde Oscuro" },
    { id: 44, rgb: "0,128,50", name: "Verde Carreras" },
    { id: 45, rgb: "39,159,133", name: "Verde Mar" },
    { id: 46, rgb: "135,140,59", name: "Verde Oliva" },
    { id: 47, rgb: "0,173,67", name: "Verde" },
    { id: 48, rgb: "42,166,185", name: "Azul Verde" },
    { id: 49, rgb: "155,230,0", name: "Verde Lima Mate" },
    { id: 50, rgb: "125,225,25", name: "Verde Lima" },
    { id: 51, rgb: "100,153,95", name: "Verde Bosque" },
    { id: 52, rgb: "0,21,93", name: "Azul Medianoche" },
    { id: 53, rgb: "0,37,103", name: "Azul Oscuro" },
    { id: 54, rgb: "0,64,152", name: "Azul Sajonia" },
    { id: 55, rgb: "30,77,206", name: "Azul" },
    
    // Azules (56-70)
    { id: 56, rgb: "47,92,211", name: "Azul Marinero" },
    { id: 57, rgb: "54,100,125", name: "Azul Puerto" },
    { id: 58, rgb: "120,189,244", name: "Azul Diamante" },
    { id: 59, rgb: "176,224,247", name: "Azul Surf" },
    { id: 60, rgb: "0,120,190", name: "Azul Náutico" },
    { id: 61, rgb: "0,172,221", name: "Azul Brillante" },
    { id: 62, rgb: "75,70,187", name: "Azul Púrpura" },
    { id: 63, rgb: "40,80,200", name: "Azul Eléctrico" },
    { id: 64, rgb: "42,60,255", name: "Azul Ultra" },
    { id: 65, rgb: "35,55,140", name: "Azul Racing" },
    { id: 66, rgb: "20,50,160", name: "Azul Clásico" },
    { id: 67, rgb: "70,85,220", name: "Azul Brillante 2" },
    { id: 68, rgb: "0,255,255", name: "Cian" },
    { id: 69, rgb: "0,200,255", name: "Azul Cielo" },
    { id: 70, rgb: "100,150,255", name: "Azul Pastel" },
    
    // Amarillos Mate (88-91)
    { id: 88, rgb: "153,110,26", name: "Amarillo Mate" },
    { id: 89, rgb: "180,130,97", name: "Beige Mate" },
    { id: 90, rgb: "238,217,160", name: "Beige Paja Mate" },
    { id: 91, rgb: "150,100,45", name: "Marrón Mate" },
    
    // Marrones (94-101)
    { id: 94, rgb: "64,34,17", name: "Marrón Oscuro" },
    { id: 95, rgb: "100,60,30", name: "Marrón Cuero" },
    { id: 96, rgb: "120,80,45", name: "Marrón Claro" },
    { id: 97, rgb: "145,100,60", name: "Marrón Arena" },
    { id: 98, rgb: "165,125,85", name: "Marrón Medio" },
    { id: 99, rgb: "73,34,23", name: "Marrón Chocolate" },
    { id: 100, rgb: "90,50,25", name: "Marrón Roble" },
    { id: 101, rgb: "110,70,40", name: "Marrón Nogal" },
    
    // Blancos (102-112)
    { id: 102, rgb: "240,240,240", name: "Blanco Escarcha" },
    { id: 103, rgb: "245,245,245", name: "Blanco Nieve" },
    { id: 104, rgb: "250,250,250", name: "Blanco Hueso" },
    { id: 105, rgb: "235,235,235", name: "Blanco Antiguo" },
    { id: 106, rgb: "255,255,255", name: "Blanco Puro" },
    { id: 107, rgb: "230,230,230", name: "Blanco Apagado" },
    { id: 108, rgb: "225,225,225", name: "Blanco Perla" },
    { id: 109, rgb: "220,220,220", name: "Blanco Marfil" },
    { id: 110, rgb: "215,215,215", name: "Blanco Crema" },
    { id: 111, rgb: "240,240,240", name: "Cromado" },
    { id: 112, rgb: "245,245,230", name: "Blanco Desgastado" },
    
    // Púrpuras y Rosas (136-145)
    { id: 136, rgb: "128,0,128", name: "Púrpura" },
    { id: 137, rgb: "75,0,130", name: "Púrpura Oscuro" },
    { id: 138, rgb: "147,112,219", name: "Púrpura Claro" },
    { id: 139, rgb: "138,43,226", name: "Violeta" },
    { id: 140, rgb: "255,20,147", name: "Rosa Fuerte" },
    { id: 141, rgb: "255,105,180", name: "Rosa" },
    { id: 142, rgb: "255,182,193", name: "Rosa Claro" },
    { id: 143, rgb: "255,192,203", name: "Rosa Pastel" },
    { id: 144, rgb: "219,112,147", name: "Rosa Pálido" },
    { id: 145, rgb: "255,240,245", name: "Rosa Lavanda" }
];

const gtaRGBPalette = [
    { name: "Negro", rgb: "0,0,0" },
    { name: "Blanco", rgb: "255,255,255" },
    { name: "Gris", rgb: "128,128,128" },
    { name: "Plata", rgb: "192,192,192" },
    
    // Rojos
    { name: "Rojo", rgb: "255,0,0" },
    { name: "Rojo Oscuro", rgb: "139,0,0" },
    { name: "Rojo Vino", rgb: "128,0,32" },
    { name: "Carmesí", rgb: "220,20,60" },
    
    // Naranjas y Amarillos
    { name: "Naranja", rgb: "255,165,0" },
    { name: "Naranja Oscuro", rgb: "255,140,0" },
    { name: "Amarillo", rgb: "255,255,0" },
    { name: "Oro", rgb: "255,215,0" },
    { name: "Amarillo Claro", rgb: "255,255,153" },
    
    // Verdes
    { name: "Verde Lima", rgb: "0,255,0" },
    { name: "Verde", rgb: "0,128,0" },
    { name: "Verde Oscuro", rgb: "0,100,0" },
    { name: "Verde Esmeralda", rgb: "46,125,50" },
    { name: "Verde Menta", rgb: "152,251,152" },
    { name: "Verde Oliva", rgb: "128,128,0" },
    
    // Azules y Cianes
    { name: "Cian", rgb: "0,255,255" },
    { name: "Azul Claro", rgb: "135,206,250" },
    { name: "Azul", rgb: "0,0,255" },
    { name: "Azul Oscuro", rgb: "0,0,139" },
    { name: "Azul Marino", rgb: "0,0,128" },
    { name: "Azul Real", rgb: "65,105,225" },
    { name: "Turquesa", rgb: "64,224,208" },
    
    // Púrpuras y Rosas
    { name: "Magenta", rgb: "255,0,255" },
    { name: "Púrpura", rgb: "128,0,128" },
    { name: "Índigo", rgb: "75,0,130" },
    { name: "Violeta", rgb: "148,0,211" },
    { name: "Rosa", rgb: "255,192,203" },
    { name: "Rosa Fuerte", rgb: "255,20,147" },
    { name: "Rosa Chicle", rgb: "255,105,180" },
    
    // Marrones
    { name: "Marrón", rgb: "139,69,19" },
    { name: "Marrón Claro", rgb: "205,133,63" },
    { name: "Chocolate", rgb: "210,105,30" },
    { name: "Beige", rgb: "245,222,179" }
];

// Evento para recibir el conteo de estilos de ruedas del servidor
mp.events.add('vehicleTuning:wheelStyleCountReceived', (wheelType, styleCount) => {
    updateWheelStylesFromServer(wheelType, styleCount);
});

document.addEventListener('DOMContentLoaded', function() {
    setupControlButtons();
    initEvents();
});

// Función para cargar los datos del vehículo
function loadVehicleData(dataJson) {
    try {
        if (typeof dataJson === 'string') {
            vehicleData = JSON.parse(dataJson);
        } else {
            vehicleData = dataJson;
        }
        
        originalVehicleState = JSON.parse(JSON.stringify(vehicleData));
        
        hasUnsavedChanges = false;
        
        const plateElement = document.getElementById('vehicle-plate');
        if (plateElement && vehicleData.numberPlate) {
            plateElement.textContent = `Vehículo: ${vehicleData.numberPlate}`;
        }
        
        updateTotalCost(0);
        
        selectedMods = {};
        
    } catch (e) {
        console.error('Error al cargar datos del vehículo:', e);
    }
}

// Función para registrar una modificación seleccionada
function registerSelectedMod(modType, modValue, modName, cost) {
    
    selectedMods[modType] = {
        type: modType,
        value: modValue,
        name: modName,
        cost: cost
    };
    
    recalculateTotalCost();
    
    updateModsDisplay();
}

// Función para actualizar la visualización de modificaciones
function updateModsDisplay() {
    const modsContainer = document.querySelector('.selected-mods, #selectedMods, .mods-list');
    
    if (modsContainer) {
        modsContainer.innerHTML = '';
        
        Object.values(selectedMods).forEach(mod => {
            const modElement = document.createElement('div');
            modElement.className = 'selected-mod-item';
            modElement.innerHTML = `
                <span class="mod-name">${mod.name}</span>
                <span class="mod-cost">$${mod.cost.toLocaleString()}</span>
            `;
            modsContainer.appendChild(modElement);
        });
    }
}

// Función para limpiar todas las modificaciones
function clearSelectedMods() {
    selectedMods = {};
    totalCost = 0;
    
    // Actualizar display del costo
    const totalCostElement = document.getElementById('total-cost');
    if (totalCostElement) {
        totalCostElement.textContent = '$0';
    }
    
}

// Función para recalcular el costo total
function recalculateTotalCost() {

    totalCost = 0;
    
    Object.values(selectedMods).forEach(mod => {
        totalCost += mod.cost;
    });
    
    updateTotalCostDisplay();
    updateMenuSubtitle();
}

function removeSelectedMod(modType) {
    if (selectedMods[modType]) {
        delete selectedMods[modType];
        recalculateTotalCost();
        updateModsDisplay();
    }
}

function clearAllMods() {
    selectedMods = {};
    totalCost = 0;
    updateTotalCostDisplay();
    updateMenuSubtitle();
    updateModsDisplay();
}

function initEvents() {
    document.querySelectorAll('.category-item').forEach(item => {
        item.addEventListener('click', () => {
            const category = item.getAttribute('data-category');
            if (category) showSubmenu(category);
        });
    });

    const confirmButton = document.getElementById('confirm-button');
    const cancelButton  = document.getElementById('cancel-button');

    if (confirmButton) confirmButton.addEventListener('click', confirmMods);
    if (cancelButton)  cancelButton.addEventListener('click', cancelMods);

    const toggleOpacityBtn = document.getElementById('toggle-opacity');
    if (toggleOpacityBtn) toggleOpacityBtn.addEventListener('click', toggleOpacity);

    loadUserPreferences();
}

// Mostrar un submenú específico
function showSubmenu(category) {
    currentCategory = category;

    const container = document.getElementById('submenu-container');
    container.innerHTML = '';

    if (window.__vueTuning) window.__vueTuning.setActiveCategory(category);

    switch (category) {
        case 'performance': createPerformanceSubmenu(); break;
        case 'exterior':    createExteriorSubmenu();    break;
        case 'colors':      createColorsSubmenu();      break;
        case 'wheels':      createWheelsSubmenu();      break;
        case 'lights':      createLightsSubmenu();      break;
        case 'extras':      createExtrasSubmenu();      break;
    }

    activeSubmenu = category;
}

function backToMainMenu() {
    const container = document.getElementById('submenu-container');
    container.innerHTML = '';

    activeSubmenu   = null;
    currentCategory = null;

    if (window.__vueTuning) window.__vueTuning.setActiveCategory(null);

    document.querySelectorAll('.category-item').forEach(item => {
        item.classList.remove('active');
    });
}

// Crear el submenú de rendimiento
function createPerformanceSubmenu() {
    const template = document.getElementById('list-submenu-template');
    const submenu = template.content.cloneNode(true);
    
    submenu.querySelector('.submenu-title').textContent = 'Rendimiento';
    
    submenu.querySelector('.back-button').addEventListener('click', backToMainMenu);
    
    // Tipos de mods de rendimiento
    const performanceMods = [11, 12, 13, 15, 16, 18];
    const modList = submenu.querySelector('.mod-list');
    
    performanceMods.forEach(modType => {
        // Verificar si este vehículo tiene este tipo de modificación disponible
        if (vehicleData.modsCount && vehicleData.modsCount[modType] > 0) {
            const modItem = document.createElement('li');
            modItem.className = 'mod-item';
            
            const header = document.createElement('div');
            header.className = 'mod-item-header';
            
            const nameSpan = document.createElement('span');
            nameSpan.className = 'mod-name';
            nameSpan.textContent = modNames[modType] || `Mod Tipo ${modType}`;
            
            header.appendChild(nameSpan);
            modItem.appendChild(header);
            
            const optionsDiv = document.createElement('div');
            optionsDiv.className = 'mod-options mod-options--named-sm';

            const stockBtn = document.createElement('button');
            stockBtn.className = 'option-btn option-btn--text';
            stockBtn.textContent = 'Stock';
            stockBtn.setAttribute('data-value', '-1');
            stockBtn.setAttribute('data-mod-type', modType);
            
            // Verificar si es la opción actual
            const currentValue = vehicleData.mods && vehicleData.mods[modType] !== undefined 
                ? vehicleData.mods[modType] 
                : -1;
                
            if (currentValue === -1) {
                stockBtn.classList.add('active');
            }
            
            optionsDiv.appendChild(stockBtn);
            
            stockBtn.addEventListener('click', function() {

                const buttons = this.parentElement.querySelectorAll('.option-btn');
                buttons.forEach(btn => btn.classList.remove('active'));
                
                this.classList.add('active');
                
                const modType = parseInt(this.getAttribute('data-mod-type'));
                const modValue = parseInt(this.getAttribute('data-value'));
                callRageMP('vehicleTuning:previewMod', modType, modValue);
            });
            
            for (let i = 0; i < vehicleData.modsCount[modType]; i++) {
                const btn = document.createElement('button');
                btn.className = 'option-btn option-btn--text';
                
                if (modType === 18) { // Turbo
                    btn.textContent = i === 0 ? 'Instalado' : `Nivel ${i}`;
                } else {
                    btn.textContent = `Nivel ${i + 1}`;
                }
                
                btn.setAttribute('data-value', i);
                btn.setAttribute('data-mod-type', modType);
                
                // Verificar si es la opción actual
                if (currentValue === i) {
                    btn.classList.add('active');
                }
                
                optionsDiv.appendChild(btn);
                
                btn.addEventListener('click', function() {

                    const buttons = this.parentElement.querySelectorAll('.option-btn');
                    buttons.forEach(btn => btn.classList.remove('active'));
                    
                    this.classList.add('active');
                    
                    const modType = parseInt(this.getAttribute('data-mod-type'));
                    const modValue = parseInt(this.getAttribute('data-value'));
                    callRageMP('vehicleTuning:previewMod', modType, modValue);
                });
            }
            
            modItem.appendChild(optionsDiv);
            modList.appendChild(modItem);
        }
    });
    
    document.getElementById('submenu-container').appendChild(submenu);
    activeSubmenu = 'performance';
}

function createExteriorSubmenu() {
    const template = document.getElementById('list-submenu-template');
    const submenu = template.content.cloneNode(true);

    submenu.querySelector('.submenu-title').textContent = 'Exterior';
    submenu.querySelector('.back-button').addEventListener('click', backToMainMenu);

    const exteriorMods = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 140, 160, 170];
    const modList = submenu.querySelector('.mod-list');

    function addSelectListener(btn) {
        btn.addEventListener('click', function() {
            this.parentElement.querySelectorAll('.option-btn')
                .forEach(b => b.classList.remove('active'));
            this.classList.add('active');
            const type  = parseInt(this.getAttribute('data-mod-type'));
            const value = parseInt(this.getAttribute('data-value'));
            callRageMP('vehicleTuning:previewMod', type, value);
        });
    }

    exteriorMods.forEach(modType => {
        const hasOptions =
            (modType >= 0 && modType <= 10 && vehicleData.modsCount?.[modType] > 0) ||
            [140, 160, 170].includes(modType);

        if (!hasOptions) return;

        const modItem = document.createElement('li');
        modItem.className = 'mod-item';

        const header = document.createElement('div');
        header.className = 'mod-item-header';

        const nameSpan = document.createElement('span');
        nameSpan.className = 'mod-name';
        nameSpan.textContent = modNames[modType] || `Mod Tipo ${modType}`;

        const countSpan = document.createElement('span');
        countSpan.className = 'mod-count';

        header.appendChild(nameSpan);
        header.appendChild(countSpan);
        modItem.appendChild(header);

        const optionsDiv = document.createElement('div');
        optionsDiv.className = 'mod-options mod-options--named';

        if ([140, 170].includes(modType) && predefinedOptions[modType]) {
            const currentValue = modType === 140
                ? (vehicleData.windowTint ?? 0)
                : (vehicleData.plateType  ?? 0);

            predefinedOptions[modType].forEach(option => {
                const btn = document.createElement('button');
                btn.className = 'option-btn option-btn--text';
                btn.textContent = option.name;
                btn.setAttribute('data-value', option.id);
                btn.setAttribute('data-mod-type', modType);
                if (currentValue === option.id) btn.classList.add('active');
                addSelectListener(btn);
                optionsDiv.appendChild(btn);
            });

            countSpan.textContent = predefinedOptions[modType].length;

        } else if (modType === 160) {
            const currentLivery = vehicleData.livery ?? -1;
            const count = vehicleData.liveryCount;

            const noneBtn = document.createElement('button');
            noneBtn.className = 'option-btn option-btn--text';
            noneBtn.textContent = 'Ninguno';
            noneBtn.setAttribute('data-value', '-1');
            noneBtn.setAttribute('data-mod-type', modType);
            if (currentLivery === -1) noneBtn.classList.add('active');
            addSelectListener(noneBtn);
            optionsDiv.appendChild(noneBtn);

            const displayCount = count > 0 ? count : 5;
            for (let i = 0; i < displayCount; i++) {
                const btn = document.createElement('button');
                btn.className = 'option-btn option-btn--text';
                btn.textContent = count > 0 ? `Diseño ${i + 1}` : `[Test] Diseño ${i + 1}`;
                btn.setAttribute('data-value', i);
                btn.setAttribute('data-mod-type', modType);
                if (currentLivery === i) btn.classList.add('active');
                addSelectListener(btn);
                optionsDiv.appendChild(btn);
            }

            countSpan.textContent = displayCount + 1;

        } else {
            const currentValue = vehicleData.mods?.[modType] ?? -1;
            const count = vehicleData.modsCount[modType];

            const stockBtn = document.createElement('button');
            stockBtn.className = 'option-btn option-btn--text';
            stockBtn.textContent = 'Stock';
            stockBtn.setAttribute('data-value', '-1');
            stockBtn.setAttribute('data-mod-type', modType);
            if (currentValue === -1) stockBtn.classList.add('active');
            addSelectListener(stockBtn);
            optionsDiv.appendChild(stockBtn);

            for (let i = 0; i < count; i++) {
                const btn = document.createElement('button');
                btn.className = 'option-btn option-btn--text';
                btn.textContent = `Opción ${i + 1}`;
                btn.setAttribute('data-value', i);
                btn.setAttribute('data-mod-type', modType);
                if (currentValue === i) btn.classList.add('active');
                addSelectListener(btn);
                optionsDiv.appendChild(btn);
            }

            countSpan.textContent = count + 1;
        }

        modItem.appendChild(optionsDiv);
        modList.appendChild(modItem);
    });

    document.getElementById('submenu-container').appendChild(submenu);
    activeSubmenu = 'exterior';
}

function createColorsSubmenu() {
    const container = document.getElementById('submenu-container');
    container.innerHTML = '';
    
    const mainSubmenu = document.createElement('div');
    mainSubmenu.className = 'submenu';
    mainSubmenu.id = 'colors-main-submenu';
    
    const header = document.createElement('div');
    header.className = 'submenu-header';
    header.innerHTML = `
        <h2 class="submenu-title">Colores</h2>
        <button class="back-button">
            <i class="fas fa-arrow-left"></i> Volver
        </button>
    `;
    header.querySelector('.back-button').addEventListener('click', backToMainMenu);
    
    const content = document.createElement('div');
    content.className = 'submenu-content';
    
    const list = document.createElement('ul');
    list.className = 'mod-list';
    
    const colorOptions = [
        { id: 'primary-standard', icon: 'fa-palette', text: 'Color Primario (Estándar)', modType: 100 },
        { id: 'primary-rgb', icon: 'fa-eye-dropper', text: 'Color Primario (RGB)', modType: 102 },
        { id: 'secondary-standard', icon: 'fa-palette', text: 'Color Secundario (Estándar)', modType: 101 },
        { id: 'secondary-rgb', icon: 'fa-eye-dropper', text: 'Color Secundario (RGB)', modType: 103 },
        { id: 'pearlescent', icon: 'fa-gem', text: 'Color Perlado', modType: 104 },
        { id: 'wheel-color', icon: 'fa-circle', text: 'Color de Ruedas', modType: 105 }
    ];
    
    colorOptions.forEach(option => {
        const item = document.createElement('li');
        item.className = 'category-item';
        item.innerHTML = `
            <i class="fas ${option.icon}"></i>
            <span>${option.text}</span>
        `;
        
        item.addEventListener('click', () => {
            if (option.modType === 102 || option.modType === 103) {
                showRGBColorPicker(option.modType, option.text);
            } else {
                showStandardColorPicker(option.modType, option.text);
            }
        });
        
        list.appendChild(item);
    });
    
    content.appendChild(list);
    mainSubmenu.appendChild(header);
    mainSubmenu.appendChild(content);
    container.appendChild(mainSubmenu);
}

function showStandardColorPicker(modType, title) {
    const container = document.getElementById('submenu-container');
    container.innerHTML = '';
    
    const submenu = document.createElement('div');
    submenu.className = 'submenu';
    
    const header = document.createElement('div');
    header.className = 'submenu-header';
    header.innerHTML = `
        <h2 class="submenu-title">${title}</h2>
        <button class="back-button">
            <i class="fas fa-arrow-left"></i> Volver
        </button>
    `;
    header.querySelector('.back-button').addEventListener('click', () => createColorsSubmenu());
    
    const content = document.createElement('div');
    content.className = 'submenu-content';
    
    const modItem = document.createElement('div');
    modItem.className = 'mod-item';
    
    const optionsDiv = document.createElement('div');
    optionsDiv.className = 'mod-options';
    
    let currentValue = -1;
    switch(modType) {
        case 100: currentValue = vehicleData.colors ? vehicleData.colors.primary : 0; break;
        case 101: currentValue = vehicleData.colors ? vehicleData.colors.secondary : 0; break;
        case 104: currentValue = vehicleData.colors ? vehicleData.colors.pearlescent : 0; break;
        case 105: currentValue = vehicleData.colors ? vehicleData.colors.wheelColor : 0; break;
    }
    
    gtaColorPalette.forEach(color => {
        const btn = document.createElement('button');
        btn.className = 'option-btn color-btn';
        btn.style.background = `linear-gradient(135deg, rgba(40, 40, 55, 0.9) 0%, rgba(30, 30, 45, 0.9) 100%)`;
        btn.style.border = '2px solid rgba(255, 255, 255, 0.25)';
        
        const idSpan = document.createElement('span');
        idSpan.className = 'color-id';
        idSpan.textContent = color.id;
        btn.appendChild(idSpan);
        
        btn.setAttribute('data-value', color.id);
        btn.setAttribute('title', `${color.name} (ID: ${color.id})`);
        
        if (currentValue === color.id) {
            btn.classList.add('active');
            btn.style.borderColor = '#00BCD4';
            btn.style.boxShadow = '0 0 15px rgba(0, 188, 212, 0.8)';
        }
        
        btn.addEventListener('click', function() {
            optionsDiv.querySelectorAll('.option-btn').forEach(b => {
                b.classList.remove('active');
                b.style.borderColor = 'rgba(255, 255, 255, 0.25)';
                b.style.boxShadow = '0 2px 6px rgba(0, 0, 0, 0.3)';
            });
            
            this.classList.add('active');
            this.style.borderColor = '#00BCD4';
            this.style.boxShadow = '0 0 15px rgba(0, 188, 212, 0.8)';
            
            const modValue = parseInt(this.getAttribute('data-value'));
            callRageMP('vehicleTuning:previewMod', modType, modValue);
        });
        
        optionsDiv.appendChild(btn);
    });
    
    modItem.appendChild(optionsDiv);
    content.appendChild(modItem);
    submenu.appendChild(header);
    submenu.appendChild(content);
    container.appendChild(submenu);
}

function showRGBColorPicker(modType, title) {
    const container = document.getElementById('submenu-container');
    container.innerHTML = '';

    let currentR = 255, currentG = 0, currentB = 0;
    const src = modType === 102
        ? vehicleData.colors?.customPrimary
        : vehicleData.colors?.customSecondary;
    if (Array.isArray(src) && src.length === 3) {
        [currentR, currentG, currentB] = src;
    }

    const submenu = document.createElement('div');
    submenu.className = 'submenu';

    // Header
    const header = document.createElement('div');
    header.className = 'submenu-header';
    header.innerHTML = `
        <h2 class="submenu-title">${title}</h2>
        <button class="back-button"><i class="fas fa-arrow-left"></i> Volver</button>
    `;
    header.querySelector('.back-button').addEventListener('click', () => createColorsSubmenu());

    // Content
    const content = document.createElement('div');
    content.className = 'submenu-content';

    // Preview
    const preview = document.createElement('div');
    preview.className = 'rgb-preview';
    preview.style.backgroundColor = `rgb(${currentR},${currentG},${currentB})`;

    const hexDisplay = document.createElement('div');
    hexDisplay.className = 'rgb-value-display';

    // Sliders
    const makeSlider = (label, cls, initial) => {
        const row = document.createElement('div');
        row.className = 'slider-row';

        const labelRow = document.createElement('div');
        labelRow.className = 'slider-label-row';

        const lbl = document.createElement('span');
        lbl.className = 'slider-label';
        lbl.textContent = label;
        lbl.style.color = cls === 'slider-r' ? '#ff6666' : cls === 'slider-g' ? '#66ff66' : '#6699ff';

        const val = document.createElement('span');
        val.className = 'slider-value';
        val.textContent = initial;

        labelRow.appendChild(lbl);
        labelRow.appendChild(val);

        const slider = document.createElement('input');
        slider.type = 'range';
        slider.min = '0';
        slider.max = '255';
        slider.value = initial;
        slider.className = `rgb-slider ${cls}`;

        row.appendChild(labelRow);
        row.appendChild(slider);

        return { row, slider, val };
    };

    const red   = makeSlider('Rojo (R)',  'slider-r', currentR);
    const green = makeSlider('Verde (G)', 'slider-g', currentG);
    const blue  = makeSlider('Azul (B)',  'slider-b', currentB);

    const toHex = n => n.toString(16).padStart(2, '0').toUpperCase();

    let rgbDebounceTimer = null;

    const updateColor = () => {
        const r = parseInt(red.slider.value);
        const g = parseInt(green.slider.value);
        const b = parseInt(blue.slider.value);

        preview.style.backgroundColor = `rgb(${r},${g},${b})`;
        hexDisplay.textContent = `#${toHex(r)}${toHex(g)}${toHex(b)}  ·  ${r}, ${g}, ${b}`;
        red.val.textContent   = r;
        green.val.textContent = g;
        blue.val.textContent  = b;

        clearTimeout(rgbDebounceTimer);
        rgbDebounceTimer = setTimeout(() => {
            callRageMP('vehicleTuning:previewMod', modType, `${r},${g},${b}`);
        }, 200);
    };

    red.slider.addEventListener('input',   updateColor);
    green.slider.addEventListener('input', updateColor);
    blue.slider.addEventListener('input',  updateColor);

    updateColor();

    // Presets
    const presetsLabel = document.createElement('div');
    presetsLabel.className = 'presets-label';
    presetsLabel.textContent = 'Colores Predefinidos';

    const popularColors = [
        { name: "Rojo",      rgb: "255,0,0"   },
        { name: "Naranja",   rgb: "255,128,0" },
        { name: "Amarillo",  rgb: "255,255,0" },
        { name: "Lima",      rgb: "128,255,0" },
        { name: "Verde",     rgb: "0,255,0"   },
        { name: "Menta",     rgb: "0,255,128" },
        { name: "Cian",      rgb: "0,255,255" },
        { name: "Celeste",   rgb: "0,128,255" },
        { name: "Azul",      rgb: "0,0,255"   },
        { name: "Púrpura",   rgb: "128,0,255" },
        { name: "Magenta",   rgb: "255,0,255" },
        { name: "Rosa",      rgb: "255,0,128" },
        { name: "Blanco",    rgb: "255,255,255"},
        { name: "Gris",      rgb: "128,128,128"},
        { name: "Negro",     rgb: "0,0,0"     },
        { name: "Dorado",    rgb: "255,200,0" },
        { name: "Plateado",  rgb: "192,192,192"},
        { name: "Rojo Vino", rgb: "128,0,32"  },
    ];

    const presetsGrid = document.createElement('div');
    presetsGrid.className = 'presets-grid';

    popularColors.forEach(color => {
        const swatch = document.createElement('button');
        swatch.className = 'preset-swatch';
        swatch.style.backgroundColor = `rgb(${color.rgb})`;
        swatch.title = color.name;

        swatch.addEventListener('click', function() {
            presetsGrid.querySelectorAll('.preset-swatch').forEach(s => s.classList.remove('active'));
            this.classList.add('active');

            const [r, g, b] = color.rgb.split(',').map(Number);
            red.slider.value   = r;
            green.slider.value = g;
            blue.slider.value  = b;
            updateColor();
        });

        presetsGrid.appendChild(swatch);
    });

    const pickerCard = document.createElement('div');
    pickerCard.className = 'mod-item';
    pickerCard.appendChild(preview);
    pickerCard.appendChild(hexDisplay);
    pickerCard.appendChild(red.row);
    pickerCard.appendChild(green.row);
    pickerCard.appendChild(blue.row);

    content.appendChild(pickerCard);
    content.appendChild(presetsLabel);
    content.appendChild(presetsGrid);
    submenu.appendChild(header);
    submenu.appendChild(content);
    container.appendChild(submenu);
}

// Crear el submenú de ruedas
function createWheelsSubmenu() {
    const template = document.getElementById('list-submenu-template');
    const submenu = template.content.cloneNode(true);
    
    submenu.querySelector('.submenu-title').textContent = 'Ruedas';
    submenu.querySelector('.back-button').addEventListener('click', backToMainMenu);
    
    const modList = submenu.querySelector('.mod-list');
    
    // 1. Tipo de ruedas
    const wheelTypeItem = document.createElement('li');
    wheelTypeItem.className = 'mod-item';
    
    const wheelTypeHeader = document.createElement('div');
    wheelTypeHeader.className = 'mod-item-header';
    
    const wheelTypeSpan = document.createElement('span');
    wheelTypeSpan.className = 'mod-name';
    wheelTypeSpan.textContent = 'Tipo de Ruedas';
    
    wheelTypeHeader.appendChild(wheelTypeSpan);
    wheelTypeItem.appendChild(wheelTypeHeader);
    
    const wheelTypeOptions = document.createElement('div');
    wheelTypeOptions.className = 'mod-options mod-options--named';  // 2 cols, más ancho
    
    // Opciones de tipos de ruedas
    const wheelTypes = [
        { id: 0, name: 'Sport' },
        { id: 1, name: 'Muscle' },
        { id: 2, name: 'Lowrider' },
        { id: 3, name: 'SUV' },
        { id: 4, name: 'Offroad' },
        { id: 5, name: 'Tuner' },
        { id: 6, name: 'High End' }
    ];
    
    wheelTypes.forEach(wheelType => {
        const btn = document.createElement('button');
        btn.className = 'option-btn option-btn--text';
        btn.textContent = wheelType.name;
        btn.setAttribute('data-value', wheelType.id);
        btn.setAttribute('data-mod-type', 'wheelType');
        
        if (vehicleData.wheelType === wheelType.id) {
            btn.classList.add('active');
        }
        
       btn.addEventListener('click', function() {
            const buttons = this.parentElement.querySelectorAll('.option-btn');
            buttons.forEach(btn => btn.classList.remove('active'));
            this.classList.add('active');
            
            const wheelTypeValue = parseInt(this.getAttribute('data-value'));
            
            if (typeof vehicleData !== 'undefined') {
                vehicleData.wheelType = wheelTypeValue;
                if (vehicleData.mods) {
                    vehicleData.mods[23] = -1; 
                }
            }
            
            const wheelStyleOptions = document.getElementById('wheel-style-options');
            if (wheelStyleOptions) {
                wheelStyleOptions.innerHTML = '<div style="padding: 10px; color: #ccc; text-align: center;">Cambiando tipo de ruedas...</div>';
            }
            
            if (typeof mp !== 'undefined') {
                mp.trigger('vehicleTuning:setWheelType', wheelTypeValue);
            } else {
                console.error('MP no está disponible');
            }
        });
        
        wheelTypeOptions.appendChild(btn);
    });
    
    wheelTypeItem.appendChild(wheelTypeOptions);
    modList.appendChild(wheelTypeItem);
    
    // 2. Estilo de ruedas
    const wheelStyleItem = document.createElement('li');
    wheelStyleItem.className = 'mod-item';
    wheelStyleItem.id = 'wheel-style-container';
    
    const wheelStyleHeader = document.createElement('div');
    wheelStyleHeader.className = 'mod-item-header';
    
    const wheelStyleSpan = document.createElement('span');
    wheelStyleSpan.className = 'mod-name';
    wheelStyleSpan.textContent = 'Estilo de Ruedas';
    
    wheelStyleHeader.appendChild(wheelStyleSpan);
    wheelStyleItem.appendChild(wheelStyleHeader);
    
    const wheelStyleOptions = document.createElement('div');
    wheelStyleOptions.className = 'mod-options';
    wheelStyleOptions.id = 'wheel-style-options';
    
    wheelStyleItem.appendChild(wheelStyleOptions);
    modList.appendChild(wheelStyleItem);
    
    document.getElementById('submenu-container').appendChild(submenu);
    activeSubmenu = 'wheels';
    
    const currentWheelType = vehicleData.wheelType || 0;
    generateWheelStyles(currentWheelType);
}

function generateWheelStyles(wheelType) {
    const wheelStyleOptions = document.getElementById('wheel-style-options');
    if (!wheelStyleOptions) return;
    
    wheelStyleOptions.innerHTML = '<div style="padding: 10px; color: #ccc; text-align: center;">Cargando estilos...</div>';
    
    callRageMP('vehicleTuning:getWheelStyleCount', wheelType);
    
    setTimeout(() => {
        const currentContent = wheelStyleOptions.innerHTML;
        if (currentContent.includes('Cargando estilos...')) {
            console.warn('[Cliente] Timeout esperando respuesta del servidor, usando valores por defecto');
            
            // Valores por defecto
            const defaultCounts = {
                0: 25, 1: 25, 2: 18, 3: 15, 4: 19, 
                5: 10, 6: 20, 7: 13, 8: 20
            };
            
            const defaultCount = defaultCounts[wheelType] || 20;
            updateWheelStylesFromServer(wheelType, defaultCount);
        }
    }, 3000);
}

// Regenerar estilos cuando cambia el tipo de rueda
function regenerateWheelStyles(newWheelType) {
    generateWheelStyles(newWheelType);
}

function updateWheelStylesFromServer(wheelType, styleCount) {
    const wheelStyleOptions = document.getElementById('wheel-style-options');
    if (!wheelStyleOptions) {
        console.error('[Cliente] No se encontró el contenedor de estilos de ruedas');
        return;
    }
    
    const validStyleCount = parseInt(styleCount);
    if (isNaN(validStyleCount) || validStyleCount <= 0) {
        console.warn(`[Cliente] Conteo de estilos inválido: ${styleCount}, usando 20 por defecto`);
        styleCount = 20;
    }
    
    // IMPORTANTE: Siempre resetear a stock cuando cambia el tipo
    const currentValue = -1; // Forzar a stock
    
    // Actualizar datos locales
    if (typeof vehicleData !== 'undefined' && vehicleData.mods) {
        vehicleData.mods[23] = -1;
    }
    
    // Limpiar todas las opciones
    wheelStyleOptions.innerHTML = '';
    
    // Crear fragmento para mejor rendimiento
    const fragment = document.createDocumentFragment();
    
    // Opción "Stock" (siempre activa al cambiar tipo)
    const stockBtn = document.createElement('button');
    stockBtn.className = 'option-btn active'; // Siempre activa
    stockBtn.textContent = 'Stock';
    stockBtn.setAttribute('data-value', '-1');
    stockBtn.setAttribute('data-mod-type', '23');
    
    stockBtn.addEventListener('click', function() {
        const buttons = wheelStyleOptions.querySelectorAll('.option-btn');
        buttons.forEach(btn => btn.classList.remove('active'));
        this.classList.add('active');
        
        const modType = parseInt(this.getAttribute('data-mod-type'));
        const modValue = parseInt(this.getAttribute('data-value'));
        
        // Actualizar datos locales inmediatamente
        if (typeof vehicleData !== 'undefined') {
            if (!vehicleData.mods) vehicleData.mods = {};
            vehicleData.mods[modType] = modValue;
        }
        
        // Llamar al servidor para aplicar el preview
        callRageMP('vehicleTuning:previewMod', modType, modValue);
    });
    
    fragment.appendChild(stockBtn);
    
    // Generar botones para cada estilo disponible
    for (let i = 0; i < validStyleCount; i++) {
        const btn = document.createElement('button');
        btn.className = 'option-btn option-btn--text';
        btn.textContent = `Estilo ${i + 1}`;
        btn.setAttribute('data-value', i.toString());
        btn.setAttribute('data-mod-type', '23');
        
        btn.addEventListener('click', function() {
            const buttons = wheelStyleOptions.querySelectorAll('.option-btn');
            buttons.forEach(btn => btn.classList.remove('active'));
            this.classList.add('active');
            
            const modType = parseInt(this.getAttribute('data-mod-type'));
            const modValue = parseInt(this.getAttribute('data-value'));
            
            if (typeof vehicleData !== 'undefined') {
                if (!vehicleData.mods) vehicleData.mods = {};
                vehicleData.mods[modType] = modValue;
            }
            
            callRageMP('vehicleTuning:previewMod', modType, modValue);
        });
        
        fragment.appendChild(btn);
    }
    
    wheelStyleOptions.appendChild(fragment);

    if (typeof mp !== 'undefined') {

        mp.events.add('vehicleTuning:wheelStyleCountReceived', (wheelType, styleCount) => {
            updateWheelStylesFromServer(wheelType, styleCount);
        });
    }
}

// Crear el submenú de luces
function createLightsSubmenu() {

    const template = document.getElementById('list-submenu-template');
    const submenu = template.content.cloneNode(true);
    

    submenu.querySelector('.submenu-title').textContent = 'Luces';
    submenu.querySelector('.back-button').addEventListener('click', backToMainMenu);
    
    const modList = submenu.querySelector('.mod-list');
    
    // 1. Faros xenón
    const xenonItem = document.createElement('li');
    xenonItem.className = 'mod-item';
    
    const xenonHeader = document.createElement('div');
    xenonHeader.className = 'mod-item-header';
    
    const xenonSpan = document.createElement('span');
    xenonSpan.className = 'mod-name';
    xenonSpan.textContent = modNames[120] || 'Faros Xenón';
    
    xenonHeader.appendChild(xenonSpan);
    xenonItem.appendChild(xenonHeader);
    
    const xenonOptions = document.createElement('div');
    xenonOptions.className = 'mod-options mod-options--named-sm';
    
    // Opción "Desactivado"
    const offBtn = document.createElement('button');
    offBtn.className = 'option-btn';
    offBtn.textContent = 'Desactivado';
    offBtn.setAttribute('data-value', '0');
    offBtn.setAttribute('data-mod-type', '120');
    
    const xenonActive = vehicleData && vehicleData.headlights && vehicleData.headlights.xenon;
    
    if (!xenonActive) {
        offBtn.classList.add('active');
    }
    
    offBtn.addEventListener('click', function() {

        const buttons = this.parentElement.querySelectorAll('.option-btn');
        buttons.forEach(btn => btn.classList.remove('active'));
        
        this.classList.add('active');
        
        const modType = parseInt(this.getAttribute('data-mod-type'));
        const modValue = parseInt(this.getAttribute('data-value'));
        callRageMP('vehicleTuning:previewMod', modType, modValue, false);
    });
    
    xenonOptions.appendChild(offBtn);
    
    // Opción "Activado"
    const onBtn = document.createElement('button');
    onBtn.className = 'option-btn option-btn--text';
    onBtn.textContent = 'Activado';
    onBtn.setAttribute('data-value', '1');
    onBtn.setAttribute('data-mod-type', '120');
    
    // Verificar si es la opción actual
    if (xenonActive) {
        onBtn.classList.add('active');
    }
    
    onBtn.addEventListener('click', function() {

        const buttons = this.parentElement.querySelectorAll('.option-btn');
        buttons.forEach(btn => btn.classList.remove('active'));
        
        this.classList.add('active');
        
        const modType = parseInt(this.getAttribute('data-mod-type'));
        const modValue = parseInt(this.getAttribute('data-value'));
        callRageMP('vehicleTuning:previewMod', modType, modValue, true);
    });
    
    xenonOptions.appendChild(onBtn);
    xenonItem.appendChild(xenonOptions);
    modList.appendChild(xenonItem);
    
    // 2. Color de faros xenón
    if (xenonActive) {
        const xenonColorItem = document.createElement('li');
        xenonColorItem.className = 'mod-item';
        
        const xenonColorHeader = document.createElement('div');
        xenonColorHeader.className = 'mod-item-header';
        
        const xenonColorSpan = document.createElement('span');
        xenonColorSpan.className = 'mod-name';
        xenonColorSpan.textContent = modNames[121] || 'Color de Xenón';
        
        xenonColorHeader.appendChild(xenonColorSpan);
        xenonColorItem.appendChild(xenonColorHeader);
        
        const xenonColorOptions = document.createElement('div');
        xenonColorOptions.className = 'mod-options mod-options--named';
        
        predefinedOptions[121].forEach(option => {
            const btn = document.createElement('button');
            btn.className   = 'option-btn option-btn--text';
            btn.textContent = option.name;
            btn.setAttribute('data-value', option.id);
            btn.setAttribute('data-mod-type', '121');
            
            const currentColor = vehicleData && vehicleData.headlights ? vehicleData.headlights.color : -1;
            
            if (currentColor === option.id) {
                btn.classList.add('active');
            }
            
            btn.addEventListener('click', function() {

                const buttons = this.parentElement.querySelectorAll('.option-btn');
                buttons.forEach(btn => btn.classList.remove('active'));
                
                this.classList.add('active');
                
                const modType = parseInt(this.getAttribute('data-mod-type')); 
                const modValue = parseInt(this.getAttribute('data-value'));
                
                callRageMP('vehicleTuning:previewMod', modType, modValue);
            });
            
            xenonColorOptions.appendChild(btn);
        });
        
        xenonColorItem.appendChild(xenonColorOptions);
        modList.appendChild(xenonColorItem);
    }
    
    // 3. Neones
    const neonItem = document.createElement('li');
    neonItem.className = 'mod-item';
    
    const neonHeader = document.createElement('div');
    neonHeader.className = 'mod-item-header';
    
    const neonSpan = document.createElement('span');
    neonSpan.className = 'mod-name';
    neonSpan.textContent = modNames[110] || 'Neones';
    
    neonHeader.appendChild(neonSpan);
    neonItem.appendChild(neonHeader);
    
    const neonOptions = document.createElement('div');
    neonOptions.className  = 'mod-options mod-options--named-sm';
    
    const neonPositions = [
        { id: 0, name: "Izquierda" },
        { id: 1, name: "Derecha" },
        { id: 2, name: "Frente" },
        { id: 3, name: "Atrás" },
        { id: 4, name: "Todos" }
    ];
    
    neonPositions.forEach(option => {

        const onBtn = document.createElement('button');
        onBtn.className = 'option-btn option-btn--text';
        onBtn.textContent = `${option.name} ON`;
        onBtn.setAttribute('data-value', option.id);
        onBtn.setAttribute('data-mod-type', '110');
        onBtn.setAttribute('data-enabled', 'true');
        
        const isActive = vehicleData && vehicleData.neon && vehicleData.neon.enabled && 
            ((option.id < 4 && vehicleData.neon.enabled[option.id]) ||
             (option.id === 4 && vehicleData.neon.enabled.every(e => e)));
        
        if (isActive) {
            onBtn.classList.add('active');
        }
        
        onBtn.addEventListener('click', function() {
            this.classList.toggle('neon-active');
            const modType   = parseInt(this.getAttribute('data-mod-type'));
            const modValue  = parseInt(this.getAttribute('data-value'));
            const isEnabled = this.classList.contains('neon-active');
            callRageMP('vehicleTuning:previewMod', modType, modValue, isEnabled);
        });

        if (isActive) onBtn.classList.add('neon-active');
        
        neonOptions.appendChild(onBtn);
    });
    
    neonItem.appendChild(neonOptions);
    modList.appendChild(neonItem);
    
    // 4. Color de neón
    const neonColorItem = document.createElement('li');
    neonColorItem.className = 'mod-item';
    
    const neonColorHeader = document.createElement('div');
    neonColorHeader.className = 'mod-item-header';
    
    const neonColorSpan = document.createElement('span');
    neonColorSpan.className = 'mod-name';
    neonColorSpan.textContent = 'Color de Neón';
    
    neonColorHeader.appendChild(neonColorSpan);
    neonColorItem.appendChild(neonColorHeader);
    
    const neonColorOptions = document.createElement('div');
    neonColorOptions.className  = 'mod-options mod-options--named';
    
    // Definir colores predefinidos
    const neonColors = [
        { name: "Blanco", rgb: "255,255,255" },
        { name: "Azul", rgb: "0,0,255" },
        { name: "Rojo", rgb: "255,0,0" },
        { name: "Verde", rgb: "0,255,0" },
        { name: "Amarillo", rgb: "255,255,0" },
        { name: "Rosa", rgb: "255,0,255" },
        { name: "Celeste", rgb: "0,255,255" },
        { name: "Naranja", rgb: "255,128,0" },
        { name: "Púrpura", rgb: "128,0,255" },
        { name: "Menta", rgb: "0,255,128" }
    ];
    
    neonColors.forEach(color => {
        const btn = document.createElement('button');
        btn.className = 'option-btn';
        btn.textContent = color.name;
        btn.setAttribute('data-rgb', color.rgb);
        btn.setAttribute('data-mod-type', '111');
        
        const rgbParts = color.rgb.split(',');
        btn.style.backgroundColor = `rgb(${color.rgb})`;
        
        const brightness = (parseInt(rgbParts[0]) * 299 + 
                          parseInt(rgbParts[1]) * 587 + 
                          parseInt(rgbParts[2]) * 114) / 1000;
        btn.style.color = brightness < 128 ? '#ffffff' : '#000000';
        
        const currentColor = vehicleData && vehicleData.neon && vehicleData.neon.color;
        if (currentColor && currentColor === color.rgb) {
            btn.classList.add('active');
        }
        
        btn.addEventListener('click', function() {

            const buttons = this.parentElement.querySelectorAll('.option-btn');
            buttons.forEach(btn => btn.classList.remove('active'));
            
            this.classList.add('active');
            
            const modType = parseInt(this.getAttribute('data-mod-type'));
            const rgb = this.getAttribute('data-rgb');
            callRageMP('vehicleTuning:previewMod', modType, rgb);
        });
        
        neonColorOptions.appendChild(btn);
    });
    
    neonColorItem.appendChild(neonColorOptions);
    modList.appendChild(neonColorItem);
    
    document.getElementById('submenu-container').appendChild(submenu);
    activeSubmenu = 'lights';
}

function createExtrasSubmenu() {

    const template = document.getElementById('list-submenu-template');
    const submenu = template.content.cloneNode(true);
    
    submenu.querySelector('.submenu-title').textContent = 'Extras';
    
    submenu.querySelector('.back-button').addEventListener('click', backToMainMenu);
    
    const modList = submenu.querySelector('.mod-list');
    
    if (vehicleData.extras && Object.keys(vehicleData.extras).length > 0) {
        // Crear items para cada extra
        Object.entries(vehicleData.extras).forEach(([extraId, isEnabled]) => {
            const extraItem = document.createElement('li');
            extraItem.className = 'mod-item';
            
            const extraHeader = document.createElement('div');
            extraHeader.className = 'mod-item-header';
            
            const extraSpan = document.createElement('span');
            extraSpan.className = 'mod-name';
            extraSpan.textContent = `Extra ${extraId}`;
            
            extraHeader.appendChild(extraSpan);
            extraItem.appendChild(extraHeader);
            
            const extraOptions = document.createElement('div');
            extraOptions.className = 'mod-options';
            
            const toggleBtn = document.createElement('button');
            toggleBtn.className = 'option-btn';
            toggleBtn.textContent = isEnabled ? 'Desactivar' : 'Activar';
            toggleBtn.setAttribute('data-extra-id', extraId);
            toggleBtn.setAttribute('data-mod-type', '200');
            
            if (isEnabled) {
                toggleBtn.classList.add('active');
            }
            
            toggleBtn.addEventListener('click', function() {

                this.classList.toggle('active');
                const isNowEnabled = this.classList.contains('active');
                this.textContent = isNowEnabled ? 'Desactivar' : 'Activar';
                
                const modType = parseInt(this.getAttribute('data-mod-type'));
                const extraId = parseInt(this.getAttribute('data-extra-id'));
                callRageMP('vehicleTuning:previewMod', modType, extraId, isNowEnabled);
            });
            
            extraOptions.appendChild(toggleBtn);
            extraItem.appendChild(extraOptions);
            modList.appendChild(extraItem);
        });
    } else {
        const noExtrasItem = document.createElement('li');
        noExtrasItem.className = 'mod-item';
        noExtrasItem.innerHTML = '<div class="mod-item-header"><span class="mod-name">No hay extras disponibles</span></div>';
        modList.appendChild(noExtrasItem);
    }
    
    document.getElementById('submenu-container').appendChild(submenu);
    activeSubmenu = 'extras';
}

// actualizar el subtítulo del menú principal con el costo
function updateMenuSubtitle() {
    const subtitleElement = document.querySelector('.menu-subtitle');
    if (subtitleElement && vehicleData) {
        subtitleElement.textContent = `Vehículo: ${vehicleData.numberPlate} | Costo: $${totalCost}`;
    }
}

// ctualizar el costo total
function updateTotalCost(newTotalCost) {
    totalCost = newTotalCost;
    updateTotalCostDisplay();
}

// actualizar la visualización del costo total
function updateTotalCostDisplay() {
    const totalCostElement = document.querySelector('.total-cost, #totalCost, .total-amount');
    if (totalCostElement) {
        totalCostElement.textContent = `$${totalCost.toLocaleString()}`;
    }
    
    const costElements = document.querySelectorAll('[class*="cost"], [id*="cost"], [class*="total"]');
    costElements.forEach(element => {
        if (element.textContent.includes('$') || element.textContent.includes('Total')) {
            element.textContent = `Total: $${totalCost.toLocaleString()}`;
        }
    });
}

function closeAllMenus() {
    if (typeof originalVehicleState !== 'undefined' && originalVehicleState) {
        callRageMP('cefTuning:cancelMods', JSON.stringify(originalVehicleState));
    }

    vehicleData = null;
    totalCost = 0;
    selectedMods = {};

    if (window.__vueTuning) window.__vueTuning.setActiveCategory(null);

    callRageMP('cefTuning:closeMenu');
}


// Obtener el tipo de mod a partir del nombre
function getModTypeFromName(name) {
    for (const [type, modName] of Object.entries(modNames)) {
        if (modName === name) {
            return parseInt(type);
        }
    }
    return -1;
}

function isColorDark(r, g, b) {
    return ((r * 299) + (g * 587) + (b * 114)) / 1000 < 150;
}

function onCostUpdate(callback) {
    costUpdateCallback = callback;
}

// Función para establecer el costo total
function setTotalCost(cost) {
    totalCost = cost;
    updateMenuSubtitle();
}

function callRageMP(eventName, ...args) {
    try {
        const argsLog = args.map(arg => {
            if (typeof arg === 'number') return `${arg} (number)`;
            if (typeof arg === 'string') return `"${arg}" (string)`;
            if (typeof arg === 'boolean') return `${arg} (boolean)`;
            return JSON.stringify(arg);
        }).join(', ');
        
        
        if (typeof mp !== 'undefined' && mp.trigger) {
            mp.trigger(eventName, ...args);
        } else {
            console.log(`Se habría enviado: ${eventName}(${argsLog})`);
        }
    } catch (error) {
        console.error(`Error al llamar evento (${eventName}):`, error);
    }
}

function confirmMods() {
    
    if (Object.keys(selectedMods).length === 0) {
        alert('No hay modificaciones seleccionadas.');
        return;
    }
    
    const modsSummary = Object.values(selectedMods).map(mod => {
        return `${mod.name}: $${mod.cost.toLocaleString()}`;
    }).join('\n');
    
    showConfirmationDialog(modsSummary, totalCost);
}

// cancelar modificaciones
function cancelMods() {
    const dialogOverlay = document.createElement('div');
    dialogOverlay.className = 'dialog-overlay';

    const dialogBox = document.createElement('div');
    dialogBox.className = 'dialog-box';

    const title = document.createElement('h2');
    title.textContent = 'Cancelar modificaciones';
    dialogBox.appendChild(title);

    const content = document.createElement('div');
    content.className = 'dialog-content';
    const message = document.createElement('p');
    message.textContent = '¿Estás seguro? Se restablecerá el vehículo a su estado original.';
    content.appendChild(message);
    dialogBox.appendChild(content);

    const buttonContainer = document.createElement('div');
    buttonContainer.className = 'dialog-buttons';

    const confirmBtn = document.createElement('button');
    confirmBtn.className = 'action-btn btn-confirm';
    confirmBtn.innerHTML = '<i class="fas fa-check"></i> Sí, cancelar';
    confirmBtn.addEventListener('click', () => {
        dialogOverlay.remove();
        clearSelectedMods();
        callRageMP('cefTuning:cancelMods', JSON.stringify(originalVehicleState));
    });

    const cancelBtn = document.createElement('button');
    cancelBtn.className = 'action-btn btn-cancel';
    cancelBtn.innerHTML = '<i class="fas fa-times"></i> No, continuar';
    cancelBtn.addEventListener('click', () => dialogOverlay.remove());

    buttonContainer.appendChild(confirmBtn);
    buttonContainer.appendChild(cancelBtn);
    dialogBox.appendChild(buttonContainer);
    dialogOverlay.appendChild(dialogBox);
    document.body.appendChild(dialogOverlay);
}

function showConfirmationDialog(modsSummary, totalAmount) {
    
    const dialogOverlay = document.createElement('div');
    dialogOverlay.className = 'dialog-overlay';
    
    const dialogBox = document.createElement('div');
    dialogBox.className = 'dialog-box';
    
    const title = document.createElement('h2');
    title.textContent = 'Confirmar modificaciones';
    dialogBox.appendChild(title);
    
    const content = document.createElement('div');
    content.className = 'dialog-content';
    
    if (Object.keys(selectedMods).length > 0) {
        const summaryTitle = document.createElement('h3');
        summaryTitle.textContent = 'Modificaciones seleccionadas:';
        content.appendChild(summaryTitle);
        
        const modList = document.createElement('ul');
        Object.values(selectedMods).forEach(mod => {
            const item = document.createElement('li');
            item.textContent = `${mod.name}: $${mod.cost.toLocaleString()}`;
            modList.appendChild(item);
        });
        content.appendChild(modList);
    } else {
        const noModsMsg = document.createElement('p');
        noModsMsg.textContent = 'No se han seleccionado modificaciones.';
        noModsMsg.style.color = '#ddd';
        noModsMsg.style.textAlign = 'center';
        noModsMsg.style.padding = '20px';
        content.appendChild(noModsMsg);
    }
    
    const costInfo = document.createElement('p');
    costInfo.className = 'total-cost-info';
    costInfo.textContent = `Costo total: $${totalAmount.toLocaleString()}`;
    content.appendChild(costInfo);
    
    dialogBox.appendChild(content);
    
    const buttonContainer = document.createElement('div');
    buttonContainer.className = 'dialog-buttons';
    
    const confirmBtn = document.createElement('button');
    confirmBtn.textContent = 'Confirmar';
    confirmBtn.className = 'btn btn-confirm';
    buttonContainer.appendChild(confirmBtn);
    
    const cancelBtn = document.createElement('button');
    cancelBtn.textContent = 'Cancelar';
    cancelBtn.className = 'btn btn-cancel';
    buttonContainer.appendChild(cancelBtn);
    
    dialogBox.appendChild(buttonContainer);
    dialogOverlay.appendChild(dialogBox);
    document.body.appendChild(dialogOverlay);
    document.body.style.overflow = 'hidden';

    const closeDialog = () => {
        document.body.style.overflow = 'auto';
        dialogOverlay.remove();
    };

    confirmBtn.addEventListener('click', (e) => {
        e.preventDefault();
        closeDialog();
        if (typeof mp !== 'undefined') {
            mp.trigger('cefTuning:confirmMods');
        }
    });

    cancelBtn.addEventListener('click', (e) => {
        e.preventDefault();
        closeDialog();
    });

    const handleEsc = (e) => {
        if (e.key === 'Escape') {
            closeDialog();
            document.removeEventListener('keydown', handleEsc);
        }
    };
    document.addEventListener('keydown', handleEsc);

    dialogOverlay.addEventListener('click', (e) => {
        if (e.target === dialogOverlay) closeDialog();
    });
}

function togglePosition() {
    document.body.classList.toggle('position-right');
    document.body.classList.toggle('position-left');
    
    const isRight = document.body.classList.contains('position-right');
    localStorage.setItem('tuning-position', isRight ? 'right' : 'left');
}

// alternar el tamaño del menú
function toggleSize() {
    const container = document.querySelector('.tuning-container');
    container.classList.toggle('minimized');
    
    const btn = document.getElementById('toggle-size');
    if (container.classList.contains('minimized')) {
        btn.innerHTML = '<i class="fas fa-expand"></i>';
    } else {
        btn.innerHTML = '<i class="fas fa-compress"></i>';
    }
    
    localStorage.setItem('tuning-minimized', container.classList.contains('minimized'));
}

function toggleOpacity() {
    const container = document.querySelector('.tuning-container');
    const currentOpacity = parseFloat(getComputedStyle(container).backgroundColor.split(',')[3]);
    
    let newOpacity;
    if (currentOpacity > 0.8) {
        newOpacity = 0.5;
    } else if (currentOpacity > 0.5) {
        newOpacity = 0.3;
    } else {
        newOpacity = 0.85;
    }
    
    container.style.backgroundColor = `rgba(0, 0, 0, ${newOpacity})`;
    
    localStorage.setItem('tuning-opacity', newOpacity);
}

function loadUserPreferences() {
    // Posición
    const position = localStorage.getItem('tuning-position');
    if (position === 'right') {
        document.body.classList.add('position-right');
        document.body.classList.remove('position-left');
    } else {
        document.body.classList.add('position-left');
        document.body.classList.remove('position-right');
    }
    
    // Tamaño
    const minimized = localStorage.getItem('tuning-minimized') === 'true';
    if (minimized) {
        document.querySelector('.tuning-container').classList.add('minimized');
        document.getElementById('toggle-size').innerHTML = '<i class="fas fa-expand"></i>';
    }
    
    // Opacidad
    const opacity = localStorage.getItem('tuning-opacity');
    if (opacity) {
        document.querySelector('.tuning-container').style.backgroundColor = `rgba(0, 0, 0, ${opacity})`;
    }
}

function setupControlButtons() {
    const togglePositionBtn = document.getElementById('toggle-position');
    const toggleSizeBtn     = document.getElementById('toggle-size');
    const toggleOpacityBtn  = document.getElementById('toggle-opacity');

    if (togglePositionBtn) {
        togglePositionBtn.addEventListener('click', () => {
            document.body.classList.toggle('position-left');
        });
    }

    if (toggleSizeBtn) {
        toggleSizeBtn.addEventListener('click', () => {
            const container = document.querySelector('.tuning-container');
            container.classList.toggle('minimized');
            const icon = toggleSizeBtn.querySelector('i');
            if (icon) icon.className = container.classList.contains('minimized')
                ? 'fas fa-expand'
                : 'fas fa-compress';
        });
    }

    if (toggleOpacityBtn) {
        toggleOpacityBtn.addEventListener('click', () => {
            const container = document.querySelector('.tuning-container');
            container.style.opacity = container.style.opacity === '0.7' ? '1' : '0.7';
        });
    }
}

window.tuningMenu = {
    updateTotalCost,
    closeAllMenus,
    setTotalCost,
    onCostUpdate,
    updateWheelStylesFromServer
};