
const { db } = require('../template/database');

let loadedVehicles = new Map();
const vehicleModsCache = new Map();
const CACHE_DURATION = 300000; 

function broadcastToNearbyPlayers(position, range, eventName, args) {
    const nearbyPlayers = [];
    mp.players.forEachInRange(position, range, (player) => {
        nearbyPlayers.push(player);
    });
    
    if (nearbyPlayers.length > 0) {
        nearbyPlayers.forEach(p => p.call(eventName, args));
    }
}

function initialize(mpInstance) {
    mp = mpInstance;

    checkCompatibility();
    
    mp.events.addCommand('tuning', (player) => {
        if (!player.vehicle) {
            player.notify('Debes estar en un vehículo para usar este comando.');
            return;
        }
        
        openTuningMenu(player);
    });
    
    mp.events.add('vehicleTuning:applyMod', applyVehicleMod);
    mp.events.add('vehicleTuning:saveMods', saveVehicleMods);
    mp.events.add('vehicleTuning:getModsData', getVehicleModsData);
    
    mp.events.add('vehicleTuning:setWheelType', (player, wheelTypeValue) => {
        if (!player || !player.vehicle) {
            console.error('Player o vehículo no válido en setWheelType');
            return;
        }
        
        const vehicle = player.vehicle;
        const wheelType = parseInt(wheelTypeValue);
        
        if (isNaN(wheelType) || wheelType < 0 || wheelType > 8) {
            console.error('Tipo de rueda inválido:', wheelTypeValue);
            return;
        }
        
        try {
            
            vehicle.wheelType = wheelType;
            vehicle.setMod(23, -1); 
            
            setTimeout(() => {
                const WHEEL_STYLE_COUNTS = {
                    0: 25, 1: 25, 2: 18, 3: 15, 4: 19, 
                    5: 10, 6: 20, 7: 13, 8: 20
                };
                
                const styleCount = WHEEL_STYLE_COUNTS[wheelType] || 20;
                
                player.call('vehicleTuning:wheelStyleCountReceived', [wheelType, styleCount]);
                
            }, 500);
            
        } catch (error) {
            console.error('Error al cambiar tipo de ruedas:', error);
        }
    });

    mp.events.add('vehicleTuning:payForMods', async (player, cost) => {
        console.log(`Solicitud de pago recibida: $${cost} de ${player.name}`);
        
        const totalCost = parseFloat(cost);
        if (isNaN(totalCost) || totalCost <= 0) {
            console.error('Costo inválido:', cost);
            player.notify('~r~Error: Costo de modificación inválido.');
            return;
        }
        
        const paymentSuccess = await handlePayment(player, totalCost);
        
        if (paymentSuccess) {
            player.call('vehicleTuning:paymentSuccess', [totalCost]);
            console.log(`Pago completado exitosamente para ${player.name}`);
        } else {
            player.call('vehicleTuning:paymentFailed', []);
            console.log(`Pago fallido para ${player.name}`);
        }
    });

    mp.events.add('vehicleLoaded', handleVehicleLoaded);

    const pendingLoads = new Map();

    mp.events.add('entityStreamIn', (entity) => {
        if (entity.type !== 'vehicle' || !entity.numberPlate) return;
        
        if (pendingLoads.has(entity.numberPlate)) return;
        
        pendingLoads.set(entity.numberPlate, true);
        
        setTimeout(() => {
            if (mp.vehicles.exists(entity)) {
                loadVehicleMods(entity);
            }
            pendingLoads.delete(entity.numberPlate);
        }, 500);
    });
    
    setInterval(() => {
        const now = Date.now();
        for (const [plate, data] of vehicleModsCache.entries()) {
            if (now - data.timestamp > CACHE_DURATION) {
                vehicleModsCache.delete(plate);
            }
        }
    }, 600000); 
    
    console.log("Sistema inicializado correctamente.");
}

mp.events.add('vehicleTuning:getWheelStyleCount', (player, wheelType) => {
    if (!player || !player.vehicle) {
        console.log('Error: Player o vehicle no válido');
        return;
    }
    
    const wheelTypeInt = parseInt(wheelType);
    
    const WHEEL_STYLE_COUNTS = {
        0: 25,  // Sport
        1: 25,  // Muscle  
        2: 18,  // Lowrider
        3: 15,  // SUV
        4: 19,  // Offroad
        5: 10,  // Tuner
        6: 20,  // High End
        7: 13   // Motocicleta
    };
    
    let styleCount = WHEEL_STYLE_COUNTS[wheelTypeInt] || 20;
    
    try {
        const vehicle = player.vehicle;
        const realCount = vehicle.getNumMods(23);
        if (realCount > 0) {
            styleCount = realCount;
            console.log(`Usando conteo real: ${styleCount}`);
        } else {
            console.log(`Usando conteo predefinido: ${styleCount}`);
        }
    } catch (e) {
        console.log(`Error obteniendo conteo real, usando predefinido: ${styleCount}`);
    }
    
    try {
        player.call('vehicleTuning:wheelStyleCountReceived', [wheelTypeInt, styleCount]);
    } catch (error) {
        console.error(`Error enviando respuesta:`, error);
    }
});

