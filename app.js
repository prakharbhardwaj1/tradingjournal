const storageKey = "xauusd-trading-journal-v1";

const sampleTrades = [
  {
    id: crypto.randomUUID(),
    date: "2026-07-22",
    session: "London",
    direction: "Long",
    entry: 2387.4,
    exit: 2395.2,
    lots: 0.2,
    pnl: 156,
    setup: "London liquidity reclaim",
    notes: "Waited for confirmation after the sweep and scaled out at prior high."
  },
  {
    id: crypto.randomUUID(),
    date: "2026-07-24",
    session: "New York",
    direction: "Short",
    entry: 2411.8,
    exit: 2406.1,
    lots: 0.15,
    pnl: 85.5,
    setup: "NY rejection",
    notes: "Clean rejection from resistance. Exit was slightly early but planned."
  },
  {
    id: crypto.randomUUID(),
    date: "2026-07-26",
    session: "Asia",
    direction: "Long",
    entry: 2402.3,
    exit: 2398.6,
    lots: 0.1,
    pnl: -37,
    setup: "Range breakout",
    notes: "Entered before full candle close. Mark as avoidable."
  }
];

let trades = normalizeTrades(loadTrades());

const form = document.querySelector("#tradeForm");
const fields = {
  id: document.querySelector("#tradeId"),
  date: document.querySelector("#date"),
  session: document.querySelector("#session"),
  entry: document.querySelector("#entry"),
  exit: document.querySelector("#exit"),
  lots: document.querySelector("#lots"),
  pnl: document.querySelector("#pnl"),
  setup: document.querySelector("#setup"),
  notes: document.querySelector("#notes")
};

const rows = document.querySelector("#tradeRows");
const emptyState = document.querySelector("#emptyState");
const searchInput = document.querySelector("#searchInput");
const weekFilter = document.querySelector("#weekFilter");
const screenshotInput = document.querySelector("#screenshotInput");
const ocrStatus = document.querySelector("#ocrStatus");
const ocrPreview = document.querySelector("#ocrPreview");
const ocrText = document.querySelector("#ocrText");

function loadTrades() {
  const stored = localStorage.getItem(storageKey);
  if (!stored) {
    localStorage.setItem(storageKey, JSON.stringify(sampleTrades));
    return sampleTrades;
  }

  try {
    return JSON.parse(stored);
  } catch {
    return [];
  }
}

function normalizeTrades(savedTrades) {
  let changed = false;
  const normalizedTrades = savedTrades.map((trade) => {
    if (trade.id) return trade;
    changed = true;
    return {
      ...trade,
      id: crypto.randomUUID()
    };
  });

  if (changed) {
    localStorage.setItem(storageKey, JSON.stringify(normalizedTrades));
  }

  return normalizedTrades;
}

function saveTrades() {
  localStorage.setItem(storageKey, JSON.stringify(trades));
}

function money(value) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD"
  }).format(value || 0);
}

function number(value) {
  return Number(value || 0).toFixed(2);
}

function getTradeWeek(dateValue) {
  if (!dateValue) return "No week";
  const date = new Date(`${dateValue}T00:00:00`);
  if (Number.isNaN(date.getTime())) return "No week";

  const day = date.getDay() || 7;
  const monday = new Date(date);
  monday.setDate(date.getDate() - day + 1);
  const sunday = new Date(monday);
  sunday.setDate(monday.getDate() + 6);

  return `${formatShortDate(monday)} - ${formatShortDate(sunday)}`;
}

function getWeekStartTime(dateValue) {
  if (!dateValue) return 0;
  const date = new Date(`${dateValue}T00:00:00`);
  if (Number.isNaN(date.getTime())) return 0;

  const day = date.getDay() || 7;
  date.setDate(date.getDate() - day + 1);
  return date.getTime();
}

function formatShortDate(date) {
  return date.toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short"
  });
}

