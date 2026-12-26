(() => {
  const dateFormatter = new Intl.DateTimeFormat("en-US-u-ca-persian-nu-latn", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    timeZone: "UTC"
  });
  const labelFormatter = new Intl.DateTimeFormat("fa-IR-u-ca-persian", {
    year: "numeric",
    month: "long",
    timeZone: "UTC"
  });
  const weekdayFormatter = new Intl.DateTimeFormat("fa-IR", {
    weekday: "short",
    timeZone: "UTC"
  });
  const partsFor = date => Object.fromEntries(
    dateFormatter.formatToParts(date).map(part => [part.type, Number(part.value)])
  );
  const pad = value => String(value).padStart(2, "0");

  function jalaliToday() {
    const parts = Object.fromEntries(
      new Intl.DateTimeFormat("en-US-u-ca-persian-nu-latn", {
        year: "numeric",
        month: "2-digit",
        day: "2-digit"
      }).formatToParts(new Date()).map(part => [part.type, part.value])
    );
    return `${parts.year}/${parts.month}/${parts.day}`;
  }

  function monthDates(year, month) {
    const dates = [];
    const start = Date.UTC(year + 621, 0, 1);
    for (let offset = 0; offset < 500; offset++) {
      const date = new Date(start + offset * 86400000);
      const parts = partsFor(date);
      if (parts.year === year && parts.month === month) dates.push({ date, day: parts.day });
      if (parts.year > year) break;
    }
    return dates;
  }

  function parseJalali(value) {
    const normalized = normalizeDigits(value).replace(/-/g, "/").trim();
    const match = normalized.match(/^(\d{4})\/(\d{1,2})\/(\d{1,2})$/);
    if (!match) return null;
    const [, yearText, monthText, dayText] = match;
    const year = Number(yearText), month = Number(monthText), day = Number(dayText);
    if (month < 1 || month > 12 || day < 1) return null;
    return monthDates(year, month).some(item => item.day === day)
      ? { year, month, day }
      : null;
  }

  function formatDate({ year, month, day }) {
    return `${year}/${pad(month)}/${pad(day)}`;
  }

  function enhance(input) {
    if (input.dataset.jalaliCalendar) return;
    input.dataset.jalaliCalendar = "true";
    input.type = "text";
    input.inputMode = "numeric";
    input.dir = "ltr";
    input.placeholder ||= "۱۴۰۵/۰۱/۰۱";
    input.setAttribute("aria-label", `${input.getAttribute("aria-label") || input.name}، تاریخ شمسی سال/ماه/روز`);

    const host = input.parentElement;
    const tools = document.createElement("div");
    tools.className = "jalali-date-tools";
    const toggle = document.createElement("button");
    toggle.type = "button";
    toggle.className = "jalali-calendar-toggle";
    toggle.textContent = "انتخاب از تقویم شمسی";
    toggle.setAttribute("aria-expanded", "false");
    const calendar = document.createElement("div");
    calendar.className = "jalali-calendar";
    calendar.hidden = true;
    calendar.setAttribute("role", "dialog");
    calendar.setAttribute("aria-label", "تقویم شمسی");
    tools.append(toggle, calendar);
    input.insertAdjacentElement("afterend", tools);

    let visibleYear = 0, visibleMonth = 0;
    const close = () => {
      calendar.hidden = true;
      toggle.setAttribute("aria-expanded", "false");
    };
    const draw = () => {
      const dates = monthDates(visibleYear, visibleMonth);
      if (!dates.length) {
        calendar.replaceChildren();
        return;
      }
      const heading = document.createElement("div");
      heading.className = "jalali-calendar-heading";
      const previous = document.createElement("button");
      previous.type = "button";
      previous.textContent = "ماه قبل";
      previous.setAttribute("aria-label", "ماه قبل");
      previous.onclick = () => {
        if (--visibleMonth < 1) { visibleMonth = 12; visibleYear--; }
        draw();
      };
      const title = document.createElement("strong");
      title.textContent = labelFormatter.format(dates[0].date);
      const next = document.createElement("button");
      next.type = "button";
      next.textContent = "ماه بعد";
      next.setAttribute("aria-label", "ماه بعد");
      next.onclick = () => {
        if (++visibleMonth > 12) { visibleMonth = 1; visibleYear++; }
        draw();
      };
      heading.append(previous, title, next);

      const grid = document.createElement("div");
      grid.className = "jalali-calendar-grid";
      const weekStart = document.createElement("div");
      weekStart.className = "jalali-calendar-week";
      const weekdayNames = Array.from({ length: 7 }, (_, index) =>
        weekdayFormatter.format(new Date(Date.UTC(2024, 0, 6 + index)))
      );
      weekdayNames.forEach(name => {
        const label = document.createElement("span");
        label.textContent = name;
        weekStart.append(label);
      });
      grid.append(weekStart);

      const days = document.createElement("div");
      days.className = "jalali-calendar-days";
      for (let i = 0; i < (dates[0].date.getUTCDay() + 1) % 7; i++) days.append(document.createElement("span"));
      dates.forEach(({ day }) => {
        const button = document.createElement("button");
        button.type = "button";
        button.textContent = new Intl.NumberFormat("fa-IR").format(day);
        button.setAttribute("aria-label", `${visibleYear}/${pad(visibleMonth)}/${pad(day)}`);
        button.onclick = () => {
          input.value = formatDate({ year: visibleYear, month: visibleMonth, day });
          input.setCustomValidity("");
          input.dispatchEvent(new Event("input", { bubbles: true }));
          input.dispatchEvent(new Event("change", { bubbles: true }));
          close();
        };
        days.append(button);
      });
      grid.append(days);
      calendar.replaceChildren(heading, grid);
    };

    toggle.onclick = () => {
      if (!calendar.hidden) { close(); return; }
      const current = parseJalali(input.value) || parseJalali(jalaliToday());
      visibleYear = current.year;
      visibleMonth = current.month;
      draw();
      calendar.hidden = false;
      toggle.setAttribute("aria-expanded", "true");
    };
    input.addEventListener("blur", () => {
      const value = input.value.trim();
      if (!value) {
        input.value = "";
        input.setCustomValidity("");
        return;
      }
      const parsed = parseJalali(value);
      input.setCustomValidity(parsed ? "" : "تاریخ شمسی را به صورت سال/ماه/روز وارد کنید.");
      if (parsed) input.value = formatDate(parsed);
    });
    input.addEventListener("input", () => input.setCustomValidity(""));
    input.addEventListener("keydown", event => {
      if (event.key === "Escape") close();
    });
    host.addEventListener("click", event => {
      if (!tools.contains(event.target)) close();
    });
  }

  const enhanceDates = () => {
    document.querySelectorAll('input[name="date"],input[name="due"],#field-date,#field-due')
      .forEach(enhance);
  };
  document.addEventListener("submit", event => {
    const invalid = [...event.target.querySelectorAll('input[name="date"],input[name="due"],#field-date,#field-due')]
      .find(input => {
        const parsed = parseJalali(input.value);
        input.setCustomValidity(input.value.trim() && !parsed
          ? "تاریخ شمسی را به صورت سال/ماه/روز وارد کنید."
          : "");
        if (parsed) input.value = formatDate(parsed);
        return input.validity.valid === false;
      });
    if (invalid) {
      event.preventDefault();
      event.stopImmediatePropagation();
      invalid.reportValidity();
    }
  }, true);
  new MutationObserver(enhanceDates).observe(document.body, { childList: true, subtree: true });
  enhanceDates();
})();
