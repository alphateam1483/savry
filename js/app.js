(function (global) {
  'use strict';

  const Savry = (global.Savry = global.Savry || {});
  const calc = Savry.calc;
  const storage = Savry.storage;
  const validate = Savry.validate;
  const charts = Savry.charts;

  const state = {
    transactions: [],
    goal: null,
    editingId: null,
    storageBlocked: false,
    filters: {
      type: 'all',
      category: 'all',
      fromDate: '',
      toDate: '',
      search: '',
      sort: 'newest'
    },
    // Animation tracking (only trigger on data changes, not filter/search)
    lastTotals: null,
    lastAlertMap: {},
    lastGoalReached: false,
    highlightTxId: null
  };

  let confirmCallback = null;
  let lastFocusedBeforeDialog = null;

  // DOM references
  const dom = {};

  function cacheDom() {
    dom.storageWarning = document.getElementById('storage-warning');
    dom.menuToggleBtn = document.getElementById('menu-toggle-btn');
    dom.headerMenu = document.getElementById('header-menu');
    dom.menuSampleBtn = document.getElementById('menu-sample-btn');
    dom.menuResetBtn = document.getElementById('menu-reset-btn');

    dom.alertsList = document.getElementById('alerts-list');

    dom.goalReachedBadge = document.getElementById('goal-reached-badge');
    dom.goalEmptyMsg = document.getElementById('goal-empty-msg');
    dom.goalActiveWrap = document.getElementById('goal-active-wrap');
    dom.goalTitleText = document.getElementById('goal-title-text');
    dom.goalDateText = document.getElementById('goal-date-text');
    dom.goalProgressBar = document.getElementById('goal-progress-bar');
    dom.goalProgressFill = document.getElementById('goal-progress-fill');
    dom.goalStatsText = document.getElementById('goal-stats-text');
    dom.goalForm = document.getElementById('goal-form');
    dom.goalName = document.getElementById('goal-name');
    dom.goalAmount = document.getElementById('goal-amount');
    dom.goalDate = document.getElementById('goal-date');
    dom.goalClearBtn = document.getElementById('goal-clear-btn');

    dom.cardReceived = document.getElementById('card-received');
    dom.cardSpent = document.getElementById('card-spent');
    dom.cardBalance = document.getElementById('card-balance');
    dom.summaryReceived = document.getElementById('summary-received');
    dom.summarySpent = document.getElementById('summary-spent');
    dom.summaryBalance = document.getElementById('summary-balance');

    dom.chartCanvas = document.getElementById('category-chart');
    dom.chartCanvasWrap = document.getElementById('chart-canvas-wrap');
    dom.chartEmpty = document.getElementById('chart-empty');
    dom.chartLegend = document.getElementById('chart-legend');
    dom.chartFallbackNotice = document.getElementById('chart-fallback-notice');

    dom.txFormSection = document.getElementById('tx-form-section');
    dom.txFormHeading = document.getElementById('tx-form-heading');
    dom.txForm = document.getElementById('tx-form');
    dom.txDate = document.getElementById('tx-date');
    dom.txCategory = document.getElementById('tx-category');
    dom.txAmount = document.getElementById('tx-amount');
    dom.txNote = document.getElementById('tx-note');
    dom.txNoteCounter = document.getElementById('tx-note-counter');
    dom.txSubmitBtn = document.getElementById('tx-submit-btn');
    dom.txCancelBtn = document.getElementById('tx-cancel-btn');
    dom.txStatus = document.getElementById('tx-status');

    dom.filterType = document.getElementById('filter-type');
    dom.filterCategory = document.getElementById('filter-category');
    dom.filterFrom = document.getElementById('filter-from');
    dom.filterTo = document.getElementById('filter-to');
    dom.filterDateError = document.getElementById('filter-date-error');
    dom.filterSearch = document.getElementById('filter-search');
    dom.filterSearchClear = document.getElementById('filter-search-clear');
    dom.filterSort = document.getElementById('filter-sort');
    dom.filterDrawerToggle = document.getElementById('filter-drawer-toggle');
    dom.filterDrawer = document.getElementById('filter-drawer');
    dom.filterActiveBadge = document.getElementById('filter-active-badge');
    dom.activeFilterChips = document.getElementById('active-filter-chips');
    dom.typeChipBtns = document.querySelectorAll('[data-filter-type]');
    dom.presetBtns = document.querySelectorAll('[data-preset]');
    dom.filterClearBtn = document.getElementById('filter-clear-btn');

    dom.historyCount = document.getElementById('history-count');
    dom.historyEmpty = document.getElementById('history-empty');
    dom.historyNoMatch = document.getElementById('history-no-match');
    dom.historyList = document.getElementById('history-list');

    dom.bottomNavBtns = document.querySelectorAll('.bottom-nav-btn');

    dom.confirmBackdrop = document.getElementById('confirm-backdrop');
    dom.confirmMessage = document.getElementById('confirm-message');
    dom.confirmCancelBtn = document.getElementById('confirm-cancel-btn');
    dom.confirmOkBtn = document.getElementById('confirm-ok-btn');
  }

  function getSelectedTxType() {
    const checked = dom.txForm.querySelector('input[name="txType"]:checked');
    return checked ? checked.value : 'out';
  }

  function setSelectedTxType(type) {
    const radio = dom.txForm.querySelector('input[name="txType"][value="' + type + '"]');
    if (radio) radio.checked = true;
  }

  function populateTxCategories(type, selectedCategory) {
    const cats = calc.CATEGORIES[type] || calc.CATEGORIES.out;
    dom.txCategory.textContent = '';
    cats.forEach(function (cat) {
      const opt = document.createElement('option');
      opt.value = cat;
      opt.textContent = cat;
      dom.txCategory.appendChild(opt);
    });
    if (selectedCategory && cats.indexOf(selectedCategory) !== -1) {
      dom.txCategory.value = selectedCategory;
    } else {
      dom.txCategory.value = cats[0];
    }
  }

  function populateFilterCategories() {
    dom.filterCategory.textContent = '';
    const allOpt = document.createElement('option');
    allOpt.value = 'all';
    allOpt.textContent = 'All categories';
    dom.filterCategory.appendChild(allOpt);

    const groups = [
      { label: 'Money in', items: calc.CATEGORIES.in },
      { label: 'Money out', items: calc.CATEGORIES.out }
    ];
    groups.forEach(function (g) {
      const og = document.createElement('optgroup');
      og.label = g.label;
      g.items.forEach(function (cat) {
        const opt = document.createElement('option');
        opt.value = cat;
        opt.textContent = cat;
        og.appendChild(opt);
      });
      dom.filterCategory.appendChild(og);
    });
  }

  function updateNoteCounter() {
    const len = dom.txNote.value.length;
    dom.txNoteCounter.textContent = len + '/' + calc.MAX_NOTE_LENGTH;
  }

  function showFieldError(inputEl, errorElId, message) {
    const errEl = document.getElementById(errorElId);
    if (!errEl) return;
    if (message) {
      errEl.textContent = message;
      errEl.hidden = false;
      if (inputEl) {
        inputEl.setAttribute('aria-invalid', 'true');
        inputEl.setAttribute('aria-describedby', errorElId);
      }
    } else {
      errEl.textContent = '';
      errEl.hidden = true;
      if (inputEl) {
        inputEl.removeAttribute('aria-invalid');
        inputEl.removeAttribute('aria-describedby');
      }
    }
  }

  function clearTxErrors() {
    showFieldError(dom.txDate, 'tx-date-error', '');
    showFieldError(null, 'tx-type-error', '');
    showFieldError(dom.txCategory, 'tx-category-error', '');
    showFieldError(dom.txAmount, 'tx-amount-error', '');
    showFieldError(dom.txNote, 'tx-note-error', '');
  }

  function clearGoalErrors() {
    showFieldError(dom.goalName, 'goal-name-error', '');
    showFieldError(dom.goalAmount, 'goal-amount-error', '');
    showFieldError(dom.goalDate, 'goal-date-error', '');
  }

  function triggerShake(el) {
    el.classList.remove('is-shaking');
    void el.offsetWidth;
    el.classList.add('is-shaking');
  }

  function pulseCard(cardEl) {
    cardEl.classList.remove('is-pulsing');
    void cardEl.offsetWidth;
    cardEl.classList.add('is-pulsing');
  }

  function spawnConfetti(anchorEl) {
    if (!anchorEl) return;
    const reduced =
      typeof global.matchMedia === 'function' &&
      global.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced) return;

    const rect = anchorEl.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const colors = ['#16A34A', '#22C55E', '#BBF7D0', '#F59E0B', '#0EA5E9'];

    for (let i = 0; i < 12; i++) {
      const p = document.createElement('span');
      p.className = 'sv-particle';
      const angle = (Math.PI * 2 * i) / 12 + (Math.random() * 0.3 - 0.15);
      const dist = 34 + Math.random() * 38;
      p.style.left = cx + 'px';
      p.style.top = cy + 'px';
      p.style.backgroundColor = colors[i % colors.length];
      p.style.setProperty('--dx', Math.round(Math.cos(angle) * dist) + 'px');
      p.style.setProperty('--dy', Math.round(Math.sin(angle) * dist - 14) + 'px');
      p.style.setProperty('--rot', Math.round(Math.random() * 320 - 160) + 'deg');
      document.body.appendChild(p);
      global.setTimeout(function () {
        if (p.parentNode) p.parentNode.removeChild(p);
      }, 750);
    }
  }

  function alertIconChar(icon) {
    if (icon === 'target') return '🎯';
    if (icon === 'check') return '🎉';
    if (icon === 'clock') return '⏰';
    if (icon === 'pie') return '📊';
    if (icon === 'alert') return '⚠️';
    return 'ℹ️';
  }

  function renderAlerts(todayStr) {
    const alerts = calc.computeAlerts(state.transactions, state.goal, todayStr);
    const prevMap = state.lastAlertMap;
    const nextMap = {};

    dom.alertsList.textContent = '';
    alerts.forEach(function (al) {
      nextMap[al.id] = al.text;
      const card = document.createElement('div');
      card.className = 'alert-card alert-' + al.kind;
      if (prevMap[al.id] && prevMap[al.id] !== al.text) {
        card.classList.add('is-updated');
      }

      const iconSpan = document.createElement('span');
      iconSpan.className = 'alert-icon';
      iconSpan.setAttribute('aria-hidden', 'true');
      iconSpan.textContent = alertIconChar(al.icon);

      const textSpan = document.createElement('span');
      textSpan.textContent = al.text;

      card.appendChild(iconSpan);
      card.appendChild(textSpan);
      dom.alertsList.appendChild(card);
    });

    state.lastAlertMap = nextMap;
  }

  function renderGoal(totals, todayStr) {
    const progress = calc.computeGoalProgress(totals.balancePaise, state.goal);
    dom.goalClearBtn.hidden = !progress.hasGoal;

    if (!progress.hasGoal) {
      dom.goalEmptyMsg.hidden = false;
      dom.goalActiveWrap.hidden = true;
      dom.goalReachedBadge.hidden = true;
      dom.goalProgressFill.style.width = '0%';
      dom.goalProgressBar.setAttribute('aria-valuenow', '0');
      state.lastGoalReached = false;
      return;
    }

    dom.goalEmptyMsg.hidden = true;
    dom.goalActiveWrap.hidden = false;
    dom.goalTitleText.textContent = progress.name || 'Savings goal';

    const daysLeft = calc.diffDays(todayStr, progress.targetDate);
    let daysText = '';
    if (daysLeft === 0) {
      daysText = 'Due today';
    } else if (daysLeft === 1) {
      daysText = '1 day left';
    } else if (daysLeft > 1) {
      daysText = daysLeft + ' days left';
    } else if (daysLeft !== null) {
      daysText = 'Date passed';
    }
    dom.goalDateText.textContent =
      'By ' + calc.formatDisplayDate(progress.targetDate) + ' (' + daysText + ')';

    dom.goalProgressFill.style.width = progress.percent + '%';
    dom.goalProgressBar.setAttribute('aria-valuenow', String(progress.percent));

    const displaySaved =
      totals.balancePaise < 0
        ? calc.formatINR(totals.balancePaise)
        : calc.formatINR(totals.balancePaise);
    dom.goalStatsText.textContent =
      displaySaved + ' of ' + calc.formatINR(progress.targetPaise) + ' · ' + progress.percent + '%';

    dom.goalReachedBadge.hidden = !progress.reached;
    if (progress.reached && !state.lastGoalReached) {
      dom.goalReachedBadge.classList.remove('is-pop');
      void dom.goalReachedBadge.offsetWidth;
      dom.goalReachedBadge.classList.add('is-pop');
      spawnConfetti(dom.goalReachedBadge);
    }
    state.lastGoalReached = progress.reached;
  }

  function renderSummary(totals) {
    dom.summaryReceived.textContent = calc.formatINR(totals.receivedPaise);
    dom.summarySpent.textContent = calc.formatINR(totals.spentPaise);
    dom.summaryBalance.textContent = calc.formatINR(totals.balancePaise);

    dom.summaryBalance.classList.remove('value-in', 'value-out');
    if (totals.balancePaise < 0) {
      dom.summaryBalance.classList.add('value-out');
    } else if (totals.balancePaise > 0) {
      dom.summaryBalance.classList.add('value-in');
    }

    if (state.lastTotals) {
      if (state.lastTotals.receivedPaise !== totals.receivedPaise) {
        pulseCard(dom.cardReceived);
      }
      if (state.lastTotals.spentPaise !== totals.spentPaise) {
        pulseCard(dom.cardSpent);
      }
      if (state.lastTotals.balancePaise !== totals.balancePaise) {
        pulseCard(dom.cardBalance);
      }
    }
    state.lastTotals = {
      receivedPaise: totals.receivedPaise,
      spentPaise: totals.spentPaise,
      balancePaise: totals.balancePaise
    };
  }

  function renderFilterChrome() {
    const f = state.filters;
    dom.filterSearchClear.hidden = !f.search;

    dom.typeChipBtns.forEach(function (chip) {
      const val = chip.getAttribute('data-filter-type');
      chip.classList.toggle('is-active', val === f.type);
    });

    const drawerCount =
      (f.category !== 'all' ? 1 : 0) +
      (f.fromDate ? 1 : 0) +
      (f.toDate ? 1 : 0);

    dom.filterActiveBadge.hidden = drawerCount === 0;
    dom.filterActiveBadge.textContent = String(drawerCount);

    const chips = [];
    if (f.type !== 'all') {
      chips.push({
        label: 'Type: ' + (f.type === 'in' ? 'In' : 'Out'),
        clear: function () { dom.filterType.value = 'all'; state.filters.type = 'all'; }
      });
    }
    if (f.category !== 'all') {
      chips.push({
        label: 'Category: ' + f.category,
        clear: function () { dom.filterCategory.value = 'all'; state.filters.category = 'all'; }
      });
    }
    if (f.fromDate) {
      chips.push({
        label: 'From: ' + calc.formatDisplayDate(f.fromDate),
        clear: function () { dom.filterFrom.value = ''; state.filters.fromDate = ''; }
      });
    }
    if (f.toDate) {
      chips.push({
        label: 'To: ' + calc.formatDisplayDate(f.toDate),
        clear: function () { dom.filterTo.value = ''; state.filters.toDate = ''; }
      });
    }
    if (f.search.trim()) {
      chips.push({
        label: 'Search: "' + f.search.trim() + '"',
        clear: function () { dom.filterSearch.value = ''; state.filters.search = ''; }
      });
    }

    dom.activeFilterChips.textContent = '';
    dom.activeFilterChips.hidden = chips.length === 0;

    chips.forEach(function (item) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'active-chip';
      btn.textContent = item.label + ' \u00D7';
      btn.addEventListener('click', function () {
        item.clear();
        render({ historyOnly: true });
      });
      dom.activeFilterChips.appendChild(btn);
    });

    if (chips.length > 1) {
      const clearAll = document.createElement('button');
      clearAll.type = 'button';
      clearAll.className = 'active-chip active-chip-clear';
      clearAll.textContent = 'Clear all';
      clearAll.addEventListener('click', function () {
        dom.filterType.value = 'all';
        dom.filterCategory.value = 'all';
        dom.filterFrom.value = '';
        dom.filterTo.value = '';
        dom.filterSearch.value = '';
        dom.filterSort.value = 'newest';
        state.filters.type = 'all';
        state.filters.category = 'all';
        state.filters.fromDate = '';
        state.filters.toDate = '';
        state.filters.search = '';
        state.filters.sort = 'newest';
        render({ historyOnly: true });
      });
      dom.activeFilterChips.appendChild(clearAll);
    }
  }

  function renderHistory(options) {
    const opts = options || {};
    const sorted = calc.sortTransactionsNewestFirst(state.transactions);
    const totalCount = sorted.length;

    const invalidDateRange =
      state.filters.fromDate &&
      state.filters.toDate &&
      state.filters.fromDate > state.filters.toDate;

    dom.filterDateError.hidden = !invalidDateRange;
    dom.filterDateError.textContent = invalidDateRange
      ? 'From date must be on or before To date'
      : '';

    const filtered = calc.filterTransactions(sorted, state.filters);

    if (state.filters.sort === 'oldest') {
      filtered.reverse();
    } else if (state.filters.sort === 'amount-desc') {
      filtered.sort(function (a, b) { return b.amountPaise - a.amountPaise; });
    } else if (state.filters.sort === 'amount-asc') {
      filtered.sort(function (a, b) { return a.amountPaise - b.amountPaise; });
    }

    renderFilterChrome();

    if (totalCount === 0) {
      dom.historyCount.textContent = '';
      dom.historyEmpty.hidden = false;
      dom.historyNoMatch.hidden = true;
      dom.historyList.textContent = '';
      return;
    }

    dom.historyEmpty.hidden = true;
    dom.historyCount.textContent =
      'Showing ' + filtered.length + ' of ' + totalCount + ' transactions';
    dom.historyNoMatch.hidden = filtered.length > 0;

    dom.historyList.textContent = '';
    const allowRowAnim = opts.fromFilter !== true;

    filtered.forEach(function (tx) {
      const li = document.createElement('li');
      li.className = 'tx-row';
      li.dataset.id = tx.id;
      if (allowRowAnim && state.highlightTxId === tx.id) {
        li.classList.add('is-added');
      }

      const top = document.createElement('div');
      top.className = 'tx-top';

      const mainInfo = document.createElement('div');
      mainInfo.className = 'tx-main-info';

      const catLine = document.createElement('div');
      catLine.className = 'tx-cat-line';

      const catSpan = document.createElement('span');
      catSpan.className = 'tx-category';
      catSpan.textContent = tx.category;

      const badge = document.createElement('span');
      badge.className = 'tx-type-badge tx-type-' + tx.type;
      badge.textContent = tx.type === 'in' ? 'In' : 'Out';

      catLine.appendChild(catSpan);
      catLine.appendChild(badge);

      const dateSpan = document.createElement('span');
      dateSpan.className = 'tx-date';
      dateSpan.textContent = calc.formatDisplayDate(tx.date);

      mainInfo.appendChild(catLine);
      mainInfo.appendChild(dateSpan);

      const amtSpan = document.createElement('span');
      amtSpan.className = 'tx-amount ' + (tx.type === 'in' ? 'value-in' : 'value-out');
      amtSpan.textContent =
        tx.type === 'in'
          ? calc.formatINR(tx.amountPaise, { showPlus: true })
          : calc.formatINR(tx.amountPaise, { forceMinus: true });

      top.appendChild(mainInfo);
      top.appendChild(amtSpan);
      li.appendChild(top);

      if (tx.note) {
        const noteP = document.createElement('p');
        noteP.className = 'tx-note';
        noteP.textContent = tx.note;
        li.appendChild(noteP);
      }

      const actions = document.createElement('div');
      actions.className = 'tx-actions';

      const editBtn = document.createElement('button');
      editBtn.type = 'button';
      editBtn.className = 'btn btn-secondary btn-sm';
      editBtn.textContent = 'Edit';
      editBtn.addEventListener('click', function () {
        startEditTransaction(tx.id);
      });

      const delBtn = document.createElement('button');
      delBtn.type = 'button';
      delBtn.className = 'btn btn-secondary btn-sm';
      delBtn.textContent = 'Delete';
      delBtn.addEventListener('click', function () {
        requestDeleteTransaction(tx.id);
      });

      actions.appendChild(editBtn);
      actions.appendChild(delBtn);
      li.appendChild(actions);

      dom.historyList.appendChild(li);
    });

    if (allowRowAnim) {
      state.highlightTxId = null;
    }
  }

  function render(options) {
    const opts = options || {};
    const todayStr = calc.today();
    dom.txDate.max = todayStr;
    dom.storageWarning.hidden = !state.storageBlocked;

    if (!opts.historyOnly) {
      const totals = calc.computeTotals(state.transactions);
      const shares = calc.computeCategoryShares(state.transactions);
      renderAlerts(todayStr);
      renderGoal(totals, todayStr);
      renderSummary(totals);
      charts.renderCategoryChart(
        {
          canvas: dom.chartCanvas,
          canvasWrap: dom.chartCanvasWrap,
          emptyState: dom.chartEmpty,
          legendList: dom.chartLegend,
          fallbackNotice: dom.chartFallbackNotice
        },
        shares
      );
    }

    renderHistory({ fromFilter: opts.historyOnly === true });
  }

  function syncGoalFormFromState() {
    clearGoalErrors();
    if (state.goal) {
      dom.goalName.value = state.goal.name || '';
      dom.goalAmount.value = calc.paiseToInputString(state.goal.targetPaise);
      dom.goalDate.value = state.goal.targetDate;
    } else {
      dom.goalName.value = '';
      dom.goalAmount.value = '';
      dom.goalDate.value = '';
    }
  }

  function resetTxFormToAdd(keepType) {
    state.editingId = null;
    dom.txFormHeading.textContent = 'Add transaction';
    dom.txSubmitBtn.textContent = 'Add transaction';
    dom.txCancelBtn.hidden = true;

    const typeToUse = keepType || getSelectedTxType() || 'out';
    setSelectedTxType(typeToUse);
    populateTxCategories(typeToUse);
    dom.txDate.value = calc.today();
    dom.txAmount.value = '';
    dom.txNote.value = '';
    updateNoteCounter();
    clearTxErrors();
  }

  function startEditTransaction(id) {
    const tx = state.transactions.find(function (t) { return t.id === id; });
    if (!tx) return;
    state.editingId = id;
    dom.txFormHeading.textContent = 'Edit transaction';
    dom.txSubmitBtn.textContent = 'Save changes';
    dom.txCancelBtn.hidden = false;

    setSelectedTxType(tx.type);
    populateTxCategories(tx.type, tx.category);
    dom.txDate.value = tx.date;
    dom.txAmount.value = calc.paiseToInputString(tx.amountPaise);
    dom.txNote.value = tx.note || '';
    updateNoteCounter();
    clearTxErrors();
    dom.txStatus.textContent = '';

    dom.txFormSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
    dom.txAmount.focus();
  }

  function openConfirmDialog(message, okLabel, okIsDanger, onConfirm) {
    lastFocusedBeforeDialog = document.activeElement;
    dom.confirmMessage.textContent = message;
    dom.confirmOkBtn.textContent = okLabel || 'Confirm';
    dom.confirmOkBtn.className = okIsDanger ? 'btn btn-danger' : 'btn btn-primary';
    confirmCallback = onConfirm;
    dom.confirmBackdrop.hidden = false;
    dom.confirmCancelBtn.focus();
  }

  function closeConfirmDialog() {
    dom.confirmBackdrop.hidden = true;
    confirmCallback = null;
    if (lastFocusedBeforeDialog && typeof lastFocusedBeforeDialog.focus === 'function') {
      lastFocusedBeforeDialog.focus();
    }
    lastFocusedBeforeDialog = null;
  }

  function requestDeleteTransaction(id) {
    openConfirmDialog('Delete this transaction?', 'Delete', true, function () {
      const row = dom.historyList.querySelector('[data-id="' + id + '"]');
      const finishDelete = function () {
        state.transactions = state.transactions.filter(function (t) {
          return t.id !== id;
        });
        if (state.editingId === id) {
          resetTxFormToAdd();
        }
        const saved = storage.saveTransactions(state.transactions);
        if (!saved.ok) state.storageBlocked = true;
        render();
      };

      const reduced =
        typeof global.matchMedia === 'function' &&
        global.matchMedia('(prefers-reduced-motion: reduce)').matches;

      if (row && !reduced) {
        row.classList.add('is-removing');
        global.setTimeout(finishDelete, 180);
      } else {
        finishDelete();
      }
    });
  }

  function handleLoadSampleData() {
    const doLoad = function () {
      const sample = storage.createSampleData(calc.today());
      state.transactions = sample.transactions;
      state.goal = sample.goal;
      state.editingId = null;

      const s1 = storage.saveTransactions(state.transactions);
      const s2 = storage.saveGoal(state.goal);
      if (!s1.ok || !s2.ok) state.storageBlocked = true;

      resetTxFormToAdd('out');
      syncGoalFormFromState();
      dom.txStatus.textContent = 'Sample data loaded';
      render();
    };

    if (state.transactions.length > 0 || state.goal) {
      openConfirmDialog(
        'This will replace your current data. Continue?',
        'Continue',
        false,
        doLoad
      );
    } else {
      doLoad();
    }
  }

  function handleResetAllData() {
    openConfirmDialog(
      'Reset all transactions and your savings goal? This cannot be undone.',
      'Reset all',
      true,
      function () {
        state.transactions = [];
        state.goal = null;
        state.editingId = null;

        const s1 = storage.saveTransactions([]);
        const s2 = storage.saveGoal(null);
        if (!s1.ok || !s2.ok) state.storageBlocked = true;

        resetTxFormToAdd('out');
        syncGoalFormFromState();
        dom.txStatus.textContent = 'All data cleared';
        render();
        if (Savry.welcome && typeof Savry.welcome.reset === 'function') {
          Savry.welcome.reset();
        }
      }
    );
  }

  function bindEvents() {
    // Menu dropdown
    dom.menuToggleBtn.addEventListener('click', function () {
      const isOpen = !dom.headerMenu.hidden;
      dom.headerMenu.hidden = isOpen;
      dom.menuToggleBtn.setAttribute('aria-expanded', String(!isOpen));
    });

    document.addEventListener('click', function (e) {
      if (
        !dom.headerMenu.hidden &&
        !dom.headerMenu.contains(e.target) &&
        e.target !== dom.menuToggleBtn
      ) {
        dom.headerMenu.hidden = true;
        dom.menuToggleBtn.setAttribute('aria-expanded', 'false');
      }
    });

    dom.menuSampleBtn.addEventListener('click', function () {
      dom.headerMenu.hidden = true;
      dom.menuToggleBtn.setAttribute('aria-expanded', 'false');
      handleLoadSampleData();
    });

    dom.menuResetBtn.addEventListener('click', function () {
      dom.headerMenu.hidden = true;
      dom.menuToggleBtn.setAttribute('aria-expanded', 'false');
      handleResetAllData();
    });

    // Bottom navigation bar
    dom.bottomNavBtns.forEach(function (btn) {
      btn.addEventListener('click', function () {
        const targetId = btn.getAttribute('data-target');
        const focusId = btn.getAttribute('data-focus');
        const targetEl = targetId ? document.getElementById(targetId) : null;

        dom.bottomNavBtns.forEach(function (other) {
          const isCurrent = other === btn;
          other.classList.toggle('is-active', isCurrent);
          if (isCurrent) {
            other.setAttribute('aria-current', 'page');
          } else {
            other.removeAttribute('aria-current');
          }
        });

        if (targetEl) {
          targetEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
        if (focusId) {
          const focusEl = document.getElementById(focusId);
          if (focusEl) focusEl.focus();
        }
      });
    });

    // Type toggle resets category to first valid option
    const typeRadios = dom.txForm.querySelectorAll('input[name="txType"]');
    typeRadios.forEach(function (radio) {
      radio.addEventListener('change', function () {
        populateTxCategories(radio.value);
      });
    });

    dom.txNote.addEventListener('input', updateNoteCounter);

    dom.txCancelBtn.addEventListener('click', function () {
      resetTxFormToAdd();
      dom.txStatus.textContent = '';
    });

    // Add / Edit transaction submit
    dom.txForm.addEventListener('submit', function (e) {
      e.preventDefault();
      clearTxErrors();
      dom.txStatus.textContent = '';

      const todayStr = calc.today();
      const result = validate.validateTransactionInput(
        {
          date: dom.txDate.value,
          type: getSelectedTxType(),
          category: dom.txCategory.value,
          amount: dom.txAmount.value,
          note: dom.txNote.value
        },
        todayStr
      );

      if (!result.valid) {
        const errs = result.errors;
        let firstBadEl = null;

        if (errs.date) {
          showFieldError(dom.txDate, 'tx-date-error', errs.date);
          firstBadEl = firstBadEl || dom.txDate;
        }
        if (errs.type) {
          showFieldError(null, 'tx-type-error', errs.type);
        }
        if (errs.category) {
          showFieldError(dom.txCategory, 'tx-category-error', errs.category);
          firstBadEl = firstBadEl || dom.txCategory;
        }
        if (errs.amount) {
          showFieldError(dom.txAmount, 'tx-amount-error', errs.amount);
          firstBadEl = firstBadEl || dom.txAmount;
        }
        if (errs.note) {
          showFieldError(dom.txNote, 'tx-note-error', errs.note);
          firstBadEl = firstBadEl || dom.txNote;
        }

        triggerShake(dom.txForm);
        if (firstBadEl) firstBadEl.focus();
        return;
      }

      if (state.editingId) {
        const idx = state.transactions.findIndex(function (t) {
          return t.id === state.editingId;
        });
        if (idx !== -1) {
          state.transactions[idx] = Object.assign({}, state.transactions[idx], result.value);
          state.highlightTxId = state.editingId;
        }
        const saved = storage.saveTransactions(state.transactions);
        if (!saved.ok) state.storageBlocked = true;
        resetTxFormToAdd(result.value.type);
        dom.txStatus.textContent = 'Changes saved';
        render();
      } else {
        const newTx = Object.assign(
          { id: storage.generateId(), createdAt: Date.now() },
          result.value
        );
        state.transactions.push(newTx);
        state.highlightTxId = newTx.id;
        const saved = storage.saveTransactions(state.transactions);
        if (!saved.ok) state.storageBlocked = true;
        resetTxFormToAdd(result.value.type);
        dom.txStatus.textContent = 'Transaction added';
        spawnConfetti(dom.txSubmitBtn);
        render();
      }
    });

    // Goal form submit & clear
    dom.goalForm.addEventListener('submit', function (e) {
      e.preventDefault();
      clearGoalErrors();

      const result = validate.validateGoalInput(
        {
          name: dom.goalName.value,
          targetAmount: dom.goalAmount.value,
          targetDate: dom.goalDate.value
        },
        calc.today()
      );

      if (!result.valid) {
        const errs = result.errors;
        let firstBadEl = null;
        if (errs.name) {
          showFieldError(dom.goalName, 'goal-name-error', errs.name);
          firstBadEl = firstBadEl || dom.goalName;
        }
        if (errs.targetAmount) {
          showFieldError(dom.goalAmount, 'goal-amount-error', errs.targetAmount);
          firstBadEl = firstBadEl || dom.goalAmount;
        }
        if (errs.targetDate) {
          showFieldError(dom.goalDate, 'goal-date-error', errs.targetDate);
          firstBadEl = firstBadEl || dom.goalDate;
        }
        triggerShake(dom.goalForm);
        if (firstBadEl) firstBadEl.focus();
        return;
      }

      state.goal = result.value;
      const saved = storage.saveGoal(state.goal);
      if (!saved.ok) state.storageBlocked = true;
      spawnConfetti(dom.goalSaveBtn);
      render();
    });

    dom.goalClearBtn.addEventListener('click', function () {
      state.goal = null;
      const saved = storage.saveGoal(null);
      if (!saved.ok) state.storageBlocked = true;
      syncGoalFormFromState();
      render();
    });

    // History filters (never replay dashboard/row animations)
    const onFilterChange = function () {
      state.filters.type = dom.filterType.value;
      state.filters.category = dom.filterCategory.value;
      state.filters.fromDate = dom.filterFrom.value;
      state.filters.toDate = dom.filterTo.value;
      state.filters.search = dom.filterSearch.value;
      state.filters.sort = dom.filterSort.value;
      render({ historyOnly: true });
    };

    const clearAllFilters = function () {
      dom.filterType.value = 'all';
      dom.filterCategory.value = 'all';
      dom.filterFrom.value = '';
      dom.filterTo.value = '';
      dom.filterSearch.value = '';
      dom.filterSort.value = 'newest';
      onFilterChange();
    };

    dom.filterType.addEventListener('change', onFilterChange);
    dom.filterCategory.addEventListener('change', onFilterChange);
    dom.filterFrom.addEventListener('change', onFilterChange);
    dom.filterTo.addEventListener('change', onFilterChange);
    dom.filterSearch.addEventListener('input', onFilterChange);
    dom.filterSort.addEventListener('change', onFilterChange);
    dom.filterClearBtn.addEventListener('click', clearAllFilters);

    dom.filterSearchClear.addEventListener('click', function () {
      dom.filterSearch.value = '';
      onFilterChange();
      dom.filterSearch.focus();
    });

    dom.filterDrawerToggle.addEventListener('click', function () {
      const open = dom.filterDrawer.hidden;
      dom.filterDrawer.hidden = !open;
      dom.filterDrawerToggle.setAttribute('aria-expanded', String(open));
    });

    dom.typeChipBtns.forEach(function (chip) {
      chip.addEventListener('click', function () {
        dom.filterType.value = chip.getAttribute('data-filter-type') || 'all';
        onFilterChange();
      });
    });

    dom.presetBtns.forEach(function (btn) {
      btn.addEventListener('click', function () {
        const preset = btn.getAttribute('data-preset');
        const t = calc.today();
        if (preset === '7d') {
          dom.filterFrom.value = calc.addDays(t, -6);
          dom.filterTo.value = t;
        } else if (preset === '30d') {
          dom.filterFrom.value = calc.addDays(t, -29);
          dom.filterTo.value = t;
        } else {
          dom.filterFrom.value = '';
          dom.filterTo.value = '';
        }
        onFilterChange();
      });
    });

    // Confirmation dialog
    dom.confirmCancelBtn.addEventListener('click', closeConfirmDialog);
    dom.confirmOkBtn.addEventListener('click', function () {
      const cb = confirmCallback;
      closeConfirmDialog();
      if (typeof cb === 'function') cb();
    });
    dom.confirmBackdrop.addEventListener('click', function (e) {
      if (e.target === dom.confirmBackdrop) closeConfirmDialog();
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && !dom.confirmBackdrop.hidden) {
        closeConfirmDialog();
      }
    });
  }

  function spawnRipple(e) {
    const reduced =
      typeof global.matchMedia === 'function' &&
      global.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced) return;

    const x = e.clientX || (e.target && e.target.getBoundingClientRect().left + 16);
    const y = e.clientY || (e.target && e.target.getBoundingClientRect().top + 16);
    if (!Number.isFinite(x) || !Number.isFinite(y)) return;

    const r = document.createElement('span');
    r.className = 'sv-ripple';
    r.style.left = x + 'px';
    r.style.top = y + 'px';
    document.body.appendChild(r);
    global.setTimeout(function () {
      if (r.parentNode) r.parentNode.removeChild(r);
    }, 500);
  }

  function init() {
    cacheDom();

    document.addEventListener('pointerdown', function (e) {
      if (e.target.closest('.btn, .chip-btn, .bottom-nav-btn, .preset-btn, .type-pill')) {
        spawnRipple(e);
      }
    });

    const scrollBar = document.getElementById('scroll-progress');
    if (scrollBar) {
      const updateScrollProgress = function () {
        const doc = document.documentElement;
        const max = doc.scrollHeight - doc.clientHeight;
        const pct = max > 0 ? Math.min(100, Math.round((doc.scrollTop / max) * 100)) : 0;
        scrollBar.style.width = pct + '%';
      };
      global.addEventListener('scroll', updateScrollProgress, { passive: true });
      updateScrollProgress();
    }

    if (global.VANTA && typeof global.VANTA.BIRDS === 'function') {
      try {
        global.VANTA.BIRDS({
          el: '#vanta-bg',
          mouseControls: true,
          touchControls: true,
          gyroControls: false,
          minHeight: 200.00,
          minWidth: 200.00,
          scale: 1.00,
          scaleMobile: 1.00,
          backgroundColor: 0xffffff,
          color1: 0x14532d,
          color2: 0x22c55e
        });
      } catch (_err) {
        // Fallback gracefully if WebGL is unavailable
      }
    }

    const txRes = storage.loadTransactions();
    const goalRes = storage.loadGoal();
    state.transactions = txRes.data;
    state.goal = goalRes.data;
    state.storageBlocked = txRes.storageBlocked || goalRes.storageBlocked;

    populateFilterCategories();
    resetTxFormToAdd('out');
    syncGoalFormFromState();
    bindEvents();
    render();

    if (Savry.welcome && typeof Savry.welcome.init === 'function') {
      Savry.welcome.init({ openIfNeeded: false });
    }

    const showWelcomeIfNeeded = function () {
      if (Savry.welcome && typeof Savry.welcome.openIfNeeded === 'function') {
        Savry.welcome.openIfNeeded();
      }
    };

    const splashEl = document.getElementById('intro-splash');
    const videoEl = document.getElementById('intro-video');
    const skipBtn = document.getElementById('intro-skip-btn');

    if (!splashEl) {
      showWelcomeIfNeeded();
    } else {
      let finished = false;
      const finishSplash = function () {
        if (finished) return;
        finished = true;
        if (videoEl && typeof videoEl.pause === 'function') {
          try { videoEl.pause(); } catch (_err) {}
        }
        splashEl.classList.add('is-hiding');
        global.setTimeout(function () {
          splashEl.hidden = true;
          showWelcomeIfNeeded();
        }, 450);
      };

      if (skipBtn) skipBtn.addEventListener('click', finishSplash);
      if (videoEl) {
        videoEl.currentTime = 0;
        const playPromise = videoEl.play();
        if (playPromise && typeof playPromise.catch === 'function') {
          playPromise.catch(function () {
            // Autoplay blocked; timer below will still transition smoothly
          });
        }
      }
      // Show logo animation for a full 3 seconds, then start the app
      global.setTimeout(finishSplash, 3000);
    }
  }

  document.addEventListener('DOMContentLoaded', init);
})(window);
