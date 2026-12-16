(function () {
  'use strict';

  var STORAGE_KEY = 'ddl.calendar.v1';
  var RANGE_START = '2026-12-16';
  var RANGE_END = '2027-02-28';
  var WEEKDAYS = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'];
  var WEEKDAYS_LONG = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  var MONTHS_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  var MONTHS_LONG = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  var SUBJECTS = [
    { id: 'cs', label: 'CS', total: 51 },
    { id: 'math', label: 'Math', total: 44 },
    { id: 'eng', label: 'Eng.', total: 99 }
  ];
  var TAGS = [
    { id: 'license', emoji: '🚗', label: 'Driving' },
    { id: 'hospital', emoji: '🏥', label: 'Hospital' },
    { id: 'companion', emoji: '💞', label: 'Time together' },
    { id: 'other', emoji: '📌', label: 'Other' }
  ];
  var TAGS_BY_ID = {};
  TAGS.forEach(function (tag) {
    TAGS_BY_ID[tag.id] = tag;
  });
  var DEFAULT_TAG = 'other';
  var NOTE_LIMIT = 300;
  var SCI_LIMIT = 80;
  var TOTAL_DAYS = 75;

  var state;
  var days = [];
  var daysByKey = new Map();
  var cellsByKey = new Map();
  var progressRefs = {};
  var todayKey = '';
  var countdownDays = 0;
  var activeDateKey = null;
  var lastFocusedBeforeSheet = null;
  var sheetCloseTimer = null;
  var toastTimer = null;
  var clockTimer = null;
  var els = {};

  function byId(id) {
    return document.getElementById(id);
  }

  function pad2(value) {
    return value < 10 ? '0' + value : String(value);
  }

  function dateToKey(date) {
    return date.getFullYear() + '-' + pad2(date.getMonth() + 1) + '-' + pad2(date.getDate());
  }

  function parseKey(key) {
    var parts = key.split('-');
    return new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
  }

  function addDays(date, amount) {
    return new Date(date.getFullYear(), date.getMonth(), date.getDate() + amount);
  }

  function dayStamp(key) {
    var parts = key.split('-');
    return Date.UTC(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
  }

  function daysBetween(fromKey, toKey) {
    return Math.round((dayStamp(toKey) - dayStamp(fromKey)) / 86400000);
  }

  function isDateKeyInRange(key) {
    return /^\d{4}-\d{2}-\d{2}$/.test(key) && key >= RANGE_START && key <= RANGE_END;
  }

  TOTAL_DAYS = daysBetween(RANGE_START, RANGE_END) + 1;

  function createDefaultState() {
    var counts = {};
    SUBJECTS.forEach(function (subject) {
      counts[subject.id] = 0;
    });
    return { version: 2, counts: counts, marks: {}, sci: '' };
  }

  function getBridge() {
    var bridge = window.AndroidStore;
    if (bridge && typeof bridge.load === 'function' && typeof bridge.save === 'function') {
      return bridge;
    }
    return null;
  }

  function readStoredRaw() {
    var bridge = getBridge();
    if (bridge) {
      try {
        var bridged = bridge.load();
        if (bridged) return bridged;
      } catch (error) {
        // Fall through to local storage.
      }
    }
    try {
      return window.localStorage.getItem(STORAGE_KEY);
    } catch (error) {
      return null;
    }
  }

  function writeStoredRaw(raw) {
    var saved = false;
    var bridge = getBridge();
    if (bridge) {
      try {
        bridge.save(raw);
        saved = true;
      } catch (error) {
        saved = false;
      }
    }
    try {
      window.localStorage.setItem(STORAGE_KEY, raw);
      saved = true;
    } catch (error) {
      // The native bridge can still make the save successful.
    }
    if (!saved) {
      showToast("Couldn't save your changes. Check storage space.");
    }
    return saved;
  }

  function persist() {
    return writeStoredRaw(JSON.stringify(state));
  }

  function getTag(tagId) {
    return TAGS_BY_ID[tagId] || null;
  }

  function normalizeTag(tagId) {
    return TAGS_BY_ID[tagId] ? tagId : null;
  }

  function normalizeEntry(raw) {
    if (!raw || typeof raw !== 'object') return null;
    var status = raw.status === 'done' || raw.status === 'postponed' ? raw.status : null;
    var wave = Boolean(raw.wave);
    var note = typeof raw.note === 'string' ? raw.note.slice(0, NOTE_LIMIT) : '';
    var tag = normalizeTag(raw.tag);
    if (wave && !tag) tag = DEFAULT_TAG;
    if (!status && !wave && !note && !tag) return null;
    return { status: status, wave: wave, note: note, tag: tag };
  }

  function parseStoredState(raw) {
    var base = createDefaultState();
    if (!raw) return base;

    var parsed;
    try {
      parsed = JSON.parse(raw);
    } catch (error) {
      return base;
    }
    if (!parsed || typeof parsed !== 'object') return base;

    var sourceCounts = parsed.counts && typeof parsed.counts === 'object' ? parsed.counts : {};
    var countMap = {
      cs: sourceCounts.cs !== undefined ? sourceCounts.cs : sourceCounts['408'],
      math: sourceCounts.math,
      eng: sourceCounts.eng !== undefined ? sourceCounts.eng : sourceCounts.english
    };
    SUBJECTS.forEach(function (subject) {
      var value = countMap[subject.id];
      if (typeof value === 'number' && isFinite(value)) {
        base.counts[subject.id] = Math.max(0, Math.min(subject.total, Math.floor(value)));
      }
    });

    if (parsed.marks && typeof parsed.marks === 'object') {
      Object.keys(parsed.marks).forEach(function (key) {
        if (!isDateKeyInRange(key)) return;
        var entry = normalizeEntry(parsed.marks[key]);
        if (entry) base.marks[key] = entry;
      });
    }

    if (typeof parsed.sci === 'string') {
      base.sci = parsed.sci.slice(0, SCI_LIMIT);
    } else if (typeof parsed.thesis === 'string') {
      base.sci = parsed.thesis.slice(0, SCI_LIMIT);
    }

    return base;
  }

  function loadState() {
    return parseStoredState(readStoredRaw());
  }

  function getEntry(key) {
    var entry = state.marks[key];
    if (!entry) return { status: null, wave: false, note: '', tag: null };
    return {
      status: entry.status || null,
      wave: Boolean(entry.wave),
      note: entry.note || '',
      tag: normalizeTag(entry.tag)
    };
  }

  function hasVisibleNote(entry) {
    return Boolean(entry && entry.wave && typeof entry.note === 'string' && entry.note.trim());
  }

  function setEntry(key, patch) {
    if (!isDateKeyInRange(key)) return;
    var current = getEntry(key);
    var next = {
      status: Object.prototype.hasOwnProperty.call(patch, 'status') ? patch.status : current.status,
      wave: Object.prototype.hasOwnProperty.call(patch, 'wave') ? Boolean(patch.wave) : current.wave,
      note: Object.prototype.hasOwnProperty.call(patch, 'note') ? String(patch.note || '') : current.note,
      tag: Object.prototype.hasOwnProperty.call(patch, 'tag') ? normalizeTag(patch.tag) : current.tag
    };
    if (next.status !== 'done' && next.status !== 'postponed') next.status = null;
    if (next.wave && !next.tag) next.tag = DEFAULT_TAG;
    next.note = next.note.slice(0, NOTE_LIMIT);

    if (!next.status && !next.wave && !next.note && !next.tag) {
      delete state.marks[key];
    } else {
      state.marks[key] = next;
    }
    persist();
  }

  function announce(message) {
    if (!els.liveStatus) return;
    els.liveStatus.textContent = '';
    window.setTimeout(function () {
      els.liveStatus.textContent = message;
    }, 20);
  }

  function showToast(message, duration) {
    if (!els.toast) return;
    window.clearTimeout(toastTimer);
    els.toast.hidden = true;
    els.toast.textContent = message;
    void els.toast.offsetWidth;
    els.toast.hidden = false;
    toastTimer = window.setTimeout(function () {
      els.toast.hidden = true;
    }, duration || 2400);
  }

  function formatClock(now) {
    var hours = now.getHours();
    var minutes = now.getMinutes();
    var period = hours < 12 ? 'am' : 'pm';
    var hour12 = hours % 12;
    if (hour12 === 0) hour12 = 12;
    return pad2(hour12) + ':' + pad2(minutes) + period;
  }

  function updateClockDisplay(now) {
    var text = formatClock(now);
    els.currentTime.textContent = text;
    els.currentTime.setAttribute('datetime', now.toISOString());
    els.currentTime.setAttribute('aria-label', 'Current time: ' + text);
  }

  function formatRangeText() {
    var start = parseKey(RANGE_START);
    var end = parseKey(RANGE_END);
    return MONTHS_SHORT[start.getMonth()] + ' ' + start.getDate() + ', ' + start.getFullYear() +
      ' — ' + MONTHS_SHORT[end.getMonth()] + ' ' + end.getDate() + ', ' + end.getFullYear();
  }

  function updateCountdownDisplay() {
    els.countdownValue.textContent = String(countdownDays);
    els.countdownBox.setAttribute('aria-label', countdownDays + (countdownDays === 1 ? ' day left' : ' days left'));
  }

  function getCountdownDays(key) {
    if (key > RANGE_END) return 0;
    var remaining = daysBetween(key, RANGE_END) + 1;
    if (key < RANGE_START) remaining = TOTAL_DAYS;
    return Math.max(0, Math.min(TOTAL_DAYS, remaining));
  }

  function computeAverage() {
    var completed = 0;
    var targets = 0;
    SUBJECTS.forEach(function (subject) {
      completed += state.counts[subject.id];
      targets += subject.total;
    });
    if (countdownDays <= 0) return null;
    return Math.ceil((targets - completed) / countdownDays);
  }

  function updateAverage() {
    if (!els.avgValue) return;
    var average = computeAverage();
    if (average === null) {
      els.avgValue.textContent = '—';
      els.avgValue.setAttribute('aria-label', 'Average remaining tasks per day: not available');
    } else {
      els.avgValue.textContent = String(average);
      els.avgValue.setAttribute('aria-label', 'Average remaining tasks per day: ' + average);
    }
  }

  function buildDays() {
    var start = parseKey(RANGE_START);
    var end = parseKey(RANGE_END);
    var list = [];
    var cursor = new Date(start.getFullYear(), start.getMonth(), start.getDate());
    while (cursor <= end) {
      var key = dateToKey(cursor);
      var item = {
        key: key,
        date: new Date(cursor.getFullYear(), cursor.getMonth(), cursor.getDate()),
        monthAbbr: MONTHS_SHORT[cursor.getMonth()].toUpperCase()
      };
      list.push(item);
      daysByKey.set(key, item);
      cursor = addDays(cursor, 1);
    }
    days = list;
    return list;
  }

  function renderWeekdays() {
    var html = '';
    WEEKDAYS.forEach(function (label, index) {
      var cls = 'weekday';
      if (index === 0) cls += ' is-sun';
      if (index === 6) cls += ' is-sat';
      html += '<span class="' + cls + '">' + label + '</span>';
    });
    els.weekdays.innerHTML = html;
  }

  function statusMarkup(status) {
    if (status === 'done') {
      return '<span class="day-status"><svg class="mark-svg mark-circle" viewBox="0 0 36 36" aria-hidden="true"><circle cx="18" cy="18" r="15.25"/></svg></span>';
    }
    if (status === 'postponed') {
      return '<span class="day-status"><svg class="mark-svg mark-triangle" viewBox="0 0 44 38" aria-hidden="true"><path d="M22 3.8 L42 34 H2 Z"/></svg></span>';
    }
    return '';
  }

  function waveMarkup() {
    return '<span class="day-wave"><svg class="mark-svg mark-wave" viewBox="0 0 40 10" aria-hidden="true"><path d="M2 5.2 C5.2 1.7 8.2 1.7 11.4 5.2 S17.8 8.7 21 5.2 S27.4 1.7 30.6 5.2 S36.2 8.7 38.8 5.2"/></svg></span>';
  }

  function formatDayAria(day) {
    var date = day.date;
    var entry = getEntry(day.key);
    var parts = [
      WEEKDAYS_LONG[date.getDay()] + ', ' + MONTHS_LONG[date.getMonth()] + ' ' + date.getDate() + ', ' + date.getFullYear()
    ];
    if (day.key === todayKey) parts.push('Today');
    if (entry.status === 'done') {
      parts.push('On track');
    } else if (entry.status === 'postponed') {
      parts.push('Postponed');
    }
    if (entry.wave) {
      parts.push(entry.note.trim() ? 'Important note: ' + entry.note.trim() : 'Important');
    }
    if (!entry.status && !entry.wave) {
      parts.push('No marks');
    }
    parts.push('Tap to edit');
    return parts.join('. ') + '.';
  }

  function updateDayCell(key) {
    var cell = cellsByKey.get(key);
    var day = daysByKey.get(key);
    if (!cell || !day) return;
    var entry = getEntry(key);
    var hasStatus = entry.status === 'done' || entry.status === 'postponed';
    var tag = getTag(entry.tag) || getTag(DEFAULT_TAG);
    var markup = '';

    if (day.date.getDate() === 1 || key === RANGE_START) {
      markup += '<span class="month-tag" aria-hidden="true">' + day.monthAbbr + '</span>';
    }
    markup += '<span class="day-number">' + day.date.getDate() + '</span>';
    if (hasStatus) markup += statusMarkup(entry.status);
    if (entry.wave) markup += waveMarkup();
    if (hasVisibleNote(entry)) {
      markup += '<span class="day-tag" aria-hidden="true"><span class="day-tag-emoji">' + tag.emoji + '</span><span class="day-tag-dot"></span></span>';
    }

    cell.innerHTML = markup;
    cell.classList.toggle('is-today', key === todayKey);
    cell.classList.toggle('has-wave', Boolean(entry.wave));
    cell.classList.toggle('has-status', hasStatus);
    if (entry.wave) {
      cell.dataset.tag = tag.id;
    } else {
      delete cell.dataset.tag;
    }
    if (key === todayKey) {
      cell.setAttribute('aria-current', 'date');
    } else {
      cell.removeAttribute('aria-current');
    }
    cell.setAttribute('aria-label', formatDayAria(day));
  }

  function createDayCell(day) {
    var cell = document.createElement('button');
    cell.type = 'button';
    cell.className = 'day-cell';
    cell.dataset.date = day.key;
    cell.setAttribute('aria-haspopup', 'dialog');
    cellsByKey.set(day.key, cell);
    updateDayCell(day.key);
    return cell;
  }

  function renderCalendar() {
    daysByKey = new Map();
    cellsByKey = new Map();
    buildDays();

    var start = parseKey(RANGE_START);
    var end = parseKey(RANGE_END);
    var leading = start.getDay();
    var trailing = (7 - ((leading + days.length) % 7)) % 7;
    var fragment = document.createDocumentFragment();

    for (var i = 0; i < leading; i += 1) {
      var blankStart = document.createElement('span');
      blankStart.className = 'day-cell day-cell--blank';
      blankStart.setAttribute('aria-hidden', 'true');
      fragment.appendChild(blankStart);
    }

    days.forEach(function (day) {
      fragment.appendChild(createDayCell(day));
    });

    for (var j = 0; j < trailing; j += 1) {
      var blankEnd = document.createElement('span');
      blankEnd.className = 'day-cell day-cell--blank';
      blankEnd.setAttribute('aria-hidden', 'true');
      fragment.appendChild(blankEnd);
    }

    els.calendarGrid.innerHTML = '';
    els.calendarGrid.appendChild(fragment);
    els.calendarGrid.setAttribute('aria-label', WEEKDAYS_LONG[start.getDay()] + ', ' + MONTHS_LONG[start.getMonth()] + ' ' + start.getDate() + ', ' + start.getFullYear() +
      ' to ' + WEEKDAYS_LONG[end.getDay()] + ', ' + MONTHS_LONG[end.getMonth()] + ' ' + end.getDate() + ', ' + end.getFullYear());
  }

  function renderHeader() {
    els.dateRange.textContent = formatRangeText();
    updateCountdownDisplay();
  }

  function countAriaLabel(subject) {
    var current = state.counts[subject.id];
    if (current >= subject.total) {
      return subject.label + ' complete: ' + current + ' of ' + subject.total;
    }
    return subject.label + ': ' + current + ' of ' + subject.total + '. Increase by one.';
  }

  function updateProgressRow(subject, bump) {
    var refs = progressRefs[subject.id];
    if (!refs) return;
    var current = state.counts[subject.id];
    var complete = current >= subject.total;
    refs.current.textContent = String(current);
    refs.denominator.textContent = '/' + subject.total;
    refs.countButton.disabled = complete;
    refs.countButton.classList.toggle('is-complete', complete);
    refs.plus.textContent = complete ? '✓' : '+';
    refs.minus.disabled = current <= 0;
    refs.countButton.setAttribute('aria-label', countAriaLabel(subject));
    refs.minus.setAttribute('aria-label', 'Decrease ' + subject.label);
    if (bump) {
      refs.countButton.classList.remove('bump');
      void refs.countButton.offsetWidth;
      refs.countButton.classList.add('bump');
    }
  }

  function renderProgress() {
    var html = '';
    SUBJECTS.forEach(function (subject) {
      html +=
        '<div class="progress-row" data-subject="' + subject.id + '">' +
          '<span class="task-label">' + subject.label + '</span>' +
          '<button class="count-button" type="button" data-action="increment" data-subject="' + subject.id + '">' +
            '<span class="plus-mark" aria-hidden="true">+</span>' +
            '<span class="count-fraction"><strong>0</strong><span class="denominator">/' + subject.total + '</span></span>' +
          '</button>' +
          '<button class="step-button" type="button" data-action="decrement" data-subject="' + subject.id + '" aria-label="Decrease ' + subject.label + '">−</button>' +
        '</div>';
    });
    els.progressList.innerHTML = html;

    SUBJECTS.forEach(function (subject) {
      var row = els.progressList.querySelector('.progress-row[data-subject="' + subject.id + '"]');
      progressRefs[subject.id] = {
        current: row.querySelector('.count-fraction strong'),
        denominator: row.querySelector('.denominator'),
        countButton: row.querySelector('.count-button'),
        plus: row.querySelector('.plus-mark'),
        minus: row.querySelector('.step-button')
      };
      updateProgressRow(subject, false);
    });
  }

  function renderTagOptions() {
    var html = '';
    TAGS.forEach(function (tag) {
      html +=
        '<button class="tag-chip" type="button" role="radio" aria-checked="false" tabindex="-1"' +
          ' data-tag="' + tag.id + '" data-tag-option="' + tag.id + '" aria-label="' + tag.label + ' tag">' +
          tag.emoji +
        '</button>';
    });
    els.tagOptions.innerHTML = html;
  }

  function changeCount(subjectId, delta) {
    var subject = null;
    SUBJECTS.forEach(function (item) {
      if (item.id === subjectId) subject = item;
    });
    if (!subject) return;
    var current = state.counts[subjectId] || 0;
    var next = Math.max(0, Math.min(subject.total, current + delta));
    if (next === current) return;
    state.counts[subjectId] = next;
    persist();
    updateProgressRow(subject, delta > 0);
    updateAverage();
    if (next >= subject.total) {
      announce(subject.label + ' complete: ' + next + ' of ' + subject.total);
    } else {
      announce(subject.label + ': ' + next + ' of ' + subject.total);
    }
  }

  function bindEvents() {
    els.calendarGrid.addEventListener('click', function (event) {
      var cell = event.target.closest('.day-cell[data-date]');
      if (!cell) return;
      openSheet(cell.dataset.date, cell);
    });

    els.progressList.addEventListener('click', function (event) {
      var button = event.target.closest('button[data-action][data-subject]');
      if (!button) return;
      if (button.dataset.action === 'increment') {
        changeCount(button.dataset.subject, 1);
      } else if (button.dataset.action === 'decrement') {
        changeCount(button.dataset.subject, -1);
      }
    });

    els.sciInput.addEventListener('input', function () {
      state.sci = els.sciInput.value.slice(0, SCI_LIMIT);
      persist();
    });

    els.sciInput.addEventListener('keydown', function (event) {
      if (event.key === 'Enter') {
        event.preventDefault();
        els.sciInput.blur();
      }
    });

    els.daySheet.addEventListener('keydown', onSheetKeydown);

    els.statusOptions.forEach(function (button) {
      button.addEventListener('click', onStatusOptionClick);
    });

    els.waveSwitch.addEventListener('click', onWaveSwitchClick);
    els.noteInput.addEventListener('input', onNoteInput);
    els.tagOptions.addEventListener('click', function (event) {
      var chip = event.target.closest('[data-tag-option]');
      if (!chip) return;
      onTagClick(chip.dataset.tagOption);
    });
    els.tagOptions.addEventListener('keydown', onTagGroupKeydown);

    els.sheetClose.addEventListener('click', closeSheet);
    els.sheetBackdrop.addEventListener('click', closeSheet);
    els.sheetDone.addEventListener('click', closeSheet);

    window.addEventListener('keydown', function (event) {
      if (event.key === 'Escape' && activeDateKey) {
        closeSheet();
      }
    });

    window.addEventListener('resize', updateAppHeight);
    window.addEventListener('orientationchange', function () {
      window.setTimeout(updateAppHeight, 120);
    });
    if (window.visualViewport) {
      window.visualViewport.addEventListener('resize', updateAppHeight);
    }

    document.addEventListener('visibilitychange', function () {
      if (!document.hidden) {
        refreshDateTime();
        scheduleNextTick();
        updateAppHeight();
      }
    });
    window.addEventListener('focus', function () {
      refreshDateTime();
      scheduleNextTick();
    });

    window.addEventListener('pageshow', function () {
      refreshDateTime();
      scheduleNextTick();
    });
  }

  function openSheet(key, trigger) {
    var day = daysByKey.get(key);
    if (!day) return;
    window.clearTimeout(sheetCloseTimer);
    activeDateKey = key;
    lastFocusedBeforeSheet = trigger || document.activeElement;

    var entry = getEntry(key);
    els.sheetTitle.textContent = WEEKDAYS_LONG[day.date.getDay()].slice(0, 3) + ', ' +
      MONTHS_SHORT[day.date.getMonth()] + ' ' + day.date.getDate() + ', ' + day.date.getFullYear();
    els.noteInput.value = entry.note;
    syncSheetControls(entry);
    els.sheetBody.scrollTop = 0;
    els.sheetBody.scrollLeft = 0;

    els.sheetLayer.hidden = false;
    window.requestAnimationFrame(function () {
      els.sheetLayer.classList.add('is-open');
      window.setTimeout(function () {
        if (activeDateKey === key) {
          els.daySheet.focus({ preventScroll: true });
        }
      }, 60);
    });
  }

  function closeSheet() {
    if (!activeDateKey) return;
    activeDateKey = null;
    els.sheetLayer.classList.remove('is-open');
    window.clearTimeout(sheetCloseTimer);
    sheetCloseTimer = window.setTimeout(function () {
      if (!activeDateKey) els.sheetLayer.hidden = true;
    }, 300);

    var target = lastFocusedBeforeSheet;
    lastFocusedBeforeSheet = null;
    if (target && document.contains(target)) {
      target.focus({ preventScroll: true });
    }
  }

  function syncSheetControls(entry) {
    var status = entry.status || null;
    var wave = Boolean(entry.wave);
    var tagId = normalizeTag(entry.tag);
    var currentTag = getTag(tagId) || getTag(DEFAULT_TAG);

    els.statusOptions.forEach(function (button) {
      button.setAttribute('aria-pressed', button.dataset.status === status ? 'true' : 'false');
    });

    els.waveSwitch.setAttribute('aria-checked', wave ? 'true' : 'false');
    els.importantCard.dataset.tag = currentTag.id;

    var chips = els.tagOptions.querySelectorAll('.tag-chip');
    Array.prototype.forEach.call(chips, function (chip) {
      var active = chip.dataset.tagOption === currentTag.id;
      chip.setAttribute('aria-checked', active ? 'true' : 'false');
      chip.tabIndex = active ? 0 : -1;
    });

    els.noteArea.hidden = !wave;
  }

  function onStatusOptionClick(event) {
    if (!activeDateKey) return;
    var button = event.currentTarget;
    var selected = button.dataset.status;
    var entry = getEntry(activeDateKey);
    var nextStatus = entry.status === selected ? null : selected;
    setEntry(activeDateKey, { status: nextStatus });
    var next = getEntry(activeDateKey);
    syncSheetControls(next);
    updateDayCell(activeDateKey);
    if (next.status === 'done') {
      announce('Marked as on track.');
    } else if (next.status === 'postponed') {
      announce('Marked as postponed.');
    } else {
      announce('Status cleared.');
    }
  }

  function onWaveSwitchClick() {
    if (!activeDateKey) return;
    var entry = getEntry(activeDateKey);
    var nextWave = !entry.wave;
    setEntry(activeDateKey, { wave: nextWave });
    var next = getEntry(activeDateKey);
    syncSheetControls(next);
    updateDayCell(activeDateKey);
    if (nextWave) {
      announce('Important note enabled.');
    } else {
      announce('Important note hidden; its tag and note are kept.');
    }
  }

  function onTagClick(tagId) {
    if (!activeDateKey) return;
    var tag = getTag(normalizeTag(tagId));
    if (!tag) return;
    var entry = getEntry(activeDateKey);
    if (!entry.wave) return;
    if (entry.tag === tag.id) return;
    setEntry(activeDateKey, { tag: tag.id });
    var next = getEntry(activeDateKey);
    syncSheetControls(next);
    updateDayCell(activeDateKey);
    announce('Tag: ' + tag.label);
  }

  function onTagGroupKeydown(event) {
    var key = event.key;
    if (key !== 'ArrowLeft' && key !== 'ArrowRight' && key !== 'ArrowUp' && key !== 'ArrowDown') return;
    var chips = Array.prototype.slice.call(els.tagOptions.querySelectorAll('.tag-chip'));
    if (!chips.length) return;
    var currentIndex = chips.indexOf(document.activeElement);
    if (currentIndex < 0) return;
    event.preventDefault();
    var direction = key === 'ArrowRight' || key === 'ArrowDown' ? 1 : -1;
    var nextIndex = (currentIndex + direction + chips.length) % chips.length;
    chips[nextIndex].focus();
    onTagClick(chips[nextIndex].dataset.tagOption);
  }

  function onNoteInput() {
    if (!activeDateKey) return;
    var value = els.noteInput.value.slice(0, NOTE_LIMIT);
    if (value !== els.noteInput.value) els.noteInput.value = value;
    setEntry(activeDateKey, { note: value });
    updateDayCell(activeDateKey);
  }

  function getFocusableInSheet() {
    var nodes = els.daySheet.querySelectorAll('button:not([disabled]), textarea:not([disabled]), input:not([disabled]), [tabindex]:not([tabindex="-1"])');
    return Array.prototype.filter.call(nodes, function (node) {
      return node.offsetParent !== null && !node.hidden;
    });
  }

  function onSheetKeydown(event) {
    if (event.key !== 'Tab') return;
    var focusable = getFocusableInSheet();
    if (!focusable.length) return;
    var first = focusable[0];
    var last = focusable[focusable.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  }

  function refreshDateTime() {
    var now = new Date();
    var newKey = dateToKey(now);
    var oldKey = todayKey;
    todayKey = newKey;
    countdownDays = getCountdownDays(newKey);
    updateClockDisplay(now);
    updateCountdownDisplay();
    if (newKey !== oldKey) {
      if (oldKey && cellsByKey.has(oldKey)) updateDayCell(oldKey);
      if (cellsByKey.has(newKey)) updateDayCell(newKey);
    }
    updateAverage();
  }

  function scheduleNextTick() {
    window.clearTimeout(clockTimer);
    var now = new Date();
    var remaining = 60000 - (now.getSeconds() * 1000 + now.getMilliseconds());
    clockTimer = window.setTimeout(function () {
      refreshDateTime();
      scheduleNextTick();
    }, Math.max(1000, remaining + 20));
  }

  function updateAppHeight() {
    var height = window.innerHeight;
    if (window.visualViewport && window.visualViewport.height) {
      height = Math.min(height, window.visualViewport.height);
    }
    if (height > 0) {
      document.documentElement.style.setProperty('--app-h', Math.round(height) + 'px');
    }
  }

  function init() {
    els = {
      app: byId('app'),
      dateRange: byId('dateRange'),
      currentTime: byId('currentTime'),
      countdownBox: byId('countdownBox'),
      countdownValue: byId('countdownValue'),
      weekdays: byId('weekdays'),
      calendarWrap: byId('calendarWrap'),
      calendarGrid: byId('calendarGrid'),
      progressList: byId('progressList'),
      sciInput: byId('sciInput'),
      avgValue: byId('avgValue'),
      liveStatus: byId('liveStatus'),
      sheetLayer: byId('sheetLayer'),
      sheetBackdrop: byId('sheetBackdrop'),
      daySheet: byId('daySheet'),
      sheetTitle: byId('sheetTitle'),
      sheetClose: byId('sheetClose'),
      sheetDone: byId('sheetDone'),
      sheetBody: byId('sheetBody'),
      statusOptions: Array.prototype.slice.call(document.querySelectorAll('.status-option')),
      importantCard: byId('importantCard'),
      waveSwitch: byId('waveSwitch'),
      noteArea: byId('noteArea'),
      noteInput: byId('noteInput'),
      tagOptions: byId('tagOptions'),
      toast: byId('toast')
    };

    updateAppHeight();
    state = loadState();
    todayKey = dateToKey(new Date());
    countdownDays = getCountdownDays(todayKey);

    renderWeekdays();
    renderCalendar();
    renderHeader();
    renderProgress();
    renderTagOptions();
    updateClockDisplay(new Date());
    updateAverage();
    els.sciInput.value = state.sci;

    bindEvents();
    scheduleNextTick();

    var bootScreen = byId('bootScreen');
    if (bootScreen) bootScreen.hidden = true;
  }

  window.__refreshTime = refreshDateTime;
  window.__handleBack = function () {
    var active = document.activeElement;
    if (active && (active.tagName === 'INPUT' || active.tagName === 'TEXTAREA')) {
      active.blur();
      return true;
    }
    if (activeDateKey) {
      closeSheet();
      return true;
    }
    return false;
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
