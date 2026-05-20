
let browser = null;
let currentVehicleData = null;
let totalCost = 0;
let selectedMods = {};
let originalVehicleState = null;
let tuningBrowser = null;
let isMenuOpen = false;
let currentVehicle = null;

const vehicleDataCache = new Map();
const CACHE_DURATION = 60000;

mp.events.add('vehicleTuning:showMenu', (vehicleDataJson) => {
    currentVehicleData = JSON.parse(vehicleDataJson);
    totalCost = 0;

    saveOriginalVehicleState();

    try {
        const v = mp.players.local.vehicle;
        if (v && v.handle) {

            mp.game.invoke('0x1F2AA07F00B3217A', v.handle, 0); // SET_VEHICLE_MOD_KIT

            setTimeout(() => {
                try {
                    mp.game.invoke('0x1F2AA07F00B3217A', v.handle, 0); // SET_VEHICLE_MOD_KIT

                    // Guardar livery actual
                    const originalLivery = mp.game.invoke('0x772960298DA26FDB', v.handle, 48); // GET_VEHICLE_MOD

                    let liveryCount = 0;
                    for (let i = 0; i < 30; i++) {
                        try {
                            mp.game.invoke('0x6AF0636DDEDCB6DD', v.handle, 48, i, false); // SET_VEHICLE_MOD
                            const applied = mp.game.invoke('0x772960298DA26FDB', v.handle, 48); // GET_VEHICLE_MOD
                            if (applied === i) {
                                liveryCount = i + 1;
                            } else {
                                break;
                            }
                        } catch (e) {
                            break;
                        }
                    }

                    // Restaurar el livery original
                    mp.game.invoke('0x6AF0636DDEDCB6DD', v.handle, 48, originalLivery, false);

                    currentVehicleData.liveryCount = liveryCount;
                    currentVehicleData.livery = originalLivery >= 0 ? originalLivery : -1;

                } catch (e) {
                    currentVehicleData.liveryCount = 0;
                }

                const dataStr = JSON.stringify(currentVehicleData).replace(/'/g, "\\'");

                if (!browser) {
                    browser = mp.browsers.new('package://VehicleTuning/html/index.html');
                    mp.gui.cursor.visible = true;
                } else {
                    browser.execute(`loadVehicleData('${dataStr}')`);
                    mp.gui.cursor.visible = true;
                }
            }, 1000);

        } else {
            currentVehicleData.liveryCount = 0;

            const dataStr = JSON.stringify(currentVehicleData).replace(/'/g, "\\'");

            if (!browser) {
                browser = mp.browsers.new('package://VehicleTuning/html/index.html');
                mp.gui.cursor.visible = true;
            } else {
                browser.execute(`loadVehicleData('${dataStr}')`);
                mp.gui.cursor.visible = true;
            }
        }
    } catch (e) {
        currentVehicleData.liveryCount = 0;

        const dataStr = JSON.stringify(currentVehicleData).replace(/'/g, "\\'");

        if (!browser) {
            browser = mp.browsers.new('package://VehicleTuning/html/index.html');
            mp.gui.cursor.visible = true;
        } else {
            browser.execute(`loadVehicleData('${dataStr}')`);
            mp.gui.cursor.visible = true;
        }
    }
});

mp.events.add('browserDomReady', () => {
    if (browser && currentVehicleData) {
        setTimeout(() => {
            const dataJson = JSON.stringify(currentVehicleData);
            browser.execute(`loadVehicleData(${JSON.stringify(dataJson)})`);
            
            browser.execute(`updateTotalCost(0)`);
        }, 200);
    }
});

mp.events.add('vehicleTuning:error', (message) => {
    mp.gui.chat.push(`[Tuning Error] ${message}`);
});

// Cambio de tipo de ruedas
mp.events.add('vehicleTuning:setWheelType', (wheelType) => {
    mp.events.callRemote('vehicleTuning:setWheelType', wheelType);
});

// Obtener conteo de estilos de ruedas
mp.events.add('vehicleTuning:getWheelStyleCount', (wheelType) => {
    mp.events.callRemote('vehicleTuning:getWheelStyleCount', wheelType);
});

// Procesar pago
mp.events.add('vehicleTuning:payForMods', (cost) => {
    mp.events.callRemote('vehicleTuning:payForMods', cost);
});

// Resultado del pago
mp.events.add('vehicleTuning:paymentSuccess', (cost) => {
    if (browser) {
        browser.execute(`handlePaymentResult(true, ${cost})`);
    }
});

mp.events.add('vehicleTuning:paymentFailed', () => {
    if (browser) {
        browser.execute(`handlePaymentResult(false, 0)`);
    }
});


mp.events.add('vehicleTuning:previewMod', (modType, modValue, isToggle = false) => {
    mp.events.callRemote('vehicleTuning:applyMod', modType.toString(), modValue.toString(), isToggle);
    
    if (modType === 111 && typeof modValue === 'string' && modValue.includes(',')) {
        const vehicle = mp.players.local.vehicle;
        if (vehicle) {
            try {
                const [r, g, b] = modValue.split(',').map(v => parseInt(v));
                if (r >= 0 && r <= 255 && g >= 0 && g <= 255 && b >= 0 && b <= 255) {
                    // Aplicar color directamente
                    mp.game.invoke('0x8E0A582209A62695', vehicle.handle, r, g, b);
                }
            } catch (error) {
                mp.gui.chat.push(`[Cliente] Error al previsualizar color de neón: ${error.message}`);
            }
        }
    }
    
    if (modType === 160) {
        const vehicle = mp.players.local.vehicle;
        if (vehicle) {
            try {
                const liveryValue = parseInt(modValue);
                // Asegurar mod kit activo
                mp.game.invoke('0x1F2AA07F00B3217A', vehicle.handle, 0);
                // Aplicar via SET_VEHICLE_MOD
                mp.game.invoke('0x6AF0636DDEDCB6DD', vehicle.handle, 48, liveryValue, false);
            } catch (error) {
                console.log(`Error al previsualizar livery: ${error.message}`);
            }
        }
    }
});

mp.events.add('checkVehicleLiveries', (vehicleId) => {
    const vehicle = mp.players.local.vehicle;
    if (!vehicle) return;
    
    
    //GET_VEHICLE_LIVERY_COUNT
    const liveryCount = mp.game.invoke('0x87B63E25A529D526', vehicle.handle);
    
    if (liveryCount > 0) {
        
        // Mostrar los nombres de los liveries disponibles
        for (let i = 0; i < liveryCount; i++) {
            try {
                const liveryName = mp.game.invoke('0xB4C7A93837C91A1F', vehicle.handle, i);
            } catch (e) {
                console.log(`No se pudo obtener nombre del livery ${i}`);
            }
        }
    } else {
        console.log('Este vehículo no tiene liveries disponibles');
    }
    
    // Obtener livery actual
    const currentLivery = mp.game.invoke('0x772960298DA26FDB', vehicle.handle, 48);
});

mp.events.add('vehicleTuning:wheelTypeChanged', (wheelType) => {
    
    if (typeof vehicleData !== 'undefined') {
        vehicleData.wheelType = wheelType;
        
        if (vehicleData.mods) {
            vehicleData.mods[23] = -1;
        }
    }
    
    if (typeof currentVehicleData !== 'undefined') {
        currentVehicleData.wheelType = wheelType;
        if (currentVehicleData.mods) {
            currentVehicleData.mods[23] = -1;
        }
    }
    
    if (browser) {
        browser.execute(`
            if (typeof vehicleData !== 'undefined') {
                vehicleData.wheelType = ${wheelType};
                if (vehicleData.mods) vehicleData.mods[23] = -1;
            }
        `);
    }
});

mp.events.add('vehicleTuning:previewApplied', (modType, modValue) => {
    
    if (!vehicleData.mods) {
        vehicleData.mods = {};
    }
    vehicleData.mods[modType] = modValue;
    
    if (modType === 23) { 
        const wheelStyleOptions = document.getElementById('wheel-style-options');
        if (wheelStyleOptions) {
            const buttons = wheelStyleOptions.querySelectorAll('.option-btn');
            buttons.forEach(btn => {
                btn.classList.remove('active');
                if (parseInt(btn.getAttribute('data-value')) === modValue) {
                    btn.classList.add('active');
                }
            });
        }
    }
    
    // Actualizar el costo total
    if (typeof updateTotalCost === 'function') {
        updateTotalCost();
    }
});

// Recibir información de que se ha aplicado una modificación (preview)
mp.events.add('vehicleTuning:modApplied', (modType, modValue, modCost) => {

    // NEONES
    if (modType === 110) {
        const vehicle = mp.players.local.vehicle;
        if (vehicle) {
            try {
                const position = parseInt(modValue);
                const enabled = vehicle.getVariable('neonEnabled') || [false, false, false, false];
                
                if (position === 4) {
                    // Activar/desactivar todos los neones
                    for (let i = 0; i < 4; i++) {
                        mp.game.invoke('0x2AA720E4287BF269', vehicle.handle, i, enabled[i]);
                    }
                } else if (position >= 0 && position <= 3) {
                    // Activar/desactivar una posición específica
                    mp.game.invoke('0x2AA720E4287BF269', vehicle.handle, position, enabled[position]);
                }
                
            } catch (e) {
                mp.gui.chat.push('[Cliente] Error al aplicar neones:', e);
            }
        }
    }

    // color de neones
    if (modType === 111 && typeof modValue === 'string' && modValue.includes(',')) {
        const vehicle = mp.players.local.vehicle;
        if (vehicle) {
            try {
                const [r, g, b] = modValue.split(',').map(v => parseInt(v));
                if (r >= 0 && r <= 255 && g >= 0 && g <= 255 && b >= 0 && b <= 255) {
                    mp.game.invoke('0x8E0A582209A62695', vehicle.handle, r, g, b);
                    
                    // POR SI ACASO
                    if (typeof vehicle.neonColor !== 'undefined') {
                        vehicle.neonColor = [r, g, b];
                    }
                    
                    if (typeof vehicle.setVariable === 'function') {
                        vehicle.setVariable('neonColor', `${r},${g},${b}`);
                    }
                    
                    const neonEnabled = vehicle.getVariable('neonEnabled') || [false, false, false, false];
                    let anyNeonEnabled = false;
                    
                    for (let i = 0; i < 4; i++) {
                        if (neonEnabled[i]) {
                            anyNeonEnabled = true;
                            break;
                        }
                    }
                    
                    if (!anyNeonEnabled) {
                        mp.gui.chat.push("Advertencia: El color se ha aplicado pero los neones no están activados");
                    }
                }
            } catch (error) {
                mp.gui.chat.push(`Error al aplicar color de neón: ${error.message}`);
            }
        }
    }
    
    // color de xenón 
    if (modType === 121) {
        
        const vehicle = mp.players.local.vehicle;
        if (vehicle) {
            try {
                if (typeof vehicle.headlightColor !== 'undefined') {
                    vehicle.headlightColor = parseInt(modValue);
                }
                
                if (typeof vehicle.setXenonLightsColor === 'function') {
                    vehicle.setXenonLightsColor(parseInt(modValue));
                }
                
                // A veces se necesita reforzar con un retraso
                setTimeout(() => {
                    if (typeof vehicle.headlightColor !== 'undefined') {
                        vehicle.headlightColor = parseInt(modValue);
                    }
                }, 200);
                
            } catch (e) {
                mp.gui.chat.push('Error al aplicar color de xenón:', e);
            }
        }
    }
    // PARA LIVERY
    if (modType === 160) {
        const vehicle = mp.players.local.vehicle;
        if (vehicle) {
            try {
                const liveryValue = parseInt(modValue);
                
                if (typeof vehicle.setLivery === 'function') {
                    vehicle.setLivery(liveryValue);
                } else if (vehicle.livery !== undefined) {
                    vehicle.livery = liveryValue;
                }
                
                mp.game.invoke('0x60BF608F1B8CD1B6', vehicle.handle, liveryValue);
                
                if (!selectedMods[modType]) {
                    const modName = getModName(modType, modValue);
                    selectedMods[modType] = {
                        type: modType,
                        value: modValue,
                        name: modName,
                        cost: modCost
                    };
                }
            } catch (e) {
                mp.gui.chat.push('Error al aplicar livery:', e);
            }
        }
    }
    if (modCost && !isNaN(modCost)) {
        const cost = parseInt(modCost);
        const modName = getModName(modType, modValue);
        
        // Verificar si ya existe una modificación de este tipo
        const previousCost = selectedMods[modType] ? selectedMods[modType].cost : 0;
        
        // Actualizar o agregar la modificación
        selectedMods[modType] = {
            type: modType,
            value: modValue,
            name: modName,
            cost: cost
        };
        
        // Recalcular el costo total basándose en todas las modificaciones seleccionadas
        totalCost = 0;
        Object.values(selectedMods).forEach(mod => {
            totalCost += mod.cost;
        });
        
        // Actualizar el costo en la interfaz
        if (browser) {
            browser.execute(`registerSelectedMod(${modType}, "${modValue}", "${modName}", ${cost})`);
        }
    }
});

function getModName(modType, modValue) {
    const modTypeNames = {
        11: "Motor",
        12: "Frenos",
        13: "Transmisión",
        15: "Suspensión",
        16: "Blindaje",
        18: "Turbo",
        100: "Color primario",
        101: "Color secundario",
        102: "Color RGB primario",
        103: "Color RGB secundario",
        104: "Color perlado",
        105: "Color de ruedas",
        110: "Neones",
        111: "Color de neones",
        120: "Faros xenón",
        121: "Color de xenón",
        130: "Color de humo",
        140: "Tintado de ventanas",
        150: "Tipo de ruedas",
        160: "Livery",
        170: "Tipo de placa"
    };
    
    let name = modTypeNames[modType] || `Modificación #${modType}`;
    
    if ([11, 12, 13, 15, 16].includes(parseInt(modType))) {
        name += modValue >= 0 ? ` Nivel ${modValue}` : " Stock";
    } else if (modType == 18) {
        name += modValue == 1 ? " Instalado" : " Desactivado";
    }
    
    return name;
}


mp.events.add('vehicleTuning:wheelStyleCountReceived', (wheelType, styleCount) => {
    if (browser) {
        browser.execute(`window.tuningMenu.updateWheelStylesFromServer(${wheelType}, ${styleCount})`);
    }
});

mp.events.add('cefTuning:confirmMods', () => {
    // Invalidar caché del vehículo actual
    if (currentVehicleData && currentVehicleData.numberPlate) {
        vehicleDataCache.delete(currentVehicleData.numberPlate);
    }
    
    mp.events.callRemote('vehicleTuning:saveMods');
    
    const finalCost = totalCost || 0;
    
    if (finalCost > 0) {
        mp.events.callRemote('vehicleTuning:payForMods', finalCost);
    }
    
    originalVehicleState = null;
    totalCost = 0;
    
    closeMenu();
});

// Cancelar todas las modificaciones
mp.events.add('cefTuning:cancelMods', () => {

    restoreOriginalVehicleState();

    totalCost = 0;
    
    // Cancelar modificaciones en el servidor
    mp.events.callRemote('vehicleTuning:cancelMods');
    
    closeMenu();
});

// Evento para aplicar el color de xenón a un vehículo específico
mp.events.add('applyXenonColor', (vehicleId, colorIndex) => {
    try {
        // Buscar el vehículo por su ID
        const vehicle = mp.vehicles.atRemoteId(vehicleId);
        
        if (!vehicle) {
            mp.gui.chat.push(`error: No se encuentra vehículo ID ${vehicleId}`);
            return;
        }
        
        setTimeout(() => {
            try {
                // natives for xenon's
                mp.game.invoke('0xE41033B25D003A07', vehicle.handle, colorIndex);
            } catch (error) {
                mp.gui.chat.push(`Error al aplicar color de xenón: ${error.message}`);
            }
        }, 100);
    } catch (error) {
        mp.gui.chat.push(`Error en evento applyXenonColor: ${error.message}`);
    }
});

mp.events.add('vehicleTuning:applyNeonColor', (vehicleId, r, g, b) => {
    try {

        const vehicle = mp.vehicles.atRemoteId(vehicleId);
        
        if (!vehicle) {
            mp.gui.chat.push(`Error: No se encuentra vehículo ID ${vehicleId} para color de neón`);
            return;
        }
        
        mp.game.invoke('0x8E0A582209A62695', vehicle.handle, r, g, b);
        
        if (typeof vehicle.neonColor !== 'undefined') {
            vehicle.neonColor = [r, g, b];
        }
        
        let neonEnabled = false;
        for (let i = 0; i < 4; i++) {
            if (mp.game.invoke('0x8C4B92553E4766A5', vehicle.handle, i)) {
                neonEnabled = true;
                break;
            }
        }
        
        if (!neonEnabled) {
            mp.gui.chat.push(`El color de neón se aplicó pero los neones no están activados en este vehículo`);
        }
    } catch (error) {
        mp.gui.chat.push(`Error en evento applyNeonColor: ${error.message}`);
    }
});


mp.events.add('vehicleTuning:updateNeonState', (vehicleId, neonStates) => {

    const vehicle = mp.vehicles.atRemoteId(vehicleId);
    if (vehicle && vehicle.handle !== 0) {
        neonStates.forEach((enabled, i) => {
            // SET_VEHICLE_NEON_LIGHT_ENABLED
            mp.game.invoke('0x2AA720E4287BF269', vehicle.handle, i, enabled);
        });
    }
});

mp.events.add('entityStreamIn', (entity) => {
    if (!entity || entity.type !== 'vehicle') return;

    setTimeout(() => {
        try {
            const neonEnabled = entity.getVariable('neonEnabled');
            if (Array.isArray(neonEnabled) && neonEnabled.length === 4) {
                neonEnabled.forEach((enabled, i) => {
                    if (enabled) mp.game.invoke('0x2AA720E4287BF269', entity.handle, i, true);
                });
            }

            const neonColor = entity.getVariable('neonColor');
            if (typeof neonColor === 'string') {
                const rgb = neonColor.split(',').map(c => parseInt(c.trim()));
                if (rgb.length === 3 && rgb.every(c => !isNaN(c))) {
                    mp.game.invoke('0x8E0A582209A62695', entity.handle, ...rgb);
                }
            }

            // Aplicar color de xenón
            const xenonColor = entity.getVariable('xenonColor');
            if (typeof xenonColor === 'number') {
                mp.game.invoke('0xE41033B25D003A07', entity.handle, xenonColor);
            }

            // Aplicar livery
            const savedLivery = entity.getVariable('savedLivery');
            if (savedLivery !== null && savedLivery !== undefined && savedLivery >= 0) {
                setTimeout(() => {
                    try {
                        mp.game.invoke('0x6AF0636DDEDCB6DD', entity.handle, 48, savedLivery, false);
                    } catch (e) { /* skip */ }
                }, 200);
            }

        } catch (error) {
           
        }
    }, 300); 
});

function closeMenu() {
    if (browser) {
        browser.destroy();
        browser = null;
    }
    
    mp.gui.cursor.visible = false;
    currentVehicleData = null;
    totalCost = 0;
}

mp.events.add('cefTuning:closeMenu', () => {
    // Si se cierra sin confirmar, restaurar el estado original
    if (originalVehicleState) {
        restoreOriginalVehicleState();
    }
    
    closeMenu();
});

function saveOriginalVehicleState() {
    const vehicle = mp.players.local.vehicle;
    if (!vehicle) return;

    try {
        originalVehicleState = {
            primaryColor:   0,
            secondaryColor: 0,
            pearlColor:     0,
            wheelColor:     0,
            customPrimary:   null,
            customSecondary: null,
            wheelType:      0,
            windowTint:     0,
            mods:           {},
            neonEnabled:    [false, false, false, false],
            neonColor:      [0, 0, 0],
            hasXenon:       false,
            xenonColor:     0,
            livery:         -1,
            tireSmokeColor: [0, 0, 0]
        };

        // Colores estándar
        try {
            originalVehicleState.primaryColor   = vehicle.getPrimary   ? vehicle.getPrimary()   : 0;
            originalVehicleState.secondaryColor = vehicle.getSecondary ? vehicle.getSecondary() : 0;
        } catch (e) { }

        try { originalVehicleState.pearlColor  = vehicle.pearlescentColor || 0; } catch (e) { }
        try { originalVehicleState.wheelColor  = vehicle.wheelColor       || 0; } catch (e) { }

        // Colores RGB personalizados
        try {
            if (vehicle.customPrimaryColour)
                originalVehicleState.customPrimary = [...vehicle.customPrimaryColour];
        } catch (e) { }

        try {
            if (vehicle.customSecondaryColour)
                originalVehicleState.customSecondary = [...vehicle.customSecondaryColour];
        } catch (e) { }

        // Tipo de rueda y tintado
        try { originalVehicleState.wheelType  = vehicle.getWheelType()  || 0; } catch (e) { }
        try { originalVehicleState.windowTint = vehicle.getWindowTint() || 0; } catch (e) { }

        const safeMods = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 15, 16, 18, 23];
        safeMods.forEach(modType => {
            try {
                const val = vehicle.getMod(modType);
                originalVehicleState.mods[modType] = (val !== undefined && val !== 255) ? val : -1;
            } catch (e) {
                originalVehicleState.mods[modType] = -1;
            }
        });

        // Neones
        try {
            if (vehicle.neonEnabled) {
                originalVehicleState.neonEnabled = Array.isArray(vehicle.neonEnabled)
                    ? [...vehicle.neonEnabled]
                    : [vehicle.neonEnabled, vehicle.neonEnabled, vehicle.neonEnabled, vehicle.neonEnabled];
            }
        } catch (e) { }

        try {
            if (vehicle.neonColor) {
                originalVehicleState.neonColor = Array.isArray(vehicle.neonColor)
                    ? [...vehicle.neonColor]
                    : [vehicle.neonColor.r || 0, vehicle.neonColor.g || 0, vehicle.neonColor.b || 0];
            }
        } catch (e) { }

        // Xenón
        try {
            const xenonMod = vehicle.getMod(22);
            originalVehicleState.hasXenon = (xenonMod > 0 && xenonMod !== 255);
            if (originalVehicleState.hasXenon && vehicle.headlightColor !== undefined)
                originalVehicleState.xenonColor = vehicle.headlightColor;
        } catch (e) { }

        // Livery
        try {
            originalVehicleState.livery = (vehicle.livery !== undefined && vehicle.livery !== 255)
                ? vehicle.livery : -1;
        } catch (e) {
            originalVehicleState.livery = -1;
        }

        // Humo de neumáticos
        try {
            if (vehicle.tyreSmokeColor) {
                originalVehicleState.tireSmokeColor = Array.isArray(vehicle.tyreSmokeColor)
                    ? [...vehicle.tyreSmokeColor]
                    : [vehicle.tyreSmokeColor.r || 0, vehicle.tyreSmokeColor.g || 0, vehicle.tyreSmokeColor.b || 0];
            }
        } catch (e) { }

    } catch (error) {
        console.error('[VehicleTuning] Error al guardar estado:', error.message);
        originalVehicleState = null;
    }
}

// Función para restaurar el estado original del vehículo
function restoreOriginalVehicleState() {
    const vehicle = mp.players.local.vehicle;
    if (!vehicle || !originalVehicleState) return;
    
    try {
        // Restaurar colores primario y secundario
        if (originalVehicleState.primaryColor !== null && originalVehicleState.secondaryColor !== null) {
            try {

                vehicle.setColours(originalVehicleState.primaryColor, originalVehicleState.secondaryColor);
            } catch (e) {
                console.log('Error al restaurar colores primario/secundario:', e.message);
            }
        }
        
        if (originalVehicleState.pearlColor !== null && originalVehicleState.pearlColor !== undefined) {
            try {
                vehicle.pearlescentColor = originalVehicleState.pearlColor;
                console.log(`Color perlado restaurado: ${originalVehicleState.pearlColor}`);
            } catch (e) {
                console.log('Error al restaurar color perlado:', e.message);
            }
        }

        // Restaurar colores RGB personalizados
        if (originalVehicleState.customPrimary) {
            try {
                const [r, g, b] = originalVehicleState.customPrimary;
                vehicle.setCustomPrimaryColour(r, g, b);
            } catch (e) { }
        }

        if (originalVehicleState.customSecondary) {
            try {
                const [r, g, b] = originalVehicleState.customSecondary;
                vehicle.setCustomSecondaryColour(r, g, b);
            } catch (e) { }
        }

        // Restaurar tipo de rueda
        try {
            if (originalVehicleState.wheelType !== undefined)
                vehicle.setWheelType(originalVehicleState.wheelType);
        } catch (e) { }

        // Restaurar tintado
        try {
            if (originalVehicleState.windowTint !== undefined)
                vehicle.setWindowTint(originalVehicleState.windowTint);
        } catch (e) { }
        
        // Restaurar color de ruedas
        if (originalVehicleState.wheelColor !== null && originalVehicleState.wheelColor !== undefined) {
            try {
                vehicle.wheelColor = originalVehicleState.wheelColor;
            } catch (e) {
                console.log('Error al restaurar color de ruedas:', e.message);
            }
        }

        // Restaurar color de humo de neumáticos
        if (originalVehicleState.tireSmokeColor && Array.isArray(originalVehicleState.tireSmokeColor)) {
            try {
                const [r, g, b] = originalVehicleState.tireSmokeColor;
                // SET_VEHICLE_TYRE_SMOKE_COLOR
                mp.game.invoke('0xB5BA80F839791C0F', vehicle.handle, r, g, b);
            } catch (e) {
                console.log('Error al restaurar color de humo:', e.message);
            }
        }
        
        // Restaurar mods
        for (const [modType, modValue] of Object.entries(originalVehicleState.mods)) {
            try {
                vehicle.setMod(parseInt(modType), parseInt(modValue));
            } catch (e) {
                console.log(`Error al restaurar mod ${modType}:`, e.message);
            }
        }
        
        // Restaurar neones
        if (Array.isArray(originalVehicleState.neonEnabled)) {
            for (let i = 0; i < 4; i++) {
                try {
                    mp.game.invoke('0x2AA720E4287BF269', vehicle.handle, i, originalVehicleState.neonEnabled[i]);
                } catch (e) {
                    console.log(`Error al restaurar neón posición ${i}:`, e.message);
                }
            }
        }
        
        if (originalVehicleState.neonColor) {
            try {
                const [r, g, b] = originalVehicleState.neonColor;
                mp.game.invoke('0x8E0A582209A62695', vehicle.handle, r, g, b);
            } catch (e) {
                console.log('Error al restaurar color de neón:', e.message);
            }
        }
        
        // Restaurar xenón
        if (originalVehicleState.hasXenon !== undefined) {
            try {
                vehicle.toggleMod(22, originalVehicleState.hasXenon);
            } catch (e) {
                console.log('Error al restaurar xenón:', e.message);
            }
        }
        
        if (originalVehicleState.xenonColor !== undefined) {
            try {
                vehicle.headlightColor = originalVehicleState.xenonColor;
                mp.game.invoke('0xE41033B25D003A07', vehicle.handle, originalVehicleState.xenonColor);
            } catch (e) {
                console.log('Error al restaurar color de xenón:', e.message);
            }
        }
        
        // Restaurar livery
        if (originalVehicleState.livery !== undefined && originalVehicleState.livery >= 0) {
            try {
                mp.game.invoke('0x6AF0636DDEDCB6DD', vehicle.handle, 48, originalVehicleState.livery, false);
            } catch (e) {
                console.log('Error al restaurar livery:', e.message);
            }
        }
        
    } catch (error) {
        console.log(`Error al restaurar estado original: ${error.message}`);
    }
}

mp.events.add('vehicleTuning:getDetailedData', (vehicleDataJson) => {
    try {
        const vehicleData = JSON.parse(vehicleDataJson);
        const vehicle = mp.vehicles.at(vehicleData.vehId);

        if (!vehicle) return;

        const realModCounts = {};
        const safeMods = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 23, 24];

        safeMods.forEach(modType => {
            try {
                const numMods = vehicle.getNumMods(modType);
                realModCounts[modType] = (numMods > 0 && numMods < 100) ? numMods : 0;
            } catch (e) {
                realModCounts[modType] = 0;
            }
        });

        try {
            const turboMod = vehicle.getMod(18);
            realModCounts[18] = (turboMod !== undefined && turboMod !== -1) ? 1 : 0;
        } catch (e) {
            realModCounts[18] = 0;
        }

        const neon = { enabled: [false, false, false, false], color: [0, 0, 0] };

        try {
            if (vehicle.neonEnabled) {
                neon.enabled = Array.isArray(vehicle.neonEnabled)
                    ? vehicle.neonEnabled
                    : [vehicle.neonEnabled, vehicle.neonEnabled, vehicle.neonEnabled, vehicle.neonEnabled];
            }
        } catch (e) { }

        try {
            if (vehicle.neonColor) {
                neon.color = Array.isArray(vehicle.neonColor)
                    ? vehicle.neonColor
                    : [vehicle.neonColor.r || 0, vehicle.neonColor.g || 0, vehicle.neonColor.b || 0];
            }
        } catch (e) { }

        const headlights = { xenon: false, color: 0 };

        try {
            const xenonMod = vehicle.getMod(22);
            headlights.xenon = (xenonMod > 0 && xenonMod !== 255);
            if (headlights.xenon && vehicle.headlightColor !== undefined) {
                headlights.color = vehicle.headlightColor;
            }
        } catch (e) { }

        let wheelType = 0, windowTint = 0, livery = -1, liveryCount = 0;

        try { wheelType  = vehicle.getWheelType() || 0; }  catch (e) { }
        try { windowTint = vehicle.getWindowTint() || 0; } catch (e) { }
        try { livery = (vehicle.livery !== undefined && vehicle.livery !== 255) ? vehicle.livery : -1; } catch (e) { }

        const completeData = {
            ...vehicleData,
            neon,
                    headlights,
            wheelType,
            windowTint,
            livery,
            plateType: 0,
            tireSmokeColor: [0, 0, 0],
            modsCount: realModCounts,
            liveryCount: 0  // se pisa en showMenu con el valor real
        };
        
        mp.events.callRemote('vehicleTuning:showMenuWithData', JSON.stringify(completeData));

    } catch (error) {
        console.error('[VehicleTuning]', error.message, error.stack);
    }
});

// Aplicar livery desde el servidor
mp.events.add('vehicleTuning:applyLivery', (vehicleId, liveryValue) => {
    try {
        
        let vehicle = null;
        
        if (mp.players.local.vehicle && mp.players.local.vehicle.remoteId === vehicleId) {
            vehicle = mp.players.local.vehicle;
        } else {
            mp.vehicles.forEach((v) => {
                if (v.remoteId === vehicleId) {
                    vehicle = v;
                    return false;
                }
            });
        }
        
        if (!vehicle) {
            return;
        }
        
        const livery = parseInt(liveryValue);
    
        mp.game.invoke('0x6AF0636DDEDCB6DD', vehicle.handle, 48, livery, false);
        
        setTimeout(() => {
            try {
                const currentLivery = mp.game.invoke('0x772960298DA26FDB', vehicle.handle, 48);
                
                if (currentLivery !== livery) {
                    // Intentar aplicar de nuevo
                    mp.game.invoke('0x6AF0636DDEDCB6DD', vehicle.handle, 48, livery, false);
                }
            } catch (e) {
                console.log('Error al verificar livery');
            }
        }, 300);
        
    } catch (error) {
        console.error(`Error en applyLivery: ${error.message}`);
    }
});

setInterval(() => {
    const now = Date.now();
    for (const [plate, data] of vehicleDataCache.entries()) {
        if (now - data.timestamp > CACHE_DURATION) {
            vehicleDataCache.delete(plate);
        }
    }
}, 120000);

exports = {
    closeMenu: closeMenu
};