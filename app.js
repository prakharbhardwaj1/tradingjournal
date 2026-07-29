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

let trades = loadTrades();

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

function getDirection() {
  return document.querySelector("input[name='direction']:checked").value;
}

function setDirection(direction) {
  document.querySelector(`#${direction.toLowerCase()}`).checked = true;
}

function resetForm() {
  form.reset();
  fields.id.value = "";
  fields.date.valueAsDate = new Date();
  setDirection("Long");
  document.querySelector("#formTitle").textContent = "Add Trade";
}

function getFilteredTrades() {
  const term = searchInput.value.trim().toLowerCase();
  if (!term) return trades;

  return trades.filter((trade) => {
    return [
      trade.date,
      trade.session,
      trade.direction,
      trade.setup,
      trade.notes,
      trade.pnl
    ]
      .join(" ")
      .toLowerCase()
      .includes(term);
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
  const filtered = getFilteredTrades().sort((a, b) => b.date.localeCompare(a.date));
  document.querySelector("#filteredCount").textContent = `${filtered.length} shown`;
  emptyState.classList.toggle("visible", filtered.length === 0);

  rows.innerHTML = filtered
    .map(
      (trade) => `
      <tr>
        <td>${trade.date}<br><small>${trade.session}</small></td>
        <td><span class="badge ${trade.direction.toLowerCase()}">${trade.direction}</span></td>
        <td>${number(trade.entry)}</td>
        <td>${number(trade.exit)}</td>
        <td>${number(trade.lots)}</td>
        <td class="${trade.pnl >= 0 ? "profit" : "loss"}">${money(trade.pnl)}</td>
        <td>${escapeHtml(trade.setup || "-")}<br><small>${escapeHtml(trade.notes || "")}</small></td>
        <td>
          <div class="row-actions">
            <button class="icon-button" type="button" data-edit="${trade.id}" title="Edit trade">Edit</button>
            <button class="icon-button" type="button" data-delete="${trade.id}" title="Delete trade">Del</button>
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

  const trade = {
    id: fields.id.value || crypto.randomUUID(),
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
  fields.setup.value = trade.setup;
  fields.notes.value = trade.notes;
  setDirection(trade.direction);
  document.querySelector("#formTitle").textContent = "Edit Trade";
  window.scrollTo({ top: 0, behavior: "smooth" });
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

function exportCsv() {
  const headers = ["Date", "Session", "Direction", "Entry", "Exit", "Lots", "PnL", "Setup", "Notes"];
  const body = getFilteredTrades().map((trade) =>
    [
      trade.date,
      trade.session,
      trade.direction,
      trade.entry,
      trade.exit,
      trade.lots,
      trade.pnl,
      trade.setup,
      trade.notes
    ]
      .map((value) => `"${String(value ?? "").replaceAll('"', '""')}"`)
      .join(",")
  );
  const csv = [headers.join(","), ...body].join("\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `xauusd-trading-journal-${new Date().toISOString().slice(0, 10)}.csv`;
  link.click();
  URL.revokeObjectURL(url);
}

form.addEventListener("submit", handleSubmit);
document.querySelector("#resetBtn").addEventListener("click", resetForm);
document.querySelector("#exportBtn").addEventListener("click", exportCsv);
searchInput.addEventListener("input", renderRows);
rows.addEventListener("click", (event) => {
  const editId = event.target.dataset.edit;
  const deleteId = event.target.dataset.delete;
  if (editId) editTrade(editId);
  if (deleteId) deleteTrade(deleteId);
});

resetForm();
render();