mp.events.add('vehicleTuning:previewMod', (player, modType, modValue) => {
    if (!player || !player.vehicle) {
        console.log('Error: Player o vehicle no válido en preview');
        return;
    }
    
    const vehicle = player.vehicle;
    const type = parseInt(modType);
    
    try {
        console.log(`Aplicando preview: tipo ${type}, valor ${modValue}`);
        
        switch(type) {
            case 100: // Color primario 
                vehicle.setColorRGB(parseInt(modValue), vehicle.getColorRGB(2)[0], vehicle.getColorRGB(2)[1], vehicle.getColorRGB(2)[2]);
                break;
                
            case 101: // Color secundario 
                vehicle.setColorRGB(vehicle.getColorRGB(1)[0], vehicle.getColorRGB(1)[1], vehicle.getColorRGB(1)[2], parseInt(modValue));
                break;
                
           case 102:
                try {
                    const primaryRGB = modValue.toString().split(',').map(v => parseInt(v));
                    if (primaryRGB.length === 3 && primaryRGB.every(v => v >= 0 && v <= 255)) {
                        let secR = 0, secG = 0, secB = 0;
                        try {
                            const secColors = vehicle.getColorRGB(2);
                            if (secColors && secColors.length >= 3) {
                                secR = secColors[0]; secG = secColors[1]; secB = secColors[2];
                            }
                        } catch (e) {}
                        vehicle.setColorRGB(primaryRGB[0], primaryRGB[1], primaryRGB[2], secR, secG, secB);
                        player.lastCustomPrimaryColor = `${r},${g},${b}`;
                    }
                } catch (e) {
                    console.error('Error en preview RGB primario:', e);
                }
                break;

            case 103:
                try {
                    const secondaryRGB = modValue.toString().split(',').map(v => parseInt(v));
                    if (secondaryRGB.length === 3 && secondaryRGB.every(v => v >= 0 && v <= 255)) {
                        let primR = 0, primG = 0, primB = 0;
                        try {
                            const primColors = vehicle.getColorRGB(1);
                            if (primColors && primColors.length >= 3) {
                                primR = primColors[0]; primG = primColors[1]; primB = primColors[2];
                            }
                        } catch (e) {}
                        vehicle.setColorRGB(primR, primG, primB, secondaryRGB[0], secondaryRGB[1], secondaryRGB[2]);
                        player.lastCustomPrimaryColor = `${r},${g},${b}`;
                    }
                } catch (e) {
                    console.error('Error en preview RGB secundario:', e);
                }
                break;
                
            case 104: // Color perlado
                vehicle.pearlescentColor = parseInt(modValue);
                break;
                
            case 105: // Color de ruedas
                vehicle.wheelColor = parseInt(modValue);
                break;
                
            case 111: // Color de neones RGB
                const neonRGB = modValue.toString().split(',').map(v => parseInt(v));
                if (neonRGB.length === 3) {
                    vehicle.setNeonColor(neonRGB[0], neonRGB[1], neonRGB[2]);
                }
                break;
                
            case 130: // Humo de neumáticos RGB
                const smokeRGB = modValue.toString().split(',').map(v => parseInt(v));
                if (smokeRGB.length === 3) {
                    vehicle.setTyreSmokeColor(smokeRGB[0], smokeRGB[1], smokeRGB[2]);
                }
                break;

            case 160: // Livery
                const liveryValue = parseInt(modValue);
                if (liveryValue === -1) {
                    vehicle.setMod(48, -1);
                } else {
                    vehicle.setMod(48, liveryValue);
                }
                break;
                
            default: 
                vehicle.setMod(type, parseInt(modValue));
                break;
        }
        
        player.call('vehicleTuning:previewApplied', [type, modValue]);
        
    } catch (error) {
        console.error('Error al aplicar preview:', error);
        player.notify('~r~Error al aplicar la modificación.');
    }
});

function handleVehicleLoaded(vehicle) {
    if (!mp.vehicles.exists(vehicle)) return;
    
    // Cargar las modificaciones del vehículo desde la base de datos
    loadVehicleMods(vehicle);
}

// Abrir el menú de tuning
function openTuningMenu(player) {
    if (!player.vehicle) return;
    
    const vehicle = player.vehicle;
    
    if (vehicle.ownerCharId !== player.data.charId) {
        player.notify('No tienes permiso para modificar este vehículo.');
        console.log(`Acceso denegado: Vehicle Owner ID: ${vehicle.ownerCharId}, Player Char ID: ${player.data.charId}`);
        return;
    }
    
    console.log(`Acceso permitido para ${player.name} al vehículo ${vehicle.numberPlate}`);
    
    getVehicleModsData(player);
}

// Obtener los datos de mods disponibles para un vehículo
async function getVehicleModsData(player) {
    if (!player.vehicle) return;
    
    const vehicle = player.vehicle;
    
    try {
        // Obtener solo los datos que están disponibles en el servidor
        const currentMods = {};
        for (let modType = 0; modType < 50; modType++) {
            try {
                const modValue = vehicle.getMod(modType);
                if (modValue !== -1 && modValue !== undefined) {
                    currentMods[modType] = modValue;
                }
            } catch (e) {
                continue;
            }
        }
        
        // Obtener colores y extras
        const colors = {};
        try {
            colors.primary = vehicle.getColor(0);
            colors.secondary = vehicle.getColor(1);
            colors.pearlescent = 0;
            colors.wheelColor = 0;
            
            try {
                colors.pearlescent = vehicle.getPearlescentColor();
            } catch (e) {
                colors.pearlescent = 0;
            }
            
            try {
                colors.wheelColor = vehicle.getWheelColor();
            } catch (e) {
                colors.wheelColor = 0;
            }
        } catch (e) {
            console.error('Error al obtener colores:', e);
            colors.primary = 0;
            colors.secondary = 0;
            colors.pearlescent = 0;
            colors.wheelColor = 0;
        }
        
        colors.dashboardColor = 0;
        colors.interiorColor = 0;
        colors.customPrimary = [0, 0, 0];
        colors.customSecondary = [0, 0, 0];
        
        // Obtener extras
        const extras = {};
        for (let i = 0; i <= 14; i++) {
            try {
                const isOn = vehicle.isExtraOn(i);
                extras[i] = isOn;
            } catch (e) {
                continue;
            }
        }
        
        // Datos básicos del vehículo
        let liveryCount = 0;
        try {
            liveryCount = 0; // Se sobreescribirá en el cliente
        } catch (e) {
            liveryCount = 0;
        }

        const vehicleData = {
            vehId: vehicle.id,
            numberPlate: vehicle.numberPlate,
            model: vehicle.model,
            mods: currentMods,
            colors,
            extras,
            liveryCount
        };
        
        // Enviar al cliente para que obtenga los datos detallados
        player.call('vehicleTuning:getDetailedData', [JSON.stringify(vehicleData)]);
        
    } catch (error) {
        console.error('Error al obtener datos de mods:', error);
        player.notify('Error al obtener datos de tuning.');
    }
}

