(function () {
  const output = document.getElementById("output");
  const outputSpinner = document.getElementById("output-spinner");
  const clear = document.getElementById("clear");
  const tablePanel = document.getElementById("table-panel");
  const tableTitle = document.getElementById("table-title");
  const tableHead = document.getElementById("data-table-head");
  const tableBody = document.getElementById("data-table-body");
  const tableToolbarActions = document.getElementById("table-toolbar-actions");
  const tableHint = document.getElementById("table-hint");
  const studyOrderIndicator = document.getElementById("study-order-indicator");

  const TABLE_ACTIONS = {
    "/api/n8n/open-courses-table": { title: "Курсы", tableKind: "courses" },
    "/api/n8n/open-topics-table": { title: "Темы", tableKind: "topics" },
    "/api/n8n/build-schedule": { title: "Таблица со связями", tableKind: "schedule" },
  };

  const COLUMN_LABELS = {
    id: "ID",
    name: "Название",
    title: "Название",
    course: "Курс",
    course_id: "Курс",
    topic_id: "Тема",
    lecture_number: "№ лекции",
    allocated_hours: "Часы",
    order_in_lecture: "Порядок в лекции",
    credits: "Зачётные единицы",
    semester: "Семестр",
    hours: "Часы",
    description: "Описание",
    code: "Код",
    teacher: "Преподаватель",
  };

  let tableState = null;
  let pendingIndividualPlanRowIndex = null;

  const sheetNameModal = document.getElementById("sheet-name-modal");
  const sheetNameInput = document.getElementById("sheet-name-input");
  const individualPlanModal = document.getElementById("individual-plan-modal");
  const individualPlanInput = document.getElementById("individual-plan-input");

  function resolveTableKind(title, explicitKind) {
    if (explicitKind) return explicitKind;
    if (title === "Темы") return "topics";
    if (title === "Курсы") return "courses";
    if (typeof title === "string" && title.startsWith("Индивидуальный план")) return "individual-plan";
    if (typeof title === "string" && title.startsWith("ФОС")) return "fos";
    if (typeof title === "string" && title.startsWith("Критическая тема")) return "critical-topic";
    if (typeof title === "string" && title.startsWith("Таблица со связями")) return "schedule";
    return "other";
  }

  function isHiddenDataColumn(column, tableKind) {
    if (tableKind !== "topics" && tableKind !== "courses") return false;

    const normalized = String(column).toLowerCase();
    return normalized === "id" ||
      normalized === "row_number" ||
      normalized === "course_id" ||
      normalized === "topic_id";
  }

  function buildRowActionsCell(index, kind) {
    const wide = kind === "topics" || kind === "courses";
    let buttons = "";

    if (kind === "topics") {
      buttons +=
        `<button type="button" class="btn btn-ghost btn-individual-plan" data-row-index="${index}">Индивидуальный план</button>` +
        `<button type="button" class="btn btn-ghost btn-fos" data-row-index="${index}">ФОС</button>`;
    }

    if (kind === "courses") {
      buttons +=
        `<button type="button" class="btn btn-ghost btn-critical-topic" data-row-index="${index}">Критическая тема</button>`;
    }

    buttons +=
      `<button type="button" class="btn btn-ghost btn-row-delete" data-row-index="${index}" title="Удалить строку">✕</button>`;

    return `<td class="col-actions${wide ? " col-actions-wide" : ""}">${buttons}</td>`;
  }

  function isScheduleTableTitle(title) {
    return typeof title === "string" && title.startsWith("Таблица со связями");
  }

  function updateScheduleToolbar(title) {
    const isSchedule = isScheduleTableTitle(title);
    const saveBtn = document.getElementById("table-save-sheets");
    const duplicateBtn = document.getElementById("table-duplicate-sheets");
    if (saveBtn) saveBtn.classList.toggle("is-hidden", !isSchedule);
    if (duplicateBtn) duplicateBtn.classList.toggle("is-hidden", !isSchedule);
  }

  function openSheetNameModal() {
    if (!sheetNameModal) return;
    sheetNameModal.classList.remove("is-hidden");
    if (sheetNameInput) {
      sheetNameInput.value = "";
      sheetNameInput.focus();
    }
  }

  function closeSheetNameModal() {
    sheetNameModal?.classList.add("is-hidden");
  }

  function openIndividualPlanModal(rowIndex) {
    pendingIndividualPlanRowIndex = rowIndex;
    individualPlanModal?.classList.remove("is-hidden");
    if (individualPlanInput) {
      individualPlanInput.value = "";
      individualPlanInput.focus();
    }
  }

  function closeIndividualPlanModal() {
    pendingIndividualPlanRowIndex = null;
    individualPlanModal?.classList.add("is-hidden");
  }

  function cloneRows(rows) {
    return JSON.parse(JSON.stringify(rows));
  }

  function setText(text, { loading = false } = {}) {
    if (!output) return;
    output.textContent = text;
    output.classList.remove("is-hidden");
    output.classList.toggle("is-loading", loading);
    if (outputSpinner) {
      outputSpinner.classList.toggle("is-hidden", !loading);
      outputSpinner.setAttribute("aria-hidden", String(!loading));
    }
  }

  function setLoading(message) {
    setText(message, { loading: true });
  }

  function hideLoadingSpinner() {
    if (outputSpinner) {
      outputSpinner.classList.add("is-hidden");
      outputSpinner.setAttribute("aria-hidden", "true");
    }
    if (output) output.classList.remove("is-loading");
  }

  function setButtonBusy(btn, busy) {
    if (!btn) return;
    btn.disabled = busy;
    btn.setAttribute("aria-busy", String(busy));
  }

  function resizeTextarea(textarea) {
    if (!(textarea instanceof HTMLTextAreaElement)) return;
    textarea.style.height = "auto";
    textarea.style.height = `${textarea.scrollHeight}px`;
  }

  function resizeAllTextareas() {
    if (!tableBody) return;
    for (const textarea of tableBody.querySelectorAll("textarea.cell-input")) {
      resizeTextarea(textarea);
    }
  }

  function hideTable() {
    tableState = null;
    if (!tablePanel) return;
    tablePanel.classList.add("is-hidden");
    tablePanel.classList.remove("is-editable");
    if (tableHead) tableHead.innerHTML = "";
    if (tableBody) tableBody.innerHTML = "";
    if (tableTitle) tableTitle.textContent = "";
    if (tableToolbarActions) tableToolbarActions.classList.add("is-hidden");
    if (tableHint) tableHint.classList.add("is-hidden");
    if (studyOrderIndicator) studyOrderIndicator.classList.add("is-hidden");
  }

  function formatColumnLabel(key) {
    return COLUMN_LABELS[key] || key;
  }

  function formatCell(value) {
    if (value === null || value === undefined) return "—";
    if (typeof value === "object") return JSON.stringify(value);
    return String(value);
  }

  function formatCellForInput(value) {
    if (value === null || value === undefined) return "";
    if (typeof value === "object") return JSON.stringify(value);
    return String(value);
  }

  function escapeHtml(text) {
    return String(text)
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;")
      .replaceAll("'", "&#39;");
  }

  function escapeAttr(text) {
    return escapeHtml(text);
  }

  function collectColumns(rows) {
    const keys = new Set();
    for (const row of rows) {
      if (!row || typeof row !== "object" || Array.isArray(row)) continue;
      for (const key of Object.keys(row)) keys.add(key);
    }
    return Array.from(keys);
  }

  function parseInputValue(raw) {
    if (raw === undefined || raw === null) return "";
    const text = String(raw);
    if (text.trim() === "") return "";

    if (!text.includes("\n")) {
      const singleLine = text.trim();
      if (/^-?\d+$/.test(singleLine)) return Number.parseInt(singleLine, 10);
      if (/^-?\d+\.\d+$/.test(singleLine)) return Number.parseFloat(singleLine);

      if (
        (singleLine.startsWith("{") && singleLine.endsWith("}")) ||
        (singleLine.startsWith("[") && singleLine.endsWith("]"))
      ) {
        try {
          return JSON.parse(singleLine);
        } catch {
          return text;
        }
      }
    }

    return text;
  }

  function readRowsFromTable() {
    if (!tableState || !tableBody) return [];

    const { columns } = tableState;
    const trs = tableBody.querySelectorAll("tr");

    return Array.from(trs).map((tr) => {
      const row = {};
      for (const col of columns) row[col] = "";

      for (const input of tr.querySelectorAll(".cell-input")) {
        const col = input.getAttribute("data-col");
        if (col) row[col] = parseInputValue(input.value);
      }

      return row;
    });
  }

  function readRowFromTable(rowIndex) {
    const rows = readRowsFromTable();
    return rows[rowIndex] ?? null;
  }

  function showTable(title, rows, { editable = false, keepOriginal = false, kind = null } = {}) {
    if (!tablePanel || !tableHead || !tableBody) return;

    const columns = collectColumns(rows);
    if (columns.length === 0) {
      hideTable();
      return;
    }

    const tableKind = resolveTableKind(title, kind);

    if (!keepOriginal || !tableState) {
      tableState = {
        title,
        kind: tableKind,
        columns,
        originalRows: cloneRows(rows),
        editable,
      };
    } else {
      tableState.title = title;
      tableState.kind = tableKind;
      tableState.columns = columns;
      tableState.editable = editable;
    }

    const actionHeader = editable ? '<th scope="col" class="col-actions">Действия</th>' : "";

    tableHead.innerHTML =
      "<tr>" +
      columns
        .map((c) => {
          const hiddenClass = isHiddenDataColumn(c, tableKind) ? " hidden-data-column" : "";
          return `<th scope="col" class="${hiddenClass.trim()}">${escapeHtml(formatColumnLabel(c))}</th>`;
        })
        .join("") +
      actionHeader +
      "</tr>";

    tableBody.innerHTML = rows
      .map((row, index) => {
        const cells = columns
          .map((col) => {
            const hiddenClass = isHiddenDataColumn(col, tableKind) ? " hidden-data-column" : "";
            if (editable) {
              const val = formatCellForInput(row?.[col]);
              return (
                `<td class="cell-td${hiddenClass}"><textarea class="cell-input" data-col="${escapeAttr(col)}" ` +
                `rows="2" aria-label="${escapeAttr(formatColumnLabel(col))}">${escapeHtml(val)}</textarea></td>`
              );
            }
            return `<td class="cell-td cell-readonly${hiddenClass}">${escapeHtml(formatCell(row?.[col]))}</td>`;
          })
          .join("");

        const actions = editable ? buildRowActionsCell(index, tableKind) : "";

        return `<tr data-row-index="${index}">${cells}${actions}</tr>`;
      })
      .join("");

    if (tableTitle) tableTitle.textContent = title;
    tablePanel.classList.remove("is-hidden");
    tablePanel.classList.toggle("is-editable", editable);
    if (tableToolbarActions) tableToolbarActions.classList.toggle("is-hidden", !editable);
    if (tableHint) tableHint.classList.toggle("is-hidden", !editable);
    if (studyOrderIndicator) {
      studyOrderIndicator.classList.toggle("is-hidden", tableKind !== "individual-plan");
      studyOrderIndicator.setAttribute("aria-hidden", String(tableKind !== "individual-plan"));
    }

    updateScheduleToolbar(title);
    hideLoadingSpinner();
    if (output) output.classList.add("is-hidden");
    requestAnimationFrame(resizeAllTextareas);
  }

  function tryParseJson(text) {
    if (typeof text !== "string" || !text.trim()) return null;
    try {
      return JSON.parse(text);
    } catch {
      return null;
    }
  }

  function isPlainObject(value) {
    return value !== null && typeof value === "object" && !Array.isArray(value);
  }

  function normalizeToRows(list) {
    if (!Array.isArray(list)) return null;
    const rows = list.filter((x) => isPlainObject(x));
    return rows.length > 0 ? rows : null;
  }

  function extractRows(data) {
    if (!data) return null;

    if (Array.isArray(data)) {
      return normalizeToRows(data);
    }

    if (!isPlainObject(data)) return null;

    const arrayKeys = [
      "rows",
      "data",
      "items",
      "records",
      "result",
      "courses",
      "topics",
      "schedule",
      "entries",
      "lectures",
      "plan",
      "individualPlan",
      "fos",
      "criticalTopic",
    ];
    for (const key of arrayKeys) {
      const rows = normalizeToRows(data[key]);
      if (rows) return rows;
    }

    for (const value of Object.values(data)) {
      const rows = normalizeToRows(value);
      if (rows) return rows;
    }

    if (Object.keys(data).length > 0) {
      return [data];
    }

    return null;
  }

  function parseTableRows(apiResponse) {
    if (!apiResponse || typeof apiResponse !== "object") return null;

    let payload = apiResponse;
    if (apiResponse.body !== undefined && apiResponse.body !== null) {
      const body = apiResponse.body;
      payload = typeof body === "string" ? tryParseJson(body) ?? body : body;
    }

    if (typeof payload === "string") {
      payload = tryParseJson(payload) ?? payload;
    }

    return extractRows(payload);
  }

  async function callApi(url, options = {}) {
    const {
      renderTable = false,
      tableTitle: title = "Таблица",
      tableKind = null,
      waitingMessage = null,
      triggerButton = null,
    } = options;

    const waitText = waitingMessage ?? "Выполняю запрос…";

    if (renderTable || waitingMessage) hideTable();
    setButtonBusy(triggerButton, true);
    setLoading(waitText);

    try {
      const res = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
      });
      const text = await res.text();
      let json = null;

      try {
        json = JSON.parse(text);
      } catch {
        setText(text || `(пустой ответ), status=${res.status}`);
        return;
      }

      if (renderTable) {
        const rows = parseTableRows(json);
        if (rows && rows.length > 0) {
          showTable(title, rows, { editable: true, kind: tableKind });
          return;
        }

        hideTable();
        if (!json?.success) {
          setText(JSON.stringify(json, null, 2));
          return;
        }

        setText(
          "Не удалось построить таблицу: webhook не вернул массив объектов.\n\n" +
            JSON.stringify(json, null, 2)
        );
        return;
      }

      setText(JSON.stringify(json, null, 2));
    } catch (e) {
      hideTable();
      setText(String(e?.message || e));
    } finally {
      setButtonBusy(triggerButton, false);
    }
  }

  function togglePanel(toggleBtn) {
    const controlsId = toggleBtn.getAttribute("aria-controls");
    if (!controlsId) return;

    const panel = document.getElementById(controlsId);
    if (!panel) return;

    const isCollapsed = panel.classList.contains("is-collapsed");
    panel.classList.toggle("is-collapsed", !isCollapsed);
    toggleBtn.setAttribute("aria-expanded", String(isCollapsed));
  }

  function addTableRow() {
    if (!tableState?.editable) return;
    const rows = readRowsFromTable();
    const empty = {};
    for (const col of tableState.columns) empty[col] = "";
    rows.push(empty);
    showTable(tableState.title, rows, { editable: true, keepOriginal: true });
  }

  function resetTable() {
    if (!tableState?.editable) return;
    showTable(tableState.title, cloneRows(tableState.originalRows), {
      editable: true,
      keepOriginal: true,
    });
  }

  async function saveScheduleToSheets(triggerBtn) {
    if (!tableState?.editable) return;

    const rows = readRowsFromTable();
    if (rows.length === 0) {
      if (output) {
        output.classList.remove("is-hidden");
        setText("Нет строк для сохранения.");
      }
      return;
    }

    setButtonBusy(triggerBtn, true);
    if (output) {
      output.classList.remove("is-hidden");
      setLoading("Сохраняю в Google Sheets через n8n…");
    }

    try {
      const res = await fetch("/api/n8n/save-schedule", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ rows }),
      });
      const text = await res.text();
      let json = null;

      try {
        json = JSON.parse(text);
      } catch {
        setText(text || `(пустой ответ), status=${res.status}`);
        return;
      }

      setText(JSON.stringify(json, null, 2));

      if (json?.success) {
        tableState.originalRows = cloneRows(rows);
        if (tableTitle && isScheduleTableTitle(tableState.title)) {
          tableTitle.textContent = `${tableState.title} (сохранено в Google Sheets)`;
          updateScheduleToolbar(tableTitle.textContent);
        }
      }
    } catch (e) {
      setText(String(e?.message || e));
    } finally {
      setButtonBusy(triggerBtn, false);
    }
  }

  async function duplicateScheduleToNewSheet(sheetName) {
    if (!tableState?.editable) return;

    const rows = readRowsFromTable();
    if (rows.length === 0) {
      if (output) {
        output.classList.remove("is-hidden");
        setText("Нет данных для дублирования. Сначала составьте расписание.");
      }
      return;
    }

    const duplicateBtn = document.getElementById("table-duplicate-sheets");
    setButtonBusy(duplicateBtn, true);
    if (output) {
      output.classList.remove("is-hidden");
      setLoading(`Дублирую на лист «${sheetName}» через n8n…`);
    }

    try {
      const res = await fetch("/api/n8n/duplicate-schedule", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ newSheetName: sheetName, rows }),
      });
      const text = await res.text();
      let json = null;

      try {
        json = JSON.parse(text);
      } catch {
        setText(text || `(пустой ответ), status=${res.status}`);
        return;
      }

      if (!json?.success) {
        setText(JSON.stringify(json, null, 2));
        return;
      }

      const duplicatedRows = parseTableRows(json);
      if (duplicatedRows && duplicatedRows.length > 0) {
        const title = `Таблица со связями (копия: ${sheetName})`;
        showTable(title, duplicatedRows, { editable: true });
        setText(`Лист «${sheetName}» создан. Редактируйте таблицу ниже.`);
        return;
      }

      showTable(`Таблица со связями (копия: ${sheetName})`, rows, { editable: true });
      tableState.originalRows = cloneRows(rows);
      setText(
        `Лист «${sheetName}» создан (n8n не вернул новые строки — показана текущая таблица).\n\n` +
          JSON.stringify(json, null, 2)
      );
    } catch (e) {
      setText(String(e?.message || e));
    } finally {
      setButtonBusy(duplicateBtn, false);
    }
  }

  async function createIndividualPlan(planName, rowIndex) {
    const row = readRowFromTable(rowIndex);
    if (!row) {
      if (output) {
        output.classList.remove("is-hidden");
        setText("Не удалось прочитать строку темы.");
      }
      return;
    }

    if (output) {
      output.classList.remove("is-hidden");
      setLoading("Подождите, план создаётся в n8n…");
    }

    try {
      const res = await fetch("/api/n8n/individual-plan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ planName, row }),
      });
      const text = await res.text();
      let json = null;

      try {
        json = JSON.parse(text);
      } catch {
        setText(text || `(пустой ответ), status=${res.status}`);
        return;
      }

      setText(JSON.stringify(json, null, 2));

      if (!json?.success) return;

      const planRows = parseTableRows(json);
      if (planRows && planRows.length > 0) {
        showTable(`Индивидуальный план: ${planName}`, planRows, {
          editable: true,
          kind: "individual-plan",
        });
      }
    } catch (e) {
      setText(String(e?.message || e));
    }
  }

  async function loadFosForTopic(rowIndex, triggerBtn) {
    const row = readRowFromTable(rowIndex);
    if (!row) {
      if (output) {
        output.classList.remove("is-hidden");
        setText("Не удалось прочитать строку темы.");
      }
      return;
    }

    setButtonBusy(triggerBtn, true);
    if (output) {
      output.classList.remove("is-hidden");
      setLoading("Подождите, ФОС формируется в n8n…");
    }

    try {
      const res = await fetch("/api/n8n/fos", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ row }),
      });
      const text = await res.text();
      let json = null;

      try {
        json = JSON.parse(text);
      } catch {
        setText(text || `(пустой ответ), status=${res.status}`);
        return;
      }

      setText(JSON.stringify(json, null, 2));

      if (!json?.success) return;

      const fosRows = parseTableRows(json);
      if (fosRows && fosRows.length > 0) {
        showTable("ФОС", fosRows, { editable: true, kind: "fos" });
      }
    } catch (e) {
      setText(String(e?.message || e));
    } finally {
      setButtonBusy(triggerBtn, false);
    }
  }

  async function loadCriticalTopicForCourse(rowIndex, triggerBtn) {
    const row = readRowFromTable(rowIndex);
    if (!row) {
      if (output) {
        output.classList.remove("is-hidden");
        setText("Не удалось прочитать строку курса.");
      }
      return;
    }

    setButtonBusy(triggerBtn, true);
    if (output) {
      output.classList.remove("is-hidden");
      setLoading("Подождите, загружается критическая тема…");
    }

    try {
      const res = await fetch("/api/n8n/critical-topic", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ row }),
      });
      const text = await res.text();
      let json = null;

      try {
        json = JSON.parse(text);
      } catch {
        setText(text || `(пустой ответ), status=${res.status}`);
        return;
      }

      setText(JSON.stringify(json, null, 2));

      if (!json?.success) return;

      const criticalRows = parseTableRows(json);
      if (criticalRows && criticalRows.length > 0) {
        showTable("Критическая тема", criticalRows, { editable: true, kind: "critical-topic" });
      }
    } catch (e) {
      setText(String(e?.message || e));
    } finally {
      setButtonBusy(triggerBtn, false);
    }
  }

  function deleteTableRow(index) {
    if (!tableState?.editable) return;
    const rows = readRowsFromTable();
    if (index < 0 || index >= rows.length) return;
    rows.splice(index, 1);
    if (rows.length === 0) {
      hideTable();
      if (output) {
        output.classList.remove("is-hidden");
        setText("Таблица пуста. Загрузите данные снова кнопкой на панели.");
      }
      return;
    }
    showTable(tableState.title, rows, { editable: true, keepOriginal: true });
  }

  document.addEventListener("click", (e) => {
    const el = e.target;
    if (!(el instanceof HTMLElement)) return;

    const toggleBtn = el.closest("button[data-toggle]");
    if (toggleBtn) {
      togglePanel(toggleBtn);
      return;
    }

    if (el.closest("#table-add-row")) {
      addTableRow();
      return;
    }

    if (el.closest("#table-reset")) {
      resetTable();
      return;
    }

    const saveBtn = el.closest("#table-save-sheets");
    if (saveBtn instanceof HTMLButtonElement) {
      saveScheduleToSheets(saveBtn);
      return;
    }

    if (el.closest("#table-duplicate-sheets")) {
      openSheetNameModal();
      return;
    }

    const individualPlanBtn = el.closest(".btn-individual-plan");
    if (individualPlanBtn) {
      const index = Number.parseInt(individualPlanBtn.getAttribute("data-row-index") ?? "", 10);
      if (!Number.isNaN(index)) openIndividualPlanModal(index);
      return;
    }

    const fosBtn = el.closest(".btn-fos");
    if (fosBtn instanceof HTMLButtonElement) {
      const index = Number.parseInt(fosBtn.getAttribute("data-row-index") ?? "", 10);
      if (!Number.isNaN(index)) loadFosForTopic(index, fosBtn);
      return;
    }

    const criticalTopicBtn = el.closest(".btn-critical-topic");
    if (criticalTopicBtn instanceof HTMLButtonElement) {
      const index = Number.parseInt(criticalTopicBtn.getAttribute("data-row-index") ?? "", 10);
      if (!Number.isNaN(index)) loadCriticalTopicForCourse(index, criticalTopicBtn);
      return;
    }

    if (el.closest("#individual-plan-cancel") || el.closest("[data-close-individual-plan-modal]")) {
      closeIndividualPlanModal();
      return;
    }

    if (el.closest("#individual-plan-next")) {
      const name = individualPlanInput?.value?.trim() ?? "";
      if (!name) {
        individualPlanInput?.focus();
        return;
      }
      const rowIndex = pendingIndividualPlanRowIndex;
      closeIndividualPlanModal();
      if (rowIndex === null || Number.isNaN(rowIndex)) return;
      createIndividualPlan(name, rowIndex);
      return;
    }

    if (el.closest("#sheet-name-cancel") || el.closest("[data-close-modal]")) {
      closeSheetNameModal();
      return;
    }

    if (el.closest("#sheet-name-next")) {
      const name = sheetNameInput?.value?.trim() ?? "";
      if (!name) {
        sheetNameInput?.focus();
        return;
      }
      closeSheetNameModal();
      duplicateScheduleToNewSheet(name);
      return;
    }

    const deleteBtn = el.closest(".btn-row-delete");
    if (deleteBtn) {
      const index = Number.parseInt(deleteBtn.getAttribute("data-row-index") ?? "", 10);
      deleteTableRow(index);
      return;
    }

    const btn = el.closest("button[data-action]");
    if (!btn) return;

    const url = btn.getAttribute("data-action");
    if (!url) return;

    const renderTable = btn.hasAttribute("data-render-table");
    const waitingMessage = btn.getAttribute("data-waiting-message");
    const meta = TABLE_ACTIONS[url];
    callApi(url, {
      renderTable,
      tableTitle: meta?.title ?? "Таблица",
      tableKind: meta?.tableKind ?? null,
      waitingMessage,
      triggerButton: renderTable || waitingMessage ? btn : null,
    });
  });

  document.addEventListener("input", (e) => {
    const el = e.target;
    if (el instanceof HTMLTextAreaElement && el.classList.contains("cell-input")) {
      resizeTextarea(el);
    }
  });

  if (clear) {
    clear.addEventListener("click", () => {
      hideTable();
      closeSheetNameModal();
      closeIndividualPlanModal();
      if (output) output.classList.remove("is-hidden");
      setText("Ожидаю действие…");
    });
  }

  sheetNameInput?.addEventListener("keydown", (e) => {
    if (e.key === "Enter") {
      e.preventDefault();
      document.getElementById("sheet-name-next")?.click();
    }
    if (e.key === "Escape") {
      closeSheetNameModal();
    }
  });

  individualPlanInput?.addEventListener("keydown", (e) => {
    if (e.key === "Enter") {
      e.preventDefault();
      document.getElementById("individual-plan-next")?.click();
    }
    if (e.key === "Escape") {
      closeIndividualPlanModal();
    }
  });
})();
