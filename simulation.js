// simulation.js - Core simulation and math functions

function simulatePhase(target, maxDD, winRate, rr, riskPercent) {
    // Monte Carlo single run for a phase (dollar-based, same as Phase 3)
    // base risk unit = riskPercent of $10k account
    const baseUnit = 10000 * riskPercent;
    let balance = 0;
    // Cap iterations
    for(let i=0; i<2000; i++) {
        if(Math.random() < winRate) {
            balance += rr * baseUnit;
        } else {
            balance -= baseUnit;
        }
        
        if(balance >= target) return true; // Success
        if(balance <= -maxDD) return false; // Fail
    }
    return false;
}

function simulatePhaseWithHistory(target, maxDD, winRate, rr, riskPercent) {
    // Monte Carlo with trade history (dollar-based, same as Phase 3)
    // base risk unit = riskPercent of $10k account
    const baseUnit = 10000 * riskPercent;
    let balance = 0;
    let trades = [];
    let equity = [0];
    
    for(let i=0; i<2000; i++) {
        const isWin = Math.random() < winRate;
        let change;
        
        if(isWin) {
            change = rr * baseUnit;
            balance += rr * baseUnit;
        } else {
            change = -baseUnit;
            balance -= baseUnit;
        }
        
        trades.push({
            num: i + 1,
            win: isWin,
            change: change,
            balance: balance
        });
        
        equity.push(balance);
        
        if(balance >= target) {
            return { passed: true, trades: trades, equity: equity };
        }
        if(balance <= -maxDD) {
            return { passed: false, trades: trades, equity: equity };
        }
    }
    return { passed: false, trades: trades, equity: equity };
}

function simulatePhaseReal(target, maxDD, winRate, rr, riskPercent) {
    // Monte Carlo for real trading (dollar-based)
    // base risk unit = riskPercent of $10k account
    const baseUnit = 10000 * riskPercent;
    let balance = 0;
    
    for(let i=0; i<2000; i++) {
        if(Math.random() < winRate) {
            balance += rr * baseUnit;
        } else {
            balance -= baseUnit;
        }
        
        if(balance >= target) return true; // Success
        if(balance <= -maxDD) return false; // Fail
    }
    return false;
}

function simulatePhaseRealWithHistory(target, maxDD, winRate, rr, riskPercent) {
    // Monte Carlo for real trading with history (dollar-based)
    // base risk unit = riskPercent of $10k account
    const baseUnit = 10000 * riskPercent;
    let balance = 0;
    let trades = [];
    let equity = [0];
    
    for(let i=0; i<2000; i++) {
        const isWin = Math.random() < winRate;
        let change;
        
        if(isWin) {
            change = rr * baseUnit;
            balance += rr * baseUnit;
        } else {
            change = -baseUnit;
            balance -= baseUnit;
        }
        
        trades.push({
            num: i + 1,
            win: isWin,
            change: change,
            balance: balance
        });
        
        equity.push(balance);
        
        if(balance >= target) {
            return { passed: true, trades: trades, equity: equity };
        }
        if(balance <= -maxDD) {
            return { passed: false, trades: trades, equity: equity };
        }
    }
    return { passed: false, trades: trades, equity: equity };
}

function calculateMaxDrawdown(equityCurve) {
    if (equityCurve.length === 0) return 0;
    
    let peak = equityCurve[0];
    let maxDD = 0;
    
    for (let i = 1; i < equityCurve.length; i++) {
        if (equityCurve[i] > peak) {
            peak = equityCurve[i];
        }
        const dd = peak - equityCurve[i];
        if (dd > maxDD) {
            maxDD = dd;
        }
    }
    
    return maxDD;
}