// Recibir datos del cliente y mostrar el menú
mp.events.add('vehicleTuning:showMenuWithData', (player, completeDataJson) => {
    try {
        const completeData = JSON.parse(completeDataJson);
        
        player.call('vehicleTuning:showMenu', [completeDataJson]);
        
    } catch (error) {
        console.error('Error al procesar datos del cliente:', error);
        player.notify('Error al procesar datos de tuning.');
    }
});

function applyVehicleMod(player, modTypeStr, modValueStr, isToggle = false) {
    if (!player || !player.vehicle) {
        player.notify('Debes estar en un vehículo para aplicar modificaciones.');
        return;
    }
    
    const vehicle = player.vehicle;
    const modType = parseInt(modTypeStr);
    let modValue;
    
    if ([102, 103, 111, 130].includes(modType) && modValueStr.includes(',')) {
        modValue = modValueStr;
    } else {
        modValue = parseInt(modValueStr);
    }
    
    if (isNaN(modType)) {
        console.error('Tipo de mod inválido:', modTypeStr);
        player.call('vehicleTuning:error', ['Tipo de modificación inválido']);
        return;
    }
    
    try {
        if (isNaN(modType)) {
            console.error('Tipo de mod inválido:', modTypeStr);
            return;
        }
        
        let modCost = 500; 
        
        switch (modType) {
            case 140: // Tintado de ventanas
                try {
                    vehicle.windowTint = modValue;
                    modCost = 3000; 
                } catch (e) {
                    console.error('Error al aplicar tintado de ventanas:', e);
                }
                break;
                
            // LIVERIES
            case 160:
                try {
                    const liveryValue = parseInt(modValue);
                    vehicle.setMod(48, liveryValue === -1 ? -1 : liveryValue);
                    vehicle.setVariable('savedLivery', liveryValue); 
                    player.lastAppliedLivery = liveryValue;          
                    broadcastToNearbyPlayers(vehicle.position, 100, 'vehicleTuning:applyLivery', [vehicle.id, liveryValue]);
                    modCost = liveryValue >= 0 ? 2500 : 0;
                } catch (e) {
                    console.error('Error al aplicar livery:', e);
                }
                break;
                
            case 170: // Tipo de placa
                try {
                    vehicle.numberPlateType = modValue;
                    modCost = 700;
                } catch (e) {
                    console.error('Error al cambiar tipo de placa:', e);
                }
                break;
                
            // FAROS XENÓN
            case 120: 
            try {
                if (modValue === 1) {
                    // Enable xenon headlights
                    vehicle.setMod(22, 1);
                    
                    const savedXenonColor = player.lastAppliedXenonColor || 0;
                    
                    // Intentar aplicar el color guardado
                    setTimeout(() => {
                        try {
                            if (typeof vehicle.headlightColor !== 'undefined') {
                                vehicle.headlightColor = savedXenonColor;
                            } else if (typeof vehicle.setXenonLightsColor === 'function') {
                                vehicle.setXenonLightsColor(savedXenonColor);
                            }
                            console.log(`Color de xenón restaurado: ${savedXenonColor}`);
                        } catch (e3) {
                            console.error(' Error al restaurar color xenón:', e3);
                        }
                    }, 100);
                    
                    console.log(`Faros xenón activados`);
                } else {
                    // Disable xenon headlights
                    vehicle.setMod(22, -1);
                    console.log(`Faros xenón desactivados`);
                }
                modCost = modValue === 1 ? 1000 : 0;
            } catch (e) {
                console.error('Error al cambiar faros xenón:', e);
            }
            break;
                
            // COLOR DE XENÓN
            case 121: // Color de faros xenón
            try {
                // Verificar que tiene xenón instalado primero
                if (vehicle.getMod(22) !== 1) {
                    vehicle.setMod(22, 1);
                }
                
                const colorValue = parseInt(modValue);
                
                if (typeof vehicle.setXenonLightsColor === 'function') {
                    vehicle.setXenonLightsColor(colorValue);
                } else if (typeof vehicle.headlightColor !== 'undefined') {
                    vehicle.headlightColor = colorValue;
                }
                
                if (typeof vehicle.setVariable === 'function') {
                    vehicle.setVariable('xenonColor', colorValue);
                }
                
                player.lastAppliedXenonColor = colorValue;
                
                modCost = 2500;
            } catch (e) {
                console.error('Error al cambiar color de faros xenón:', e);
            }
            break;
            
            case 110: // Instalación de neones
            try {
                const position = parseInt(modValue);
                const enableNeon = isToggle === true || isToggle === "true";
                
                let neonStates = [false, false, false, false];
                if (position === 4) {
                    neonStates = [enableNeon, enableNeon, enableNeon, enableNeon];
                } else if (position >= 0 && position <= 3) {
                    neonStates[position] = enableNeon;
                }

                player.call('vehicleTuning:updateNeonState', [vehicle.id, neonStates]);

                vehicle.setVariable('neonEnabled', neonStates);

                console.log(`Neones actualizados para vehículo ${vehicle.id}`);
                modCost = enableNeon ? 7000 : 0;
            } catch (e) {
                console.error('Error neones:', e);
            }
            break;
                
            // COLOR DE NEONES
            case 111: 
            try {
                if (typeof modValue === 'string' && modValue.includes(',')) {
                    const [r, g, b] = modValue.split(',').map(v => parseInt(v));
                    if (r >= 0 && r <= 255 && g >= 0 && g <= 255 && b >= 0 && b <= 255) {
                        if (typeof vehicle.neonColor !== 'undefined') {
                            vehicle.neonColor = [r, g, b];
                        }
                        
                        vehicle.setVariable('neonColor', `${r},${g},${b}`);
                        player.call('vehicleTuning:applyNeonColor', [vehicle.id, r, g, b]);
                        
                        console.log(`Color de neones aplicado: ${r},${g},${b}`);
                        modCost = 1200;
                    }
                }
            } catch (e) {
                console.error('Error al cambiar color de neones:', e);
            }
            break;
                
            case 130: // Color del humo de neumáticos
            try {
                if (typeof modValue === 'string' && modValue.includes(',')) {
                    const [r, g, b] = modValue.split(',').map(v => parseInt(v));
                    if (r >= 0 && r <= 255 && g >= 0 && g <= 255 && b >= 0 && b <= 255) {
                        vehicle.setTyreSmokeColor(r, g, b); 
                        modCost = 900;
                    }
                }
            } catch (e) {
                console.error('Error al cambiar color de humo:', e);
            }
            break;
            
            // Colores estándar (por ID)
            case 100: 
                try {
                    // Mantener el color secundario actual
                    const secondaryColor = vehicle.getColor(1);
                    
                    vehicle.setColor(modValue, secondaryColor);
                    modCost = 1800;
                } catch (e) {
                    console.error('Error al cambiar color primario:', e);
                }
                break;
                
            case 101: // Color secundario
                try {
                    // Mantener el color primario actual
                    const primaryColor = vehicle.getColor(0);
                    
                    vehicle.setColor(primaryColor, modValue);
                    modCost = 1500;
                } catch (e) {
                    console.error('Error al cambiar color secundario:', e);
                }
                break;
            
            case 104: // Color perlado/pearlescent
                try {
                    vehicle.pearlescentColor = modValue;
                    modCost = 1000;
                } catch (e) {
                    console.error('Error al cambiar color perlado:', e);
                }
                break;
                
            case 105: // Color de ruedas
                try {
                    vehicle.wheelColor = modValue;
                    modCost = 800;
                } catch (e) {
                    console.error('Error al cambiar color de ruedas:', e);
                }
                break;
                
            // Colores RGB personalizados
            case 102:
                try {
                    if (typeof modValue === 'string' && modValue.includes(',')) {
                        const [r, g, b] = modValue.split(',').map(v => parseInt(v));
                        if (r >= 0 && r <= 255 && g >= 0 && g <= 255 && b >= 0 && b <= 255) {
                            let secR = 0, secG = 0, secB = 0;
                            try {
                                const secColors = vehicle.getColorRGB(2);
                                if (secColors && secColors.length >= 3) {
                                    secR = secColors[0]; secG = secColors[1]; secB = secColors[2];
                                }
                            } catch (e) {}
                            vehicle.setColorRGB(r, g, b, secR, secG, secB);
                            player.lastCustomPrimaryColor = `${r},${g},${b}`;
                            console.log(`Color RGB primario aplicado: ${r},${g},${b}`);
                            modCost = 2500;
                        }
                    }
                } catch (e) {
                    console.error('Error al cambiar color RGB primario:', e);
                }
                break;

            case 103:
                try {
                    if (typeof modValue === 'string' && modValue.includes(',')) {
                        const [r, g, b] = modValue.split(',').map(v => parseInt(v));
                        if (r >= 0 && r <= 255 && g >= 0 && g <= 255 && b >= 0 && b <= 255) {
                            let primR = 0, primG = 0, primB = 0;
                            try {
                                const primColors = vehicle.getColorRGB(1);
                                if (primColors && primColors.length >= 3) {
                                    primR = primColors[0]; primG = primColors[1]; primB = primColors[2];
                                }
                            } catch (e) {}
                            vehicle.setColorRGB(primR, primG, primB, r, g, b);
                            player.lastCustomPrimaryColor = `${r},${g},${b}`;
                            console.log(`Color RGB secundario aplicado: ${r},${g},${b}`);
                            modCost = 2200;
                        }
                    }
                } catch (e) {
                    console.error('Error al cambiar color RGB secundario:', e);
                }
                break;
                
            // Tipo de ruedas
            case 150: 
                try {
                    vehicle.wheelType = modValue;
                    modCost = 9000;
                } catch (e) {
                    console.error('Error al cambiar tipo de ruedas:', e);
                }
                break;
                
            // Modificaciones de rendimiento
            case 11: // Motor
                modCost = [3000, 10000, 15000, 28000][modValue] || 0;
                try {
                    vehicle.setMod(modType, modValue);
                    console.log(`Motor nivel ${modValue} aplicado`);
                } catch (e) {
                    console.error('Error al mejorar motor:', e);
                }
                break;
                
            case 12: // Frenos
                modCost = [2500, 7000, 15000, 20000][modValue] || 0;
                try {
                    vehicle.setMod(modType, modValue);
                    console.log(`Frenos nivel ${modValue} aplicado`);
                } catch (e) {
                    console.error('Error al mejorar frenos:', e);
                }
                break;
                
            case 13: // Transmisión
                modCost = [8000, 12000, 25000, 35000][modValue] || 0;
                try {
                    vehicle.setMod(modType, modValue);
                    console.log(`Transmisión nivel ${modValue} aplicado`);
                } catch (e) {
                    console.error('Error al mejorar transmisión:', e);
                }
                break;
                
            case 15: // Suspensión
                modCost = [5000, 7000, 12000, 20000][modValue] || 0;
                try {
                    vehicle.setMod(modType, modValue);
                    console.log(`Suspensión nivel ${modValue} aplicado`);
                } catch (e) {
                    console.error('Error al mejorar suspensión:', e);
                }
                break;
                
            case 16: // Blindaje
                modCost = [10000, 18000, 24000, 32000, 50000][modValue] || 0;
                try {
                    vehicle.setMod(modType, modValue);
                    console.log(`Blindaje nivel ${modValue} aplicado`);
                } catch (e) {
                    console.error('Error al mejorar blindaje:', e);
                }
                break;
                
            case 18: // Turbo
                modCost = modValue === 1 ? 25000 : 0;
                try {
                    vehicle.setMod(modType, modValue);
                    console.log(`Turbo ${modValue === 1 ? 'instalado' : 'removido'}`);
                } catch (e) {
                    console.error('Error al cambiar turbo:', e);
                }
                break;
                
            default:
                if (modType >= 0 && modType < 50) {
                    try {
                        vehicle.setMod(modType, modValue);
                        console.log(`Mod estándar aplicado: ${modType} = ${modValue}`);
                        // Costos para mods estándar de exterior
                        if (modValue >= 0) {
                            modCost = 1200 + (modValue * 300); // Incrementa el costo según el nivel
                        } else {
                            modCost = 0;
                        }
                    } catch (e) {
                        console.error(`Error al aplicar mod tipo ${modType}:`, e);
                    }
                }
                break;
        }
        
        player.call('vehicleTuning:modApplied', [modType, modValue, modCost]);
        
    } catch (error) {
        console.error('Error al aplicar mod:', error);
        player.notify('Error al aplicar modificación.');
    }
}

