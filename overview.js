(function () {
  window.AdrianaViews = window.AdrianaViews || {};

  window.AdrianaViews.overview = function (container, app) {
    const store = window.AdrianaStore;
    const ui = window.AdrianaUI;
    const icons = window.AdrianaIcons;
    const data = window.AdrianaData;

    const state = store.getState();
    const trip = store.getActiveTrip();
    const summary = store.getTripBudgetSummary(trip);
    const expenses = store.getTripExpenses(trip.id).slice().sort(function (a, b) { return (b.date || '').localeCompare(a.date || ''); });
    const bookings = store.getTripBookings(trip.id).slice().sort(function (a, b) { return (a.date || '').localeCompare(b.date || ''); });
    const activitiesCount = (trip.days || []).reduce(function (sum, d) { return sum + (d.activities || []).length; }, 0);
    const countdown = ui.daysUntil(trip.startDate);
    const confirmedCount = bookings.filter(function (b) { return b.status === 'confirmed'; }).length;
    const attentionCount = bookings.filter(function (b) { return b.status === 'pending' || b.status === 'action'; }).length;

    const eyebrowText = countdown === null
      ? 'Upcoming Journey'
      : countdown > 0
        ? countdown + ' days until departure'
        : countdown === 0
          ? 'Departing today!'
          : 'Past trip archive';

    const pctBarCls = summary.pctUsed > 100 ? 'danger' : summary.pctUsed > 82 ? 'warning' : 'success';

    const tripCardsHtml = state.trips.map(function (t) {
      const activeCls = t.id === trip.id ? ' active' : '';
      return (
        '<button type="button" class="trip-card-mini' + activeCls + '" data-select-trip="' + ui.esc(t.id) + '">' +
          (t.cover
            ? '<img class="trip-thumb" src="' + ui.esc(t.cover) + '" alt="' + ui.esc(t.name) + '" onerror="this.style.display=\'none\'">'
            : '<div class="trip-thumb" style="background:' + ui.fallbackCover(t.id) + '"></div>') +
          '<div style="min-width:0;flex:1;">' +
            '<div class="fw-600" style="font-size:13px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">' + ui.esc(t.name) + '</div>' +
            '<div class="text-muted" style="font-size:11.5px;">' + ui.esc(ui.formatDateRange(t.startDate, t.endDate)) + '</div>' +
          '</div>' +
        '</button>'
      );
    }).join('');

    const upcomingDay = (trip.days || [])[0];
    const upcomingActsHtml = upcomingDay && upcomingDay.activities.length
      ? upcomingDay.activities.slice(0, 4).map(function (act) {
          const cat = data.CATEGORIES[act.category] || data.CATEGORIES.other;
          return (
            '<div class="mini-list-item">' +
              '<div class="row" style="min-width:0;flex:1;">' +
                '<span class="mono fw-600" style="font-size:12px;color:var(--accent);min-width:46px;">' + ui.esc(act.time || '—') + '</span>' +
                '<div style="min-width:0;">' +
                  '<div class="fw-600" style="font-size:13.5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">' + ui.esc(act.title) + '</div>' +
                  '<div class="text-muted" style="font-size:12px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">' + ui.esc(act.location || 'Location TBD') + '</div>' +
                '</div>' +
              '</div>' +
              '<span class="badge ' + cat.badge + '">' + ui.esc(cat.label) + '</span>' +
            '</div>'
          );
        }).join('')
      : '<p class="text-muted" style="font-size:13px;">No activities scheduled yet. Start building Day 1 in the Itinerary tab.</p>';

    const recentExpHtml = expenses.length
      ? expenses.slice(0, 4).map(function (exp) {
          const cat = data.CATEGORIES[exp.category] || data.CATEGORIES.other;
          return (
            '<div class="mini-list-item">' +
              '<div class="row" style="min-width:0;flex:1;">' +
                '<span class="cat-dot" style="background:' + cat.color + '"></span>' +
                '<div style="min-width:0;">' +
                  '<div class="fw-600" style="font-size:13px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">' + ui.esc(exp.title) + '</div>' +
                  '<div class="text-muted" style="font-size:11.5px;">' + ui.esc(ui.formatDateShort(exp.date)) + ' · ' + ui.esc(cat.label) + '</div>' +
                '</div>' +
              '</div>' +
              '<span class="fw-600 mono" style="font-size:13px;">' + ui.esc(ui.formatMoney(exp.amount)) + '</span>' +
            '</div>'
          );
        }).join('')
      : '<p class="text-muted" style="font-size:13px;">No expenses logged yet for this trip.</p>';

    const bookingsPreviewHtml = bookings.length
      ? bookings.slice(0, 4).map(function (bk) {
          const st = data.BOOKING_STATUSES[bk.status] || data.BOOKING_STATUSES.confirmed;
          const bt = data.BOOKING_TYPES[bk.type] || data.BOOKING_TYPES.activity;
          return (
            '<div class="mini-list-item">' +
              '<div class="row" style="min-width:0;flex:1;">' +
                '<div class="kpi-icon" style="background:var(--bg-surface-muted);color:' + bt.color + ';flex-shrink:0;">' + icons.svg(bt.icon) + '</div>' +
                '<div style="min-width:0;">' +
                  '<div class="fw-600" style="font-size:13px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">' + ui.esc(bk.title) + '</div>' +
                  '<div class="text-muted" style="font-size:11.5px;">' + ui.esc(ui.formatDateShort(bk.date)) + ' · <span class="mono">' + ui.esc(bk.confirmation || 'No code') + '</span></div>' +
                '</div>' +
              '</div>' +
              '<span class="badge ' + st.badge + '">' + ui.esc(st.label) + '</span>' +
            '</div>'
          );
        }).join('')
      : '<p class="text-muted" style="font-size:13px;">No bookings added yet.</p>';

    const donutSegments = Object.keys(data.CATEGORIES).map(function (catId) {
      return {
        value: summary.byCat[catId].planned,
        color: data.CATEGORIES[catId].color
      };
    });

    container.innerHTML =
      '<div class="stack">' +
        /* Hero Banner */
        '<section class="hero-card">' +
          (trip.cover ? '<img class="hero-bg" src="' + ui.esc(trip.cover) + '" alt="' + ui.esc(trip.name) + '" onerror="this.style.display=\'none\'">' : '') +
          '<div class="hero-scrim"></div>' +
          '<div class="hero-content">' +
            '<div>' +
              '<div class="hero-eyebrow">' + icons.svg('sparkles') + ' ' + ui.esc(eyebrowText) + '</div>' +
              '<h1 class="hero-title">' + ui.esc(trip.name) + '</h1>' +
              '<div class="hero-meta">' +
                '<span>' + icons.svg('mapPin') + ' ' + ui.esc(trip.destination || 'Destination TBD') + '</span>' +
                '<span>' + icons.svg('calendar') + ' ' + ui.esc(ui.formatDateRange(trip.startDate, trip.endDate)) + '</span>' +
                '<span>' + icons.svg('users') + ' ' + summary.travelers + ' traveler' + (summary.travelers > 1 ? 's' : '') + ' · ' + summary.daysCount + ' days</span>' +
              '</div>' +
            '</div>' +
            '<div class="hero-actions no-print">' +
              '<button type="button" class="btn hero-btn" id="hero-edit-trip">' + icons.svg('edit') + ' Edit Trip</button>' +
              '<button type="button" class="btn hero-btn-solid" id="hero-add-activity">' + icons.svg('plus') + ' Add Activity</button>' +
            '</div>' +
          '</div>' +
        '</section>' +

        /* KPI Strip */
        '<div class="grid-4">' +
          '<div class="kpi-card">' +
            '<div class="kpi-top"><span>Total Budget</span><div class="kpi-icon" style="background:var(--accent-soft);color:var(--accent);">' + icons.svg('wallet') + '</div></div>' +
            '<div class="kpi-value">' + ui.esc(ui.formatMoney(summary.totalBudget, true)) + '</div>' +
            '<div class="kpi-meta">' + ui.esc(ui.formatMoney(summary.perPersonBudget, true)) + ' / person · ' + ui.esc(ui.formatMoney(summary.perDayBudget, true)) + ' / day</div>' +
          '</div>' +
          '<div class="kpi-card">' +
            '<div class="kpi-top"><span>Spent So Far</span><div class="kpi-icon" style="background:var(--warm-soft);color:var(--warm);">' + icons.svg('receipt') + '</div></div>' +
            '<div class="kpi-value">' + ui.esc(ui.formatMoney(summary.totalSpent, true)) + '</div>' +
            '<div class="stack-sm" style="gap:6px;">' +
              '<div class="progress"><div class="progress-fill ' + pctBarCls + '" style="width:' + Math.min(100, summary.pctUsed) + '%"></div></div>' +
              '<div class="kpi-meta">' + summary.pctUsed + '% used · <strong class="' + (summary.remaining < 0 ? 'text-danger' : 'text-success') + '">' + ui.esc(ui.formatMoney(Math.abs(summary.remaining), true)) + (summary.remaining < 0 ? ' over' : ' left') + '</strong></div>' +
            '</div>' +
          '</div>' +
          '<div class="kpi-card">' +
            '<div class="kpi-top"><span>Itinerary</span><div class="kpi-icon" style="background:var(--success-soft);color:var(--success);">' + icons.svg('calendar') + '</div></div>' +
            '<div class="kpi-value">' + (trip.days || []).length + ' days</div>' +
            '<div class="kpi-meta">' + activitiesCount + ' planned stop' + (activitiesCount === 1 ? '' : 's') + ' &amp; moments</div>' +
          '</div>' +
          '<div class="kpi-card">' +
            '<div class="kpi-top"><span>Bookings</span><div class="kpi-icon" style="background:var(--info-soft);color:var(--info);">' + icons.svg('ticket') + '</div></div>' +
            '<div class="kpi-value">' + confirmedCount + '/' + bookings.length + '</div>' +
            '<div class="kpi-meta">' + (attentionCount > 0 ? '<span class="text-warning fw-600">' + attentionCount + ' needs attention</span>' : 'All reservations confirmed') + '</div>' +
          '</div>' +
        '</div>' +

        /* Main Two-Column Dashboard */
        '<div class="grid-main-side">' +
          '<div class="stack">' +
            /* Trip Notes + Day 1 Preview */
            '<div class="card">' +
              '<div class="card-header">' +
                '<div>' +
                  '<div class="card-title">' + (upcomingDay ? 'Day 1 · ' + ui.esc(upcomingDay.title) : 'Itinerary Preview') + '</div>' +
                  '<div class="card-subtitle">' + (upcomingDay ? ui.esc(ui.formatDateShort(upcomingDay.date)) : 'Plan your days smoothly') + '</div>' +
                '</div>' +
                '<button type="button" class="btn btn-secondary btn-sm" data-nav="itinerary">Open Itinerary ' + icons.svg('arrowRight') + '</button>' +
              '</div>' +
              upcomingActsHtml +
            '</div>' +

            /* Bookings Snapshot */
            '<div class="card">' +
              '<div class="card-header">' +
                '<div>' +
                  '<div class="card-title">Upcoming Reservations</div>' +
                  '<div class="card-subtitle">Confirmation codes and status at a glance</div>' +
                '</div>' +
                '<button type="button" class="btn btn-secondary btn-sm" data-nav="bookings">Manage Bookings ' + icons.svg('arrowRight') + '</button>' +
              '</div>' +
              bookingsPreviewHtml +
            '</div>' +
          '</div>' +

          '<div class="stack">' +
            /* Mini Budget Allocation Donut */
            '<div class="card">' +
              '<div class="card-header">' +
                '<div>' +
                  '<div class="card-title">Budget Mix</div>' +
                  '<div class="card-subtitle">Planned allocation by category</div>' +
                '</div>' +
                '<button type="button" class="btn btn-secondary btn-sm" data-nav="budget">Calculator</button>' +
              '</div>' +
              ui.buildDonutSvg(donutSegments, 'Remaining', ui.formatMoney(summary.remaining, true)) +
              '<div class="legend-list" style="margin-top:14px;">' +
                Object.keys(data.CATEGORIES).filter(function (id) { return summary.byCat[id].planned > 0; }).slice(0, 5).map(function (id) {
                  const cat = data.CATEGORIES[id];
                  return (
                    '<div class="legend-item">' +
                      '<span class="row" style="gap:8px;"><span class="cat-dot" style="background:' + cat.color + '"></span>' + ui.esc(cat.label) + '</span>' +
                      '<span class="fw-600 mono">' + ui.esc(ui.formatMoney(summary.byCat[id].planned, true)) + '</span>' +
                    '</div>'
                  );
                }).join('') +
              '</div>' +
            '</div>' +

            /* Recent Expenses */
            '<div class="card">' +
              '<div class="card-header">' +
                '<div>' +
                  '<div class="card-title">Recent Expenses</div>' +
                  '<div class="card-subtitle">' + expenses.length + ' logged item' + (expenses.length === 1 ? '' : 's') + '</div>' +
                '</div>' +
                '<button type="button" class="btn btn-secondary btn-sm" data-nav="expenses">Track All</button>' +
              '</div>' +
              recentExpHtml +
            '</div>' +

            /* Your Trips Switcher */
            '<div class="card">' +
              '<div class="card-header">' +
                '<div>' +
                  '<div class="card-title">Your Trips</div>' +
                  '<div class="card-subtitle">' + state.trips.length + ' active plan' + (state.trips.length === 1 ? '' : 's') + '</div>' +
                '</div>' +
                '<button type="button" class="btn btn-primary btn-sm" id="ov-new-trip">' + icons.svg('plus') + ' New Trip</button>' +
              '</div>' +
              '<div class="stack-sm">' + tripCardsHtml + '</div>' +
            '</div>' +
          '</div>' +
        '</div>' +
      '</div>';

    container.querySelectorAll('[data-nav]').forEach(function (btn) {
      btn.addEventListener('click', function () { app.navigate(btn.dataset.nav); });
    });

    container.querySelectorAll('[data-select-trip]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        store.mutate(function (s) { s.activeTripId = btn.dataset.selectTrip; });
        ui.toast('Switched active trip');
      });
    });

    container.querySelector('#hero-edit-trip').addEventListener('click', function () {
      app.openTripModal(trip);
    });
    container.querySelector('#ov-new-trip').addEventListener('click', function () {
      app.openTripModal(null);
    });
    container.querySelector('#hero-add-activity').addEventListener('click', function () {
      app.navigate('itinerary');
      setTimeout(function () {
        if (typeof window.AdrianaViews.openActivityModal === 'function') {
          window.AdrianaViews.openActivityModal(null, null);
        }
      }, 30);
    });
  };
})();