function populateWeekFilter() {
  const selectedWeek = weekFilter.value || "all";
  const weekMap = new Map();

  trades.forEach((trade) => {
    const week = getTradeWeek(trade.date);
    weekMap.set(week, Math.max(weekMap.get(week) || 0, getWeekStartTime(trade.date)));
  });

  const weeks = [...weekMap.entries()]
    .sort((first, second) => second[1] - first[1])
    .map(([week]) => week);

  weekFilter.innerHTML = [
    '<option value="all">All weeks</option>',
    ...weeks.map((week) => `<option value="${escapeHtml(week)}">${escapeHtml(week)}</option>`)
  ].join("");

  weekFilter.value = weeks.includes(selectedWeek) ? selectedWeek : "all";
}

function getDirection() {
  return document.querySelector("input[name='direction']:checked").value;
}

function setDirection(direction) {
  const normalizedDirection = String(direction || "Long").toLowerCase();
  const directionInput = document.querySelector(`#${normalizedDirection}`);
  if (directionInput) directionInput.checked = true;
}

function resetForm() {
  form.reset();
  fields.id.value = "";
  fields.date.valueAsDate = new Date();
  setDirection("Long");
  document.querySelector("#formTitle").textContent = "Add Trade";
  ocrStatus.textContent = "Ready for a clear MT4, MT5, cTrader, or broker history screenshot.";
  ocrStatus.className = "ocr-status";
  ocrText.textContent = "";
  ocrPreview.open = false;
}

function getFilteredTrades() {
  const term = searchInput.value.trim().toLowerCase();
  const selectedWeek = weekFilter.value;

  return trades.filter((trade) => {
    const matchesSearch = !term || [
      trade.date,
      getTradeWeek(trade.date),
      trade.session,
      trade.direction,
      trade.setup,
      trade.notes,
      trade.pnl
    ]
      .join(" ")
      .toLowerCase()
      .includes(term);
    const matchesWeek = selectedWeek === "all" || getTradeWeek(trade.date) === selectedWeek;
    return matchesSearch && matchesWeek;
  });
}

function renderStats() {
  const total = trades.length;
  const wins = trades.filter((trade) => trade.pnl > 0);
  const losses = trades.filter((trade) => trade.pnl < 0);
  const grossProfit = wins.reduce((sum, trade) => sum + trade.pnl, 0);
  const grossLoss = Math.abs(losses.reduce((sum, trade) => sum + trade.pnl, 0));
  const net = trades.reduce((sum, trade) => sum + trade.pnl, 0);
  const winRate = total ? (wins.length / total) * 100 : 0;
  const profitFactor = grossLoss ? grossProfit / grossLoss : grossProfit ? Infinity : 0;
  const expectancy = total ? net / total : 0;

  document.querySelector("#netProfit").textContent = money(net);
  document.querySelector("#netProfit").className = net >= 0 ? "profit" : "loss";
  document.querySelector("#tradeCount").textContent = `${total} trade${total === 1 ? "" : "s"}`;
  document.querySelector("#winRate").textContent = `${winRate.toFixed(1)}%`;
  document.querySelector("#winLoss").textContent = `${wins.length}W / ${losses.length}L`;
  document.querySelector("#profitFactor").textContent =
    profitFactor === Infinity ? "∞" : profitFactor.toFixed(2);
  document.querySelector("#expectancy").textContent = money(expectancy);
}

function renderRows() {
  populateWeekFilter();
  const filtered = getFilteredTrades().sort((a, b) => b.date.localeCompare(a.date));
  document.querySelector("#filteredCount").textContent = `${filtered.length} shown`;
  emptyState.classList.toggle("visible", filtered.length === 0);

  rows.innerHTML = filtered
    .map(
      (trade) => `
      <tr>
        <td>${trade.date}<br><small>${trade.session}</small></td>
        <td><span class="week-pill">${escapeHtml(getTradeWeek(trade.date))}</span></td>
        <td><span class="badge ${String(trade.direction || "Long").toLowerCase()}">${trade.direction || "Long"}</span></td>
        <td>${number(trade.entry)}</td>
        <td>${number(trade.exit)}</td>
        <td>${number(trade.lots)}</td>
        <td class="${trade.pnl >= 0 ? "profit" : "loss"}">${money(trade.pnl)}</td>
        <td>${escapeHtml(trade.setup || "-")}<br><small>${escapeHtml(trade.notes || "")}</small></td>
        <td>
          <div class="row-actions">
            <button class="icon-button" type="button" data-edit="${escapeHtml(trade.id)}" title="Edit trade">Edit</button>
            <button class="icon-button" type="button" data-delete="${escapeHtml(trade.id)}" title="Delete trade">Del</button>
          </div>
        </td>
      </tr>`
    )
    .join("");
}

