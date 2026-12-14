(() => {
  "use strict";

  const MONTHS_NOMINATIVE = [
    "Январь", "Февраль", "Март", "Апрель", "Май", "Июнь",
    "Июль", "Август", "Сентябрь", "Октябрь", "Ноябрь", "Декабрь"
  ];

  const MONTHS_GENITIVE = [
    "января", "февраля", "марта", "апреля", "мая", "июня",
    "июля", "августа", "сентября", "октября", "ноября", "декабря"
  ];

  const WEEKDAYS_FULL = [
    "воскресенье", "понедельник", "вторник", "среда",
    "четверг", "пятница", "суббота"
  ];

  // Работаем с локальными датами в полдень, чтобы исключить сдвиги часовых поясов
  function makeLocalDate(year, month, day) {
    return new Date(year, month, day, 12, 0, 0, 0);
  }

  function getToday() {
    const now = new Date();
    return makeLocalDate(now.getFullYear(), now.getMonth(), now.getDate());
  }

  function addDays(date, days) {
    return makeLocalDate(date.getFullYear(), date.getMonth(), date.getDate() + days);
  }

  function isSameDay(a, b) {
    return (
      a.getFullYear() === b.getFullYear() &&
      a.getMonth() === b.getMonth() &&
      a.getDate() === b.getDate()
    );
  }

  function diffCalendarDays(fromDate, toDate) {
    const utcFrom = Date.UTC(fromDate.getFullYear(), fromDate.getMonth(), fromDate.getDate());
    const utcTo = Date.UTC(toDate.getFullYear(), toDate.getMonth(), toDate.getDate());
    return Math.round((utcTo - utcFrom) / 86400000);
  }

  function roundClean(num) {
    return Math.round(num * 10000) / 10000;
  }

  function formatNum(num) {
    return String(roundClean(num)).replace(".", ",");
  }

  function pluralize(n, forms) {
    if (!Number.isInteger(n)) {
      return forms[1]; // например: 1,5 дня / 0,5 таблетки
    }
    const abs = Math.abs(n) % 100;
    const n1 = abs % 10;
    if (abs > 10 && abs < 20) return forms[2];
    if (n1 > 1 && n1 < 5) return forms[1];
    if (n1 === 1) return forms[0];
    return forms[2];
  }

  function formatFullDate(date) {
    return `${date.getDate()} ${MONTHS_GENITIVE[date.getMonth()]} ${date.getFullYear()}`;
  }

  function formatDayMonth(date) {
    return `${date.getDate()} ${MONTHS_GENITIVE[date.getMonth()]}`;
  }

  // Элементы DOM
  const dateWrap = document.getElementById("date-picker-wrap");
  const dateTrigger = document.getElementById("date-trigger");
  const dateDisplayText = document.getElementById("date-display-text");
  const calendarPopup = document.getElementById("calendar-popup");
  const calTitle = document.getElementById("cal-title");
  const calGrid = document.getElementById("cal-grid");
  const calPrevBtn = document.getElementById("cal-prev");
  const calNextBtn = document.getElementById("cal-next");
  const calTodayBtn = document.getElementById("cal-today-btn");

  const totalPillsInput = document.getElementById("total-pills");
  const pillsPerDoseInput = document.getElementById("pills-per-dose");
  const timesPerDayInput = document.getElementById("times-per-day");

  const resultValid = document.getElementById("result-valid");
  const resultEmpty = document.getElementById("result-empty");
  const resultDateEl = document.getElementById("result-date");
  const resultWeekdayEl = document.getElementById("result-weekday");
  const resultRelativeEl = document.getElementById("result-relative");
  const warningReveal = document.getElementById("warning-reveal");
  const weekendAlertTextEl = document.getElementById("weekend-alert-text");
  const statDailyEl = document.getElementById("stat-daily");
  const statDurationEl = document.getElementById("stat-duration");
  const statLastDayEl = document.getElementById("stat-last-day");
  const remainderNoteEl = document.getElementById("remainder-note");

  // Состояние даты
  let selectedDate = getToday();
  let viewYear = selectedDate.getFullYear();
  let viewMonth = selectedDate.getMonth();

  // --- Календарь ---
  function updateDateTriggerLabel() {
    const today = getToday();
    let suffix = "";
    if (isSameDay(selectedDate, today)) {
      suffix = " (сегодня)";
    } else if (isSameDay(selectedDate, addDays(today, -1))) {
      suffix = " (вчера)";
    } else if (isSameDay(selectedDate, addDays(today, 1))) {
      suffix = " (завтра)";
    }
    dateDisplayText.textContent = `${formatFullDate(selectedDate)} г.${suffix}`;
  }

  function renderCalendar() {
    calTitle.textContent = `${MONTHS_NOMINATIVE[viewMonth]} ${viewYear}`;
    calGrid.innerHTML = "";

    const today = getToday();
    const firstOfMonth = makeLocalDate(viewYear, viewMonth, 1);
    // Сдвиг для недели с понедельника (Пн = 0 ... Вс = 6)
    const startOffset = (firstOfMonth.getDay() + 6) % 7;
    const gridStartDate = addDays(firstOfMonth, -startOffset);

    const totalCells = 42;
    const fragment = document.createDocumentFragment();

    for (let i = 0; i < totalCells; i++) {
      const cellDate = addDays(gridStartDate, i);
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "cal-day";
      btn.textContent = String(cellDate.getDate());
      btn.setAttribute("aria-label", formatFullDate(cellDate));

      if (cellDate.getMonth() !== viewMonth) {
        btn.classList.add("is-outside");
      }

      const dow = cellDate.getDay();
      if (dow === 0 || dow === 6) {
        btn.classList.add("is-weekend");
      }

      if (isSameDay(cellDate, today)) {
        btn.classList.add("is-today");
      }

      if (isSameDay(cellDate, selectedDate)) {
        btn.classList.add("is-selected");
        btn.setAttribute("aria-current", "date");
      }

      btn.addEventListener("click", () => {
        selectedDate = cellDate;
        viewYear = cellDate.getFullYear();
        viewMonth = cellDate.getMonth();
        updateDateTriggerLabel();
        closeCalendar();
        calculate();
      });

      fragment.appendChild(btn);
    }

    calGrid.appendChild(fragment);
  }

  function openCalendar() {
    viewYear = selectedDate.getFullYear();
    viewMonth = selectedDate.getMonth();
    renderCalendar();
    calendarPopup.hidden = false;
    dateTrigger.setAttribute("aria-expanded", "true");
  }

  function closeCalendar() {
    if (calendarPopup.hidden) return;
    calendarPopup.hidden = true;
    dateTrigger.setAttribute("aria-expanded", "false");
  }

  function toggleCalendar() {
    if (calendarPopup.hidden) {
      openCalendar();
    } else {
      closeCalendar();
    }
  }

  dateTrigger.addEventListener("click", toggleCalendar);

  calPrevBtn.addEventListener("click", () => {
    viewMonth -= 1;
    if (viewMonth < 0) {
      viewMonth = 11;
      viewYear -= 1;
    }
    renderCalendar();
  });

  calNextBtn.addEventListener("click", () => {
    viewMonth += 1;
    if (viewMonth > 11) {
      viewMonth = 0;
      viewYear += 1;
    }
    renderCalendar();
  });

  calTodayBtn.addEventListener("click", () => {
    selectedDate = getToday();
    viewYear = selectedDate.getFullYear();
    viewMonth = selectedDate.getMonth();
    updateDateTriggerLabel();
    closeCalendar();
    calculate();
  });

  document.addEventListener("click", (e) => {
    if (!calendarPopup.hidden && !dateWrap.contains(e.target)) {
      closeCalendar();
    }
  });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && !calendarPopup.hidden) {
      closeCalendar();
      dateTrigger.focus();
    }
  });

  // --- Числовые поля, кнопки +/- и пресеты ---
  function parsePositiveNumber(inputEl) {
    const raw = String(inputEl.value).trim().replace(",", ".");
    if (!raw) return NaN;
    const val = Number(raw);
    return Number.isFinite(val) && val > 0 ? val : NaN;
  }

  function syncPresetChips(inputId) {
    const inputEl = document.getElementById(inputId);
    const currentVal = parsePositiveNumber(inputEl);
    const row = document.querySelector(`.preset-row[data-preset-for="${inputId}"]`);
    if (!row) return;

    row.querySelectorAll(".preset-chip").forEach((chip) => {
      const chipVal = Number(chip.dataset.value);
      const isMatch = Number.isFinite(currentVal) && Math.abs(currentVal - chipVal) < 1e-6;
      chip.classList.toggle("is-active", isMatch);
    });
  }

  document.querySelectorAll(".step-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      const targetId = btn.dataset.target;
      const delta = Number(btn.dataset.delta);
      const inputEl = document.getElementById(targetId);
      if (!inputEl) return;

      const current = parsePositiveNumber(inputEl) || 0;
      let next;

      if (targetId === "pills-per-dose") {
        // Удобный шаг для четвертинок и половинок (0.25 <-> 0.5 <-> 1 <-> 1.5 ...)
        if (delta < 0 && current <= 0.5) {
          next = 0.25;
        } else if (delta > 0 && current < 0.5) {
          next = 0.5;
        } else {
          next = Math.max(0.25, roundClean(current + delta));
        }
      } else {
        const min = Number(inputEl.min) || 1;
        const max = Number(inputEl.max) || 100000;
        next = Math.min(max, Math.max(min, roundClean(current + delta)));
      }

      inputEl.value = String(next);
      syncPresetChips(targetId);
      calculate();
    });
  });

  document.querySelectorAll(".preset-row").forEach((row) => {
    const targetId = row.dataset.presetFor;
    const inputEl = document.getElementById(targetId);
    if (!inputEl) return;

    row.querySelectorAll(".preset-chip").forEach((chip) => {
      chip.addEventListener("click", () => {
        inputEl.value = chip.dataset.value;
        syncPresetChips(targetId);
        calculate();
      });
    });
  });

  [totalPillsInput, pillsPerDoseInput, timesPerDayInput].forEach((inputEl) => {
    inputEl.addEventListener("input", () => {
      syncPresetChips(inputEl.id);
      calculate();
    });
  });

  // --- Основной расчёт ---
  function calculate() {
    const totalPills = parsePositiveNumber(totalPillsInput);
    const pillsPerDose = parsePositiveNumber(pillsPerDoseInput);
    const timesPerDay = parsePositiveNumber(timesPerDayInput);

    if (!Number.isFinite(totalPills) || !Number.isFinite(pillsPerDose) || !Number.isFinite(timesPerDay)) {
      document.getElementById("result-details").hidden = resultValid.hidden = true;
      resultEmpty.hidden = false;
      return;
    }

    document.getElementById("result-details").hidden = resultValid.hidden = false;
    resultEmpty.hidden = true;

    const dailyDose = roundClean(pillsPerDose * timesPerDay);
    const exactDays = totalPills / dailyDose;
    const fullDays = Math.floor(exactDays + 1e-9);
    let remainderPills = roundClean(totalPills - fullDays * dailyDose);
    if (remainderPills < 1e-6) remainderPills = 0;

    // Дата следующей явки (день, когда полных суточных доз больше не остаётся)
    const visitDate = addDays(selectedDate, fullDays);
    const today = getToday();
    const daysFromToday = diffCalendarDays(today, visitDate);

    // Отображение главной даты
    resultDateEl.textContent = formatFullDate(visitDate);
    resultWeekdayEl.textContent = WEEKDAYS_FULL[visitDate.getDay()];

    // Бейдж относительно сегодняшнего дня
    resultRelativeEl.style.background = "";
    resultRelativeEl.style.color = "";
    resultRelativeEl.style.borderColor = "";

    if (daysFromToday === 0) {
      resultRelativeEl.textContent = "сегодня";
      resultRelativeEl.style.background = "#fef3c7";
      resultRelativeEl.style.color = "#92400e";
      resultRelativeEl.style.borderColor = "#fde68a";
    } else if (daysFromToday === 1) {
      resultRelativeEl.textContent = "завтра";
    } else if (daysFromToday > 1) {
      resultRelativeEl.textContent = `через ${daysFromToday} ${pluralize(daysFromToday, ["день", "дня", "дней"])}`;
    } else {
      const ago = Math.abs(daysFromToday);
      resultRelativeEl.textContent = `${ago} ${pluralize(ago, ["день", "дня", "дней"])} назад`;
      resultRelativeEl.style.background = "#ffe4e6";
      resultRelativeEl.style.color = "#be123c";
      resultRelativeEl.style.borderColor = "#fecdd3";
    }

    // Статистика
    statDailyEl.textContent = `${formatNum(dailyDose)} ${pluralize(dailyDose, ["таблетка", "таблетки", "таблеток"])} в день`;

    if (fullDays >= 1) {
      const daysLabel = `${fullDays} ${pluralize(fullDays, ["день", "дня", "дней"])}`;
      statDurationEl.textContent = remainderPills > 0
        ? `${daysLabel} (+${formatNum(remainderPills)} таб.)`
        : daysLabel;

      const lastFullDay = addDays(selectedDate, fullDays - 1);
      statLastDayEl.textContent = formatFullDate(lastFullDay);
    } else {
      statDurationEl.textContent = "менее 1 дня";
      statLastDayEl.textContent = "закончатся в день выписки";
    }

    // Проверка на выходной день (суббота / воскресенье)
    const visitDow = visitDate.getDay();
    if (visitDow === 6 || visitDow === 0) {
      const shiftToFriday = visitDow === 6 ? -1 : -2;
      const fridayDate = addDays(visitDate, shiftToFriday);
      const dayNameAcc = visitDow === 6 ? "субботу" : "воскресенье";

      if (diffCalendarDays(selectedDate, fridayDate) >= 0) {
        weekendAlertTextEl.textContent = `Явка выпадает на ${dayNameAcc} — рекомендуем прийти заранее в пятницу, ${formatDayMonth(fridayDate)}.`;
      } else {
        weekendAlertTextEl.textContent = `Обратите внимание: дата окончания таблеток выпадает на ${dayNameAcc}.`;
      }
      warningReveal.setAttribute("aria-hidden", "false");
    } else {
      warningReveal.setAttribute("aria-hidden", "true");
    }

    // Примечание при неполном остатке на последний день
    if (remainderPills > 0) {
      if (fullDays > 0) {
        remainderNoteEl.textContent =
          `На ${formatDayMonth(visitDate)} останется ${formatNum(remainderPills)} таб. из необходимых ${formatNum(dailyDose)} таб. в сутки — лекарство закончится в этот день.`;
      } else {
        remainderNoteEl.textContent =
          `Выписано ${formatNum(totalPills)} таб. при суточной норме ${formatNum(dailyDose)} таб. — запаса не хватит даже на один полный день.`;
      }
      remainderNoteEl.hidden = false;
    } else {
      remainderNoteEl.hidden = true;
    }

  }

  const card = document.querySelector(".result-card");
  const details = document.getElementById("result-details");
  const formSection = document.querySelector(".calculator-shell");

  // Clip only the pixels the form has scrolled past; keep document height stable.
  function clipDetails() {
    // The warning grows over the form. Only the base card occupies document space.
    const warningHeight = warningReveal.getBoundingClientRect().height;

    const gap = parseFloat(getComputedStyle(formSection).marginTop);
    const overlap = card.getBoundingClientRect().bottom + gap - formSection.getBoundingClientRect().top;
    const clipped = Math.min(details.offsetHeight, Math.max(0, overlap - warningHeight));
    card.style.setProperty("--clip-bottom", clipped + "px");
    const covered = overlap - clipped;
    formSection.style.clipPath = covered > 0 ? `inset(${covered}px -32px -32px)` : "";
  }
  document.body.addEventListener("scroll", clipDetails, { passive: true });
  const warningBox = warningReveal.querySelector(".warning-clip");
  new ResizeObserver(() => {
    card.style.setProperty("--warning-height", warningBox.getBoundingClientRect().height + "px");
  }).observe(warningBox);
  new ResizeObserver(clipDetails).observe(card);

  // Инициализация
  document.getElementById("calc-form").addEventListener("submit", (e) => e.preventDefault());
  updateDateTriggerLabel();
  calculate();
})();