function getModPropertyName(modType) {
    switch(modType) {
        case 11: return 'engineMod';
        case 12: return 'brakesMod';
        case 13: return 'transmissionMod';
        case 15: return 'suspensionMod';
        case 16: return 'armorMod';
        case 18: return 'turboMod';
        default: return null;
    }
}

function checkCompatibility() {
    const testVehicle = mp.vehicles.exists(mp.vehicles.at(0)) ? mp.vehicles.at(0) : null;
    
    if (!testVehicle) {
        console.log("No hay vehículos disponibles para comprobar compatibilidad");
        return;
    }
    
    // Lista de métodos para verificar
    const methods = [
        'setMod', 'getMod', 'setColor', 'getColor', 'setWheelType',
        'getWheelType', 'setLivery', 'getLivery'
    ];
    
    methods.forEach(method => {
        if (typeof testVehicle[method] === 'function') {
            console.log(`${method} está disponible como método`);
        } else if (typeof testVehicle[method] !== 'undefined') {
            console.log(`${method} está disponible como propiedad`);
        } else {
            console.log(`${method} no está disponible`);
        }
    });
}

// Guardar las modificaciones en la base de datos
async function saveVehicleMods(player) {
    if (!player.vehicle) {
        player.outputChatBox('Debes estar en un vehículo para guardar las modificaciones.');
        return;
    }
    
    const vehicle = player.vehicle;
    
    if (!vehicle.numberPlate) {
        console.error('Error: El vehículo no tiene matrícula');
        player.outputChatBox('Este vehículo no tiene matrícula asignada.');
        return;
    }

    console.log('Matrícula del vehículo:', vehicle.numberPlate);
    
    try {
        const [checkVehicle] = await db.query('SELECT id FROM vehicles WHERE numberPlate = ?', [vehicle.numberPlate]);
        if (checkVehicle.length === 0) {
            console.error(`El vehículo con matrícula ${vehicle.numberPlate} no existe en la DB`);
            player.outputChatBox('Este vehículo no está registrado en la base de datos.');
            return;
        }
        
        // Recopilar todas las modificaciones del vehículo
        const mods = {};
        
        for (let modType = 0; modType < 50; modType++) {
            try {
                const modValue = vehicle.getMod ? vehicle.getMod(modType) : vehicle[`mod${modType}`];
                
                if (modValue !== -1 && modValue !== undefined && modValue !== 255 && modValue >= 0) {
                    mods[modType] = {
                        value: modValue,
                        variation: (modType === 22) ? (modValue > 0) : false
                    };
                    console.log(`Guardando mod ${modType} con valor ${modValue}`);
                }
            } catch (e) {
                continue;
            }
        }
        
        // Colores
        try {
            let primaryColor = 0;
            let secondaryColor = 0;
            
            if (typeof vehicle.getColor === 'function') {
                primaryColor = vehicle.getColor(0);
                secondaryColor = vehicle.getColor(1);
            } else {
                primaryColor = vehicle.primaryColor || 0;
                secondaryColor = vehicle.secondaryColor || 0;
            }
            
            let pearlescentColor = 0;
            try {
                pearlescentColor = vehicle.getPearlescentColor ? vehicle.getPearlescentColor() : (vehicle.pearlescentColor || 0);
                if (pearlescentColor === 255 || pearlescentColor < 0) {
                    pearlescentColor = 0;
                }
            } catch (e) {}

            let wheelColor = 0;
            try {
                wheelColor = vehicle.wheelColor || 0;
                if (wheelColor === 255 || wheelColor < 0) {
                    wheelColor = 0;
                }
            } catch (e) {}

            mods.colors = {
                primary: primaryColor === 255 ? 0 : primaryColor,
                secondary: secondaryColor === 255 ? 0 : secondaryColor,
                pearlescent: pearlescentColor,
                wheelColor: wheelColor
            };
        } catch (e) {
            console.log('Error al guardar colores:', e);
            mods.colors = {
                primary: 0,
                secondary: 0,
                pearlescent: 0,
                wheelColor: 0
            };
        }

        let primaryCustom = null;
        let secondaryCustom = null;
        try {
            if (player.lastCustomPrimaryColor && player.lastCustomPrimaryColor.includes(',')) {
                const [r, g, b] = player.lastCustomPrimaryColor.split(',').map(v => parseInt(v));
                primaryCustom = { r, g, b };
            }

            if (player.lastCustomSecondaryColor && player.lastCustomSecondaryColor.includes(',')) {
                const [r, g, b] = player.lastCustomSecondaryColor.split(',').map(v => parseInt(v));
                secondaryCustom = { r, g, b };
            }

            if (!primaryCustom) {
                primaryCustom = {
                    r: vehicle.customPrimaryColor?.r || 0,
                    g: vehicle.customPrimaryColor?.g || 0,
                    b: vehicle.customPrimaryColor?.b || 0
                };
            }
            if (!secondaryCustom) {
                secondaryCustom = {
                    r: vehicle.customSecondaryColor?.r || 0,
                    g: vehicle.customSecondaryColor?.g || 0,
                    b: vehicle.customSecondaryColor?.b || 0
                };
            }
        } catch (e) {
            console.log('Error al obtener colores personalizados:', e);
        }
                
        // Neones
        mods.neon = {
            enabled: [false, false, false, false], // Valores predeterminados
            color: [0, 0, 0]
        };
        
        try {
            if (vehicle.neonEnabled !== undefined) {
                if (Array.isArray(vehicle.neonEnabled)) {
                    mods.neon.enabled = vehicle.neonEnabled;
                } 
                else if (typeof vehicle.neonEnabled === 'boolean') {
                    mods.neon.enabled = [
                        vehicle.neonEnabled,
                        vehicle.neonEnabled,
                        vehicle.neonEnabled,
                        vehicle.neonEnabled
                    ];
                }
            }
            
            if (vehicle.neonColor) {
                if (Array.isArray(vehicle.neonColor)) {
                    mods.neon.color = vehicle.neonColor;
                } else if (vehicle.neonColor.r !== undefined) {
                    mods.neon.color = [
                        vehicle.neonColor.r || 0,
                        vehicle.neonColor.g || 0,
                        vehicle.neonColor.b || 0
                    ];
                }
            }
        } catch (e) {
            console.log('Error al guardar configuración de neón:', e);
        }
        
        // Faros
        mods.headlights = {
            xenon: false,
            color: 0
        };
        
        try {
            const xenonMod = vehicle.getMod(22);
            mods.headlights.xenon = (xenonMod > 0 && xenonMod !== 255);
            
            if (mods.headlights.xenon) {
                let xenonColor = 0;
                
                if (typeof vehicle.getVariable === 'function') {
                    const savedColor = vehicle.getVariable('xenonColor');
                    if (savedColor !== null && savedColor !== undefined) {
                        xenonColor = savedColor;
                    }
                }
                
                if (xenonColor === 0 && typeof vehicle.getXenonLightsColor === 'function') {
                    xenonColor = vehicle.getXenonLightsColor();
                } else if (xenonColor === 0 && typeof vehicle.headlightColor !== 'undefined') {
                    xenonColor = vehicle.headlightColor;
                } 
                
                if (xenonColor === 0 && player.lastAppliedXenonColor !== undefined) {
                    xenonColor = player.lastAppliedXenonColor;
                }
                
                mods.headlights.color = xenonColor;
                console.log(`Color de xenón guardado: ${xenonColor}`);
            }
        } catch (e) {
            console.log('Error al guardar color de faros:', e);
        }
        
        mods.extras = {};
        for (let i = 0; i <= 14; i++) {
            try {
                const isOn = vehicle.isExtraOn(i);
                mods.extras[i] = isOn;
            } catch (e) {
                continue;
            }
        }

        try {
            let wheelType = 0;
            
            // Intentar obtener el wheelType actual
            if (typeof vehicle.getWheelType === 'function') {
                wheelType = vehicle.getWheelType();
            } else if (vehicle.wheelType !== undefined) {
                wheelType = vehicle.wheelType;
            }
            
            if (player.lastAppliedWheelType !== undefined) {
                wheelType = player.lastAppliedWheelType;
            }
            
            if (wheelType === 255 || wheelType < 0) {
                wheelType = 0;
            }
            
            mods.wheelType = wheelType;
            console.log(`Guardando tipo de rueda: ${wheelType}`);
        } catch (e) {
            console.log('Error al guardar tipo de rueda:', e);
            mods.wheelType = 0;
        }
        
        try {
            let windowTint = 0;
            
            if (typeof vehicle.getWindowTint === 'function') {
                windowTint = vehicle.getWindowTint();
            } else if (vehicle.windowTint !== undefined) {
                windowTint = vehicle.windowTint;
            } else if (player.lastAppliedWindowTint !== undefined) {
                windowTint = player.lastAppliedWindowTint;
            }
            
            // Filtrar valores inválidos
            if (windowTint === 255) {
                windowTint = 0;
            }
            
            console.log(`Guardando tintado de ventanas: ${windowTint}`);
            mods.windowTint = windowTint;
        } catch (e) {
            console.log('Error al guardar tintado de ventanas:', e);
            mods.windowTint = 0;
        }
        
        try {
            let livery = -1;

            try {
                const savedVar = vehicle.getVariable('savedLivery');
                if (savedVar !== null && savedVar !== undefined && savedVar >= -1) {
                    livery = savedVar;
                }
            } catch (e) {}

            if (livery === -1 && player.lastAppliedLivery !== undefined && player.lastAppliedLivery >= 0) {
                livery = player.lastAppliedLivery;
            }

            if (livery === -1) {
                try {
                    const mod48 = vehicle.getMod(48);
                    if (mod48 !== undefined && mod48 !== -1 && mod48 !== 255) {
                        livery = mod48;
                    }
                } catch (e) {}
            }

            console.log(`Guardando livery: ${livery}`);
            mods.livery = livery;
        } catch (e) {
            console.log('Error al guardar livery:', e);
            mods.livery = -1;
        }
        
        try {
            let plateType = 0;
            
            if (typeof vehicle.getNumberPlateType === 'function') {
                plateType = vehicle.getNumberPlateType();
            } else if (vehicle.numberPlateType !== undefined) {
                plateType = vehicle.numberPlateType;
            } else if (player.lastAppliedPlateType !== undefined) {
                plateType = player.lastAppliedPlateType;
            }
            
            if (plateType === 255) {
                plateType = 0;
            }
            
            console.log(`Guardando tipo de placa: ${plateType}`);
            mods.plateType = plateType;
        } catch (e) {
            console.log('Error al guardar tipo de placa:', e);
            mods.plateType = 0;
        }
        
        try {
            const smokeColor = vehicle.getTyreSmokeColor();
            mods.tireSmokeColor = smokeColor || [0, 0, 0];
        } catch (e) {
            mods.tireSmokeColor = [0, 0, 0];
        }
        
        if (primaryCustom && (primaryCustom.r > 0 || primaryCustom.g > 0 || primaryCustom.b > 0)) {
            mods.customPrimaryColor = primaryCustom; // { r, g, b }
        }
        if (secondaryCustom && (secondaryCustom.r > 0 || secondaryCustom.g > 0 || secondaryCustom.b > 0)) {
            mods.customSecondaryColor = secondaryCustom;
        }

        console.log('Guardando mods para vehículo con matrícula:', vehicle.numberPlate);
        console.log('Datos a guardar:', JSON.stringify(mods));

        const [result] = await db.query(
            'UPDATE vehicles SET mods = ? WHERE numberPlate = ?',
            [JSON.stringify(mods), vehicle.numberPlate]
        );

        // Verificar si la actualización fue exitosa
        if (result && result.affectedRows > 0) {
            vehicleModsCache.delete(vehicle.numberPlate);
            
            console.log('Guardado exitoso en la base de datos.');
            player.outputChatBox('Las modificaciones han sido guardadas correctamente.');
            
            // Después de guardar correctamente, procesar el pago
            if (player.tempTuningCost && player.tempTuningCost > 0) {
                const paid = await handlePayment(player, player.tempTuningCost);
                if (paid) {
                    player.tempTuningCost = 0;
                } else {
                    player.outputChatBox('No se pudo procesar el pago.');
                }
            }
        } else {
            console.error('No se pudo guardar en la base de datos. Resultado:', result);
            player.outputChatBox('Error al guardar las modificaciones en la base de datos.');
        }
        
    } catch (error) {
        console.log('Error al guardar mods:', error);
        player.error = error;
    }
}

