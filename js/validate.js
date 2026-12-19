(function (global) {
  'use strict';

  const Savry = (global.Savry = global.Savry || {});
  const calc = Savry.calc;

  /**
   * Validates an amount string and converts to integer paise.
   * Rejects blank, 0, negative, scientific notation (e), >2 decimals, >₹1,00,00,000.
   */
  function validateAmount(rawAmount) {
    const raw = typeof rawAmount === 'string' ? rawAmount.trim() : String(rawAmount || '').trim();
    if (!raw) {
      return { ok: false, error: 'Enter an amount.' };
    }
    if (/[eE]/.test(raw)) {
      return { ok: false, error: 'Enter a plain number without scientific notation.' };
    }
    if (raw.startsWith('-')) {
      return { ok: false, error: 'Amount must be greater than 0.' };
    }
    if (!/^\d+(\.\d+)?$/.test(raw)) {
      return { ok: false, error: 'Enter a valid amount using numbers only.' };
    }

    const parts = raw.split('.');
    if (parts[1] && parts[1].length > 2) {
      return { ok: false, error: 'Use at most 2 decimal places.' };
    }

    const rupeesPart = Number(parts[0]);
    const paisePart = parts[1] ? Number(parts[1].padEnd(2, '0')) : 0;
    const totalPaise = rupeesPart * 100 + paisePart;

    if (!Number.isSafeInteger(totalPaise) || totalPaise <= 0) {
      return { ok: false, error: 'Amount must be greater than 0.' };
    }
    if (totalPaise > calc.MAX_AMOUNT_PAISE) {
      return { ok: false, error: 'Maximum amount is \u20B91,00,00,000.' };
    }

    return { ok: true, paise: totalPaise };
  }

  function validateTransactionInput(input, todayStr) {
    const refToday = calc.isValidDateString(todayStr) ? todayStr : calc.today();
    const errors = {};

    const date = typeof input.date === 'string' ? input.date.trim() : '';
    if (!date) {
      errors.date = 'Choose a date.';
    } else if (!calc.isValidDateString(date)) {
      errors.date = 'Enter a valid calendar date.';
    } else if (date < calc.MIN_DATE) {
      errors.date = 'Date must be on or after 1 Jan 2020.';
    } else if (date > refToday) {
      errors.date = "Date can't be in the future.";
    }

    const type = input.type;
    if (type !== 'in' && type !== 'out') {
      errors.type = 'Choose Money in or Money out.';
    }

    const category = typeof input.category === 'string' ? input.category.trim() : '';
    const allowed = calc.CATEGORIES[type] || [];
    if (!category) {
      errors.category = 'Choose a category.';
    } else if (allowed.indexOf(category) === -1) {
      errors.category = 'Choose a valid category for this type.';
    }

    const amountResult = validateAmount(input.amount);
    if (!amountResult.ok) {
      errors.amount = amountResult.error;
    }

    const note = typeof input.note === 'string' ? input.note.trim() : '';
    if (note.length > calc.MAX_NOTE_LENGTH) {
      errors.note = 'Note must be 100 characters or less.';
    }

    const valid = Object.keys(errors).length === 0;
    return {
      valid,
      errors,
      value: valid
        ? {
            date,
            type,
            category,
            amountPaise: amountResult.paise,
            note
          }
        : null
    };
  }

  function validateGoalInput(input, todayStr) {
    const refToday = calc.isValidDateString(todayStr) ? todayStr : calc.today();
    const errors = {};

    const name = typeof input.name === 'string' ? input.name.trim() : '';
    if (name.length > calc.MAX_GOAL_NAME_LENGTH) {
      errors.name = 'Goal name must be 40 characters or less.';
    }

    const amountResult = validateAmount(input.targetAmount);
    if (!amountResult.ok) {
      errors.targetAmount = amountResult.error;
    }

    const targetDate = typeof input.targetDate === 'string' ? input.targetDate.trim() : '';
    if (!targetDate) {
      errors.targetDate = 'Choose a target date.';
    } else if (!calc.isValidDateString(targetDate)) {
      errors.targetDate = 'Enter a valid calendar date.';
    } else if (targetDate < refToday) {
      errors.targetDate = 'Target date must be today or later.';
    }

    const valid = Object.keys(errors).length === 0;
    return {
      valid,
      errors,
      value: valid
        ? {
            name,
            targetPaise: amountResult.paise,
            targetDate
          }
        : null
    };
  }

  Savry.validate = {
    validateAmount,
    validateTransactionInput,
    validateGoalInput
  };
})(window);
