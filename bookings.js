(function () {
  window.AdrianaViews = window.AdrianaViews || {};

  let typeFilter = 'all';
  let statusFilter = 'all';

  function openBookingModal(existing) {
    const ui = window.AdrianaUI;
    const store = window.AdrianaStore;
    const data = window.AdrianaData;
    const trip = store.getActiveTrip();
    const cur = data.CURRENCIES[store.getState().currency] || data.CURRENCIES.USD;
    const isEdit = !!existing;

    const typeOpts = Object.keys(data.BOOKING_TYPES).map(function (id) {
      const t = data.BOOKING_TYPES[id];
      return '<option value="' + id + '"' + ((isEdit ? existing.type : 'hotel') === id ? ' selected' : '') + '>' + ui.esc(t.label) + '</option>';
    }).join('');

    const statusOpts = Object.keys(data.BOOKING_STATUSES).map(function (id) {
      const st = data.BOOKING_STATUSES[id];
      return '<option value="' + id + '"' + ((isEdit ? existing.status : 'confirmed') === id ? ' selected' : '') + '>' + ui.esc(st.label) + '</option>';
    }).join('');

    const localPrice = isEdit ? Math.round((Number(existing.price) || 0) * cur.rate) : 0;

    ui.openModal({
      title: isEdit ? 'Edit Booking' : 'Add Booking / Reservation',
      large: true,
      body:
        '<form class="form-grid">' +
          '<div class="field full">' +
            '<label for="bk-title">Reservation Title *</label>' +
            '<input id="bk-title" class="input" required placeholder="e.g. Boutique Hotel, Flight NH7, Museum Ticket" value="' + ui.esc(isEdit ? existing.title : '') + '">' +
          '</div>' +
          '<div class="field">' +
            '<label for="bk-type">Type</label>' +
            '<select id="bk-type" class="select">' + typeOpts + '</select>' +
          '</div>' +
          '<div class="field">' +
            '<label for="bk-status">Status</label>' +
            '<select id="bk-status" class="select">' + statusOpts + '</select>' +
          '</div>' +
          '<div class="field">' +
            '<label for="bk-provider">Provider / Airline / Site</label>' +
            '<input id="bk-provider" class="input" placeholder="e.g. ANA, Booking.com, TableCheck" value="' + ui.esc(isEdit ? (existing.provider || '') : '') + '">' +
          '</div>' +
          '<div class="field">' +
            '<label for="bk-code">Confirmation Code</label>' +
            '<input id="bk-code" class="input mono" placeholder="e.g. ANA9K4L2" value="' + ui.esc(isEdit ? (existing.confirmation || '') : '') + '">' +
          '</div>' +
          '<div class="field">' +
            '<label for="bk-date">Start / Check-in Date</label>' +
            '<input id="bk-date" type="date" class="input" value="' + ui.esc(isEdit ? (existing.date || '') : (trip.startDate || '')) + '">' +
          '</div>' +
          '<div class="field">' +
            '<label for="bk-end">End / Check-out Date</label>' +
            '<input id="bk-end" type="date" class="input" value="' + ui.esc(isEdit ? (existing.endDate || '') : '') + '">' +
          '</div>' +
          '<div class="field">' +
            '<label for="bk-time">Time Window</label>' +
            '<input id="bk-time" class="input" placeholder="e.g. 14:00 or Check-in 15:00" value="' + ui.esc(isEdit ? (existing.time || '') : '') + '">' +
          '</div>' +
          '<div class="field">' +
            '<label for="bk-price">Total Price (' + ui.esc(cur.code) + ')</label>' +
            '<input id="bk-price" type="number" min="0" class="input mono" value="' + ui.esc(localPrice) + '">' +
          '</div>' +
          '<div class="field full">' +
            '<label for="bk-loc">Address / Terminal / Pier</label>' +
            '<input id="bk-loc" class="input" placeholder="Full address or meeting point" value="' + ui.esc(isEdit ? (existing.location || '') : '') + '">' +
          '</div>' +
          '<div class="field full">' +
            '<label for="bk-notes">Notes, Cancellation Policy &amp; Seat Info</label>' +
            '<textarea id="bk-notes" class="textarea" placeholder="Free cancellation deadline, luggage limits, dietary notes...">' + ui.esc(isEdit ? (existing.notes || '') : '') + '</textarea>' +
          '</div>' +
        '</form>',
      footer:
        '<button type="button" class="btn btn-secondary" data-close-modal>Cancel</button>' +
        '<button type="button" class="btn btn-primary" id="save-bk-btn">' + (isEdit ? 'Save Changes' : 'Save Booking') + '</button>',
      onOpen: function (el) {
        el.querySelector('#save-bk-btn').addEventListener('click', function () {
          const title = el.querySelector('#bk-title').value.trim();
          if (!title) return;
          const localVal = Number(el.querySelector('#bk-price').value) || 0;
          const payload = {
            id: isEdit ? existing.id : store.uid('bk'),
            tripId: trip.id,
            title: title,
            type: el.querySelector('#bk-type').value,
            status: el.querySelector('#bk-status').value,
            provider: el.querySelector('#bk-provider').value.trim(),
            confirmation: el.querySelector('#bk-code').value.trim().toUpperCase(),
            date: el.querySelector('#bk-date').value,
            endDate: el.querySelector('#bk-end').value,
            time: el.querySelector('#bk-time').value.trim(),
            price: Math.round(localVal / cur.rate),
            location: el.querySelector('#bk-loc').value.trim(),
            notes: el.querySelector('#bk-notes').value.trim()
          };
          store.mutate(function (s) {
            if (isEdit) {
              const idx = s.bookings.findIndex(function (b) { return b.id === existing.id; });
              if (idx >= 0) s.bookings[idx] = payload;
            } else {
              s.bookings.push(payload);
            }
          });
          ui.closeModal();
          ui.toast(isEdit ? 'Booking updated' : 'Booking added to vault');
        });
      }
    });
  }

  window.AdrianaViews.bookings = function (container, app) {
    const store = window.AdrianaStore;
    const ui = window.AdrianaUI;
    const icons = window.AdrianaIcons;
    const data = window.AdrianaData;

    const trip = store.getActiveTrip();
    const allBookings = store.getTripBookings(trip.id).slice().sort(function (a, b) {
      return (a.date || '').localeCompare(b.date || '');
    });

    const confirmedCount = allBookings.filter(function (b) { return b.status === 'confirmed'; }).length;
    const pendingCount = allBookings.filter(function (b) { return b.status === 'pending' || b.status === 'action'; }).length;
    const totalCommitted = allBookings.filter(function (b) { return b.status !== 'cancelled'; }).reduce(function (s, b) { return s + (Number(b.price) || 0); }, 0);

    const filtered = allBookings.filter(function (b) {
      if (typeFilter !== 'all' && b.type !== typeFilter) return false;
      if (statusFilter !== 'all' && b.status !== statusFilter) return false;
      return true;
    });

    const cardsHtml = filtered.length
      ? '<div class="booking-grid">' + filtered.map(function (b) {
          const bt = data.BOOKING_TYPES[b.type] || data.BOOKING_TYPES.activity;
          const st = data.BOOKING_STATUSES[b.status] || data.BOOKING_STATUSES.confirmed;
          return (
            '<article class="booking-card" data-type="' + ui.esc(b.type) + '">' +
              '<div class="row-between" style="align-items:flex-start;">' +
                '<div class="row" style="gap:10px;min-width:0;">' +
                  '<div class="kpi-icon" style="background:var(--bg-surface-muted);color:' + bt.color + ';flex-shrink:0;">' + icons.svg(bt.icon) + '</div>' +
                  '<div style="min-width:0;">' +
                    '<div class="text-muted" style="font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:0.06em;">' + ui.esc(bt.label) + (b.provider ? ' · ' + ui.esc(b.provider) : '') + '</div>' +
                    '<h3 style="font-size:15px;font-weight:700;margin-top:1px;">' + ui.esc(b.title) + '</h3>' +
                  '</div>' +
                '</div>' +
                '<span class="badge ' + st.badge + '">' + ui.esc(st.label) + '</span>' +
              '</div>' +

              '<div class="booking-code-box">' +
                '<span class="text-muted" style="font-weight:600;">CONFIRMATION</span>' +
                '<div class="row" style="gap:6px;">' +
                  '<span class="booking-code">' + ui.esc(b.confirmation || '—') + '</span>' +
                  (b.confirmation ? '<button type="button" class="btn-icon btn-icon-sm" data-copy-code="' + ui.esc(b.confirmation) + '" title="Copy code">' + icons.svg('copy') + '</button>' : '') +
                '</div>' +
              '</div>' +

              '<div class="booking-details-grid">' +
                '<div>' +
                  '<div class="booking-detail-label">Date</div>' +
                  '<div class="booking-detail-value">' + ui.esc(b.endDate && b.endDate !== b.date ? ui.formatDateRange(b.date, b.endDate) : ui.formatDateShort(b.date)) + '</div>' +
                '</div>' +
                '<div>' +
                  '<div class="booking-detail-label">Time / Check-in</div>' +
                  '<div class="booking-detail-value">' + ui.esc(b.time || 'Flexible') + '</div>' +
                '</div>' +
                '<div style="grid-column:1 / -1;">' +
                  '<div class="booking-detail-label">Location</div>' +
                  '<div class="booking-detail-value">' + ui.esc(b.location || 'See notes') + '</div>' +
                '</div>' +
              '</div>' +

              (b.notes ? '<div class="activity-notes" style="margin-top:0;">' + ui.esc(b.notes) + '</div>' : '') +

              '<div class="row-between" style="padding-top:8px;border-top:1px solid var(--border);margin-top:auto;">' +
                '<div class="fw-600 mono" style="font-size:14.5px;">' + ui.esc(ui.formatMoney(b.price)) + '</div>' +
                '<div class="row" style="gap:4px;">' +
                  '<select class="select" data-quick-status="' + ui.esc(b.id) + '" style="width:auto;padding:4px 8px;font-size:12px;">' +
                    Object.keys(data.BOOKING_STATUSES).map(function (sid) {
                      return '<option value="' + sid + '"' + (b.status === sid ? ' selected' : '') + '>' + ui.esc(data.BOOKING_STATUSES[sid].label) + '</option>';
                    }).join('') +
                  '</select>' +
                  '<button type="button" class="btn-icon btn-icon-sm" data-edit-bk="' + ui.esc(b.id) + '" title="Edit">' + icons.svg('edit') + '</button>' +
                  '<button type="button" class="btn-icon btn-icon-sm" data-del-bk="' + ui.esc(b.id) + '" title="Delete">' + icons.svg('trash') + '</button>' +
                '</div>' +
              '</div>' +
            '</article>'
          );
        }).join('') + '</div>'
      : '<div class="card empty-state">' +
          '<div class="empty-icon">' + icons.svg('ticket') + '</div>' +
          '<h3>No bookings in this view</h3>' +
          '<p>Keep flights, boutique stays, rail tickets, tours, and dining confirmation codes neatly organized here.</p>' +
          '<button type="button" class="btn btn-primary" id="empty-add-bk">' + icons.svg('plus') + ' Add Booking</button>' +
        '</div>';

    container.innerHTML =
      '<div class="stack">' +
        /* KPI Row */
        '<div class="grid-3">' +
          '<div class="kpi-card">' +
            '<div class="kpi-top"><span>Confirmed</span><div class="kpi-icon" style="background:var(--success-soft);color:var(--success);">' + icons.svg('checkCircle') + '</div></div>' +
            '<div class="kpi-value">' + confirmedCount + ' <span class="text-muted" style="font-size:18px;">/ ' + allBookings.length + '</span></div>' +
            '<div class="kpi-meta">Ready for departure</div>' +
          '</div>' +
          '<div class="kpi-card">' +
            '<div class="kpi-top"><span>Needs Follow-Up</span><div class="kpi-icon" style="background:var(--warning-soft);color:var(--warning);">' + icons.svg('alert') + '</div></div>' +
            '<div class="kpi-value">' + pendingCount + '</div>' +
            '<div class="kpi-meta">' + (pendingCount > 0 ? 'Pending or action needed' : 'Everything looks locked in!') + '</div>' +
          '</div>' +
          '<div class="kpi-card">' +
            '<div class="kpi-top"><span>Total Committed</span><div class="kpi-icon" style="background:var(--info-soft);color:var(--info);">' + icons.svg('wallet') + '</div></div>' +
            '<div class="kpi-value">' + ui.esc(ui.formatMoney(totalCommitted)) + '</div>' +
            '<div class="kpi-meta">Across active reservations</div>' +
          '</div>' +
        '</div>' +

        /* Filter Toolbar */
        '<div class="toolbar">' +
          '<div class="chip-bar">' +
            '<button type="button" class="chip' + (typeFilter === 'all' ? ' active' : '') + '" data-bk-type="all">All (' + allBookings.length + ')</button>' +
            Object.keys(data.BOOKING_TYPES).map(function (id) {
              const t = data.BOOKING_TYPES[id];
              return '<button type="button" class="chip' + (typeFilter === id ? ' active' : '') + '" data-bk-type="' + id + '">' + icons.svg(t.icon) + ' ' + ui.esc(t.label) + '</button>';
            }).join('') +
          '</div>' +
          '<div class="row-wrap">' +
            '<select id="bk-status-filter" class="select" style="width:auto;min-width:140px;">' +
              '<option value="all"' + (statusFilter === 'all' ? ' selected' : '') + '>All Statuses</option>' +
              Object.keys(data.BOOKING_STATUSES).map(function (id) {
                return '<option value="' + id + '"' + (statusFilter === id ? ' selected' : '') + '>' + ui.esc(data.BOOKING_STATUSES[id].label) + '</option>';
              }).join('') +
            '</select>' +
            '<button type="button" class="btn btn-primary btn-sm" id="add-bk-btn">' + icons.svg('plus') + ' Add Booking</button>' +
          '</div>' +
        '</div>' +

        cardsHtml +
      '</div>';

    container.querySelectorAll('[data-bk-type]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        typeFilter = btn.dataset.bkType;
        app.render();
      });
    });

    container.querySelector('#bk-status-filter').addEventListener('change', function (e) {
      statusFilter = e.target.value;
      app.render();
    });

    container.querySelector('#add-bk-btn').addEventListener('click', function () { openBookingModal(null); });
    const emptyAdd = container.querySelector('#empty-add-bk');
    if (emptyAdd) emptyAdd.addEventListener('click', function () { openBookingModal(null); });

    container.querySelectorAll('[data-copy-code]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        const code = btn.dataset.copyCode;
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(code).then(function () {
            ui.toast('Copied code ' + code, 'copy');
          }).catch(function () {
            ui.toast('Code: ' + code, 'copy');
          });
        } else {
          ui.toast('Code: ' + code, 'copy');
        }
      });
    });

    container.querySelectorAll('[data-quick-status]').forEach(function (sel) {
      sel.addEventListener('change', function () {
        const id = sel.dataset.quickStatus;
        store.mutate(function (s) {
          const b = s.bookings.find(function (x) { return x.id === id; });
          if (b) b.status = sel.value;
        });
        ui.toast('Booking status updated');
      });
    });

    container.querySelectorAll('[data-edit-bk]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        const b = allBookings.find(function (x) { return x.id === btn.dataset.editBk; });
        if (b) openBookingModal(b);
      });
    });

    container.querySelectorAll('[data-del-bk]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        const b = allBookings.find(function (x) { return x.id === btn.dataset.delBk; });
        if (!b) return;
        ui.confirmDialog('Delete Booking', 'Remove "' + b.title + '" from your bookings vault?', function () {
          store.mutate(function (s) {
            s.bookings = s.bookings.filter(function (x) { return x.id !== b.id; });
          });
          ui.toast('Booking removed');
        });
      });
    });
  };
})();
