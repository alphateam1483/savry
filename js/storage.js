(function (global) {
  'use strict';

  const Savry = (global.Savry = global.Savry || {});
  const calc = Savry.calc;

  const TRANSACTIONS_KEY = 'savry.transactions.v1';
  const GOAL_KEY = 'savry.goal.v1';

  function generateId() {
    if (global.crypto && typeof global.crypto.randomUUID === 'function') {
      return global.crypto.randomUUID();
    }
    return (
      'tx-' +
      Date.now().toString(36) +
      '-' +
      Math.random().toString(36).slice(2, 10)
    );
  }

  function isValidStoredTransaction(item) {
    if (!item || typeof item !== 'object') return false;
    if (typeof item.id !== 'string' || !item.id) return false;
    if (!calc.isValidDateString(item.date)) return false;
    if (item.date < calc.MIN_DATE) return false;
    if (item.type !== 'in' && item.type !== 'out') return false;
    const allowedCats = calc.CATEGORIES[item.type];
    if (!allowedCats || allowedCats.indexOf(item.category) === -1) return false;
    if (
      !Number.isInteger(item.amountPaise) ||
      item.amountPaise <= 0 ||
      item.amountPaise > calc.MAX_AMOUNT_PAISE
    ) {
      return false;
    }
    return true;
  }

  function sanitizeTransaction(item) {
    return {
      id: item.id,
      date: item.date,
      type: item.type,
      category: item.category,
      amountPaise: item.amountPaise,
      note:
        typeof item.note === 'string'
          ? item.note.trim().slice(0, calc.MAX_NOTE_LENGTH)
          : '',
      createdAt: Number.isFinite(item.createdAt) ? item.createdAt : Date.now()
    };
  }

  function loadTransactions() {
    try {
      const raw = global.localStorage.getItem(TRANSACTIONS_KEY);
      if (!raw) return { data: [], storageBlocked: false };
      const parsed = JSON.parse(raw);
      if (!Array.isArray(parsed)) return { data: [], storageBlocked: false };
      const valid = [];
      for (let i = 0; i < parsed.length; i++) {
        if (isValidStoredTransaction(parsed[i])) {
          valid.push(sanitizeTransaction(parsed[i]));
        }
      }
      return { data: valid, storageBlocked: false };
    } catch (_err) {
      // Distinguish storage access error from JSON parse error
      let blocked = false;
      try {
        global.localStorage.getItem(TRANSACTIONS_KEY);
      } catch (_e2) {
        blocked = true;
      }
      return { data: [], storageBlocked: blocked };
    }
  }

  function saveTransactions(transactions) {
    try {
      global.localStorage.setItem(
        TRANSACTIONS_KEY,
        JSON.stringify(transactions)
      );
      return { ok: true };
    } catch (_err) {
      return { ok: false };
    }
  }

  function loadGoal() {
    try {
      const raw = global.localStorage.getItem(GOAL_KEY);
      if (!raw) return { data: null, storageBlocked: false };
      const parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== 'object') {
        return { data: null, storageBlocked: false };
      }
      if (
        !Number.isInteger(parsed.targetPaise) ||
        parsed.targetPaise <= 0 ||
        parsed.targetPaise > calc.MAX_AMOUNT_PAISE
      ) {
        return { data: null, storageBlocked: false };
      }
      if (!calc.isValidDateString(parsed.targetDate)) {
        return { data: null, storageBlocked: false };
      }
      return {
        data: {
          name:
            typeof parsed.name === 'string'
              ? parsed.name.trim().slice(0, calc.MAX_GOAL_NAME_LENGTH)
              : '',
          targetPaise: parsed.targetPaise,
          targetDate: parsed.targetDate
        },
        storageBlocked: false
      };
    } catch (_err) {
      let blocked = false;
      try {
        global.localStorage.getItem(GOAL_KEY);
      } catch (_e2) {
        blocked = true;
      }
      return { data: null, storageBlocked: blocked };
    }
  }

  function saveGoal(goal) {
    try {
      if (!goal) {
        global.localStorage.removeItem(GOAL_KEY);
      } else {
        global.localStorage.setItem(GOAL_KEY, JSON.stringify(goal));
      }
      return { ok: true };
    } catch (_err) {
      return { ok: false };
    }
  }

  /**
   * Creates 11 fictional transactions across the last 3 weeks relative to todayStr
   * plus a sample goal ("Headphones", ₹2,000, due in 20 days).
   * Totals: In ₹1,800, Out ₹900 (Snacks ₹405 = 45%), Balance ₹900.
   */
  function createSampleData(todayStr) {
    const ref = calc.isValidDateString(todayStr) ? todayStr : calc.today();
    const baseTime = Date.now();
    const rows = [
      { offset: -18, type: 'in', category: 'Pocket money', paise: 120000, note: 'Monthly pocket money' },
      { offset: -17, type: 'out', category: 'Snacks', paise: 8500, note: 'Samosa and chai' },
      { offset: -14, type: 'out', category: 'Travel', paise: 12000, note: 'Metro card top-up' },
      { offset: -12, type: 'out', category: 'Books', paise: 15000, note: 'Notebook and pens' },
      { offset: -10, type: 'in', category: 'Gift', paise: 40000, note: 'Gift from aunt' },
      { offset: -9, type: 'out', category: 'Snacks', paise: 11000, note: 'Biscuits and juice' },
      { offset: -7, type: 'out', category: 'Food', paise: 13500, note: 'Canteen lunch' },
      { offset: -5, type: 'out', category: 'Snacks', paise: 9000, note: 'Evening momos' },
      { offset: -4, type: 'in', category: 'Other income', paise: 20000, note: 'Sold old textbook' },
      { offset: -3, type: 'out', category: 'Entertainment', paise: 9000, note: 'Movie ticket' },
      { offset: 0, type: 'out', category: 'Snacks', paise: 12000, note: 'Popcorn with friends' }
    ];

    const transactions = rows.map(function (r, idx) {
      let d = calc.addDays(ref, r.offset);
      if (!d || d < calc.MIN_DATE) d = ref;
      return {
        id: generateId(),
        date: d,
        type: r.type,
        category: r.category,
        amountPaise: r.paise,
        note: r.note,
        createdAt: baseTime + idx
      };
    });

    const goal = {
      name: 'Headphones',
      targetPaise: 200000,
      targetDate: calc.addDays(ref, 20)
    };

    return { transactions, goal };
  }

  Savry.storage = {
    TRANSACTIONS_KEY,
    GOAL_KEY,
    generateId,
    loadTransactions,
    saveTransactions,
    loadGoal,
    saveGoal,
    createSampleData
  };
})(window);
