(function (global) {
  'use strict';

  const Savry = (global.Savry = global.Savry || {});

  const CATEGORIES = {
    in: ['Pocket money', 'Gift', 'Other income'],
    out: ['Snacks', 'Food', 'Travel', 'Books', 'Entertainment', 'Other']
  };

  const MIN_DATE = '2020-01-01';
  const MAX_AMOUNT_RUPEES = 10000000;
  const MAX_AMOUNT_PAISE = MAX_AMOUNT_RUPEES * 100;
  const MAX_NOTE_LENGTH = 100;
  const MAX_GOAL_NAME_LENGTH = 40;
  const MS_PER_DAY = 86400000;

  const MONTHS_SHORT = [
    'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
    'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'
  ];

  const CATEGORY_COLORS = {
    Snacks: '#16A34A',
    Food: '#22C55E',
    Travel: '#0EA5E9',
    Books: '#8B5CF6',
    Entertainment: '#F59E0B',
    Other: '#64748B'
  };

  const inrIntFormatter = new Intl.NumberFormat('en-IN', {
    maximumFractionDigits: 0
  });

  const inrDecFormatter = new Intl.NumberFormat('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  });

  function pad2(n) {
    return n < 10 ? '0' + n : String(n);
  }

  /**
   * Returns today's local date as YYYY-MM-DD.
   */
  function today() {
    const now = new Date();
    return (
      now.getFullYear() +
      '-' +
      pad2(now.getMonth() + 1) +
      '-' +
      pad2(now.getDate())
    );
  }

  /**
   * Parses YYYY-MM-DD strictly without timezone drift.
   * Returns { y, m, d, utcMs } or null if invalid.
   */
  function parseLocalDate(str) {
    if (typeof str !== 'string') return null;
    const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(str.trim());
    if (!match) return null;

    const y = Number(match[1]);
    const m = Number(match[2]);
    const d = Number(match[3]);
    if (m < 1 || m > 12 || d < 1 || d > 31) return null;

    const utcMs = Date.UTC(y, m - 1, d);
    const check = new Date(utcMs);
    if (
      check.getUTCFullYear() !== y ||
      check.getUTCMonth() !== m - 1 ||
      check.getUTCDate() !== d
    ) {
      return null;
    }
    return { y, m, d, utcMs };
  }

  function isValidDateString(str) {
    return parseLocalDate(str) !== null;
  }

  /**
   * Whole calendar days from fromStr to toStr (toStr - fromStr).
   */
  function diffDays(fromStr, toStr) {
    const a = parseLocalDate(fromStr);
    const b = parseLocalDate(toStr);
    if (!a || !b) return null;
    return Math.round((b.utcMs - a.utcMs) / MS_PER_DAY);
  }

  /**
   * Returns a YYYY-MM-DD string offset by `days` from `dateStr`.
   */
  function addDays(dateStr, days) {
    const parsed = parseLocalDate(dateStr);
    if (!parsed) return null;
    const d = new Date(parsed.utcMs + days * MS_PER_DAY);
    return (
      d.getUTCFullYear() +
      '-' +
      pad2(d.getUTCMonth() + 1) +
      '-' +
      pad2(d.getUTCDate())
    );
  }

  /**
   * Formats YYYY-MM-DD as "12 Dec 2026".
   */
  function formatDisplayDate(str) {
    const parsed = parseLocalDate(str);
    if (!parsed) return '';
    return parsed.d + ' ' + MONTHS_SHORT[parsed.m - 1] + ' ' + parsed.y;
  }

  /**
   * Formats integer paise as Indian Rupee string, e.g. "₹1,25,000.50".
   * Decimals are shown only when paise !== 0.
   * Options: { showPlus?: boolean, forceMinus?: boolean }
   */
  function formatINR(paise, options) {
    const opts = options || {};
    let safe = Number(paise);
    if (!Number.isFinite(safe)) safe = 0;
    safe = Math.round(safe);
    if (Object.is(safe, -0) || safe === 0) safe = 0;

    const isNeg = safe < 0 || opts.forceMinus === true;
    const absPaise = Math.abs(safe);
    const hasPaise = absPaise % 100 !== 0;

    const numStr = hasPaise
      ? inrDecFormatter.format(absPaise / 100)
      : inrIntFormatter.format(absPaise / 100);

    let prefix = '';
    if (isNeg && absPaise > 0) {
      prefix = '\u2212'; // Unicode minus −
    } else if (opts.forceMinus && absPaise === 0) {
      prefix = '';
    } else if (opts.showPlus && safe > 0) {
      prefix = '+';
    }

    return prefix + '\u20B9' + numStr;
  }

  /**
   * Formats paise as plain decimal string for form input (e.g. 1050 -> "10.50", 1000 -> "10").
   */
  function paiseToInputString(paise) {
    if (!Number.isFinite(paise) || paise <= 0) return '';
    const abs = Math.round(paise);
    if (abs % 100 === 0) return String(abs / 100);
    return (abs / 100).toFixed(2);
  }

  function computeTotals(transactions) {
    let receivedPaise = 0;
    let spentPaise = 0;
    const list = Array.isArray(transactions) ? transactions : [];
    for (let i = 0; i < list.length; i++) {
      const tx = list[i];
      if (!tx || !Number.isFinite(tx.amountPaise)) continue;
      if (tx.type === 'in') {
        receivedPaise += tx.amountPaise;
      } else if (tx.type === 'out') {
        spentPaise += tx.amountPaise;
      }
    }
    return {
      receivedPaise,
      spentPaise,
      balancePaise: receivedPaise - spentPaise
    };
  }

  function computeCategoryShares(transactions) {
    const totals = new Map();
    let spentPaise = 0;
    const list = Array.isArray(transactions) ? transactions : [];

    for (let i = 0; i < list.length; i++) {
      const tx = list[i];
      if (!tx || tx.type !== 'out' || !Number.isFinite(tx.amountPaise) || tx.amountPaise <= 0) {
        continue;
      }
      spentPaise += tx.amountPaise;
      totals.set(tx.category, (totals.get(tx.category) || 0) + tx.amountPaise);
    }

    if (spentPaise === 0) return [];

    const shares = [];
    totals.forEach(function (amountPaise, category) {
      shares.push({
        category,
        amountPaise,
        percentage: Math.round((amountPaise / spentPaise) * 100),
        color: CATEGORY_COLORS[category] || '#64748B'
      });
    });

    shares.sort(function (a, b) {
      if (b.amountPaise !== a.amountPaise) {
        return b.amountPaise - a.amountPaise;
      }
      return a.category.localeCompare(b.category);
    });

    return shares;
  }

  function computeGoalProgress(balancePaise, goal) {
    if (!goal || !Number.isFinite(goal.targetPaise) || goal.targetPaise <= 0) {
      return { hasGoal: false };
    }
    const safeBalance = Number.isFinite(balancePaise) ? balancePaise : 0;
    const rawPercent = (safeBalance / goal.targetPaise) * 100;
    const percent = safeBalance <= 0 ? 0 : Math.min(100, Math.floor(rawPercent));
    const remainingPaise = goal.targetPaise - safeBalance;
    return {
      hasGoal: true,
      name: goal.name || '',
      targetPaise: goal.targetPaise,
      targetDate: goal.targetDate,
      percent,
      remainingPaise,
      reached: remainingPaise <= 0
    };
  }

  function computeAlerts(transactions, goal, todayStr) {
    const refToday = isValidDateString(todayStr) ? todayStr : today();
    const totals = computeTotals(transactions);
    const shares = computeCategoryShares(transactions);
    const alerts = [];

    // Alert A: date-based daily saving needed
    if (!goal || !Number.isFinite(goal.targetPaise) || goal.targetPaise <= 0) {
      alerts.push({
        id: 'goal-daily',
        kind: 'info',
        icon: 'target',
        text: 'Set a savings goal to get a daily saving target.'
      });
    } else {
      const remainingPaise = goal.targetPaise - totals.balancePaise;
      const daysLeft = diffDays(refToday, goal.targetDate);
      if (remainingPaise <= 0) {
        alerts.push({
          id: 'goal-daily',
          kind: 'success',
          icon: 'check',
          text: "You've reached your goal. Great work!"
        });
      } else if (daysLeft !== null && daysLeft < 0) {
        alerts.push({
          id: 'goal-daily',
          kind: 'warning',
          icon: 'clock',
          text:
            "Your goal date has passed. You're " +
            formatINR(remainingPaise) +
            ' short. Set a new date.'
        });
      } else if (daysLeft === 0) {
        alerts.push({
          id: 'goal-daily',
          kind: 'warning',
          icon: 'clock',
          text:
            "Your goal date is today. You're " +
            formatINR(remainingPaise) +
            ' short.'
        });
      } else {
        const perDayRupees = Math.ceil(remainingPaise / 100 / daysLeft);
        const dayWord = daysLeft === 1 ? '1 day' : daysLeft + ' days';
        alerts.push({
          id: 'goal-daily',
          kind: 'info',
          icon: 'target',
          text:
            'Save ' +
            formatINR(perDayRupees * 100) +
            ' a day to reach your goal in ' +
            dayWord +
            '.'
        });
      }
    }

    // Alert B: top category share
    if (shares.length === 0) {
      alerts.push({
        id: 'category-share',
        kind: 'info',
        icon: 'pie',
        text: 'Add an expense to see where your money goes.'
      });
    } else {
      const top = shares[0];
      const verb = top.category === 'Snacks' || top.category === 'Books' ? 'are' : 'is';
      alerts.push({
        id: 'category-share',
        kind: top.percentage >= 40 ? 'warning' : 'info',
        icon: 'pie',
        text: top.category + ' ' + verb + ' ' + top.percentage + '% of your spending.'
      });
    }

    // Alert C: negative balance warning
    if (totals.balancePaise < 0) {
      alerts.push({
        id: 'balance-warning',
        kind: 'danger',
        icon: 'alert',
        text:
          "You've spent " +
          formatINR(Math.abs(totals.balancePaise)) +
          " more than you've received."
      });
    }

    return alerts;
  }

  function sortTransactionsNewestFirst(transactions) {
    const copy = Array.isArray(transactions) ? transactions.slice() : [];
    copy.sort(function (a, b) {
      if (a.date !== b.date) {
        return b.date.localeCompare(a.date);
      }
      return (b.createdAt || 0) - (a.createdAt || 0);
    });
    return copy;
  }

  function filterTransactions(transactions, filters) {
    const f = filters || {};
    const list = Array.isArray(transactions) ? transactions : [];
    const search = typeof f.search === 'string' ? f.search.trim().toLowerCase() : '';
    const hasValidRange =
      !(f.fromDate && f.toDate && f.fromDate > f.toDate);

    return list.filter(function (tx) {
      if (f.type && f.type !== 'all' && tx.type !== f.type) {
        return false;
      }
      if (f.category && f.category !== 'all' && tx.category !== f.category) {
        return false;
      }
      if (hasValidRange) {
        if (f.fromDate && tx.date < f.fromDate) return false;
        if (f.toDate && tx.date > f.toDate) return false;
      }
      if (search) {
        const hayNote = (tx.note || '').toLowerCase();
        const hayCat = (tx.category || '').toLowerCase();
        if (hayNote.indexOf(search) === -1 && hayCat.indexOf(search) === -1) {
          return false;
        }
      }
      return true;
    });
  }

  Savry.calc = {
    CATEGORIES,
    CATEGORY_COLORS,
    MIN_DATE,
    MAX_AMOUNT_RUPEES,
    MAX_AMOUNT_PAISE,
    MAX_NOTE_LENGTH,
    MAX_GOAL_NAME_LENGTH,
    today,
    parseLocalDate,
    isValidDateString,
    diffDays,
    addDays,
    formatDisplayDate,
    formatINR,
    paiseToInputString,
    computeTotals,
    computeCategoryShares,
    computeGoalProgress,
    computeAlerts,
    sortTransactionsNewestFirst,
    filterTransactions
  };
})(window);