function render() {
  renderStats();
  renderRows();
}

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function handleSubmit(event) {
  event.preventDefault();
  const existingTrade = trades.find((item) => item.id === fields.id.value);

  const trade = {
    id: fields.id.value || crypto.randomUUID(),
    ticket: existingTrade?.ticket,
    date: fields.date.value,
    session: fields.session.value,
    direction: getDirection(),
    entry: Number(fields.entry.value),
    exit: Number(fields.exit.value),
    lots: Number(fields.lots.value),
    pnl: Number(fields.pnl.value),
    setup: fields.setup.value.trim(),
    notes: fields.notes.value.trim()
  };

  const existingIndex = trades.findIndex((item) => item.id === trade.id);
  if (existingIndex >= 0) {
    trades[existingIndex] = trade;
  } else {
    trades.push(trade);
  }

  saveTrades();
  resetForm();
  render();
}

function editTrade(id) {
  const trade = trades.find((item) => item.id === id);
  if (!trade) return;

  fields.id.value = trade.id;
  fields.date.value = trade.date;
  fields.session.value = trade.session;
  fields.entry.value = trade.entry;
  fields.exit.value = trade.exit;
  fields.lots.value = trade.lots;
  fields.pnl.value = trade.pnl;
  fields.setup.value = trade.setup || "";
  fields.notes.value = trade.notes || "";
  setDirection(trade.direction || "Long");
  document.querySelector("#formTitle").textContent = "Edit Trade";
  form.scrollIntoView({ behavior: "smooth", block: "start" });
}

function deleteTrade(id) {
  const trade = trades.find((item) => item.id === id);
  if (!trade) return;

  const confirmed = confirm(`Delete ${trade.date} ${trade.direction} trade?`);
  if (!confirmed) return;

  trades = trades.filter((item) => item.id !== id);
  saveTrades();
  render();
}

function getExportRows() {
  return getFilteredTrades()
    .sort((a, b) => b.date.localeCompare(a.date))
    .map((trade) => ({
      Date: trade.date,
      Week: getTradeWeek(trade.date),
      Session: trade.session,
      Direction: trade.direction || "Long",
      Entry: Number(trade.entry || 0),
      Exit: Number(trade.exit || 0),
      Lots: Number(trade.lots || 0),
      "P/L": Number(trade.pnl || 0),
      Setup: trade.setup || "",
      Notes: trade.notes || "",
      Ticket: trade.ticket || ""
    }));
}

