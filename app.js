// app.js - Main application logic, UI setup, and rendering

// Global storage for all simulation data
let allSimulationData = [];

// 1. Helper Function
const $ = (id) => document.getElementById(id);

// 2. Setup Listeners
const sliders = ['winrate', 'rr', 'risk', 'cost', 'split', 'p1', 'dd1', 'p2', 'dd2', 'p3-target', 'p3-dd', 'sims'];

sliders.forEach(id => {
    const el = $(id);
    if (el) {
        el.addEventListener('input', () => {
            const valLabel = $(`val-${id}`);
            if (valLabel) {
                if (id === 'rr') valLabel.textContent = parseFloat(el.value).toFixed(1);
                else if (id === 'sims') valLabel.textContent = el.value;
                else if (id === 'split') valLabel.textContent = el.value + '%';
                else if (id === 'p3-target') valLabel.textContent = '$' + el.value;
                else if (id === 'p3-dd') valLabel.textContent = '$' + el.value;
                else if (id === 'risk') valLabel.textContent = parseFloat(el.value).toFixed(1) + '%';
                else valLabel.textContent = el.value + '%';
            }
        });
    }
});

// 3. Core Simulation Logic
function runSimulation() {
    const winRate = parseFloat($('winrate').value) / 100;
    const rr = parseFloat($('rr').value);
    const riskPercent = parseFloat($('risk').value) / 100;
    const challengeCost = parseFloat($('cost').value);
    const profitSplit = parseFloat($('split').value) / 100;
    
    const p1Target = parseFloat($('p1').value);
    const p1DD = parseFloat($('dd1').value);
    const p2Target = parseFloat($('p2').value);
    const p2DD = parseFloat($('dd2').value);
    
    const p3Target = parseFloat($('p3-target').value);
    const p3DD = parseFloat($('p3-dd').value);
    
    const numSimulations = parseInt($('sims').value);

    // Update Labels
    $('lbl-p1').textContent = p1Target;
    $('lbl-p1-bar').textContent = p1Target;
    $('lbl-p2').textContent = p2Target;
    $('lbl-p2-bar').textContent = p2Target;
    $('lbl-p3-target').textContent = p3Target;
    $('lbl-p3-target-bar').textContent = p3Target;
    $('res-total-sims').textContent = numSimulations;

    // Simulation Arrays
    let totalWins = 0;
    let totalMoneySpent = 0;
    let totalMoneyEarned = 0;
    let history = [];

    // Stats tracking
    let p1Attempts = 0;
    let p1Wins = 0;
    let p2Attempts = 0;
    let p2Wins = 0;
    let p3Attempts = 0;
    let p3Wins = 0;

    // Clear global data
    allSimulationData = [];

    // Run Simulation Loop
    for (let i = 0; i < numSimulations; i++) {
        let trialSpent = 0;
        let trialEarned = 0;
        let status = 'FAIL';
        let failStage = 'P1';
        
        // Track per-stage details
        let p1Trades = [];
        let p2Trades = [];
        let p3Trades = [];
        let p1AttemptsCount = 0;
        let p2AttemptsCount = 0;
        let p3AttemptsCount = 0;
        let equityCurve = [0];
        
        // Initialize stage results
        let passedP1 = false;
        let passedP2 = false;
        let passedP3 = false;

        // PHASE 1
        p1Attempts++;
        p1AttemptsCount++;
        trialSpent += challengeCost;
        // Convert percentage targets to dollars (10% of $10k = $1000)
        const p1TargetDollars = 10000 * p1Target / 100;
        const p1DD_Dollars = 10000 * p1DD / 100;
        const p1Result = simulatePhaseWithHistory(p1TargetDollars, p1DD_Dollars, winRate, rr, riskPercent);
        p1Trades = p1Result.trades;
        equityCurve = equityCurve.concat(p1Result.equity);
        passedP1 = p1Result.passed;
        
        if (passedP1) {
            p1Wins++;
            // PHASE 2 (free - only first stage costs challengeCost)
            p2Attempts++;
            p2AttemptsCount++;
            // Convert percentage targets to dollars (5% of $10k = $500)
            const p2TargetDollars = 10000 * p2Target / 100;
            const p2DD_Dollars = 10000 * p2DD / 100;
            const p2Result = simulatePhaseWithHistory(p2TargetDollars, p2DD_Dollars, winRate, rr, riskPercent);
            p2Trades = p2Result.trades;
            equityCurve = equityCurve.concat(p2Result.equity);
            passedP2 = p2Result.passed;
            
            if (passedP2) {
                p2Wins++;
                // PHASE 3: Real Trading (free - only first stage costs challengeCost)
                p3Attempts++;
                p3AttemptsCount++;
                const p3Result = simulatePhaseRealWithHistory(p3Target, p3DD, winRate, rr, riskPercent);
                p3Trades = p3Result.trades;
                equityCurve = equityCurve.concat(p3Result.equity);
                passedP3 = p3Result.passed;
                
                if (passedP3) {
                    p3Wins++;
                    totalWins++;
                    status = 'WIN';
                    // Payout Calculation - Income from Stage 3 (real trading)
                    // Real costs = only purchase price for challenges
                    // Income = p3Target * profitSplit (revenue from Stage 3)
                    trialEarned = p3Target * profitSplit;
                } else {
                    status = 'FAIL';
                    failStage = 'P3';
                }
            } else {
                status = 'FAIL';
                failStage = 'P2';
            }
        } else {
            status = 'FAIL';
            failStage = 'P1';
        }
        
        const trialNet = trialEarned - trialSpent;
        
        totalMoneySpent += trialSpent;
        totalMoneyEarned += trialEarned;
        
        // Calculate realized win rate for this simulation
        const allTradesForSim = [...p1Trades, ...p2Trades, ...p3Trades];
        const totalTradesForSim = allTradesForSim.length;
        const totalWinsForSim = allTradesForSim.filter(t => t.win).length;
        const realizedWinRateForSim = totalTradesForSim > 0 ? (totalWinsForSim / totalTradesForSim * 100) : 0;
        
        const simData = {
            id: i + 1,
            status: status,
            failStage: failStage,
            cost: trialSpent,
            payout: trialEarned,
            net: trialNet,
            p1Trades: p1Trades,
            p2Trades: p2Trades,
            p3Trades: p3Trades,
            equityCurve: equityCurve,
            p1Attempts: p1AttemptsCount,
            p2Attempts: p2AttemptsCount,
            p3Attempts: p3AttemptsCount,
            passedP1: passedP1,
            passedP2: passedP2,
            passedP3: passedP3,
            realizedWinRate: realizedWinRateForSim
        };
        
        history.push(simData);
        allSimulationData.push(simData);
    }

    // Final Stats
    const successRate = (totalWins / numSimulations) * 100;
    const avgCostPerAccount = totalWins > 0 ? (totalMoneySpent / totalWins) : 0;
    const totalChallengeCost = challengeCost * numSimulations;
    const netResult = totalMoneyEarned - totalChallengeCost;
    const roi = totalChallengeCost > 0 ? (netResult / totalChallengeCost) * 100 : 0;

    // Section 1: Financial Summary
    $('res-total-cost').textContent = '$' + totalChallengeCost.toFixed(0);
    $('res-total-earned').textContent = '$' + totalMoneyEarned.toFixed(0);
    $('res-net-result').textContent = '$' + netResult.toFixed(0);
    $('res-net-result').style.color = netResult >= 0 ? 'var(--green)' : 'var(--red)';
    $('res-roi').textContent = roi.toFixed(1) + '%';
    $('res-roi').style.color = roi >= 0 ? 'var(--green)' : 'var(--red)';
    $('res-cost-account').textContent = '$' + avgCostPerAccount.toFixed(0);
    $('res-total-wins').textContent = totalWins;

    // Section 2: Stage Statistics
    const totalAttempts = p1Attempts + p2Attempts + p3Attempts;
    $('res-total-attempts').textContent = totalAttempts;
    $('res-success-rate').textContent = successRate.toFixed(1) + '%';

    // Stage table data
    $('res-p1-attempts').textContent = p1Attempts;
    $('res-p1-wins').textContent = p1Wins;
    $('res-p2-attempts').textContent = p2Attempts;
    $('res-p2-wins').textContent = p2Wins;
    $('res-p3-attempts').textContent = p3Attempts;
    $('res-p3-wins').textContent = p3Wins;

    // Probabilities
    const p1Prob = p1Attempts > 0 ? (p1Wins / p1Attempts) : 0;
    const p2Prob = p2Attempts > 0 ? (p2Wins / p2Attempts) : 0;
    const p3Prob = p3Attempts > 0 ? (p3Wins / p3Attempts) : 0;

    // Stage table probability values
    $('res-p1-prob').textContent = (p1Prob * 100).toFixed(1);
    $('res-p1-prob-bar').textContent = (p1Prob * 100).toFixed(1) + '%';
    $('bar-p1').style.width = (p1Prob * 100) + '%';
    // Overall probability for Stage 1 = probability of passing Stage 1
    const p1Overall = p1Prob;
    $('res-p1-overall').textContent = (p1Overall * 100).toFixed(1) + '%';
    
    $('res-p2-prob').textContent = (p2Prob * 100).toFixed(1);
    $('res-p2-prob-bar').textContent = (p2Prob * 100).toFixed(1) + '%';
    $('bar-p2').style.width = (p2Prob * 100) + '%';
    // Overall probability for Stage 2 = P1 passed * P2 passed (cumulative)
    const p2Overall = p1Prob * p2Prob;
    $('res-p2-overall').textContent = (p2Overall * 100).toFixed(1) + '%';
    
    $('res-p3-prob').textContent = (p3Prob * 100).toFixed(1);
    $('res-p3-prob-bar').textContent = (p3Prob * 100).toFixed(1) + '%';
    $('bar-p3').style.width = (p3Prob * 100) + '%';
    // Overall probability for Stage 3 = P1 passed * P2 passed * P3 passed (cumulative)
    const p3Overall = p1Prob * p2Prob * p3Prob;
    $('res-p3-overall').textContent = (p3Overall * 100).toFixed(1) + '%';

    // Render Table
    renderTable(history);

    // Render Chart
    renderChart(history);
}

