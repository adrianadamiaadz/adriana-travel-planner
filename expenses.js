(function () {
  window.AdrianaViews = window.AdrianaViews || {};

  let filterCat = 'all';
  let searchQuery = '';
  let sortBy = 'date-desc';

  function openExpenseModal(existing) {
    const ui = window.AdrianaUI;
    const store = window.AdrianaStore;
    const data = window.AdrianaData;
    const trip = store.getActiveTrip();
    const cur = data.CURRENCIES[store.getState().currency] || data.CURRENCIES.USD;
    const isEdit = !!existing;
    const today = new Date().toISOString().slice(0, 10);

    const catOpts = Object.keys(data.CATEGORIES).map(function (id) {
      const c = data.CATEGORIES[id];
      return '<option value="' + id + '"' + ((isEdit ? existing.category : 'food') === id ? ' selected' : '') + '>' + ui.esc(c.label) + '</option>';
    }).join('');

    const localAmount = isEdit ? Number(((Number(existing.amount) || 0) * cur.rate).toFixed(cur.code === 'JPY' ? 0 : 2)) : '';

    ui.openModal({
      title: isEdit ? 'Edit Expense' : 'Log Expense',
      body:
        '<form class="form-grid">' +
          '<div class="field full">' +
            '<label for="ex-title">Description *</label>' +
            '<input id="ex-title" class="input" required placeholder="e.g. Ramen dinner in Gion" value="' + ui.esc(isEdit ? existing.title : '') + '">' +
          '</div>' +
          '<div class="field">' +
            '<label for="ex-amount">Amount (' + ui.esc(cur.code) + ') *</label>' +
            '<input id="ex-amount" type="number" min="0" step="0.01" class="input mono" required placeholder="0.00" value="' + ui.esc(localAmount) + '">' +
          '</div>' +
          '<div class="field">' +
            '<label for="ex-cat">Category</label>' +
            '<select id="ex-cat" class="select">' + catOpts + '</select>' +
          '</div>' +
          '<div class="field">' +
            '<label for="ex-date">Date</label>' +
            '<input id="ex-date" type="date" class="input" value="' + ui.esc(isEdit ? (existing.date || today) : today) + '">' +
          '</div>' +
          '<div class="field">' +
            '<label for="ex-method">Payment Method</label>' +
            '<input id="ex-method" class="input" placeholder="e.g. Chase Sapphire, Cash" value="' + ui.esc(isEdit ? (existing.method || '') : 'Chase Sapphire') + '">' +
          '</div>' +
          '<div class="field full">' +
            '<label for="ex-notes">Notes</label>' +
            '<textarea id="ex-notes" class="textarea" placeholder="Receipt notes, split info, or merchant details...">' + ui.esc(isEdit ? (existing.notes || '') : '') + '</textarea>' +
          '</div>' +
        '</form>',
      footer:
        '<button type="button" class="btn btn-secondary" data-close-modal>Cancel</button>' +
        '<button type="button" class="btn btn-primary" id="save-exp-btn">' + (isEdit ? 'Save Changes' : 'Add Expense') + '</button>',
      onOpen: function (el) {
        el.querySelector('#save-exp-btn').addEventListener('click', function () {
          const title = el.querySelector('#ex-title').value.trim();
          const localVal = Number(el.querySelector('#ex-amount').value);
          if (!title || isNaN(localVal) || localVal <= 0) return;
          const usdAmount = localVal / cur.rate;
          const payload = {
            id: isEdit ? existing.id : store.uid('exp'),
            tripId: trip.id,
            title: title,
            amount: Number(usdAmount.toFixed(2)),
            category: el.querySelector('#ex-cat').value,
            date: el.querySelector('#ex-date').value || today,
            method: el.querySelector('#ex-method').value.trim(),
            notes: el.querySelector('#ex-notes').value.trim()
          };
          store.mutate(function (s) {
            if (isEdit) {
              const idx = s.expenses.findIndex(function (e) { return e.id === existing.id; });
              if (idx >= 0) s.expenses[idx] = payload;
            } else {
              s.expenses.push(payload);
            }
          });
          ui.closeModal();
          ui.toast(isEdit ? 'Expense updated' : 'Expense logged');
        });
      }
    });
  }

  function exportCsv(trip, expenses) {
    const data = window.AdrianaData;
    const rows = [['Date', 'Title', 'Category', 'Amount (USD)', 'Payment Method', 'Notes']];
    expenses.forEach(function (e) {
      const cat = data.CATEGORIES[e.category] ? data.CATEGORIES[e.category].label : e.category;
      rows.push([e.date || '', e.title || '', cat, Number(e.amount || 0).toFixed(2), e.method || '', e.notes || '']);
    });
    const csv = rows.map(function (r) {
      return r.map(function (cell) { return '"' + String(cell).replace(/"/g, '""') + '"'; }).join(',');
    }).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = (trip.name.toLowerCase().replace(/[^a-z0-9]+/g, '-') || 'trip') + '-expenses.csv';
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  }

  window.AdrianaViews.expenses = function (container, app) {
    const store = window.AdrianaStore;
    const ui = window.AdrianaUI;
    const icons = window.AdrianaIcons;
    const data = window.AdrianaData;

    const trip = store.getActiveTrip();
    const summary = store.getTripBudgetSummary(trip);
    const allExpenses = store.getTripExpenses(trip.id);

    const filtered = allExpenses.filter(function (e) {
      if (filterCat !== 'all' && e.category !== filterCat) return false;
      if (searchQuery) {
        const q = searchQuery.toLowerCase();
        const hay = (e.title + ' ' + (e.method || '') + ' ' + (e.notes || '')).toLowerCase();
        if (hay.indexOf(q) === -1) return false;
      }
      return true;
    }).slice().sort(function (a, b) {
      if (sortBy === 'date-asc') return (a.date || '').localeCompare(b.date || '');
      if (sortBy === 'amount-desc') return (Number(b.amount) || 0) - (Number(a.amount) || 0);
      if (sortBy === 'amount-asc') return (Number(a.amount) || 0) - (Number(b.amount) || 0);
      return (b.date || '').localeCompare(a.date || '');
    });

    const filteredSum = filtered.reduce(function (s, e) { return s + (Number(e.amount) || 0); }, 0);
    const avgExp = allExpenses.length ? summary.totalSpent / allExpenses.length : 0;

    const catBarsHtml = Object.keys(data.CATEGORIES).filter(function (id) {
      return summary.byCat[id].spent > 0 || summary.byCat[id].planned > 0;
    }).map(function (id) {
      const cat = data.CATEGORIES[id];
      const info = summary.byCat[id];
      const pct = info.planned > 0 ? Math.round((info.spent / info.planned) * 100) : (info.spent > 0 ? 100 : 0);
      const cls = pct > 100 ? 'danger' : pct > 82 ? 'warning' : 'success';
      return (
        '<div style="display:flex;flex-direction:column;gap:5px;">' +
          '<div class="row-between" style="font-size:12.5px;">' +
            '<span class="row" style="gap:7px;"><span class="cat-dot" style="background:' + cat.color + '"></span><strong>' + ui.esc(cat.label) + '</strong></span>' +
            '<span class="mono">' + ui.esc(ui.formatMoney(info.spent)) + ' <span class="text-muted">/ ' + ui.esc(ui.formatMoney(info.planned)) + '</span></span>' +
          '</div>' +
          '<div class="progress"><div class="progress-fill ' + cls + '" style="width:' + Math.min(100, pct) + '%"></div></div>' +
        '</div>'
      );
    }).join('');

    const tableHtml = filtered.length
      ? '<div class="table-wrap"><table class="table">' +
          '<thead><tr><th>Date</th><th>Description</th><th>Category</th><th>Method</th><th class="text-right">Amount</th><th class="text-right no-print">Actions</th></tr></thead>' +
          '<tbody>' +
            filtered.map(function (e) {
              const cat = data.CATEGORIES[e.category] || data.CATEGORIES.other;
              return (
                '<tr>' +
                  '<td class="text-secondary" style="white-space:nowrap;">' + ui.esc(ui.formatDateShort(e.date)) + '</td>' +
                  '<td>' +
                    '<div class="fw-600">' + ui.esc(e.title) + '</div>' +
                    (e.notes ? '<div class="text-muted" style="font-size:11.5px;">' + ui.esc(e.notes) + '</div>' : '') +
                  '</td>' +
                  '<td><span class="badge ' + cat.badge + '">' + ui.esc(cat.label) + '</span></td>' +
                  '<td class="text-secondary">' + ui.esc(e.method || '—') + '</td>' +
                  '<td class="text-right fw-600 mono">' + ui.esc(ui.formatMoney(e.amount)) + '</td>' +
                  '<td class="text-right no-print" style="white-space:nowrap;">' +
                    '<button type="button" class="btn-icon btn-icon-sm" data-edit-exp="' + ui.esc(e.id) + '" title="Edit">' + icons.svg('edit') + '</button>' +
                    '<button type="button" class="btn-icon btn-icon-sm" data-del-exp="' + ui.esc(e.id) + '" title="Delete">' + icons.svg('trash') + '</button>' +
                  '</td>' +
                '</tr>'
              );
            }).join('') +
          '</tbody>' +
        '</table></div>'
      : '<div class="empty-state" style="padding:36px 16px;">' +
          '<div class="empty-icon">' + icons.svg('receipt') + '</div>' +
          '<h3>No matching expenses</h3>' +
          '<p>Log flights, meals, transit passes, and souvenirs to compare against your budget live.</p>' +
          '<button type="button" class="btn btn-primary btn-sm" id="empty-add-exp">' + icons.svg('plus') + ' Log First Expense</button>' +
        '</div>';

    container.innerHTML =
      '<div class="stack">' +
        /* KPI Strip */
        '<div class="grid-3">' +
          '<div class="kpi-card">' +
            '<div class="kpi-top"><span>Total Spent</span><div class="kpi-icon" style="background:var(--warm-soft);color:var(--warm);">' + icons.svg('receipt') + '</div></div>' +
            '<div class="kpi-value">' + ui.esc(ui.formatMoney(summary.totalSpent)) + '</div>' +
            '<div class="kpi-meta">' + allExpenses.length + ' logged transaction' + (allExpenses.length === 1 ? '' : 's') + '</div>' +
          '</div>' +
          '<div class="kpi-card">' +
            '<div class="kpi-top"><span>Budget Left</span><div class="kpi-icon" style="background:var(--accent-soft);color:var(--accent);">' + icons.svg('wallet') + '</div></div>' +
            '<div class="kpi-value ' + (summary.remaining < 0 ? 'text-danger' : 'text-success') + '">' + ui.esc(ui.formatMoney(summary.remaining)) + '</div>' +
            '<div class="kpi-meta">' + summary.pctUsed + '% of ' + ui.esc(ui.formatMoney(summary.totalBudget)) + ' target</div>' +
          '</div>' +
          '<div class="kpi-card">' +
            '<div class="kpi-top"><span>Avg Expense</span><div class="kpi-icon" style="background:var(--info-soft);color:var(--info);">' + icons.svg('sliders') + '</div></div>' +
            '<div class="kpi-value">' + ui.esc(ui.formatMoney(avgExp)) + '</div>' +
            '<div class="kpi-meta">Showing ' + ui.esc(ui.formatMoney(filteredSum)) + ' in table</div>' +
          '</div>' +
        '</div>' +

        /* Spending vs Plan Card */
        '<div class="card">' +
          '<div class="card-header">' +
            '<div>' +
              '<div class="card-title">Category Spend vs. Target</div>' +
              '<div class="card-subtitle">Live comparison with your Budget Calculator targets</div>' +
            '</div>' +
          '</div>' +
          '<div class="grid-2" style="gap:14px 28px;">' + catBarsHtml + '</div>' +
        '</div>' +

        /* Expense Log Card */
        '<div class="card">' +
          '<div class="toolbar" style="margin-bottom:14px;">' +
            '<div class="row-wrap" style="flex:1;min-width:240px;">' +
              '<div class="input-with-icon" style="max-width:250px;width:100%;">' +
                icons.svg('search') +
                '<input id="exp-search" class="input" placeholder="Search description or card..." value="' + ui.esc(searchQuery) + '">' +
              '</div>' +
              '<select id="exp-cat-filter" class="select" style="width:auto;min-width:140px;">' +
                '<option value="all"' + (filterCat === 'all' ? ' selected' : '') + '>All Categories</option>' +
                Object.keys(data.CATEGORIES).map(function (id) {
                  return '<option value="' + id + '"' + (filterCat === id ? ' selected' : '') + '>' + ui.esc(data.CATEGORIES[id].label) + '</option>';
                }).join('') +
              '</select>' +
              '<select id="exp-sort" class="select" style="width:auto;min-width:150px;">' +
                '<option value="date-desc"' + (sortBy === 'date-desc' ? ' selected' : '') + '>Newest First</option>' +
                '<option value="date-asc"' + (sortBy === 'date-asc' ? ' selected' : '') + '>Oldest First</option>' +
                '<option value="amount-desc"' + (sortBy === 'amount-desc' ? ' selected' : '') + '>Highest Amount</option>' +
                '<option value="amount-asc"' + (sortBy === 'amount-asc' ? ' selected' : '') + '>Lowest Amount</option>' +
              '</select>' +
            '</div>' +
            '<div class="row-wrap">' +
              '<button type="button" class="btn btn-secondary btn-sm" id="export-csv-btn">' + icons.svg('download') + ' Export CSV</button>' +
              '<button type="button" class="btn btn-primary btn-sm" id="add-exp-btn">' + icons.svg('plus') + ' Log Expense</button>' +
            '</div>' +
          '</div>' +
          tableHtml +
        '</div>' +
      '</div>';

    const searchInput = container.querySelector('#exp-search');
    searchInput.addEventListener('input', function () {
      searchQuery = searchInput.value;
      app.render();
      const ref = document.getElementById('exp-search');
      if (ref) { ref.focus(); ref.setSelectionRange(ref.value.length, ref.value.length); }
    });

    container.querySelector('#exp-cat-filter').addEventListener('change', function (e) {
      filterCat = e.target.value;
      app.render();
    });
    container.querySelector('#exp-sort').addEventListener('change', function (e) {
      sortBy = e.target.value;
      app.render();
    });

    container.querySelector('#add-exp-btn').addEventListener('click', function () { openExpenseModal(null); });
    const emptyAdd = container.querySelector('#empty-add-exp');
    if (emptyAdd) emptyAdd.addEventListener('click', function () { openExpenseModal(null); });

    container.querySelector('#export-csv-btn').addEventListener('click', function () {
      exportCsv(trip, allExpenses);
      ui.toast('Exported expenses to CSV');
    });

    container.querySelectorAll('[data-edit-exp]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        const exp = allExpenses.find(function (x) { return x.id === btn.dataset.editExp; });
        if (exp) openExpenseModal(exp);
      });
    });

    container.querySelectorAll('[data-del-exp]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        const exp = allExpenses.find(function (x) { return x.id === btn.dataset.delExp; });
        if (!exp) return;
        ui.confirmDialog('Delete Expense', 'Remove "' + exp.title + '" (' + ui.formatMoney(exp.amount) + ')?', function () {
          store.mutate(function (s) {
            s.expenses = s.expenses.filter(function (x) { return x.id !== exp.id; });
          });
          ui.toast('Expense deleted');
        });
      });
    });
  };
})();