async function loadVehicleMods(vehicle) {
    if (!mp.vehicles.exists(vehicle) || !vehicle.numberPlate) return;
    
    const cached = vehicleModsCache.get(vehicle.numberPlate);
    if (cached && (Date.now() - cached.timestamp < CACHE_DURATION)) {
        applyModsToVehicle(vehicle, cached.mods);
        return;
    }
    
    try {
        const [rows] = await db.query('SELECT mods FROM vehicles WHERE numberPlate = ?', [vehicle.numberPlate]);
        
        if (rows.length === 0 || !rows[0].mods || rows[0].mods === '{}') {
            return;
        }
        
        const mods = JSON.parse(rows[0].mods);
        
        vehicleModsCache.set(vehicle.numberPlate, {
            mods: mods,
            timestamp: Date.now()
        });
        
        applyModsToVehicle(vehicle, mods);
        loadedVehicles.set(vehicle.numberPlate, true);
        
    } catch (error) {
        console.error('Error al cargar mods:', error);
    }
}

function applyModsToVehicle(vehicle, mods) {
    try {
        // Modificaciones estándar (0-49)
        for (let modType = 0; modType < 50; modType++) {
            if (mods[modType]) {
                try { vehicle.setMod(modType, mods[modType].value); } catch (e) {}
            }
        }
        
        if (mods.colors) {
            try {
                if (!mods.customPrimaryColor && !mods.customSecondaryColor) {
                    vehicle.setColor(mods.colors.primary || 0, mods.colors.secondary || 0);
                }
                if (mods.colors.pearlescent !== undefined) vehicle.pearlescentColor = mods.colors.pearlescent;
                if (mods.colors.wheelColor !== undefined) vehicle.wheelColor = mods.colors.wheelColor;
            } catch (e) {}
        }
        
        // Colores RGB personalizados — tienen prioridad sobre los de paleta
        if (mods.customPrimaryColor) {
            try {
                const rgb = mods.customPrimaryColor;
                // Obtener secundario actual para no pisarlo
                let secR = 0, secG = 0, secB = 0;
                try {
                    if (mods.customSecondaryColor) {
                        secR = mods.customSecondaryColor.r || 0;
                        secG = mods.customSecondaryColor.g || 0;
                        secB = mods.customSecondaryColor.b || 0;
                    }
                } catch (e) {}
                vehicle.setColorRGB(rgb.r || 0, rgb.g || 0, rgb.b || 0, secR, secG, secB);
                vehicle.setVariable('customPrimaryColor', `${rgb.r},${rgb.g},${rgb.b}`);
                console.log(`Restaurando customPrimaryColor: ${rgb.r},${rgb.g},${rgb.b}`);
            } catch (e) {
                console.error('Error restaurando color RGB primario:', e);
            }
        }

        if (mods.customSecondaryColor && !mods.customPrimaryColor) {
            try {
                const rgb = mods.customSecondaryColor;
                let primR = 0, primG = 0, primB = 0;
                try {
                    const primColors = vehicle.getColorRGB(1);
                    if (primColors && primColors.length >= 3) {
                        primR = primColors[0]; primG = primColors[1]; primB = primColors[2];
                    }
                } catch (e) {}
                vehicle.setColorRGB(primR, primG, primB, rgb.r || 0, rgb.g || 0, rgb.b || 0);
                vehicle.setVariable('customSecondaryColor', `${rgb.r},${rgb.g},${rgb.b}`);
            } catch (e) {}
        }
        
        // Neones
        if (mods.neon) {
            try {
                if (mods.neon.enabled && Array.isArray(mods.neon.enabled)) {
                    [0, 1, 2, 3].forEach(i => {
                        try {
                            if (mods.neon.enabled[i]) vehicle.setNeonEnabled(i, true);
                        } catch (e) { /* ignorar */ }
                    });
                }
                
                if (mods.neon.color && Array.isArray(mods.neon.color)) {
                    const [r, g, b] = mods.neon.color.map(v => Math.min(255, Math.max(0, parseInt(v || 0))));
                    vehicle.setNeonColor(r, g, b);
                }
            } catch (e) { /* ignorar */ }
        }
        
        // Faros xenón
        if (mods.headlights) {
            try {
                vehicle.setMod(22, mods.headlights.xenon ? 1 : -1);
                if (mods.headlights.xenon && mods.headlights.color !== undefined) {
                    vehicle.setVariable('xenonColor', mods.headlights.color);
                    broadcastToNearbyPlayers(vehicle.position, 100, 'applyXenonColor', [vehicle.id, mods.headlights.color]);
                }
            } catch (e) { /* ignorar */ }
        }
        
        // Extras
        if (mods.extras) {
            Object.entries(mods.extras).forEach(([extraId, isEnabled]) => {
                try {
                    vehicle.setExtraOn(parseInt(extraId), Boolean(isEnabled));
                } catch (e) { /* ignorar */ }
            });
        }
        
        // Tipo de ruedas
        if (mods.wheelType !== undefined) {
            try {
                vehicle.wheelType = mods.wheelType;
            } catch (e) { /* ignorar */ }
        }
        
        // Tintado de ventanas
        if (mods.windowTint !== undefined) {
            try {
                vehicle.windowTint = mods.windowTint;
            } catch (e) { /* ignorar */ }
        }
        
        // Tipo de placa
        if (mods.plateType !== undefined) {
            try {
                vehicle.numberPlateType = mods.plateType;
            } catch (e) { /* ignorar */ }
        }
        
        // Humo de neumáticos
        if (mods.tireSmokeColor) {
            try {
                const [r, g, b] = mods.tireSmokeColor.map(v => parseInt(v || 0));
                vehicle.setTyreSmokeColor(r, g, b);
            } catch (e) { /* ignorar */ }
        }
        
        // Livery
        if (mods.livery !== undefined && mods.livery >= 0) {
            try {
                vehicle.setMod(48, mods.livery);
                vehicle.setVariable('savedLivery', mods.livery);
                
                setTimeout(() => {
                    broadcastToNearbyPlayers(vehicle.position, 150, 'vehicleTuning:applyLivery', [vehicle.id, mods.livery]);
                }, 500);
            } catch (e) { /* ignorar */ }
        }
        
    } catch (error) {
        console.error('Error al aplicar mods al vehículo:', error);
    }
}