// --- RENDER FUNCTIONS ---

function renderTable(history) {
    const tbody = $('log-body');
    tbody.innerHTML = '';
    const displayHistory = history.slice(-50).reverse(); // Show last 50
    
    // Calculate cumulative result and win rate for each row (based on original order)
    const cumulativeResults = [];
    const cumulativeWinRates = [];
    let runningTotal = 0;
    let runningWins = 0;
    for (let i = 0; i < history.length; i++) {
        runningTotal += history[i].net;
        cumulativeResults.push(runningTotal);
        if (history[i].status === 'WIN') {
            runningWins++;
        }
        cumulativeWinRates.push((runningWins / (i + 1)) * 100);
    }
    
    displayHistory.forEach(row => {
        const isWin = row.status === 'WIN';
        // Find the index in original history to get cumulative result
        const originalIndex = row.id - 1;
        const cumulativeResult = cumulativeResults[originalIndex];
        const realizedWinRate = row.realizedWinRate !== undefined ? row.realizedWinRate : 0;
        const tr = document.createElement('tr');
        tr.className = 'clickable';
        tr.onclick = () => showDetail(row.id);
        tr.innerHTML = `
            <td>${row.id}</td>
            <td class="${isWin ? 'win' : 'loss'}">${isWin ? 'УСПІХ' : (row.failStage === 'P1' ? 'Етап 1' : (row.failStage === 'P2' ? 'Етап 2' : 'Етап 3'))}</td>
            <td class="loss">$${row.cost.toFixed(0)}</td>
            <td class="win">${row.payout > 0 ? '+$' + row.payout.toFixed(0) : '-'}</td>
            <td class="${row.net >= 0 ? 'win' : 'loss'}">${row.net >= 0 ? '+' : ''}$${row.net.toFixed(0)}</td>
            <td class="${cumulativeResult >= 0 ? 'win' : 'loss'}">${cumulativeResult >= 0 ? '+' : ''}$${cumulativeResult.toFixed(0)}</td>
            <td>${realizedWinRate.toFixed(1)}%</td>
        `;
        tbody.appendChild(tr);
    });
}

