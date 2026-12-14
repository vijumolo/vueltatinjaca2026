(function () {
  'use strict';

  var data = window.VUELTA_DATA;

  if (!data || !Array.isArray(data.athletes)) {
    var fallbackCount = document.getElementById('resultsCount');
    if (fallbackCount) {
      fallbackCount.textContent = 'No se pudieron cargar los datos de la clasificación.';
    }
    return;
  }

  var elements = {
    searchInput: document.getElementById('searchInput'),
    clearSearch: document.getElementById('clearSearch'),
    resetFilters: document.getElementById('resetFilters'),
    categoryChips: document.getElementById('categoryChips'),
    citySelect: document.getElementById('citySelect'),
    sortSelect: document.getElementById('sortSelect'),
    podiumFilter: document.getElementById('podiumFilter'),
    resultsCount: document.getElementById('resultsCount'),
    resultsList: document.getElementById('resultsList'),
    emptyState: document.getElementById('emptyState'),
    emptyReset: document.getElementById('emptyReset'),
    dialog: document.getElementById('diplomaDialog'),
    dialogClose: document.getElementById('dialogClose'),
    dialogImage: document.getElementById('dialogImage'),
    dialogPage: document.getElementById('dialogPage'),
    dialogCategory: document.getElementById('dialogCategory'),
    dialogTitle: document.getElementById('dialogTitle'),
    dialogMeta: document.getElementById('dialogMeta'),
    dialogGeneralPosition: document.getElementById('dialogGeneralPosition'),
    dialogGeneralTotal: document.getElementById('dialogGeneralTotal'),
    dialogCategoryPosition: document.getElementById('dialogCategoryPosition'),
    dialogControlPosition: document.getElementById('dialogControlPosition'),
    dialogControlTime: document.getElementById('dialogControlTime'),
    dialogFinalTime: document.getElementById('dialogFinalTime'),
    dialogDiff: document.getElementById('dialogDiff'),
    dialogCity: document.getElementById('dialogCity'),
    downloadDiploma: document.getElementById('downloadDiploma'),
    dialogResultLink: document.getElementById('dialogResultLink'),
    dialogResultPage: document.getElementById('dialogResultPage')
  };

  var categories = data.categories || [];
  var categoryIndex = new Map();
  var athletesById = new Map();
  var collator = new Intl.Collator('es', { sensitivity: 'base', numeric: true });
  var state = {
    query: '',
    category: 'all',
    city: '',
    sort: 'general',
    podiums: false
  };
  var renderQueued = false;
  var lastFocused = null;

  categories.forEach(function (category, index) {
    categoryIndex.set(category.name, index);
  });

  data.athletes.forEach(function (athlete) {
    athlete._categoryIndex = categoryIndex.has(athlete.category) ? categoryIndex.get(athlete.category) : 0;
    athlete._search = normalize(
      ['placa', athlete.name, athlete.city || '', athlete.category, String(athlete.dorsal)].join(' ')
    );
    athletesById.set(athlete.id, athlete);
  });

  function normalize(value) {
    return String(value)
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase();
  }

  function escapeHtml(value) {
    return String(value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;');
  }

  var arrowIcon = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14"></path><path d="m13 6 6 6-6 6"></path></svg>';

  function buildCityOptions() {
    (data.cityOptions || []).forEach(function (city) {
      var option = document.createElement('option');
      option.value = city;
      option.textContent = city;
      elements.citySelect.appendChild(option);
    });

    if (data.athletes.some(function (athlete) { return !athlete.city; })) {
      var missingOption = document.createElement('option');
      missingOption.value = '__none__';
      missingOption.textContent = 'Sin ciudad registrada';
      elements.citySelect.appendChild(missingOption);
    }
  }

  function buildCategoryChips() {
    var html = '<button class="chip" type="button" data-category="all" aria-pressed="true">' +
      '<span>Todas</span><span class="chip__count">' + data.athletes.length + '</span></button>';

    categories.forEach(function (category, index) {
      html += '<button class="chip" type="button" data-category="' + escapeHtml(category.name) + '" aria-pressed="false">' +
        '<span class="chip__dot chip__dot--' + index + '" aria-hidden="true"></span>' +
        '<span>' + escapeHtml(category.name) + '</span>' +
        '<span class="chip__count">' + category.count + '</span></button>';
    });

    elements.categoryChips.innerHTML = html;
  }

  function syncCategoryChips() {
    Array.prototype.forEach.call(elements.categoryChips.querySelectorAll('[data-category]'), function (button) {
      var active = button.dataset.category === state.category;
      button.classList.toggle('is-active', active);
      button.setAttribute('aria-pressed', active ? 'true' : 'false');
    });
  }

  function filtersAreActive() {
    return state.query.trim() !== '' ||
      state.category !== 'all' ||
      state.city !== '' ||
      state.podiums ||
      state.sort !== 'general';
  }

  function syncFilterState() {
    var active = filtersAreActive();
    elements.resetFilters.disabled = !active;
    elements.clearSearch.hidden = state.query === '';
  }

  function sortAthletes(list) {
    return list.sort(function (a, b) {
      if (state.sort === 'category') {
        return (a._categoryIndex - b._categoryIndex) ||
          (a.categoryPosition - b.categoryPosition) ||
          (a.generalPosition - b.generalPosition);
      }
      if (state.sort === 'name') {
        return collator.compare(a.name, b.name) || (a.generalPosition - b.generalPosition);
      }
      if (state.sort === 'dorsal') {
        return (a.dorsal - b.dorsal) || (a.generalPosition - b.generalPosition);
      }
      return a.generalPosition - b.generalPosition;
    });
  }

  function getFilteredAthletes() {
    var tokens = normalize(state.query).split(/\s+/).filter(Boolean);

    var filtered = data.athletes.filter(function (athlete) {
      if (state.category !== 'all' && athlete.category !== state.category) {
        return false;
      }

      if (state.city) {
        if (state.city === '__none__') {
          if (athlete.city) {
            return false;
          }
        } else if (athlete.city !== state.city) {
          return false;
        }
      }

      if (state.podiums && athlete.categoryPosition > 3) {
        return false;
      }

      return tokens.every(function (token) {
        return athlete._search.indexOf(token) !== -1;
      });
    });

    return sortAthletes(filtered);
  }

  function categoryChip(athlete) {
    return '<span class="category-chip category-chip--' + athlete._categoryIndex + '">' +
      escapeHtml(athlete.category) + '</span>';
  }

  function missingValue(value) {
    return value ? escapeHtml(value) : '<span class="meta-missing">Sin registro</span>';
  }

  function athleteTemplate(athlete) {
    var city = athlete.city
      ? escapeHtml(athlete.city)
      : '<span class="meta-missing">Sin ciudad registrada</span>';

    var controlPositionText = athlete.controlPosition
      ? 'Pos. ' + athlete.controlPosition + '/' + athlete.controlPositionTotal
      : 'Sin posición';

    var controlValue = athlete.controlTime
      ? '<span class="time-item__value">' + escapeHtml(athlete.controlTime) +
        '<span class="time-item__sub">' + escapeHtml(controlPositionText) + '</span></span>'
      : '<span class="time-item__value is-missing">Sin registro</span>';

    return '<article class="athlete-card">' +
      '<div class="athlete-card__position">' +
        '<span>General</span>' +
        '<p><strong>' + athlete.generalPosition + '</strong><small>/' + athlete.generalTotal + '</small></p>' +
      '</div>' +
      '<div class="athlete-card__identity">' +
        '<div class="athlete-card__name-row">' +
          '<h3 class="athlete-card__name">' + escapeHtml(athlete.name) + '</h3>' +
          '<span class="bib-chip">Placa ' + athlete.dorsal + '</span>' +
        '</div>' +
        '<div class="athlete-card__meta">' +
          categoryChip(athlete) +
          '<span class="meta-separator" aria-hidden="true">·</span>' +
          '<span>Puesto ' + athlete.categoryPosition + ' de ' + athlete.categoryTotal + '</span>' +
          '<span class="meta-separator" aria-hidden="true">·</span>' +
          '<span>' + city + '</span>' +
        '</div>' +
      '</div>' +
      '<div class="athlete-card__times">' +
        '<div class="time-item">' +
          '<span class="time-item__label">Tiempo final</span>' +
          '<span class="time-item__value">' + escapeHtml(athlete.finalTime) +
            '<span class="time-item__sub">Dif. ' + escapeHtml(athlete.diff) + '</span>' +
          '</span>' +
        '</div>' +
        '<div class="time-item">' +
          '<span class="time-item__label">P. Control</span>' +
          controlValue +
        '</div>' +
      '</div>' +
      '<button class="athlete-card__diploma" type="button" data-open-athlete="' + escapeHtml(athlete.id) + '" aria-label="Ver diploma de ' + escapeHtml(athlete.name) + '">' +
        '<span>Ver diploma ' + arrowIcon + '</span>' +
      '</button>' +
    '</article>';
  }

  function render() {
    var filtered = getFilteredAthletes();
    var total = data.athletes.length;
    var active = filtersAreActive();

    elements.resultsCount.innerHTML = active
      ? 'Mostrando <strong>' + filtered.length + '</strong> de ' + total + ' deportistas'
      : '<strong>' + total + '</strong> deportistas';

    elements.emptyState.hidden = filtered.length !== 0;
    elements.resultsList.className = 'results-list';

    if (!filtered.length) {
      elements.resultsList.innerHTML = '';
      return;
    }

    elements.resultsList.innerHTML = filtered.map(athleteTemplate).join('');
  }

  function queueRender() {
    if (renderQueued) {
      return;
    }
    renderQueued = true;
    window.requestAnimationFrame(function () {
      renderQueued = false;
      render();
    });
  }

  function resetAllFilters() {
    state.query = '';
    state.category = 'all';
    state.city = '';
    state.sort = 'general';
    state.podiums = false;

    elements.searchInput.value = '';
    elements.citySelect.value = '';
    elements.sortSelect.value = 'general';
    elements.podiumFilter.checked = false;

    syncCategoryChips();
    syncFilterState();
    render();
  }

  function fillMissing(element, value) {
    if (value) {
      element.textContent = value;
      element.classList.remove('is-missing');
    } else {
      element.textContent = 'Sin registro';
      element.classList.add('is-missing');
    }
  }

  function fileName(name) {
    return ('Diploma - ' + name + '.webp').replace(/[\\/:*?"<>|]+/g, '').replace(/\s+/g, ' ').trim();
  }

  function openDiploma(id) {
    var athlete = athletesById.get(id);
    if (!athlete) {
      return;
    }

    lastFocused = document.activeElement;

    elements.dialogImage.src = athlete.diplomaImage;
    elements.dialogImage.alt = 'Diploma de participación de ' + athlete.name;
    elements.dialogPage.textContent = 'Página ' + athlete.diplomaPage + ' de ' + data.meta.sources.diplomaPages;
    elements.dialogCategory.className = 'category-chip category-chip--' + athlete._categoryIndex;
    elements.dialogCategory.textContent = athlete.category;
    elements.dialogTitle.textContent = athlete.name;
    elements.dialogMeta.textContent = 'Placa ' + athlete.dorsal + (athlete.city ? ' · ' + athlete.city : '');

    elements.dialogGeneralPosition.textContent = String(athlete.generalPosition);
    elements.dialogGeneralTotal.textContent = '/ ' + athlete.generalTotal;
    elements.dialogCategoryPosition.textContent = athlete.categoryPosition + ' / ' + athlete.categoryTotal;

    if (athlete.controlPosition) {
      elements.dialogControlPosition.textContent = athlete.controlPosition + ' / ' + athlete.controlPositionTotal;
      elements.dialogControlPosition.classList.remove('is-missing');
    } else {
      elements.dialogControlPosition.textContent = 'Sin registro';
      elements.dialogControlPosition.classList.add('is-missing');
    }

    fillMissing(elements.dialogControlTime, athlete.controlTime);
    fillMissing(elements.dialogFinalTime, athlete.finalTime);
    fillMissing(elements.dialogDiff, athlete.diff);
    fillMissing(elements.dialogCity, athlete.city);

    elements.downloadDiploma.href = athlete.diplomaImage;
    elements.downloadDiploma.setAttribute('download', fileName(athlete.name));

    var resultsUrl = 'fuentes/' + encodeURIComponent(data.meta.sources.results);

    elements.dialogResultLink.href = resultsUrl + '#page=' + athlete.resultPage;
    elements.dialogResultPage.textContent = String(athlete.resultPage);

    document.body.classList.add('dialog-open');
    elements.dialog.showModal();
  }

  function closeDiploma() {
    if (elements.dialog.open) {
      elements.dialog.close();
    }
  }

  function handleDialogClick(event) {
    if (event.target !== elements.dialog) {
      return;
    }

    var rect = elements.dialog.getBoundingClientRect();
    var inside = event.clientX >= rect.left && event.clientX <= rect.right &&
      event.clientY >= rect.top && event.clientY <= rect.bottom;

    if (!inside) {
      closeDiploma();
    }
  }

  elements.searchInput.addEventListener('input', function () {
    state.query = elements.searchInput.value;
    syncFilterState();
    queueRender();
  });

  elements.clearSearch.addEventListener('click', function () {
    state.query = '';
    elements.searchInput.value = '';
    syncFilterState();
    elements.searchInput.focus();
    queueRender();
  });

  elements.resetFilters.addEventListener('click', resetAllFilters);
  elements.emptyReset.addEventListener('click', resetAllFilters);

  elements.categoryChips.addEventListener('click', function (event) {
    var button = event.target.closest('[data-category]');
    if (!button) {
      return;
    }

    state.category = button.dataset.category;
    syncCategoryChips();
    syncFilterState();
    queueRender();
  });

  elements.citySelect.addEventListener('change', function () {
    state.city = elements.citySelect.value;
    syncFilterState();
    queueRender();
  });

  elements.sortSelect.addEventListener('change', function () {
    state.sort = elements.sortSelect.value;
    syncFilterState();
    queueRender();
  });

  elements.podiumFilter.addEventListener('change', function () {
    state.podiums = elements.podiumFilter.checked;
    syncFilterState();
    queueRender();
  });

  elements.resultsList.addEventListener('click', function (event) {
    var trigger = event.target.closest('[data-open-athlete]');
    if (!trigger) {
      return;
    }
    openDiploma(trigger.dataset.openAthlete);
  });

  elements.dialogClose.addEventListener('click', closeDiploma);
  elements.dialog.addEventListener('click', handleDialogClick);
  elements.dialog.addEventListener('close', function () {
    document.body.classList.remove('dialog-open');
    if (lastFocused && lastFocused.isConnected) {
      lastFocused.focus({ preventScroll: true });
    }
  });

  buildCityOptions();
  buildCategoryChips();
  syncCategoryChips();
  syncFilterState();
  render();
})();
