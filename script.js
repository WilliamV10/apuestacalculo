// Calculadora de Apuestas Deportivas
// Objetivo: Distribuir apuestas entre dos cuentas para garantizar ganancias

function calculateOptimalBets() {
    // Obtener valores de las cuotas
    const oddHome = parseFloat(document.getElementById('oddHome').value);
    const oddDraw = parseFloat(document.getElementById('oddDraw').value);
    const oddAway = parseFloat(document.getElementById('oddAway').value);

    // Obtener valores de las cuentas
    const freeBet1 = parseFloat(document.getElementById('freeBet1').value);
    const cash1 = parseFloat(document.getElementById('cash1').value);
    const freeBet2 = parseFloat(document.getElementById('freeBet2').value);
    const cash2 = parseFloat(document.getElementById('cash2').value);

    // Obtener nombres de equipos
    const teamHome = document.getElementById('teamHome').value || 'Local';
    const teamAway = document.getElementById('teamAway').value || 'Visitante';

    // Validaciones
    if (oddHome < 1.01 || oddDraw < 1.01 || oddAway < 1.01) {
        alert('Las cuotas deben ser mayores a 1.01');
        return;
    }

    // Identificar la cuota más alta entre victoria local y visitante
    const highestOdd = Math.max(oddHome, oddAway);
    const lowestOdd = Math.min(oddHome, oddAway);
    const isHomeHigher = oddHome >= oddAway;

    // Estrategia óptima:
    // Cuenta 1: Apuesta gratis al empate + cash distribuido en local y visitante
    // Cuenta 2: Apuesta gratis a la cuota más alta + cash distribuido en las otras dos

    // Calcular la mejor distribución usando programación lineal simplificada
    const strategy = calculateOptimalDistribution(
        oddHome, oddDraw, oddAway,
        freeBet1, cash1, freeBet2, cash2,
        teamHome, teamAway
    );

    displayResults(strategy, teamHome, teamAway);
}

function calculateOptimalDistribution(oddHome, oddDraw, oddAway, freeBet1, cash1, freeBet2, cash2, teamHome, teamAway) {
    // Total disponible
    const totalCash = cash1 + cash2;
    const totalFreeBet = freeBet1 + freeBet2;

    // Identificar cuota más alta entre victorias
    const isHomeHigher = oddHome >= oddAway;
    const highOdd = isHomeHigher ? oddHome : oddAway;
    const lowOdd = isHomeHigher ? oddAway : oddHome;
    const highOddName = isHomeHigher ? `Victoria ${teamHome}` : `Victoria ${teamAway}`;
    const lowOddName = isHomeHigher ? `Victoria ${teamAway}` : `Victoria ${teamHome}`;

    // Estrategia: Distribuir para igualar ganancias en todos los escenarios
    // 
    // Cuenta 1: FreeBet al empate, Cash a los dos resultados de victoria
    // Cuenta 2: FreeBet a la cuota más alta, Cash al empate y a la cuota más baja

    // Para equilibrar ganancias, necesitamos resolver:
    // Ganancia si gana Local = Ganancia si empate = Ganancia si gana Visitante

    // Calculamos la distribución óptima del cash
    // Sea x1 = cash de cuenta1 a victoria local
    // Sea x2 = cash de cuenta1 a victoria visitante
    // x1 + x2 = cash1

    // Sea y1 = cash de cuenta2 al empate
    // Sea y2 = cash de cuenta2 a la cuota más baja
    // y1 + y2 = cash2

    // Configuración según la estrategia del usuario:
    // Cuenta 1: FreeBet ($30) al empate + $30 cash dividido entre Local y Visitante
    // Cuenta 2: FreeBet ($30) a la cuota más alta + $30 cash dividido entre Empate y cuota baja

    let bets = {
        account1: {
            freeBet: { result: 'draw', amount: freeBet1, odd: oddDraw },
            cash: []
        },
        account2: {
            freeBet: { result: isHomeHigher ? 'home' : 'away', amount: freeBet2, odd: highOdd },
            cash: []
        }
    };

    // Para garantizar ganancias equilibradas, calculamos la distribución óptima
    // usando el método de arbitraje modificado

    // Probabilidades implícitas
    const impliedProbs = {
        home: 1 / oddHome,
        draw: 1 / oddDraw,
        away: 1 / oddAway
    };

    // Calcular distribución óptima para el cash
    // El objetivo es que: Retorno(Local) ≈ Retorno(Empate) ≈ Retorno(Visitante)

    // Con las apuestas gratis fijas:
    // - FreeBet1 ($30) al empate: si empate, gana (30 * 3.45) - 30 = $73.5 (neto de la freebet)
    // - FreeBet2 ($30) a cuota alta: si cuota alta gana, gana (30 * cuota) - 30

    const freeBet1Return = freeBet1 * oddDraw - freeBet1; // Retorno neto si empate
    const freeBet2Return = freeBet2 * highOdd - freeBet2; // Retorno neto si gana cuota alta

    // Ahora distribuimos el cash para equilibrar
    // Necesitamos cubrir los 3 resultados con el cash total

    // Para equilibrar, usamos la fórmula de arbitraje
    const totalOddsInverse = (1/oddHome) + (1/oddDraw) + (1/oddAway);
    
    // Distribución proporcional del cash total
    let cashOnHome = totalCash * (1/oddHome) / totalOddsInverse;
    let cashOnDraw = totalCash * (1/oddDraw) / totalOddsInverse;
    let cashOnAway = totalCash * (1/oddAway) / totalOddsInverse;

    // Ajustar considerando las apuestas gratis
    // La FreeBet1 ya cubre parte del empate, la FreeBet2 cubre parte de la cuota alta

    // Recalcular para maximizar ganancia mínima
    // Objetivo: encontrar distribución donde min(ganancia_local, ganancia_empate, ganancia_visitante) sea máximo

    // Usamos optimización iterativa
    const result = optimizeDistribution(
        oddHome, oddDraw, oddAway,
        freeBet1, freeBet2, cash1, cash2,
        isHomeHigher
    );

    bets.account1.cash = result.account1Cash;
    bets.account2.cash = result.account2Cash;
    bets.profits = result.profits;
    bets.totalInvestment = cash1 + cash2;
    bets.summary = result.summary;

    return bets;
}