async function handlePayment(player, totalCost) {
    if (!player || !mp.players.exists(player)) {
        console.error('Jugador no válido');
        return false;
    }

    console.log(`Procesando pago por $${totalCost} para jugador ${player.name}`);

    try {
        
        const currentCash = player.getVariable('Cash');

        if (currentCash === undefined || currentCash === null || isNaN(currentCash)) {
            console.error('No se pudo obtener el dinero del jugador');
            player.notify('~r~Error al verificar tu dinero.');
            return false;
        }

        if (currentCash < totalCost) {
            player.notify(`~r~No tienes suficiente dinero.`);
            player.notify(`~r~Necesitas: $${totalCost.toFixed(2)} | Tienes: $${currentCash.toFixed(2)}`);
            console.log(`Pago rechazado - Dinero insuficiente`);
            return false;
        }

        mp.events.call('server:updatePlayerMoney', player, -totalCost);

        player.notify(`~g~Pago exitoso: $${totalCost.toFixed(2)}`);
        console.log(`Pago exitoso de $${totalCost.toFixed(2)} para ${player.name}`);
        return true;

    } catch (error) {
        console.error('Error al procesar pago:', error);
        player.notify('~r~Error al procesar el pago.');
        return false;
    }
}

module.exports = {
    initialize,
    loadVehicleMods
};