function renderChart(history) {
    const chartContainer = $('chart-container');
    chartContainer.innerHTML = '';

    if (history.length === 0) return;

    // Create canvas for line chart
    const canvas = document.createElement('canvas');
    canvas.id = 'pnl-chart';
    canvas.style.width = '100%';
    canvas.style.height = '100%';
    canvas.style.cursor = 'crosshair';
    chartContainer.appendChild(canvas);

    const ctx = canvas.getContext('2d');

    // Calculate cumulative P&L
    const cumulativePnL = [];
    let runningTotal = 0;
    for (let i = 0; i < history.length; i++) {
        runningTotal += history[i].net;
        cumulativePnL.push(runningTotal);
    }

    // Resize canvas to fit container
    const rect = chartContainer.getBoundingClientRect();
    canvas.width = rect.width * window.devicePixelRatio;
    canvas.height = rect.height * window.devicePixelRatio;
    ctx.scale(window.devicePixelRatio, window.devicePixelRatio);

    const width = rect.width;
    const height = rect.height;
    const padding = { top: 20, right: 20, bottom: 30, left: 60 };
    const chartWidth = width - padding.left - padding.right;
    const chartHeight = height - padding.top - padding.bottom;

    // Clear canvas
    ctx.clearRect(0, 0, width, height);

    // Find min/max for scaling
    const minVal = Math.min(0, ...cumulativePnL);
    const maxVal = Math.max(0, ...cumulativePnL);
    const range = maxVal - minVal || 1;

    // Helper functions
    const xScale = (i) => padding.left + (i / (history.length - 1 || 1)) * chartWidth;
    const yScale = (val) => padding.top + ((maxVal - val) / range) * chartHeight;

    // Draw grid lines
    ctx.strokeStyle = 'rgba(100, 116, 139, 0.2)';
    ctx.lineWidth = 1;
    const gridLines = 5;
    for (let i = 0; i <= gridLines; i++) {
        const y = padding.top + (i / gridLines) * chartHeight;
        ctx.beginPath();
        ctx.moveTo(padding.left, y);
        ctx.lineTo(width - padding.right, y);
        ctx.stroke();

        // Y-axis labels
        const val = maxVal - (i / gridLines) * range;
        ctx.fillStyle = '#64748b';
        ctx.font = '10px Courier New';
        ctx.textAlign = 'right';
        ctx.fillText('$' + val.toFixed(0), padding.left - 5, y + 3);
    }

    // Draw zero line
    if (minVal < 0 && maxVal > 0) {
        const zeroY = yScale(0);
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.3)';
        ctx.lineWidth = 1;
        ctx.setLineDash([5, 5]);
        ctx.beginPath();
        ctx.moveTo(padding.left, zeroY);
        ctx.lineTo(width - padding.right, zeroY);
        ctx.stroke();
        ctx.setLineDash([]);
    }

    // Draw area fill
    const gradient = ctx.createLinearGradient(0, padding.top, 0, height - padding.bottom);
    if (maxVal > 0) {
        gradient.addColorStop(0, 'rgba(0, 212, 170, 0.3)');
        gradient.addColorStop(1, 'rgba(0, 212, 170, 0.0)');
    } else {
        gradient.addColorStop(0, 'rgba(255, 71, 87, 0.0)');
        gradient.addColorStop(1, 'rgba(255, 71, 87, 0.3)');
    }

    ctx.beginPath();
    ctx.moveTo(xScale(0), yScale(cumulativePnL[0]));
    for (let i = 1; i < cumulativePnL.length; i++) {
        ctx.lineTo(xScale(i), yScale(cumulativePnL[i]));
    }
    ctx.lineTo(xScale(cumulativePnL.length - 1), padding.top + chartHeight);
    ctx.lineTo(xScale(0), padding.top + chartHeight);
    ctx.closePath();
    ctx.fillStyle = gradient;
    ctx.fill();

    // Draw line
    ctx.beginPath();
    ctx.moveTo(xScale(0), yScale(cumulativePnL[0]));
    for (let i = 1; i < cumulativePnL.length; i++) {
        ctx.lineTo(xScale(i), yScale(cumulativePnL[i]));
    }

    // Color line based on trend
    const lineGradient = ctx.createLinearGradient(padding.left, 0, width - padding.right, 0);
    lineGradient.addColorStop(0, '#00d4aa');
    lineGradient.addColorStop(0.5, cumulativePnL[Math.floor(cumulativePnL.length / 2)] >= 0 ? '#00d4aa' : '#ff4757');
    lineGradient.addColorStop(1, cumulativePnL[cumulativePnL.length - 1] >= 0 ? '#00d4aa' : '#ff4757');
    ctx.strokeStyle = lineGradient;
    ctx.lineWidth = 2;
    ctx.stroke();

    // Draw X-axis labels
    ctx.fillStyle = '#64748b';
    ctx.font = '10px Segoe UI';
    ctx.textAlign = 'center';
    const labelCount = Math.min(10, history.length);
    for (let i = 0; i < labelCount; i++) {
        const idx = Math.floor((i / (labelCount - 1)) * (history.length - 1));
        const x = xScale(idx);
        ctx.fillText((idx + 1).toString(), x, height - 5);
    }

    // Draw final value label
    const finalVal = cumulativePnL[cumulativePnL.length - 1];
    const finalX = xScale(cumulativePnL.length - 1);
    const finalY = yScale(finalVal);
    ctx.fillStyle = finalVal >= 0 ? '#00d4aa' : '#ff4757';
    ctx.font = 'bold 11px Courier New';
    ctx.textAlign = 'right';
    ctx.fillText('$' + finalVal.toFixed(0), finalX - 5, finalY - 8);

    // Draw dot at final point
    ctx.beginPath();
    ctx.arc(finalX, finalY, 4, 0, Math.PI * 2);
    ctx.fillStyle = finalVal >= 0 ? '#00d4aa' : '#ff4757';
    ctx.fill();
    ctx.strokeStyle = '#0a0e17';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Tooltip on hover
    canvas.addEventListener('mousemove', (e) => {
        const rect = canvas.getBoundingClientRect();
        const mouseX = e.clientX - rect.left;
        const ratio = (mouseX - padding.left) / chartWidth;
        const idx = Math.max(0, Math.min(history.length - 1, Math.floor(ratio * history.length)));

        if (idx >= 0 && idx < history.length) {
            const cycle = history[idx];
            const cumVal = cumulativePnL[idx];
            const tooltip = document.createElement('div');
            tooltip.style.position = 'absolute';
            tooltip.style.background = 'rgba(0, 0, 0, 0.85)';
            tooltip.style.color = '#fff';
            tooltip.style.padding = '8px 12px';
            tooltip.style.borderRadius = '6px';
            tooltip.style.fontSize = '12px';
            tooltip.style.pointerEvents = 'none';
            tooltip.style.zIndex = '100';
            tooltip.style.whiteSpace = 'nowrap';
            tooltip.innerHTML = `
                <div style="font-weight:bold; margin-bottom:4px;">Цикл #${cycle.id + 1}</div>
                <div>Накоп. P&L: <span style="color:${cumVal >= 0 ? '#2ed573' : '#ff4757'}">$${cumVal.toFixed(2)}</span></div>
                <div>Net: <span style="color:${cycle.net >= 0 ? '#2ed573' : '#ff4757'}">$${cycle.net.toFixed(2)}</span></div>
                <div>Статус: ${cycle.status === 'WIN' ? '✅ УСПІХ' : '❌ ' + (cycle.failStage === 'P1' ? 'Етап 1' : (cycle.failStage === 'P2' ? 'Етап 2' : 'Етап 3'))}</div>
            `;

            // Remove existing tooltip
            const existing = canvas.parentElement.querySelector('.chart-tooltip');
            if (existing) existing.remove();

            tooltip.className = 'chart-tooltip';
            tooltip.style.left = (mouseX + 15) + 'px';
            tooltip.style.top = (e.clientY - rect.top - 10) + 'px';
            canvas.parentElement.appendChild(tooltip);

            // Keep tooltip in bounds
            const tooltipRect = tooltip.getBoundingClientRect();
            const containerRect = canvas.parentElement.getBoundingClientRect();
            if (tooltipRect.right > containerRect.right) {
                tooltip.style.left = (mouseX - tooltipRect.width - 15) + 'px';
            }
        }
    });

    canvas.addEventListener('mouseleave', () => {
        const existing = canvas.parentElement.querySelector('.chart-tooltip');
        if (existing) existing.remove();
    });

    // Click to show detail
    canvas.addEventListener('click', (e) => {
        const rect = canvas.getBoundingClientRect();
        const mouseX = e.clientX - rect.left;
        const ratio = (mouseX - padding.left) / chartWidth;
        const idx = Math.max(0, Math.min(history.length - 1, Math.floor(ratio * history.length)));

        if (idx >= 0 && idx < history.length) {
            showDetail(history[idx].id);
        }
    });
}

// Run once on load
window.onload = runSimulation;