function optimizeDistribution(oddHome, oddDraw, oddAway, freeBet1, freeBet2, cash1, cash2, isHomeHigher) {
    // FreeBet1 va al empate
    // FreeBet2 va a la cuota más alta (home si isHomeHigher, away si no)

    const highOdd = isHomeHigher ? oddHome : oddAway;
    const lowOdd = isHomeHigher ? oddAway : oddHome;

    // Retornos de las apuestas gratis (recordar: ganancia = monto * cuota - monto)
    const freeBet1ReturnOnDraw = freeBet1 * oddDraw - freeBet1;
    const freeBet2ReturnOnHigh = freeBet2 * highOdd - freeBet2;

    // Variables de optimización
    // Cuenta 1 cash: dividir entre home y away
    // Cuenta 2 cash: dividir entre draw y la cuota baja

    let bestDistribution = null;
    let bestMinProfit = -Infinity;

    // Búsqueda de grid para encontrar la mejor distribución
    const steps = 100;
    
    for (let i = 0; i <= steps; i++) {
        for (let j = 0; j <= steps; j++) {
            // Cuenta 1: cash1 se divide entre home y away
            const cash1ToHome = (cash1 * i) / steps;
            const cash1ToAway = cash1 - cash1ToHome;

            // Cuenta 2: cash2 se divide entre draw y la cuota baja
            const cash2ToDraw = (cash2 * j) / steps;
            const cash2ToLow = cash2 - cash2ToDraw;

            // Calcular ganancias para cada escenario
            let profitHome, profitDraw, profitAway;

            if (isHomeHigher) {
                // FreeBet2 está en Home
                // Si gana Home:
                profitHome = 
                    (cash1ToHome * oddHome) +  // Cash1 en home gana
                    freeBet2ReturnOnHigh +      // FreeBet2 en home gana
                    (cash2ToLow * oddAway - cash2ToLow) * 0 - // Cash2 en away pierde (ya está en el costo)
                    cash1 - cash2;              // Inversión total de cash

                profitHome = 
                    (cash1ToHome * oddHome - cash1ToHome) + // Ganancia neta cash1 en home
                    freeBet2ReturnOnHigh -                   // Ganancia FreeBet2
                    cash1ToAway -                             // Pérdida cash1 en away
                    cash2ToDraw -                             // Pérdida cash2 en draw
                    cash2ToLow;                               // Pérdida cash2 en low(away)

                // Simplificando: ganancia = retornos ganadores - apuestas perdedoras
                profitHome = (cash1ToHome * oddHome) + (freeBet2 * oddHome - freeBet2) - cash1 - cash2;

                // Si empate:
                profitDraw = (cash2ToDraw * oddDraw) + freeBet1ReturnOnDraw - cash1 - cash2;

                // Si gana Away:
                profitAway = (cash1ToAway * oddAway) + (cash2ToLow * oddAway) - cash1 - cash2;

            } else {
                // FreeBet2 está en Away
                // Si gana Home:
                profitHome = (cash1ToHome * oddHome) + (cash2ToLow * oddHome) - cash1 - cash2;

                // Si empate:
                profitDraw = (cash2ToDraw * oddDraw) + freeBet1ReturnOnDraw - cash1 - cash2;

                // Si gana Away:
                profitAway = (cash1ToAway * oddAway) + freeBet2ReturnOnHigh - cash1 - cash2;
            }

            const minProfit = Math.min(profitHome, profitDraw, profitAway);

            if (minProfit > bestMinProfit) {
                bestMinProfit = minProfit;
                bestDistribution = {
                    cash1ToHome,
                    cash1ToAway,
                    cash2ToDraw,
                    cash2ToLow,
                    profitHome,
                    profitDraw,
                    profitAway
                };
            }
        }
    }

    // Construir resultado
    const result = {
        account1Cash: [],
        account2Cash: [],
        profits: {
            home: bestDistribution.profitHome,
            draw: bestDistribution.profitDraw,
            away: bestDistribution.profitAway
        },
        summary: {
            minProfit: bestMinProfit,
            maxProfit: Math.max(bestDistribution.profitHome, bestDistribution.profitDraw, bestDistribution.profitAway),
            totalInvestment: cash1 + cash2
        }
    };

    // Cuenta 1: cash dividido entre home y away
    if (bestDistribution.cash1ToHome > 0.01) {
        result.account1Cash.push({
            result: 'home',
            amount: bestDistribution.cash1ToHome,
            odd: oddHome,
            type: 'cash'
        });
    }
    if (bestDistribution.cash1ToAway > 0.01) {
        result.account1Cash.push({
            result: 'away',
            amount: bestDistribution.cash1ToAway,
            odd: oddAway,
            type: 'cash'
        });
    }

    // Cuenta 2: cash dividido entre draw y cuota baja
    if (bestDistribution.cash2ToDraw > 0.01) {
        result.account2Cash.push({
            result: 'draw',
            amount: bestDistribution.cash2ToDraw,
            odd: oddDraw,
            type: 'cash'
        });
    }
    if (bestDistribution.cash2ToLow > 0.01) {
        result.account2Cash.push({
            result: isHomeHigher ? 'away' : 'home',
            amount: bestDistribution.cash2ToLow,
            odd: isHomeHigher ? oddAway : oddHome,
            type: 'cash'
        });
    }

    return result;
}