function exportExcel() {
  const exportRows = getExportRows();

  if (window.XLSX) {
    const workbook = XLSX.utils.book_new();
    const tradesSheet = XLSX.utils.json_to_sheet(exportRows);
    const summarySheet = XLSX.utils.json_to_sheet(getWeeklySummaryRows(getFilteredTrades()));
    XLSX.utils.book_append_sheet(workbook, tradesSheet, "Trades");
    XLSX.utils.book_append_sheet(workbook, summarySheet, "Weekly Summary");
    XLSX.writeFile(workbook, `xauusd-trading-journal-${new Date().toISOString().slice(0, 10)}.xlsx`);
    return;
  }

  const headers = Object.keys(exportRows[0] || { Date: "", Week: "", Session: "", Direction: "", Entry: "", Exit: "", Lots: "", "P/L": "", Setup: "", Notes: "", Ticket: "" });
  const weeklyRows = getWeeklySummaryRows(getFilteredTrades());
  const weeklyHeaders = Object.keys(weeklyRows[0] || { Week: "", Trades: "", Wins: "", Losses: "", "Net P/L": "", "Win Rate": "" });
  const tableRows = exportRows
    .map((row) => `<tr>${headers.map((header) => `<td>${escapeHtml(row[header] ?? "")}</td>`).join("")}</tr>`)
    .join("");
  const weeklyTableRows = weeklyRows
    .map((row) => `<tr>${weeklyHeaders.map((header) => `<td>${escapeHtml(row[header] ?? "")}</td>`).join("")}</tr>`)
    .join("");
  const excelHtml = `
    <html>
      <head><meta charset="UTF-8" /></head>
      <body>
        <h1>Trades</h1>
        <table>
          <thead><tr>${headers.map((header) => `<th>${escapeHtml(header)}</th>`).join("")}</tr></thead>
          <tbody>${tableRows}</tbody>
        </table>
        <h1>Weekly Summary</h1>
        <table>
          <thead><tr>${weeklyHeaders.map((header) => `<th>${escapeHtml(header)}</th>`).join("")}</tr></thead>
          <tbody>${weeklyTableRows}</tbody>
        </table>
      </body>
    </html>`;
  const blob = new Blob([excelHtml], { type: "application/vnd.ms-excel;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `xauusd-trading-journal-${new Date().toISOString().slice(0, 10)}.xls`;
  link.click();
  URL.revokeObjectURL(url);
}

function getWeeklySummaryRows(summaryTrades = trades) {
  const weekMap = new Map();

  summaryTrades.forEach((trade) => {
    const week = getTradeWeek(trade.date);
    const current = weekMap.get(week) || {
      Week: week,
      Trades: 0,
      Wins: 0,
      Losses: 0,
      "Net P/L": 0,
      "Win Rate": "0.0%"
    };

    current.Trades += 1;
    current.Wins += trade.pnl > 0 ? 1 : 0;
    current.Losses += trade.pnl < 0 ? 1 : 0;
    current["Net P/L"] += Number(trade.pnl || 0);
    current["Win Rate"] = `${((current.Wins / current.Trades) * 100).toFixed(1)}%`;
    weekMap.set(week, current);
  });

  return [...weekMap.values()];
}

function setOcrStatus(message, state = "") {
  ocrStatus.textContent = message;
  ocrStatus.className = state ? `ocr-status ${state}` : "ocr-status";
}

function firstMatch(text, patterns) {
  for (const pattern of patterns) {
    const match = text.match(pattern);
    if (match) return match[1] ?? match[0];
  }
  return "";
}

function toNumeric(value) {
  if (!value) return "";
  const normalized = String(value).replace(/[$,\s]/g, "");
  const numberValue = Number(normalized);
  return Number.isFinite(numberValue) ? numberValue : "";
}

function detectSession(dateValue) {
  if (!dateValue) return "";
  const hour = new Date(dateValue).getHours();
  if (hour >= 12 && hour < 16) return "Overlap";
  if (hour >= 7 && hour < 12) return "London";
  if (hour >= 16 && hour < 22) return "New York";
  return "Asia";
}

function parseTradeText(rawText) {
  const structuredTrades = parseClosedPositionBlocks(rawText);
  if (structuredTrades.length) return structuredTrades[0];

  const text = rawText.replace(/[|]/g, " ").replace(/\s+/g, " ").trim();
  const lower = text.toLowerCase();
  const numberPattern = "([+-]?\\d{1,4}(?:,\\d{3})*(?:\\.\\d{1,3})?)";
  const direction = /\b(sell|short)\b/i.test(text) ? "Short" : /\b(buy|long)\b/i.test(text) ? "Long" : "";
  const dateText = firstMatch(text, [
    /\b(20\d{2}[./-]\d{1,2}[./-]\d{1,2}(?:\s+\d{1,2}:\d{2}(?::\d{2})?)?)/,
    /\b(\d{1,2}[./-]\d{1,2}[./-]20\d{2}(?:\s+\d{1,2}:\d{2}(?::\d{2})?)?)/
  ]);
  const parsedDate = parseDateValue(dateText);
  const entry = toNumeric(firstMatch(text, [
    new RegExp(`(?:entry|open(?: price)?|price)\\D{0,12}${numberPattern}`, "i"),
    /\bXAUUSD\b.*?\b(?:buy|sell|long|short)\b.*?([1-9]\d{3}\.\d{1,3})/i
  ]));
  const exit = toNumeric(firstMatch(text, [
    new RegExp(`(?:exit|close(?: price)?|closed at)\\D{0,12}${numberPattern}`, "i"),
    /\b(?:tp|take profit)\D{0,12}([1-9]\d{3}\.\d{1,3})/i
  ]));
  const lots = toNumeric(firstMatch(text, [
    /\b(?:volume|lot(?: size)?|lots?)\D{0,12}(\d+(?:\.\d+)?)/i,
    /\b(?:buy|sell|long|short)\s+(\d+(?:\.\d+)?)\s+\bXAUUSD\b/i
  ]));
  const pnl = toNumeric(firstMatch(text, [
    /\b(?:profit|p\/l|pnl|net)\D{0,12}([+-]?\$?\d+(?:,\d{3})*(?:\.\d{1,2})?)/i,
    /\b([+-]\d+(?:,\d{3})*(?:\.\d{1,2}))\s*(?:usd|\$)?\b/i
  ]));
  const setup = lower.includes("xauusd") ? "XAUUSD screenshot import" : "Screenshot import";

  return {
    date: parsedDate.date,
    session: parsedDate.session || detectSession(parsedDate.fullDate),
    direction,
    entry,
    exit,
    lots,
    pnl,
    setup,
    notes: `Imported from screenshot OCR. Review fields before saving.\n\nOCR text:\n${rawText.trim()}`
  };
}

function parseClosedPositionBlocks(rawText) {
  const blocks =
    rawText.match(/XAUUSD\s*#\s*\d+[\s\S]*?(?=XAUUSD\s*#\s*\d+|$)/gi) || [];

  return blocks
    .map(parseClosedPositionBlock)
    .filter((trade) => trade && trade.entry !== "" && trade.exit !== "" && trade.pnl !== "");
}

function parseClosedPositionBlock(block) {
  const compact = block.replace(/[|]/g, " ").replace(/\s+/g, " ").trim();
  const ticket = firstMatch(compact, [/\bXAUUSD\s*#\s*(\d+)/i]);
  const pnlLotMatch = compact.match(
    /Closing PnL\s+Net PnL\s+Closed\/Total Vol\.?\s*\(Lots\)\s*([+-]?\d+(?:\.\d+)?)\s+([+-]?\d+(?:\.\d+)?)\s+(\d+(?:\.\d+)?)\s*\/\s*\d+(?:\.\d+)?/i
  );
  const priceMatch = compact.match(
    /Entry Price\s+Charges\/Swap\s+Avg\.?\s*Close Price\s+([1-9]\d{3}(?:\.\d+)?)\s+[+-]?\d+(?:\.\d+)?\s*\/\s*[+-]?\d+(?:\.\d+)?\s+([1-9]\d{3}(?:\.\d+)?)/i
  );
  const openTime = firstMatch(compact, [
    /Open Time\s+(\d{1,2}[./-]\d{1,2}[./-]20\d{2}\s+\d{1,2}:\d{2}(?::\d{2})?)/i
  ]);

  if (!pnlLotMatch || !priceMatch) return null;

  const pnl = toNumeric(pnlLotMatch[2] || pnlLotMatch[1]);
  const lots = toNumeric(pnlLotMatch[3]);
  const entry = toNumeric(priceMatch[1]);
  const exit = toNumeric(priceMatch[2]);
  const parsedDate = parseDateValue(openTime);
  const direction = inferDirection(entry, exit, pnl);

  return {
    id: crypto.randomUUID(),
    ticket,
    date: parsedDate.date,
    session: parsedDate.session || detectSession(parsedDate.fullDate),
    direction,
    entry,
    exit,
    lots,
    pnl,
    setup: ticket ? `XAUUSD screenshot import #${ticket}` : "XAUUSD screenshot import",
    notes: `Imported from screenshot OCR.${ticket ? ` Broker ticket: #${ticket}.` : ""}\n\nOCR block:\n${block}`
  };
}

function inferDirection(entry, exit, pnl) {
  if (entry === "" || exit === "") return "";
  if (pnl >= 0) return exit >= entry ? "Long" : "Short";
  return exit >= entry ? "Short" : "Long";
}

function parseDateValue(value) {
  if (!value) return { date: "", session: "", fullDate: null };
  const normalized = value.replaceAll(".", "-").replaceAll("/", "-");
  const parts = normalized.split(/\s+/);
  const datePart = parts[0];
  const timePart = parts[1] || "";
  let year = "";
  let month = "";
  let day = "";

  const dateSegments = datePart.split("-");
  if (dateSegments[0]?.length === 4) {
    [year, month, day] = dateSegments;
  } else {
    [day, month, year] = dateSegments;
  }

  if (!year || !month || !day) return { date: "", session: "", fullDate: null };
  const isoDate = `${year.padStart(4, "0")}-${month.padStart(2, "0")}-${day.padStart(2, "0")}`;
  const fullDate = new Date(`${isoDate}T${timePart || "00:00"}`);
  return {
    date: isoDate,
    session: timePart ? detectSession(fullDate) : "",
    fullDate
  };
}

function fillFromParsedTrade(parsed) {
  if (parsed.date) fields.date.value = parsed.date;
  if (parsed.session) fields.session.value = parsed.session;
  if (parsed.direction) setDirection(parsed.direction);
  if (parsed.entry) fields.entry.value = parsed.entry;
  if (parsed.exit) fields.exit.value = parsed.exit;
  if (parsed.lots) fields.lots.value = parsed.lots;
  if (parsed.pnl !== "") fields.pnl.value = parsed.pnl;
  fields.setup.value = parsed.setup;
  fields.notes.value = parsed.notes;
  document.querySelector("#formTitle").textContent = "Review Imported Trade";
}

function importParsedTrades(parsedTrades) {
  const incoming = parsedTrades.filter((trade) => {
    if (!trade.ticket) return true;
    return !trades.some((existing) => existing.ticket === trade.ticket);
  });

  if (!incoming.length) {
    setOcrStatus("Those screenshot trades already exist in your journal.", "error");
    return 0;
  }

  trades.push(...incoming);
  saveTrades();
  render();
  resetForm();
  return incoming.length;
}

async function importScreenshot(file) {
  if (!file) return;
  if (!window.Tesseract) {
    setOcrStatus("OCR library could not load. When hosted online, check your internet connection and refresh.", "error");
    return;
  }

  setOcrStatus("Reading screenshot... this can take a few seconds.", "working");
  ocrText.textContent = "";
  ocrPreview.open = false;

  try {
    const result = await Tesseract.recognize(file, "eng", {
      logger: (event) => {
        if (event.status === "recognizing text") {
          setOcrStatus(`Reading screenshot... ${Math.round(event.progress * 100)}%`, "working");
        }
      }
    });
    const text = result.data.text || "";
    ocrText.textContent = text.trim() || "No readable text found.";
    ocrPreview.open = Boolean(text.trim());
    const parsedTrades = parseClosedPositionBlocks(text);

    if (parsedTrades.length > 1) {
      const importedCount = importParsedTrades(parsedTrades);
      if (importedCount) {
        setOcrStatus(`Screenshot read. Imported ${importedCount} closed XAUUSD trades into your journal.`, "success");
      }
    } else {
      fillFromParsedTrade(parsedTrades[0] || parseTradeText(text));
      setOcrStatus("Screenshot read. Review the filled fields, then save the trade.", "success");
    }
  } catch (error) {
    console.error(error);
    setOcrStatus("Could not read this screenshot. Try a clearer image with visible order/history text.", "error");
  } finally {
    screenshotInput.value = "";
  }
}

form.addEventListener("submit", handleSubmit);
document.querySelector("#resetBtn").addEventListener("click", resetForm);
document.querySelector("#exportBtn").addEventListener("click", exportExcel);
screenshotInput.addEventListener("change", (event) => importScreenshot(event.target.files[0]));
searchInput.addEventListener("input", renderRows);
weekFilter.addEventListener("change", renderRows);
rows.addEventListener("click", (event) => {
  const actionButton = event.target.closest("[data-edit], [data-delete]");
  if (!actionButton) return;

  const editId = actionButton.dataset.edit;
  const deleteId = actionButton.dataset.delete;
  if (editId) editTrade(editId);
  if (deleteId) deleteTrade(deleteId);
});

resetForm();
render();
