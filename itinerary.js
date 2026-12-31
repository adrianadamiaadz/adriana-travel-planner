(function () {
  window.AdrianaViews = window.AdrianaViews || {};

  let selectedDayId = null;
  let filterCat = 'all';

  function openDayModal(existingDay, app) {
    const ui = window.AdrianaUI;
    const store = window.AdrianaStore;
    const trip = store.getActiveTrip();
    const isEdit = !!existingDay;

    let defaultDate = trip.startDate || '';
    if (!isEdit && trip.days && trip.days.length > 0) {
      const last = trip.days[trip.days.length - 1];
      if (last.date) {
        const d = new Date(last.date + 'T00:00:00');
        d.setDate(d.getDate() + 1);
        defaultDate = d.toISOString().slice(0, 10);
      }
    }

    ui.openModal({
      title: isEdit ? 'Edit Day' : 'Add Itinerary Day',
      body:
        '<form id="day-form" class="form-grid">' +
          '<div class="field full">' +
            '<label for="day-title">Day Theme / Title *</label>' +
            '<input id="day-title" class="input" required placeholder="e.g. Old Town Walk & Sunset Dinner" value="' + ui.esc(isEdit ? existingDay.title : '') + '">' +
          '</div>' +
          '<div class="field full">' +
            '<label for="day-date">Date</label>' +
            '<input id="day-date" type="date" class="input" value="' + ui.esc(isEdit ? existingDay.date : defaultDate) + '">' +
          '</div>' +
        '</form>',
      footer:
        '<button type="button" class="btn btn-secondary" data-close-modal>Cancel</button>' +
        '<button type="button" class="btn btn-primary" id="save-day-btn">' + (isEdit ? 'Save Changes' : 'Add Day') + '</button>',
      onOpen: function (el) {
        el.querySelector('#save-day-btn').addEventListener('click', function () {
          const title = el.querySelector('#day-title').value.trim();
          const date = el.querySelector('#day-date').value;
          if (!title) return;
          store.mutate(function (s) {
            const t = s.trips.find(function (x) { return x.id === trip.id; });
            if (isEdit) {
              const d = t.days.find(function (x) { return x.id === existingDay.id; });
              if (d) { d.title = title; d.date = date; }
            } else {
              const newId = store.uid('day');
              t.days.push({ id: newId, title: title, date: date, activities: [] });
              selectedDayId = newId;
            }
          });
          ui.closeModal();
          ui.toast(isEdit ? 'Day updated' : 'Day added to itinerary');
        });
      }
    });
  }

  function openActivityModal(existingAct, targetDayId) {
    const ui = window.AdrianaUI;
    const store = window.AdrianaStore;
    const data = window.AdrianaData;
    const trip = store.getActiveTrip();

    if (!trip.days || !trip.days.length) {
      ui.toast('Add a day first before adding activities', 'alert');
      return;
    }

    const dayId = targetDayId || selectedDayId || trip.days[0].id;
    const isEdit = !!existingAct;

    const dayOptions = trip.days.map(function (d, idx) {
      return '<option value="' + ui.esc(d.id) + '"' + (d.id === dayId ? ' selected' : '') + '>Day ' + (idx + 1) + ': ' + ui.esc(d.title) + '</option>';
    }).join('');

    const catOptions = Object.keys(data.CATEGORIES).map(function (id) {
      const c = data.CATEGORIES[id];
      const sel = (isEdit ? existingAct.category : 'activities') === id ? ' selected' : '';
      return '<option value="' + id + '"' + sel + '>' + ui.esc(c.label) + '</option>';
    }).join('');

    ui.openModal({
      title: isEdit ? 'Edit Activity' : 'Add Activity to Itinerary',
      body:
        '<form id="act-form" class="form-grid">' +
          '<div class="field full">' +
            '<label for="act-title">Activity Title *</label>' +
            '<input id="act-title" class="input" required placeholder="e.g. Morning visit to Kiyomizu-dera" value="' + ui.esc(isEdit ? existingAct.title : '') + '">' +
          '</div>' +
          '<div class="field">' +
            '<label for="act-day">Day</label>' +
            '<select id="act-day" class="select">' + dayOptions + '</select>' +
          '</div>' +
          '<div class="field">' +
            '<label for="act-cat">Category</label>' +
            '<select id="act-cat" class="select">' + catOptions + '</select>' +
          '</div>' +
          '<div class="field">' +
            '<label for="act-time">Start Time</label>' +
            '<input id="act-time" type="time" class="input" value="' + ui.esc(isEdit ? (existingAct.time || '10:00') : '10:00') + '">' +
          '</div>' +
          '<div class="field">' +
            '<label for="act-dur">Duration</label>' +
            '<input id="act-dur" class="input" placeholder="e.g. 90m or 2h" value="' + ui.esc(isEdit ? (existingAct.duration || '') : '90m') + '">' +
          '</div>' +
          '<div class="field">' +
            '<label for="act-loc">Location / Address</label>' +
            '<input id="act-loc" class="input" placeholder="Neighborhood, venue, or station" value="' + ui.esc(isEdit ? (existingAct.location || '') : '') + '">' +
          '</div>' +
          '<div class="field">' +
            '<label for="act-cost">Estimated Cost (USD)</label>' +
            '<input id="act-cost" type="number" min="0" step="1" class="input" placeholder="0" value="' + ui.esc(isEdit ? (existingAct.cost || 0) : 0) + '">' +
          '</div>' +
          '<div class="field full">' +
            '<label for="act-notes">Notes &amp; Tips</label>' +
            '<textarea id="act-notes" class="textarea" placeholder="Dress code, ticket tips, reservation details...">' + ui.esc(isEdit ? (existingAct.notes || '') : '') + '</textarea>' +
          '</div>' +
          (!isEdit ? (
            '<div class="field full">' +
              '<label class="checkbox-row"><input type="checkbox" id="act-log-expense"> Also record estimated cost as a logged expense</label>' +
            '</div>'
          ) : '') +
        '</form>',
      footer:
        '<button type="button" class="btn btn-secondary" data-close-modal>Cancel</button>' +
        '<button type="button" class="btn btn-primary" id="save-act-btn">' + (isEdit ? 'Save Changes' : 'Add Activity') + '</button>',
      onOpen: function (el) {
        el.querySelector('#save-act-btn').addEventListener('click', function () {
          const title = el.querySelector('#act-title').value.trim();
          if (!title) return;
          const destDayId = el.querySelector('#act-day').value;
          const payload = {
            id: isEdit ? existingAct.id : store.uid('act'),
            title: title,
            category: el.querySelector('#act-cat').value,
            time: el.querySelector('#act-time').value,
            duration: el.querySelector('#act-dur').value.trim(),
            location: el.querySelector('#act-loc').value.trim(),
            cost: Number(el.querySelector('#act-cost').value) || 0,
            notes: el.querySelector('#act-notes').value.trim()
          };
          const alsoExpense = !isEdit && el.querySelector('#act-log-expense') && el.querySelector('#act-log-expense').checked;

          store.mutate(function (s) {
            const t = s.trips.find(function (x) { return x.id === trip.id; });
            if (isEdit) {
              t.days.forEach(function (d) {
                d.activities = d.activities.filter(function (a) { return a.id !== existingAct.id; });
              });
            }
            const destDay = t.days.find(function (x) { return x.id === destDayId; }) || t.days[0];
            destDay.activities.push(payload);
            destDay.activities.sort(function (a, b) { return (a.time || '').localeCompare(b.time || ''); });
            selectedDayId = destDay.id;

            if (alsoExpense && payload.cost > 0) {
              s.expenses.push({
                id: store.uid('exp'),
                tripId: trip.id,
                date: destDay.date || new Date().toISOString().slice(0, 10),
                title: payload.title,
                category: payload.category,
                amount: payload.cost,
                method: 'Planned',
                notes: 'Added from itinerary'
              });
            }
          });
          ui.closeModal();
          ui.toast(isEdit ? 'Activity updated' : (alsoExpense ? 'Activity & expense saved' : 'Activity added'));
        });
      }
    });
  }

  window.AdrianaViews.openActivityModal = openActivityModal;

  window.AdrianaViews.itinerary = function (container, app) {
    const store = window.AdrianaStore;
    const ui = window.AdrianaUI;
    const icons = window.AdrianaIcons;
    const data = window.AdrianaData;
    const trip = store.getActiveTrip();
    const days = trip.days || [];

    if (!days.some(function (d) { return d.id === selectedDayId; })) {
      selectedDayId = days.length ? days[0].id : null;
    }

    const activeDay = days.find(function (d) { return d.id === selectedDayId; }) || null;
    const activeDayIdx = activeDay ? days.indexOf(activeDay) : -1;

    const totalTripCost = days.reduce(function (sum, d) {
      return sum + (d.activities || []).reduce(function (s, a) { return s + (Number(a.cost) || 0); }, 0);
    }, 0);

    const dayTabsHtml = days.map(function (d, idx) {
      const activeCls = d.id === selectedDayId ? ' active' : '';
      const count = (d.activities || []).length;
      return (
        '<button type="button" class="day-tab' + activeCls + '" data-day-id="' + ui.esc(d.id) + '">' +
          '<div style="min-width:0;flex:1;">' +
            '<div class="day-tab-num">Day ' + (idx + 1) + '</div>' +
            '<div class="day-tab-title">' + ui.esc(d.title) + '</div>' +
            '<div class="day-tab-date">' + ui.esc(ui.formatDateShort(d.date)) + ' · ' + count + ' stop' + (count === 1 ? '' : 's') + '</div>' +
          '</div>' +
        '</button>'
      );
    }).join('');

    let mainHtml = '';
    if (!activeDay) {
      mainHtml =
        '<div class="card empty-state">' +
          '<div class="empty-icon">' + icons.svg('calendar') + '</div>' +
          '<h3>No itinerary days yet</h3>' +
          '<p>Add your first day to start organizing morning walks, meals, trains, and reservations.</p>' +
          '<button type="button" class="btn btn-primary" id="empty-add-day">' + icons.svg('plus') + ' Add Day 1</button>' +
        '</div>';
    } else {
      const acts = (activeDay.activities || []).filter(function (a) {
        return filterCat === 'all' || a.category === filterCat;
      });
      const dayCost = (activeDay.activities || []).reduce(function (s, a) { return s + (Number(a.cost) || 0); }, 0);

      const chipBar =
        '<button type="button" class="chip' + (filterCat === 'all' ? ' active' : '') + '" data-filter-cat="all">All (' + activeDay.activities.length + ')</button>' +
        Object.keys(data.CATEGORIES).filter(function (id) {
          return activeDay.activities.some(function (a) { return a.category === id; });
        }).map(function (id) {
          const cat = data.CATEGORIES[id];
          return '<button type="button" class="chip' + (filterCat === id ? ' active' : '') + '" data-filter-cat="' + id + '">' + ui.esc(cat.label) + '</button>';
        }).join('');

      const listHtml = acts.length
        ? '<div class="timeline">' + acts.map(function (act, idx) {
            const cat = data.CATEGORIES[act.category] || data.CATEGORIES.other;
            const realIdx = activeDay.activities.indexOf(act);
            return (
              '<article class="activity-item">' +
                '<div class="activity-time-col">' +
                  '<span class="activity-time">' + ui.esc(act.time || 'Any') + '</span>' +
                  (act.duration ? '<span class="activity-duration">' + ui.esc(act.duration) + '</span>' : '') +
                '</div>' +
                '<div style="min-width:0;">' +
                  '<div class="row-wrap" style="gap:8px;margin-bottom:2px;">' +
                    '<div class="activity-title">' + ui.esc(act.title) + '</div>' +
                    '<span class="badge ' + cat.badge + '">' + icons.svg(cat.icon) + ' ' + ui.esc(cat.label) + '</span>' +
                  '</div>' +
                  '<div class="activity-meta">' +
                    (act.location ? '<span>' + icons.svg('mapPin') + ' ' + ui.esc(act.location) + '</span>' : '') +
                    (act.cost > 0 ? '<span>' + icons.svg('dollar') + ' Est. ' + ui.esc(ui.formatMoney(act.cost)) + '</span>' : '<span>Free / prepaid</span>') +
                  '</div>' +
                  (act.notes ? '<div class="activity-notes">' + ui.esc(act.notes) + '</div>' : '') +
                '</div>' +
                '<div class="activity-actions no-print">' +
                  (filterCat === 'all' && realIdx > 0 ? '<button type="button" class="btn-icon btn-icon-sm" data-move-up="' + ui.esc(act.id) + '" title="Move up">' + icons.svg('arrowUp') + '</button>' : '') +
                  (filterCat === 'all' && realIdx < activeDay.activities.length - 1 ? '<button type="button" class="btn-icon btn-icon-sm" data-move-down="' + ui.esc(act.id) + '" title="Move down">' + icons.svg('arrowDown') + '</button>' : '') +
                  '<button type="button" class="btn-icon btn-icon-sm" data-edit-act="' + ui.esc(act.id) + '" title="Edit">' + icons.svg('edit') + '</button>' +
                  '<button type="button" class="btn-icon btn-icon-sm" data-del-act="' + ui.esc(act.id) + '" title="Delete">' + icons.svg('trash') + '</button>' +
                '</div>' +
              '</article>'
            );
          }).join('') + '</div>'
        : '<div class="empty-state" style="padding:36px 16px;">' +
            '<div class="empty-icon">' + icons.svg('compass') + '</div>' +
            '<h3>No activities matching filter</h3>' +
            '<p>Add a restaurant, museum, train ride, or neighborhood stroll to flesh out this day.</p>' +
            '<button type="button" class="btn btn-primary btn-sm" id="empty-add-act">' + icons.svg('plus') + ' Add Activity</button>' +
          '</div>';

      mainHtml =
        '<div class="card">' +
          '<div class="card-header">' +
            '<div>' +
              '<div class="row" style="gap:8px;">' +
                '<span class="badge badge-accent">Day ' + (activeDayIdx + 1) + '</span>' +
                '<span class="text-muted" style="font-size:12.5px;">' + ui.esc(ui.formatDate(activeDay.date, { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })) + '</span>' +
              '</div>' +
              '<h2 class="card-title" style="font-size:22px;margin-top:6px;">' + ui.esc(activeDay.title) + '</h2>' +
              '<div class="card-subtitle">Estimated day cost: <strong>' + ui.esc(ui.formatMoney(dayCost)) + '</strong> · Trip itinerary total: ' + ui.esc(ui.formatMoney(totalTripCost)) + '</div>' +
            '</div>' +
            '<div class="row-wrap no-print">' +
              '<button type="button" class="btn btn-secondary btn-sm" id="edit-day-btn">' + icons.svg('edit') + ' Edit Day</button>' +
              '<button type="button" class="btn btn-ghost btn-sm" id="del-day-btn" title="Delete day">' + icons.svg('trash') + '</button>' +
              '<button type="button" class="btn btn-primary btn-sm" id="add-act-btn">' + icons.svg('plus') + ' Add Activity</button>' +
            '</div>' +
          '</div>' +
          '<div class="chip-bar no-print" style="margin-bottom:16px;">' + chipBar + '</div>' +
          listHtml +
        '</div>';
    }

    container.innerHTML =
      '<div class="stack">' +
        '<div class="toolbar no-print">' +
          '<div>' +
            '<div class="text-muted" style="font-size:12.5px;">Planning <strong>' + ui.esc(trip.name) + '</strong> · ' + days.length + ' day' + (days.length === 1 ? '' : 's') + '</div>' +
          '</div>' +
          '<div class="row-wrap">' +
            '<button type="button" class="btn btn-secondary btn-sm" id="print-itin-btn">' + icons.svg('printer') + ' Print View</button>' +
            '<button type="button" class="btn btn-primary btn-sm" id="add-day-btn">' + icons.svg('plus') + ' Add Day</button>' +
          '</div>' +
        '</div>' +
        '<div class="itinerary-layout">' +
          '<aside class="stack-sm">' +
            '<div class="day-list">' + dayTabsHtml + '</div>' +
          '</aside>' +
          '<div>' + mainHtml + '</div>' +
        '</div>' +
      '</div>';

    container.querySelector('#add-day-btn').addEventListener('click', function () { openDayModal(null, app); });
    const emptyAddDay = container.querySelector('#empty-add-day');
    if (emptyAddDay) emptyAddDay.addEventListener('click', function () { openDayModal(null, app); });

    container.querySelector('#print-itin-btn').addEventListener('click', function () { window.print(); });

    container.querySelectorAll('[data-day-id]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        selectedDayId = btn.dataset.dayId;
        filterCat = 'all';
        app.render();
      });
    });

    container.querySelectorAll('[data-filter-cat]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        filterCat = btn.dataset.filterCat;
        app.render();
      });
    });

    if (activeDay) {
      const addActBtn = container.querySelector('#add-act-btn');
      if (addActBtn) addActBtn.addEventListener('click', function () { openActivityModal(null, activeDay.id); });
      const emptyAddAct = container.querySelector('#empty-add-act');
      if (emptyAddAct) emptyAddAct.addEventListener('click', function () { openActivityModal(null, activeDay.id); });

      container.querySelector('#edit-day-btn').addEventListener('click', function () {
        openDayModal(activeDay, app);
      });

      container.querySelector('#del-day-btn').addEventListener('click', function () {
        ui.confirmDialog('Delete Day', 'Remove "' + activeDay.title + '" and all its scheduled activities?', function () {
          store.mutate(function (s) {
            const t = s.trips.find(function (x) { return x.id === trip.id; });
            t.days = t.days.filter(function (d) { return d.id !== activeDay.id; });
          });
          selectedDayId = null;
          ui.toast('Day deleted');
        });
      });

      container.querySelectorAll('[data-edit-act]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          const act = activeDay.activities.find(function (a) { return a.id === btn.dataset.editAct; });
          if (act) openActivityModal(act, activeDay.id);
        });
      });

      container.querySelectorAll('[data-del-act]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          const act = activeDay.activities.find(function (a) { return a.id === btn.dataset.delAct; });
          if (!act) return;
          ui.confirmDialog('Remove Activity', 'Delete "' + act.title + '" from this day?', function () {
            store.mutate(function (s) {
              const t = s.trips.find(function (x) { return x.id === trip.id; });
              const d = t.days.find(function (x) { return x.id === activeDay.id; });
              if (d) d.activities = d.activities.filter(function (a) { return a.id !== act.id; });
            });
            ui.toast('Activity removed');
          });
        });
      });

      container.querySelectorAll('[data-move-up]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          store.mutate(function (s) {
            const t = s.trips.find(function (x) { return x.id === trip.id; });
            const d = t.days.find(function (x) { return x.id === activeDay.id; });
            const idx = d.activities.findIndex(function (a) { return a.id === btn.dataset.moveUp; });
            if (idx > 0) {
              const tmp = d.activities[idx - 1];
              d.activities[idx - 1] = d.activities[idx];
              d.activities[idx] = tmp;
            }
          });
        });
      });

      container.querySelectorAll('[data-move-down]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          store.mutate(function (s) {
            const t = s.trips.find(function (x) { return x.id === trip.id; });
            const d = t.days.find(function (x) { return x.id === activeDay.id; });
            const idx = d.activities.findIndex(function (a) { return a.id === btn.dataset.moveDown; });
            if (idx >= 0 && idx < d.activities.length - 1) {
              const tmp = d.activities[idx + 1];
              d.activities[idx + 1] = d.activities[idx];
              d.activities[idx] = tmp;
            }
          });
        });
      });
    }
  };
})();
