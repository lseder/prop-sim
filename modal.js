// modal.js - Modal display and detail functions

function showDetail(simId) {
    const data = allSimulationData.find(s => s.id === simId);
    if (!data) return;

    $('modal-title').textContent = `Деталі Симуляції #${data.id}`;
    
    // Calculate stats
    const allTradesList = [...data.p1Trades, ...data.p2Trades, ...data.p3Trades];
    const totalTrades = allTradesList.length;
    const totalWins = allTradesList.filter(t => t.win).length;
    const realizedWinRate = totalTrades > 0 ? (totalWins / totalTrades * 100) : 0;
    
    // Get input WinRate from the slider for comparison
    const inputWinRate = parseFloat($('winrate').value);
    
    // Calculate max drawdown
    const maxDrawdown = calculateMaxDrawdown(data.equityCurve);

    // Modal stats
    $('modal-stats').innerHTML = `
        <div class="modal-stat">
            <div class="stat-label">Статус</div>
            <div class="stat-value ${data.status === 'WIN' ? 'green' : 'red'}">${data.status === 'WIN' ? 'УСПІХ' : 'НЕУДАЧА'}</div>
        </div>
        <div class="modal-stat">
            <div class="stat-label">Net P&L</div>
            <div class="stat-value ${data.net >= 0 ? 'green' : 'red'}">${data.net >= 0 ? '+' : ''}$${data.net.toFixed(0)}</div>
        </div>
        <div class="modal-stat">
            <div class="stat-label">Витрати</div>
            <div class="stat-value blue">$${data.cost.toFixed(0)}</div>
        </div>
        <div class="modal-stat">
            <div class="stat-label">Прибуток</div>
            <div class="stat-value green">${data.payout > 0 ? '+$' + data.payout.toFixed(0) : '-'}</div>
        </div>
        <div class="modal-stat">
            <div class="stat-label">Вінрейт (вхідний)</div>
            <div class="stat-value">${inputWinRate.toFixed(1)}%</div>
        </div>
        <div class="modal-stat">
            <div class="stat-label">Вінрейт (фактичний)</div>
            <div class="stat-value ${Math.abs(realizedWinRate - inputWinRate) > 5 ? 'red' : 'green'}">${realizedWinRate.toFixed(1)}%</div>
        </div>
        <div class="modal-stat">
            <div class="stat-label">Макс. Просадка</div>
            <div class="stat-value red">${maxDrawdown.toFixed(1)}%</div>
        </div>
    `;

    // Equity curve - SVG line chart
    const equityChart = $('equity-chart');
    equityChart.innerHTML = '';
    if (data.equityCurve.length > 0) {
        const maxPoints = 500;
        const displayData = data.equityCurve.slice(0, maxPoints);
        
        const chartWidth = Math.max(equityChart.clientWidth || 600, 400);
        const chartHeight = 200;
        const padding = { top: 20, right: 20, bottom: 30, left: 60 };
        
        const chartW = chartWidth - padding.left - padding.right;
        const chartH = chartHeight - padding.top - padding.bottom;
        
        const minVal = Math.min(...displayData);
        const maxVal = Math.max(...displayData);
        const range = maxVal - minVal || 1;
        
        // Helper functions to convert data to coordinates
        const xScale = (i) => padding.left + (i / (displayData.length - 1 || 1)) * chartW;
        const yScale = (val) => padding.top + chartH - ((val - minVal) / range) * chartH;
        
        // Create SVG
        const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
        svg.setAttribute('width', chartWidth);
        svg.setAttribute('height', chartHeight);
        svg.setAttribute('viewBox', `0 0 ${chartWidth} ${chartHeight}`);
        svg.style.width = '100%';
        svg.style.maxWidth = chartWidth + 'px';
        
        // Grid lines
        const gridGroup = document.createElementNS('http://www.w3.org/2000/svg', 'g');
        gridGroup.setAttribute('class', 'grid-lines');
        
        // Zero line
        if (minVal <= 0 && maxVal >= 0) {
            const zeroLine = document.createElementNS('http://www.w3.org/2000/svg', 'line');
            zeroLine.setAttribute('x1', padding.left);
            zeroLine.setAttribute('y1', yScale(0));
            zeroLine.setAttribute('x2', chartWidth - padding.right);
            zeroLine.setAttribute('y2', yScale(0));
            zeroLine.setAttribute('stroke', '#666');
            zeroLine.setAttribute('stroke-width', '1');
            zeroLine.setAttribute('stroke-dasharray', '4,4');
            gridGroup.appendChild(zeroLine);
        }
        
        // Horizontal grid lines
        const gridLines = 5;
        for (let i = 0; i <= gridLines; i++) {
            const val = minVal + (range * i / gridLines);
            const y = yScale(val);
            
            const line = document.createElementNS('http://www.w3.org/2000/svg', 'line');
            line.setAttribute('x1', padding.left);
            line.setAttribute('y1', y);
            line.setAttribute('x2', chartWidth - padding.right);
            line.setAttribute('y2', y);
            line.setAttribute('stroke', '#333');
            line.setAttribute('stroke-width', '0.5');
            line.setAttribute('stroke-opacity', '0.3');
            gridGroup.appendChild(line);
            
            // Y-axis labels
            const text = document.createElementNS('http://www.w3.org/2000/svg', 'text');
            text.setAttribute('x', padding.left - 5);
            text.setAttribute('y', y + 4);
            text.setAttribute('text-anchor', 'end');
            text.setAttribute('fill', '#999');
            text.setAttribute('font-size', '10');
            text.textContent = '$' + val.toFixed(0);
            gridGroup.appendChild(text);
        }
        svg.appendChild(gridGroup);
        
        // Calculate stage boundaries for markers
        const p1EndIndex = data.p1Trades.length; // Phase 1 ends at this trade index
        const p2EndIndex = data.p1Trades.length + data.p2Trades.length; // Phase 2 ends here
        const p3EndIndex = data.p1Trades.length + data.p2Trades.length + data.p3Trades.length; // Phase 3 ends here
        
        const stageBoundaries = [
            { index: p1EndIndex, label: 'Етап 1' },
            { index: p2EndIndex, label: 'Етап 2' },
            { index: p3EndIndex, label: 'Етап 3' }
        ];
        
        // Draw stage boundary markers
        const markerGroup = document.createElementNS('http://www.w3.org/2000/svg', 'g');
        markerGroup.setAttribute('class', 'stage-markers');
        
        const stageColors = ['#3498db', '#f39c12', '#9b59b6'];
        const totalTrades = data.p1Trades.length + data.p2Trades.length + data.p3Trades.length;
        
        stageBoundaries.forEach((boundary, stageIdx) => {
            if (totalTrades > 0 && boundary.index > 0 && boundary.index < totalTrades) {
                // Map the original index to the display index (considering slicing)
                const displayIdx = Math.floor((boundary.index / totalTrades) * (displayData.length - 1));
                
                if (displayIdx > 0 && displayIdx < displayData.length) {
                    const x = xScale(displayIdx);
                    
                    // Vertical line
                    const vLine = document.createElementNS('http://www.w3.org/2000/svg', 'line');
                    vLine.setAttribute('x1', x);
                    vLine.setAttribute('y1', padding.top);
                    vLine.setAttribute('x2', x);
                    vLine.setAttribute('y2', chartHeight - padding.bottom);
                    vLine.setAttribute('stroke', stageColors[stageIdx]);
                    vLine.setAttribute('stroke-width', '2');
                    vLine.setAttribute('stroke-dasharray', '6,4');
                    vLine.setAttribute('opacity', '0.8');
                    markerGroup.appendChild(vLine);
                    
                    // Label
                    const text = document.createElementNS('http://www.w3.org/2000/svg', 'text');
                    text.setAttribute('x', x);
                    text.setAttribute('y', padding.top + 15);
                    text.setAttribute('text-anchor', 'middle');
                    text.setAttribute('fill', stageColors[stageIdx]);
                    text.setAttribute('font-size', '11');
                    text.setAttribute('font-weight', 'bold');
                    text.textContent = boundary.label;
                    markerGroup.appendChild(text);
                }
            }
        });
        
        svg.appendChild(markerGroup);
        
        // Build path
        let pathD = '';
        let areaD = '';
        let prevPositive = displayData[0] >= 0;
        
        displayData.forEach((val, idx) => {
            const x = xScale(idx);
            const y = yScale(val);
            
            if (idx === 0) {
                pathD += `M${x},${y}`;
                areaD += `M${x},${yScale(0)} L${x},${y}`;
            } else {
                pathD += ` L${x},${y}`;
                areaD += ` L${x},${y}`;
            }
            
            // Track color changes for segments
            const isPositive = val >= 0;
            if (isPositive !== prevPositive && idx > 0) {
                // Color change point - would need segment-based path for full effect
                prevPositive = isPositive;
            }
        });
        
        // Close area path
        areaD += ` L${xScale(displayData.length - 1)},${yScale(0)} Z`;
        
        // Area fill
        const area = document.createElementNS('http://www.w3.org/2000/svg', 'path');
        area.setAttribute('d', areaD);
        area.setAttribute('fill', 'url(#equityGradient)');
        area.setAttribute('opacity', '0.3');
        svg.appendChild(area);
        
        // Gradient definition
        const defs = document.createElementNS('http://www.w3.org/2000/svg', 'defs');
        const gradient = document.createElementNS('http://www.w3.org/2000/svg', 'linearGradient');
        gradient.setAttribute('id', 'equityGradient');
        gradient.setAttribute('x1', '0');
        gradient.setAttribute('y1', '0');
        gradient.setAttribute('x2', '0');
        gradient.setAttribute('y2', '1');
        
        const stop1 = document.createElementNS('http://www.w3.org/2000/svg', 'stop');
        stop1.setAttribute('offset', '0%');
        stop1.setAttribute('stop-color', '#4ade80');
        
        const stop2 = document.createElementNS('http://www.w3.org/2000/svg', 'stop');
        stop2.setAttribute('offset', '100%');
        stop2.setAttribute('stop-color', '#f87171');
        
        gradient.appendChild(stop1);
        gradient.appendChild(stop2);
        defs.appendChild(gradient);
        
        // Clip path for line
        const clipPath = document.createElementNS('http://www.w3.org/2000/svg', 'clipPath');
        clipPath.setAttribute('id', 'chartClip');
        const clipRect = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
        clipRect.setAttribute('x', padding.left);
        clipRect.setAttribute('y', padding.top);
        clipRect.setAttribute('width', chartW);
        clipRect.setAttribute('height', chartH);
        clipPath.appendChild(clipRect);
        defs.appendChild(clipPath);
        
        svg.appendChild(defs);
        
        // Line path with color segments
        const linePath = document.createElementNS('http://www.w3.org/2000/svg', 'path');
        linePath.setAttribute('d', pathD);
        linePath.setAttribute('fill', 'none');
        linePath.setAttribute('stroke', '#4ade80');
        linePath.setAttribute('stroke-width', '2');
        linePath.setAttribute('clip-path', 'url(#chartClip)');
        svg.appendChild(linePath);
        
        // X-axis labels
        const xLabelGroup = document.createElementNS('http://www.w3.org/2000/svg', 'g');
        const numXLabels = 5;
        for (let i = 0; i <= numXLabels; i++) {
            const idx = Math.floor((i / numXLabels) * (displayData.length - 1));
            const x = xScale(idx);
            
            const text = document.createElementNS('http://www.w3.org/2000/svg', 'text');
            text.setAttribute('x', x);
            text.setAttribute('y', chartHeight - 5);
            text.setAttribute('text-anchor', 'middle');
            text.setAttribute('fill', '#999');
            text.setAttribute('font-size', '10');
            text.textContent = `Trade ${idx}`;
            xLabelGroup.appendChild(text);
        }
        svg.appendChild(xLabelGroup);
        
        // Hover tooltip
        const tooltip = document.createElement('div');
        tooltip.style.cssText = 'position:absolute;background:rgba(0,0,0,0.85);color:#fff;padding:6px 10px;border-radius:4px;font-size:11px;pointer:none;display:none;white-space:nowrap;z-index:10;';
        equityChart.style.position = 'relative';
        equityChart.appendChild(tooltip);
        
        const hoverLine = document.createElementNS('http://www.w3.org/2000/svg', 'line');
        hoverLine.setAttribute('stroke', '#888');
        hoverLine.setAttribute('stroke-width', '1');
        hoverLine.setAttribute('stroke-dasharray', '3,3');
        hoverLine.setAttribute('y1', padding.top);
        hoverLine.setAttribute('y2', chartHeight - padding.bottom);
        hoverLine.style.display = 'none';
        equityChart.appendChild(hoverLine);
        
        // Mouse events
        svg.addEventListener('mousemove', (e) => {
            const rect = svg.getBoundingClientRect();
            const mouseX = e.clientX - rect.left;
            
            // Find nearest data point
            const dataX = ((mouseX - padding.left) / chartW) * (displayData.length - 1);
            const idx = Math.max(0, Math.min(displayData.length - 1, Math.round(dataX)));
            
            const x = xScale(idx);
            const y = yScale(displayData[idx]);
            
            hoverLine.setAttribute('x1', x);
            hoverLine.setAttribute('x2', x);
            hoverLine.style.display = 'block';
            
            tooltip.style.display = 'block';
            tooltip.style.left = (x + 10) + 'px';
            tooltip.style.top = (y - 30) + 'px';
            tooltip.textContent = `Trade ${idx}: $${displayData[idx].toFixed(2)}`;
        });
        
        svg.addEventListener('mouseleave', () => {
            hoverLine.style.display = 'none';
            tooltip.style.display = 'none';
        });
        
        equityChart.appendChild(svg);
    }

    // Stage details with trade history
    const stageDetails = $('stage-details');
    
    // Helper function to generate trade history HTML for a stage
    function generateTradeHistoryHTML(trades, stageName, maxShow = 50) {
        if (!trades || trades.length === 0) {
            return `<div class="stage-trade-history"><p class="no-trades">Немає торгівель</p></div>`;
        }
        
        const displayTrades = trades.slice(-maxShow);
        
        let rows = displayTrades.map((t, idx) => {
            const actualIdx = trades.indexOf(t);
            const bal = trades[actualIdx].balance;
            const icon = t.win ? '🟢' : '🔴';
            const sign = t.change >= 0 ? '+' : '';
            return `<tr class="trade-row ${t.win ? 'win' : 'loss'}">
                <td>${actualIdx + 1}</td>
                <td>${icon} ${t.win ? 'WIN' : 'LOSS'}</td>
                <td>${sign}$${t.change.toFixed(2)}</td>
                <td>$${bal.toFixed(2)}</td>
            </tr>`;
        }).join('');
        
        const totalTrades = trades.length;
        const wins = trades.filter(t => t.win).length;
        const losses = totalTrades - wins;
        const winRate = totalTrades > 0 ? (wins / totalTrades * 100).toFixed(1) : '0.0';
        const finalBalance = trades[trades.length - 1].balance;
        
        return `
            <div class="stage-trade-history">
                <div class="trade-history-summary">
                    <span>Всього: ${totalTrades}</span>
                    <span class="win">W: ${wins}</span>
                    <span class="loss">L: ${losses}</span>
                    <span>Win Rate: ${winRate}%</span>
                    <span>Final: $${finalBalance.toFixed(2)}</span>
                </div>
                <table class="trade-history-table">
                    <thead>
                        <tr>
                            <th>#</th>
                            <th>Результат</th>
                            <th>P&L</th>
                            <th>Баланс</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${rows}
                    </tbody>
                </table>
                ${totalTrades > maxShow ? `<p class="trade-note">Показано останні ${maxShow} з ${totalTrades} торгівель</p>` : ''}
            </div>
        `;
    }
    
    stageDetails.innerHTML = `
        <div class="stage-detail">
            <h3 class="${data.passedP1 ? 'pass' : 'fail'}">${data.passedP1 ? '✅' : '❌'} Етап 1 (${data.p1Attempts} спроб)</h3>
            <div class="stage-stats">
                <div class="stage-stat-item"><span>Торгових операцій:</span><span>${data.p1Trades.length}</span></div>
                <div class="stage-stat-item"><span>Перемог:</span><span class="win">${data.p1Trades.filter(t => t.win).length}</span></div>
                <div class="stage-stat-item"><span>Поразок:</span><span class="loss">${data.p1Trades.filter(t => !t.win).length}</span></div>
                <div class="stage-stat-item"><span>Фінальний баланс:</span><span>${data.p1Trades.length > 0 ? data.p1Trades[data.p1Trades.length-1].balance.toFixed(2) : 'N/A'}</span></div>
            </div>
            ${generateTradeHistoryHTML(data.p1Trades, 'Етап 1')}
        </div>
        <div class="stage-detail">
            <h3 class="${data.passedP2 === undefined ? 'fail' : (data.passedP2 ? 'pass' : 'fail')}">${data.passedP2 === undefined ? '⏭️' : (data.passedP2 ? '✅' : '❌')} Етап 2 (${data.passedP2 !== undefined ? data.p2Attempts : 'N/A'} спроб)</h3>
            <div class="stage-stats">
                <div class="stage-stat-item"><span>Торгових операцій:</span><span>${data.passedP2 !== undefined ? data.p2Trades.length : 'N/A'}</span></div>
                <div class="stage-stat-item"><span>Перемог:</span><span class="win">${data.passedP2 !== undefined ? data.p2Trades.filter(t => t.win).length : 'N/A'}</span></div>
                <div class="stage-stat-item"><span>Поразок:</span><span class="loss">${data.passedP2 !== undefined ? data.p2Trades.filter(t => !t.win).length : 'N/A'}</span></div>
                <div class="stage-stat-item"><span>Фінальний баланс:</span><span>${data.passedP2 !== undefined && data.p2Trades.length > 0 ? data.p2Trades[data.p2Trades.length-1].balance.toFixed(2) : 'N/A'}</span></div>
            </div>
            ${data.passedP2 !== undefined ? generateTradeHistoryHTML(data.p2Trades, 'Етап 2') : '<div class="stage-trade-history"><p class="no-trades">Недоступно</p></div>'}
        </div>
        <div class="stage-detail">
            <h3 class="${data.passedP3 === undefined ? 'fail' : (data.passedP3 ? 'pass' : 'fail')}">${data.passedP3 === undefined ? '⏭️' : (data.passedP3 ? '✅' : '❌')} Етап 3: Реальна Торгівля (${data.passedP3 !== undefined ? data.p3Attempts : 'N/A'} спроб)</h3>
            <div class="stage-stats">
                <div class="stage-stat-item"><span>Торгових операцій:</span><span>${data.passedP3 !== undefined ? data.p3Trades.length : 'N/A'}</span></div>
                <div class="stage-stat-item"><span>Перемог:</span><span class="win">${data.passedP3 !== undefined ? data.p3Trades.filter(t => t.win).length : 'N/A'}</span></div>
                <div class="stage-stat-item"><span>Поразок:</span><span class="loss">${data.passedP3 !== undefined ? data.p3Trades.filter(t => !t.win).length : 'N/A'}</span></div>
                <div class="stage-stat-item"><span>Фінальний баланс:</span><span>${data.passedP3 !== undefined && data.p3Trades.length > 0 ? data.p3Trades[data.p3Trades.length-1].balance.toFixed(2) : 'N/A'}</span></div>
            </div>
            ${data.passedP3 !== undefined ? generateTradeHistoryHTML(data.p3Trades, 'Етап 3') : '<div class="stage-trade-history"><p class="no-trades">Недоступно</p></div>'}
        </div>
    `;

    $('detail-modal').classList.add('active');
}

function closeModal() {
    $('detail-modal').classList.remove('active');
}

// Close modal on overlay click
document.addEventListener('click', (e) => {
    if (e.target === $('detail-modal')) {
        closeModal();
    }
});

// Close modal on Escape key
document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
        closeModal();
    }
});
