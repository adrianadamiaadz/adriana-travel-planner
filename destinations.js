(function () {
  window.AdrianaViews = window.AdrianaViews || {};

  let searchQuery = '';
  let statusFilter = 'all';
  let onlyFavs = false;

  function openDestModal(existing) {
    const ui = window.AdrianaUI;
    const store = window.AdrianaStore;
    const isEdit = !!existing;
    const statuses = ['Wishlist', 'Planned', 'Visited'];
    const regions = ['Europe', 'Asia', 'Americas', 'Oceania', 'Africa & ME'];

    const presetImages = [
      { label: 'No photo (gradient)', value: '' },
      { label: 'Kyoto Blossoms', value: 'assets/kyoto.jpg' },
      { label: 'Amalfi Coast', value: 'assets/amalfi.jpg' },
      { label: 'Lisbon Alfama', value: 'assets/lisbon.jpg' },
      { label: 'Santorini Caldera', value: 'assets/santorini.jpg' }
    ];

    ui.openModal({
      title: isEdit ? 'Edit Saved Destination' : 'Save a New Destination',
      body:
        '<form class="form-grid">' +
          '<div class="field">' +
            '<label for="d-name">Destination Name *</label>' +
            '<input id="d-name" class="input" required placeholder="e.g. Lisbon" value="' + ui.esc(isEdit ? existing.name : '') + '">' +
          '</div>' +
          '<div class="field">' +
            '<label for="d-country">Country *</label>' +
            '<input id="d-country" class="input" required placeholder="e.g. Portugal" value="' + ui.esc(isEdit ? existing.country : '') + '">' +
          '</div>' +
          '<div class="field">' +
            '<label for="d-region">Region</label>' +
            '<select id="d-region" class="select">' +
              regions.map(function (r) { return '<option value="' + r + '"' + ((isEdit ? existing.region : 'Europe') === r ? ' selected' : '') + '>' + r + '</option>'; }).join('') +
            '</select>' +
          '</div>' +
          '<div class="field">' +
            '<label for="d-status">Status</label>' +
            '<select id="d-status" class="select">' +
              statuses.map(function (st) { return '<option value="' + st + '"' + ((isEdit ? existing.status : 'Wishlist') === st ? ' selected' : '') + '>' + st + '</option>'; }).join('') +
            '</select>' +
          '</div>' +
          '<div class="field">' +
            '<label for="d-season">Best Season</label>' +
            '<input id="d-season" class="input" placeholder="e.g. Apr – Jun" value="' + ui.esc(isEdit ? (existing.bestSeason || '') : '') + '">' +
          '</div>' +
          '<div class="field">' +
            '<label for="d-budget">Est. Daily Budget (USD)</label>' +
            '<input id="d-budget" type="number" min="0" class="input" placeholder="150" value="' + ui.esc(isEdit ? (existing.estBudget || 0) : 150) + '">' +
          '</div>' +
          '<div class="field">' +
            '<label for="d-rating">Interest Rating (1–5)</label>' +
            '<input id="d-rating" type="number" min="1" max="5" step="0.1" class="input" value="' + ui.esc(isEdit ? (existing.rating || 4.5) : 4.8) + '">' +
          '</div>' +
          '<div class="field">' +
            '<label for="d-image">Cover Image (optional)</label>' +
            '<select id="d-image" class="select">' +
              presetImages.map(function (p) { return '<option value="' + p.value + '"' + ((isEdit ? (existing.image || '') : '') === p.value ? ' selected' : '') + '>' + p.label + '</option>'; }).join('') +
            '</select>' +
          '</div>' +
          '<div class="field full">' +
            '<label for="d-tags">Tags (comma separated)</label>' +
            '<input id="d-tags" class="input" placeholder="Food, Coastal, Architecture" value="' + ui.esc(isEdit ? (existing.tags || []).join(', ') : '') + '">' +
          '</div>' +
          '<div class="field full">' +
            '<label for="d-notes">Notes &amp; Must-Sees</label>' +
            '<textarea id="d-notes" class="textarea" placeholder="Neighborhoods to stay in, dream restaurants, viewpoints...">' + ui.esc(isEdit ? (existing.notes || '') : '') + '</textarea>' +
          '</div>' +
        '</form>',
      footer:
        '<button type="button" class="btn btn-secondary" data-close-modal>Cancel</button>' +
        '<button type="button" class="btn btn-primary" id="save-dest-btn">' + (isEdit ? 'Save Changes' : 'Save Destination') + '</button>',
      onOpen: function (el) {
        el.querySelector('#save-dest-btn').addEventListener('click', function () {
          const name = el.querySelector('#d-name').value.trim();
          const country = el.querySelector('#d-country').value.trim();
          if (!name || !country) return;
          const tags = el.querySelector('#d-tags').value.split(',').map(function (s) { return s.trim(); }).filter(Boolean);
          const payload = {
            id: isEdit ? existing.id : store.uid('dest'),
            name: name,
            country: country,
            region: el.querySelector('#d-region').value,
            status: el.querySelector('#d-status').value,
            bestSeason: el.querySelector('#d-season').value.trim(),
            estBudget: Number(el.querySelector('#d-budget').value) || 0,
            rating: Math.min(5, Math.max(1, Number(el.querySelector('#d-rating').value) || 4.5)),
            image: el.querySelector('#d-image').value,
            tags: tags,
            notes: el.querySelector('#d-notes').value.trim(),
            favorite: isEdit ? !!existing.favorite : false
          };

          store.mutate(function (s) {
            if (isEdit) {
              const idx = s.destinations.findIndex(function (d) { return d.id === existing.id; });
              if (idx >= 0) s.destinations[idx] = payload;
            } else {
              s.destinations.unshift(payload);
            }
          });
          ui.closeModal();
          ui.toast(isEdit ? 'Destination updated' : name + ' saved to your vault');
        });
      }
    });
  }

  function openAddToTripModal(dest, app) {
    const ui = window.AdrianaUI;
    const store = window.AdrianaStore;
    const trip = store.getActiveTrip();

    if (!trip.days || !trip.days.length) {
      ui.toast('Add a day to your active trip first', 'alert');
      return;
    }

    const dayOpts = trip.days.map(function (d, idx) {
      return '<option value="' + ui.esc(d.id) + '">Day ' + (idx + 1) + ': ' + ui.esc(d.title) + '</option>';
    }).join('');

    ui.openModal({
      title: 'Add ' + dest.name + ' to Itinerary',
      body:
        '<p class="text-secondary" style="font-size:13px;margin-bottom:14px;">Schedule a visit to <strong>' + ui.esc(dest.name) + ', ' + ui.esc(dest.country) + '</strong> inside <strong>' + ui.esc(trip.name) + '</strong>.</p>' +
        '<div class="form-grid">' +
          '<div class="field full">' +
            '<label for="att-day">Choose Day</label>' +
            '<select id="att-day" class="select">' + dayOpts + '</select>' +
          '</div>' +
          '<div class="field">' +
            '<label for="att-time">Time</label>' +
            '<input id="att-time" type="time" class="input" value="10:00">' +
          '</div>' +
          '<div class="field">' +
            '<label for="att-dur">Duration</label>' +
            '<input id="att-dur" class="input" value="3h">' +
          '</div>' +
        '</div>',
      footer:
        '<button type="button" class="btn btn-secondary" data-close-modal>Cancel</button>' +
        '<button type="button" class="btn btn-primary" id="att-confirm">Add to Trip</button>',
      onOpen: function (el) {
        el.querySelector('#att-confirm').addEventListener('click', function () {
          const dayId = el.querySelector('#att-day').value;
          const time = el.querySelector('#att-time').value;
          const duration = el.querySelector('#att-dur').value.trim();
          store.mutate(function (s) {
            const t = s.trips.find(function (x) { return x.id === trip.id; });
            const d = t.days.find(function (x) { return x.id === dayId; });
            if (d) {
              d.activities.push({
                id: store.uid('act'),
                time: time,
                duration: duration,
                title: 'Explore ' + dest.name,
                location: dest.name + ', ' + dest.country,
                category: 'activities',
                cost: Math.round((Number(dest.estBudget) || 0) * 0.35),
                notes: dest.notes || ''
              });
              d.activities.sort(function (a, b) { return (a.time || '').localeCompare(b.time || ''); });
            }
            const targetDest = s.destinations.find(function (x) { return x.id === dest.id; });
            if (targetDest && targetDest.status === 'Wishlist') targetDest.status = 'Planned';
          });
          ui.closeModal();
          ui.toast(dest.name + ' added to ' + trip.name);
        });
      }
    });
  }

  window.AdrianaViews.destinations = function (container, app) {
    const store = window.AdrianaStore;
    const ui = window.AdrianaUI;
    const icons = window.AdrianaIcons;
    const state = store.getState();

    const filtered = state.destinations.filter(function (d) {
      if (onlyFavs && !d.favorite) return false;
      if (statusFilter !== 'all' && d.status !== statusFilter) return false;
      if (searchQuery) {
        const q = searchQuery.toLowerCase();
        const hay = (d.name + ' ' + d.country + ' ' + d.region + ' ' + (d.tags || []).join(' ') + ' ' + (d.notes || '')).toLowerCase();
        if (hay.indexOf(q) === -1) return false;
      }
      return true;
    });

    const cardsHtml = filtered.length
      ? '<div class="dest-grid">' + filtered.map(function (d) {
          const stBadge = d.status === 'Planned' ? 'badge-accent' : d.status === 'Visited' ? 'badge-success' : 'badge-warning';
          return (
            '<article class="dest-card">' +
              '<div class="dest-cover" style="background:' + ui.fallbackCover(d.id) + '">' +
                (d.image ? '<img src="' + ui.esc(d.image) + '" alt="' + ui.esc(d.name) + '" onerror="this.style.display=\'none\'">' : '') +
                '<div class="dest-cover-overlay"></div>' +
                '<span class="badge ' + stBadge + ' dest-status">' + ui.esc(d.status) + '</span>' +
                '<button type="button" class="dest-fav' + (d.favorite ? ' saved' : '') + '" data-toggle-fav="' + ui.esc(d.id) + '" aria-label="Favorite">' + (d.favorite ? icons.heartFilled() : icons.svg('heart')) + '</button>' +
                '<div class="dest-rating">' + icons.svg('star') + ' ' + Number(d.rating || 4.5).toFixed(1) + '</div>' +
              '</div>' +
              '<div class="dest-body">' +
                '<div>' +
                  '<h3 class="dest-title">' + ui.esc(d.name) + '</h3>' +
                  '<div class="dest-country">' + icons.svg('mapPin') + ' ' + ui.esc(d.country) + ' · ' + ui.esc(d.region) + (d.bestSeason ? ' · ' + ui.esc(d.bestSeason) : '') + '</div>' +
                '</div>' +
                '<p class="dest-desc">' + ui.esc(d.notes || 'Save notes, favorite cafes, and travel tips for this destination.') + '</p>' +
                '<div class="dest-tags">' +
                  (d.tags || []).slice(0, 3).map(function (t) { return '<span class="badge badge-muted">' + ui.esc(t) + '</span>'; }).join('') +
                '</div>' +
              '</div>' +
              '<div class="dest-footer">' +
                '<div style="font-size:12.5px;"><span class="text-muted">Est. </span><strong>' + ui.esc(ui.formatMoney(d.estBudget)) + '</strong><span class="text-muted">/day</span></div>' +
                '<div class="row" style="gap:4px;">' +
                  '<button type="button" class="btn-icon btn-icon-sm" data-edit-dest="' + ui.esc(d.id) + '" title="Edit">' + icons.svg('edit') + '</button>' +
                  '<button type="button" class="btn-icon btn-icon-sm" data-del-dest="' + ui.esc(d.id) + '" title="Delete">' + icons.svg('trash') + '</button>' +
                  '<button type="button" class="btn btn-primary btn-sm" data-add-trip="' + ui.esc(d.id) + '">' + icons.svg('plus') + ' Trip</button>' +
                '</div>' +
              '</div>' +
            '</article>'
          );
        }).join('') + '</div>'
      : '<div class="card empty-state">' +
          '<div class="empty-icon">' + icons.svg('globe') + '</div>' +
          '<h3>No saved destinations match</h3>' +
          '<p>Try clearing your filter or save a new dream spot to your destination vault.</p>' +
          '<button type="button" class="btn btn-primary" id="empty-add-dest">' + icons.svg('plus') + ' Save Destination</button>' +
        '</div>';

    container.innerHTML =
      '<div class="stack">' +
        '<div class="toolbar">' +
          '<div class="row-wrap" style="flex:1;min-width:240px;">' +
            '<div class="input-with-icon" style="max-width:290px;width:100%;">' +
              icons.svg('search') +
              '<input id="dest-search" class="input" placeholder="Search city, country, or tag..." value="' + ui.esc(searchQuery) + '">' +
            '</div>' +
            '<div class="chip-bar">' +
              ['all', 'Wishlist', 'Planned', 'Visited'].map(function (st) {
                return '<button type="button" class="chip' + (statusFilter === st ? ' active' : '') + '" data-status="' + st + '">' + (st === 'all' ? 'All (' + state.destinations.length + ')' : st) + '</button>';
              }).join('') +
              '<button type="button" class="chip' + (onlyFavs ? ' active' : '') + '" id="dest-fav-filter">' + icons.svg('heart') + ' Favorites</button>' +
            '</div>' +
          '</div>' +
          '<button type="button" class="btn btn-primary" id="add-dest-btn">' + icons.svg('plus') + ' Save Destination</button>' +
        '</div>' +
        cardsHtml +
      '</div>';

    const searchInput = container.querySelector('#dest-search');
    searchInput.addEventListener('input', function () {
      searchQuery = searchInput.value;
      app.render();
      const ref = document.getElementById('dest-search');
      if (ref) { ref.focus(); ref.setSelectionRange(ref.value.length, ref.value.length); }
    });

    container.querySelectorAll('[data-status]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        statusFilter = btn.dataset.status;
        app.render();
      });
    });

    container.querySelector('#dest-fav-filter').addEventListener('click', function () {
      onlyFavs = !onlyFavs;
      app.render();
    });

    container.querySelector('#add-dest-btn').addEventListener('click', function () { openDestModal(null); });
    const emptyAdd = container.querySelector('#empty-add-dest');
    if (emptyAdd) emptyAdd.addEventListener('click', function () { openDestModal(null); });

    container.querySelectorAll('[data-toggle-fav]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        store.mutate(function (s) {
          const d = s.destinations.find(function (x) { return x.id === btn.dataset.toggleFav; });
          if (d) d.favorite = !d.favorite;
        });
      });
    });

    container.querySelectorAll('[data-edit-dest]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        const d = state.destinations.find(function (x) { return x.id === btn.dataset.editDest; });
        if (d) openDestModal(d);
      });
    });

    container.querySelectorAll('[data-del-dest]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        const d = state.destinations.find(function (x) { return x.id === btn.dataset.delDest; });
        if (!d) return;
        ui.confirmDialog('Remove Destination', 'Delete "' + d.name + '" from your saved destinations?', function () {
          store.mutate(function (s) {
            s.destinations = s.destinations.filter(function (x) { return x.id !== d.id; });
          });
          ui.toast(d.name + ' removed');
        });
      });
    });

    container.querySelectorAll('[data-add-trip]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        const d = state.destinations.find(function (x) { return x.id === btn.dataset.addTrip; });
        if (d) openAddToTripModal(d, app);
      });
    });
  };
})();
