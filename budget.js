(function () {
  window.AdrianaViews = window.AdrianaViews || {};

  let viewMode = 'total'; // 'total' | 'person' | 'day'

  window.AdrianaViews.budget = function (container, app) {
    const store = window.AdrianaStore;
    const ui = window.AdrianaUI;
    const icons = window.AdrianaIcons;
    const data = window.AdrianaData;

    const state = store.getState();
    const cur = data.CURRENCIES[state.currency] || data.CURRENCIES.USD;
    const trip = store.getActiveTrip();
    const summary = store.getTripBudgetSummary(trip);

    const divisor = viewMode === 'person' ? summary.travelers : viewMode === 'day' ? summary.daysCount : 1;
    const modeLabel = viewMode === 'person' ? 'per traveler' : viewMode === 'day' ? 'per day' : 'total trip';

    const donutSegs = Object.keys(data.CATEGORIES).map(function (id) {
      return { value: summary.byCat[id].planned, color: data.CATEGORIES[id].color };
    });

    const catRowsHtml = Object.keys(data.CATEGORIES).map(function (id) {
      const cat = data.CATEGORIES[id];
      const info = summary.byCat[id];
      const displayPlannedUsd = info.planned / divisor;
      const displaySpentUsd = info.spent / divisor;
      const displayPlannedLocal = Math.round(info.planned * cur.rate);
      const pct = info.planned > 0 ? Math.round((info.spent / info.planned) * 100) : (info.spent > 0 ? 100 : 0);
      const barCls = pct > 100 ? 'danger' : pct > 82 ? 'warning' : 'success';

      return (
        '<div class="budget-cat-row">' +
          '<div class="row" style="gap:10px;">' +
            '<div class="kpi-icon" style="background:var(--bg-surface-muted);color:' + cat.color + ';flex-shrink:0;">' + icons.svg(cat.icon) + '</div>' +
            '<div>' +
              '<div class="fw-600" style="font-size:13.5px;">' + ui.esc(cat.label) + '</div>' +
              '<div class="text-muted" style="font-size:11.5px;">Spent ' + ui.esc(ui.formatMoney(displaySpentUsd)) + ' (' + pct + '%)</div>' +
            '</div>' +
          '</div>' +
          '<div class="stack-sm" style="gap:6px;">' +
            '<div class="progress"><div class="progress-fill ' + barCls + '" style="width:' + Math.min(100, pct) + '%"></div></div>' +
            '<div class="row-between" style="font-size:11.5px;">' +
              '<span class="text-muted">' + ui.esc(ui.formatMoney(displayPlannedUsd)) + ' ' + modeLabel + '</span>' +
              '<span class="' + (info.remaining < 0 ? 'text-danger fw-600' : 'text-success') + '">' +
                ui.esc(ui.formatMoney(Math.abs(info.remaining) / divisor)) + (info.remaining < 0 ? ' over' : ' left') +
              '</span>' +
            '</div>' +
          '</div>' +
          '<div class="field" style="gap:2px;">' +
            '<label style="font-size:10.5px;text-transform:uppercase;">Target (' + ui.esc(cur.code) + ')</label>' +
            '<input type="number" min="0" step="10" class="input mono" data-budget-cat="' + id + '" value="' + displayPlannedLocal + '" style="padding:6px 9px;font-weight:600;">' +
          '</div>' +
        '</div>'
      );
    }).join('');

    const presetButtons = Object.keys(data.BUDGET_PRESETS).map(function (key) {
      const p = data.BUDGET_PRESETS[key];
      return '<button type="button" class="btn btn-secondary btn-sm" data-preset="' + key + '">' + icons.svg('sparkles') + ' ' + ui.esc(p.label) + '</button>';
    }).join('');

    const overWarn = summary.remaining < 0
      ? '<div class="card card-compact" style="border-color:var(--danger);background:var(--danger-soft);color:var(--danger);display:flex;align-items:center;gap:10px;">' +
          icons.svg('alert') +
          '<div><strong>Over budget by ' + ui.esc(ui.formatMoney(Math.abs(summary.remaining))) + '.</strong> Consider adjusting category targets or reviewing recent expenses.</div>' +
        '</div>'
      : '';

    container.innerHTML =
      '<div class="stack">' +
        overWarn +
        /* Top Calculator Controls Bar */
        '<div class="card">' +
          '<div class="row-between" style="margin-bottom:16px;">' +
            '<div>' +
              '<div class="card-title">Travel Budget Calculator</div>' +
              '<div class="card-subtitle">Tune travelers, trip length, or apply a curated budget style for <strong>' + ui.esc(trip.name) + '</strong></div>' +
            '</div>' +
            '<div class="segmented">' +
              '<button type="button" class="' + (viewMode === 'total' ? 'active' : '') + '" data-mode="total">Total</button>' +
              '<button type="button" class="' + (viewMode === 'person' ? 'active' : '') + '" data-mode="person">Per Person</button>' +
              '<button type="button" class="' + (viewMode === 'day' ? 'active' : '') + '" data-mode="day">Per Day</button>' +
            '</div>' +
          '</div>' +
          '<div class="grid-3">' +
            '<div class="field">' +
              '<label for="calc-travelers">Travelers: <strong id="calc-travelers-val">' + summary.travelers + '</strong></label>' +
              '<input id="calc-travelers" type="range" min="1" max="10" value="' + summary.travelers + '" class="slider">' +
            '</div>' +
            '<div class="field">' +
              '<label for="calc-buffer">Safety Buffer (%) — estimate</label>' +
              '<div class="row" style="gap:8px;">' +
                '<input id="calc-buffer" type="number" min="0" max="50" value="10" class="input" style="max-width:90px;">' +
                '<span class="text-secondary" style="font-size:12.5px;">Recommended reserve: <strong id="buffer-out">' + ui.esc(ui.formatMoney(summary.totalBudget * 0.1)) + '</strong></span>' +
              '</div>' +
            '</div>' +
            '<div class="field">' +
              '<label>Quick Style Presets</label>' +
              '<div class="row-wrap" style="gap:6px;">' + presetButtons + '</div>' +
            '</div>' +
          '</div>' +
        '</div>' +

        /* KPI Row */
        '<div class="grid-4">' +
          '<div class="kpi-card">' +
            '<div class="kpi-top"><span>Planned (' + modeLabel + ')</span></div>' +
            '<div class="kpi-value">' + ui.esc(ui.formatMoney(summary.totalBudget / divisor)) + '</div>' +
            '<div class="kpi-meta">' + summary.travelers + ' traveler' + (summary.travelers > 1 ? 's' : '') + ' · ' + summary.daysCount + ' days</div>' +
          '</div>' +
          '<div class="kpi-card">' +
            '<div class="kpi-top"><span>Actual Spent</span></div>' +
            '<div class="kpi-value">' + ui.esc(ui.formatMoney(summary.totalSpent / divisor)) + '</div>' +
            '<div class="kpi-meta">' + summary.pctUsed + '% of planned total</div>' +
          '</div>' +
          '<div class="kpi-card">' +
            '<div class="kpi-top"><span>Remaining</span></div>' +
            '<div class="kpi-value ' + (summary.remaining < 0 ? 'text-danger' : 'text-success') + '">' + ui.esc(ui.formatMoney(summary.remaining / divisor)) + '</div>' +
            '<div class="kpi-meta">' + (summary.remaining < 0 ? 'Exceeds target' : 'Available to spend') + '</div>' +
          '</div>' +
          '<div class="kpi-card">' +
            '<div class="kpi-top"><span>With Reserve</span></div>' +
            '<div class="kpi-value" id="reserve-kpi">' + ui.esc(ui.formatMoney((summary.totalBudget * 1.1) / divisor)) + '</div>' +
            '<div class="kpi-meta" id="reserve-meta">Includes 10% safety buffer</div>' +
          '</div>' +
        '</div>' +

        /* Breakdown + Donut */
        '<div class="grid-main-side">' +
          '<div class="card">' +
            '<div class="card-header">' +
              '<div>' +
                '<div class="card-title">Category Allocations</div>' +
                '<div class="card-subtitle">Edit any target amount in ' + ui.esc(cur.code) + ' — updates live and saves automatically</div>' +
              '</div>' +
              '<button type="button" class="btn btn-secondary btn-sm" id="goto-expenses-btn">' + icons.svg('receipt') + ' Log Expense</button>' +
            '</div>' +
            catRowsHtml +
          '</div>' +

          '<div class="card">' +
            '<div class="card-header">' +
              '<div>' +
                '<div class="card-title">Distribution</div>' +
                '<div class="card-subtitle">Share of total planned budget</div>' +
              '</div>' +
            '</div>' +
            ui.buildDonutSvg(donutSegs, 'Total Goal', ui.formatMoney(summary.totalBudget, true)) +
            '<div class="legend-list" style="margin-top:16px;">' +
              Object.keys(data.CATEGORIES).map(function (id) {
                const cat = data.CATEGORIES[id];
                const amt = summary.byCat[id].planned;
                const share = summary.totalBudget > 0 ? Math.round((amt / summary.totalBudget) * 100) : 0;
                return (
                  '<div class="legend-item">' +
                    '<span class="row" style="gap:8px;"><span class="cat-dot" style="background:' + cat.color + '"></span>' + ui.esc(cat.label) + '</span>' +
                    '<span class="mono fw-600">' + share + '% <span class="text-muted">(' + ui.esc(ui.formatMoney(amt, true)) + ')</span></span>' +
                  '</div>'
                );
              }).join('') +
            '</div>' +
          '</div>' +
        '</div>' +
      '</div>';

    container.querySelectorAll('[data-mode]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        viewMode = btn.dataset.mode;
        app.render();
      });
    });

    const travSlider = container.querySelector('#calc-travelers');
    const travLabel = container.querySelector('#calc-travelers-val');
    travSlider.addEventListener('input', function () {
      travLabel.textContent = travSlider.value;
    });
    travSlider.addEventListener('change', function () {
      const val = Number(travSlider.value) || 1;
      store.mutate(function (s) {
        const t = s.trips.find(function (x) { return x.id === trip.id; });
        if (t) t.travelers = val;
      });
    });

    const bufferInput = container.querySelector('#calc-buffer');
    bufferInput.addEventListener('input', function () {
      const pct = Math.max(0, Math.min(100, Number(bufferInput.value) || 0));
      const buf = summary.totalBudget * (pct / 100);
      container.querySelector('#buffer-out').textContent = ui.formatMoney(buf);
      container.querySelector('#reserve-kpi').textContent = ui.formatMoney((summary.totalBudget + buf) / divisor);
      container.querySelector('#reserve-meta').textContent = 'Includes ' + pct + '% safety buffer';
    });

    container.querySelectorAll('[data-budget-cat]').forEach(function (input) {
      input.addEventListener('change', function () {
        const catId = input.dataset.budgetCat;
        const localVal = Math.max(0, Number(input.value) || 0);
        const usdVal = Math.round(localVal / cur.rate);
        store.mutate(function (s) {
          const t = s.trips.find(function (x) { return x.id === trip.id; });
          if (t) {
            t.budgetTargets = t.budgetTargets || {};
            t.budgetTargets[catId] = usdVal;
          }
        });
        ui.toast('Updated ' + data.CATEGORIES[catId].label + ' target');
      });
    });

    container.querySelectorAll('[data-preset]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        const p = data.BUDGET_PRESETS[btn.dataset.preset];
        if (!p) return;
        const nTrav = summary.travelers;
        const nDays = summary.daysCount;
        store.mutate(function (s) {
          const t = s.trips.find(function (x) { return x.id === trip.id; });
          if (t) {
            t.budgetTargets = {
              flights: Math.round(p.flightsPerPerson * nTrav),
              lodging: Math.round(p.perPersonPerDay.lodging * nDays * nTrav * 0.72),
              food: Math.round(p.perPersonPerDay.food * nDays * nTrav),
              transport: Math.round(p.perPersonPerDay.transport * nDays * nTrav),
              activities: Math.round(p.perPersonPerDay.activities * nDays * nTrav),
              shopping: Math.round(p.perPersonPerDay.shopping * nDays * nTrav),
              other: Math.round(p.perPersonPerDay.other * nDays * nTrav)
            };
          }
        });
        ui.toast('Applied "' + p.label + '" budget preset');
      });
    });

    container.querySelector('#goto-expenses-btn').addEventListener('click', function () {
      app.navigate('expenses');
    });
  };
})();