function displayResults(strategy, teamHome, teamAway) {
    const resultsSection = document.getElementById('resultsSection');
    resultsSection.style.display = 'block';

    const oddHome = parseFloat(document.getElementById('oddHome').value);
    const oddDraw = parseFloat(document.getElementById('oddDraw').value);
    const oddAway = parseFloat(document.getElementById('oddAway').value);

    // Nombres de resultados
    const resultNames = {
        home: `Victoria ${teamHome}`,
        draw: 'Empate',
        away: `Victoria ${teamAway}`
    };

    const odds = {
        home: oddHome,
        draw: oddDraw,
        away: oddAway
    };

    // Mostrar estrategia Cuenta 1
    const strategy1Div = document.getElementById('strategy1');
    let strategy1HTML = '';
    
    // FreeBet de cuenta 1
    const fb1 = strategy.account1.freeBet;
    strategy1HTML += `
        <div class="bet-item free-bet">
            <span class="bet-type">${resultNames[fb1.result]}</span>
            <span class="bet-amount">$${fb1.amount.toFixed(2)}</span>
            <span class="tag free">GRATIS</span>
            <div class="bet-info">Cuota: ${fb1.odd} | Retorno potencial: $${(fb1.amount * fb1.odd - fb1.amount).toFixed(2)}</div>
        </div>
    `;

    // Cash de cuenta 1
    strategy.account1.cash.forEach(bet => {
        strategy1HTML += `
            <div class="bet-item cash-bet">
                <span class="bet-type">${resultNames[bet.result]}</span>
                <span class="bet-amount">$${bet.amount.toFixed(2)}</span>
                <span class="tag cash">CASH</span>
                <div class="bet-info">Cuota: ${bet.odd} | Retorno potencial: $${(bet.amount * bet.odd).toFixed(2)}</div>
            </div>
        `;
    });

    strategy1Div.innerHTML = strategy1HTML;

    // Mostrar estrategia Cuenta 2
    const strategy2Div = document.getElementById('strategy2');
    let strategy2HTML = '';

    // FreeBet de cuenta 2
    const fb2 = strategy.account2.freeBet;
    strategy2HTML += `
        <div class="bet-item free-bet">
            <span class="bet-type">${resultNames[fb2.result]}</span>
            <span class="bet-amount">$${fb2.amount.toFixed(2)}</span>
            <span class="tag free">GRATIS</span>
            <div class="bet-info">Cuota: ${fb2.odd} | Retorno potencial: $${(fb2.amount * fb2.odd - fb2.amount).toFixed(2)}</div>
        </div>
    `;

    // Cash de cuenta 2
    strategy.account2.cash.forEach(bet => {
        strategy2HTML += `
            <div class="bet-item cash-bet">
                <span class="bet-type">${resultNames[bet.result]}</span>
                <span class="bet-amount">$${bet.amount.toFixed(2)}</span>
                <span class="tag cash">CASH</span>
                <div class="bet-info">Cuota: ${bet.odd} | Retorno potencial: $${(bet.amount * bet.odd).toFixed(2)}</div>
            </div>
        `;
    });

    strategy2Div.innerHTML = strategy2HTML;

    // Mostrar ganancias por resultado
    const profits = strategy.profits;
    const profitCards = ['profitHome', 'profitDraw', 'profitAway'];
    const profitKeys = ['home', 'draw', 'away'];
    const profitNames = [teamHome, 'Empate', teamAway];

    let maxProfitKey = 'home';
    let maxProfitValue = profits.home;

    profitKeys.forEach((key, index) => {
        const card = document.getElementById(profitCards[index]);
        const profit = profits[key];
        
        card.querySelector('h4').textContent = `Si ${key === 'draw' ? 'hay ' : 'gana '}${profitNames[index]}`;
        card.querySelector('.profit-amount').textContent = `$${profit.toFixed(2)}`;
        
        card.classList.remove('negative', 'best-result');
        if (profit < 0) {
            card.classList.add('negative');
        }
        
        if (profit > maxProfitValue) {
            maxProfitValue = profit;
            maxProfitKey = key;
        }
    });

    // Marcar el mejor resultado
    const bestIndex = profitKeys.indexOf(maxProfitKey);
    document.getElementById(profitCards[bestIndex]).classList.add('best-result');

    // Mostrar resumen
    document.getElementById('totalInvestment').textContent = `$${strategy.totalInvestment.toFixed(2)}`;
    document.getElementById('minProfit').textContent = `$${strategy.summary.minProfit.toFixed(2)}`;
    document.getElementById('maxProfit').textContent = `$${strategy.summary.maxProfit.toFixed(2)}`;
    
    const roi = ((strategy.summary.minProfit / strategy.totalInvestment) * 100).toFixed(2);
    document.getElementById('roi').textContent = `${roi}%`;

    // Mostrar desglose detallado
    displayDetailedBreakdown(strategy, teamHome, teamAway, odds);

    // Scroll suave a resultados
    resultsSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

function displayDetailedBreakdown(strategy, teamHome, teamAway, odds) {
    const breakdownContent = document.getElementById('breakdownContent');
    
    const freeBet1 = strategy.account1.freeBet;
    const freeBet2 = strategy.account2.freeBet;
    const cash1Bets = strategy.account1.cash;
    const cash2Bets = strategy.account2.cash;

    const scenarios = [
        { key: 'home', name: `Victoria ${teamHome}`, odd: odds.home },
        { key: 'draw', name: 'Empate', odd: odds.draw },
        { key: 'away', name: `Victoria ${teamAway}`, odd: odds.away }
    ];

    let html = '';

    scenarios.forEach(scenario => {
        html += `<div class="breakdown-scenario">`;
        html += `<h4>📌 ${scenario.name} (Cuota: ${scenario.odd})</h4>`;

        let totalReturn = 0;
        let totalInvested = 0;

        // Cuenta 1 - FreeBet
        html += `<div class="breakdown-line"><strong>Cuenta 1:</strong></div>`;
        
        if (freeBet1.result === scenario.key) {
            const returnFB = freeBet1.amount * freeBet1.odd - freeBet1.amount;
            totalReturn += returnFB;
            html += `<div class="breakdown-line positive">  ✓ FreeBet ${freeBet1.amount.toFixed(2)} × ${freeBet1.odd} - ${freeBet1.amount.toFixed(2)} = +$${returnFB.toFixed(2)}</div>`;
        } else {
            html += `<div class="breakdown-line negative">  ✗ FreeBet $${freeBet1.amount.toFixed(2)} al ${getResultName(freeBet1.result, teamHome, teamAway)} = $0.00 (perdida, no se resta porque es gratis)</div>`;
        }

        // Cuenta 1 - Cash bets
        cash1Bets.forEach(bet => {
            totalInvested += bet.amount;
            if (bet.result === scenario.key) {
                const returnCash = bet.amount * bet.odd;
                totalReturn += returnCash;
                html += `<div class="breakdown-line positive">  ✓ Cash $${bet.amount.toFixed(2)} × ${bet.odd} = +$${returnCash.toFixed(2)}</div>`;
            } else {
                html += `<div class="breakdown-line negative">  ✗ Cash $${bet.amount.toFixed(2)} al ${getResultName(bet.result, teamHome, teamAway)} = -$${bet.amount.toFixed(2)}</div>`;
            }
        });

        // Cuenta 2 - FreeBet
        html += `<div class="breakdown-line"><strong>Cuenta 2:</strong></div>`;
        
        if (freeBet2.result === scenario.key) {
            const returnFB = freeBet2.amount * freeBet2.odd - freeBet2.amount;
            totalReturn += returnFB;
            html += `<div class="breakdown-line positive">  ✓ FreeBet ${freeBet2.amount.toFixed(2)} × ${freeBet2.odd} - ${freeBet2.amount.toFixed(2)} = +$${returnFB.toFixed(2)}</div>`;
        } else {
            html += `<div class="breakdown-line negative">  ✗ FreeBet $${freeBet2.amount.toFixed(2)} al ${getResultName(freeBet2.result, teamHome, teamAway)} = $0.00 (perdida, no se resta porque es gratis)</div>`;
        }

        // Cuenta 2 - Cash bets
        cash2Bets.forEach(bet => {
            totalInvested += bet.amount;
            if (bet.result === scenario.key) {
                const returnCash = bet.amount * bet.odd;
                totalReturn += returnCash;
                html += `<div class="breakdown-line positive">  ✓ Cash $${bet.amount.toFixed(2)} × ${bet.odd} = +$${returnCash.toFixed(2)}</div>`;
            } else {
                html += `<div class="breakdown-line negative">  ✗ Cash $${bet.amount.toFixed(2)} al ${getResultName(bet.result, teamHome, teamAway)} = -$${bet.amount.toFixed(2)}</div>`;
            }
        });

        // Total del escenario
        const netProfit = strategy.profits[scenario.key];
        const profitClass = netProfit >= 0 ? 'positive' : 'negative';
        
        html += `<div class="breakdown-line total ${profitClass}">`;
        html += `  💰 GANANCIA NETA: $${netProfit.toFixed(2)}`;
        html += `</div>`;

        html += `</div>`;
    });

    breakdownContent.innerHTML = html;
}

function getResultName(result, teamHome, teamAway) {
    switch(result) {
        case 'home': return `Victoria ${teamHome}`;
        case 'draw': return 'Empate';
        case 'away': return `Victoria ${teamAway}`;
        default: return result;
    }
}

// Función para limpiar todos los campos y cerrar resultados
function clearAll() {
    // Resetear campos de equipos a valores por defecto
    document.getElementById('teamHome').value = 'VfL Wolfsburgo';
    document.getElementById('teamAway').value = '1.FC Unión Berlín';
    
    // Resetear cuotas a valores por defecto
    document.getElementById('oddHome').value = '2.10';
    document.getElementById('oddDraw').value = '3.45';
    document.getElementById('oddAway').value = '3.41';
    
    // Resetear valores de cuentas a valores por defecto
    document.getElementById('freeBet1').value = '30';
    document.getElementById('cash1').value = '30';
    document.getElementById('freeBet2').value = '30';
    document.getElementById('cash2').value = '30';
    
    // Ocultar sección de resultados con animación suave
    const resultsSection = document.getElementById('resultsSection');
    resultsSection.style.opacity = '0';
    resultsSection.style.transform = 'translateY(20px)';
    
    setTimeout(() => {
        resultsSection.style.display = 'none';
        resultsSection.style.opacity = '1';
        resultsSection.style.transform = 'translateY(0)';
    }, 300);
    
    // Scroll suave al inicio
    window.scrollTo({ top: 0, behavior: 'smooth' });
}

// Calcular automáticamente cuando cambian los inputs
document.addEventListener('DOMContentLoaded', function() {
    const inputs = document.querySelectorAll('input[type="number"]');
    inputs.forEach(input => {
        input.addEventListener('change', function() {
            // Si hay resultados visibles, recalcular automáticamente
            if (document.getElementById('resultsSection').style.display !== 'none') {
                calculateOptimalBets();
            }
        });
    });
});
