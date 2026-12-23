(() => {
  "use strict";

  const STORAGE_KEY = "pulsetrack.expenses.v1";
  const categories = {
    Food: { color: "#8b78ef", icon: "☕", tint: "#f0edff" },
    Transport: { color: "#4b8ee8", icon: "↗", tint: "#eaf3ff" },
    Shopping: { color: "#f3a54b", icon: "◇", tint: "#fff4e5" },
    Bills: { color: "#23a77a", icon: "▤", tint: "#e6f8f0" },
    Health: { color: "#e56c8a", icon: "♡", tint: "#fff0f4" },
    Education: { color: "#39aeb2", icon: "▣", tint: "#e8f9f9" },
    Entertainment: { color: "#b879dc", icon: "♫", tint: "#f8edff" },
    Other: { color: "#8c96a8", icon: "•", tint: "#f1f3f7" }
  };

  const $ = (id) => document.getElementById(id);
  const today = new Date();
  const dateISO = (date) => `${date.getFullYear()}-${String(date.getMonth()+1).padStart(2,"0")}-${String(date.getDate()).padStart(2,"0")}`;
  const monthKey = (date) => `${date.getFullYear()}-${String(date.getMonth()+1).padStart(2,"0")}`;
  const money = (value) => new Intl.NumberFormat("en-IN", { style:"currency", currency:"INR", maximumFractionDigits: value % 1 ? 2 : 0 }).format(value);
  const niceDate = (value) => new Date(`${value}T12:00:00`).toLocaleDateString("en-IN", { day:"2-digit", month:"short", year:"numeric" });
  const monthName = (key) => {
    const [year, month] = key.split("-").map(Number);
    return new Date(year, month-1, 1).toLocaleDateString("en-IN", { month:"long", year:"numeric" });
  };
  const escapeHTML = (value) => String(value).replace(/[&<>"']/g, char => ({ "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;" }[char]));

  function demoExpenses() {
    const y = today.getFullYear(), m = today.getMonth();
    const day = (n) => dateISO(new Date(y, m, Math.min(n, new Date(y,m+1,0).getDate())));
    return [
      {id:"demo1",name:"Coffee & breakfast",category:"Food",amount:185,date:day(Math.max(1,today.getDate()-1)),note:"Morning cafe"},
      {id:"demo2",name:"Metro recharge",category:"Transport",amount:300,date:day(Math.max(1,today.getDate()-2)),note:"Commute"},
      {id:"demo3",name:"Online course",category:"Education",amount:799,date:day(Math.max(1,today.getDate()-3)),note:"Learning"},
      {id:"demo4",name:"Grocery shopping",category:"Shopping",amount:640,date:day(Math.max(1,today.getDate()-4)),note:"Weekly essentials"},
      {id:"demo5",name:"Mobile bill",category:"Bills",amount:399,date:day(Math.max(1,today.getDate()-5)),note:"Monthly recharge"},
      {id:"demo6",name:"Lunch",category:"Food",amount:220,date:day(Math.max(1,today.getDate()-6)),note:""},
      {id:"demo7",name:"Pharmacy",category:"Health",amount:260,date:day(Math.max(1,today.getDate()-7)),note:"Personal care"}
    ];
  }

  let expenses = loadExpenses();
  let selectedMonth = monthKey(today);
  let searchTerm = "";
  let categoryTerm = "All";
  let toastTimer;

  function loadExpenses() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw === null) return demoExpenses();
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed.filter(item => item && item.id && item.name && Number.isFinite(Number(item.amount)) && item.date) : [];
    } catch (error) {
      return [];
    }
  }
  function saveExpenses() {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(expenses)); }
    catch (error) { showToast("Could not save. Check your browser storage settings."); }
  }
  function monthExpenses() { return expenses.filter(item => item.date.startsWith(selectedMonth)); }
  function formatCategory(category) { return categories[category] || categories.Other; }

  function init() {
    populateCategoryOptions();
    populateMonthOptions();
    $("expenseDate").value = dateISO(today);
    $("monthFilter").value = selectedMonth;
    bindEvents();
    render();
  }
  function populateCategoryOptions() {
    const options = Object.keys(categories).map(category => `<option value="${category}">${category}</option>`).join("");
    $("expenseCategory").innerHTML = options;
    $("categoryFilter").innerHTML = `<option value="All">All categories</option>${options}`;
  }
  function populateMonthOptions() {
    const monthSet = new Set([monthKey(today), ...expenses.map(item => item.date.slice(0,7))]);
    for (let i=1;i<12;i++) {
      const date = new Date(today.getFullYear(), today.getMonth()-i, 1);
      monthSet.add(monthKey(date));
    }
    const months = [...monthSet].sort((a,b) => b.localeCompare(a));
    $("monthFilter").innerHTML = months.map(key => `<option value="${key}">${monthName(key)}</option>`).join("");
    if (!monthSet.has(selectedMonth)) selectedMonth = monthKey(today);
    $("monthFilter").value = selectedMonth;
  }
  function bindEvents() {
    $("openModalBtn").addEventListener("click", openModal);
    $("emptyAddBtn").addEventListener("click", openModal);
    $("closeModalBtn").addEventListener("click", closeModal);
    $("cancelModalBtn").addEventListener("click", closeModal);
    $("modalBackdrop").addEventListener("click", event => { if (event.target === $("modalBackdrop")) closeModal(); });
    $("expenseForm").addEventListener("submit", addExpense);
    $("monthFilter").addEventListener("change", event => { selectedMonth = event.target.value; render(); });
    $("searchInput").addEventListener("input", event => { searchTerm = event.target.value.trim().toLowerCase(); renderTransactions(); });
    $("categoryFilter").addEventListener("change", event => { categoryTerm = event.target.value; renderTransactions(); });
    $("exportBtn").addEventListener("click", exportCSV);
    $("clearAllBtn").addEventListener("click", clearAll);
    $("transactionsNav").addEventListener("click", () => $("transactionsSection").scrollIntoView({behavior:"smooth",block:"start"}));
    $("transactionsBody").addEventListener("click", event => {
      const button = event.target.closest("[data-delete]");
      if (!button) return;
      const item = expenses.find(expense => expense.id === button.dataset.delete);
      if (!item) return;
      if (!confirm(`Delete "${item.name}"?`)) return;
      expenses = expenses.filter(expense => expense.id !== item.id);
      saveExpenses(); populateMonthOptions(); render(); showToast("Expense deleted.");
    });
    window.addEventListener("storage", event => {
      if (event.key === STORAGE_KEY) {
        expenses = loadExpenses(); populateMonthOptions(); render(); showToast("Dashboard synced from another tab.");
      }
    });
    window.addEventListener("keydown", event => { if (event.key === "Escape") closeModal(); });
  }
  function openModal() {
    $("formError").textContent = "";
    $("expenseForm").reset();
    $("expenseDate").value = dateISO(today);
    $("modalBackdrop").classList.add("open");
    $("modalBackdrop").setAttribute("aria-hidden","false");
    setTimeout(() => $("expenseName").focus(), 40);
  }
  function closeModal() {
    $("modalBackdrop").classList.remove("open");
    $("modalBackdrop").setAttribute("aria-hidden","true");
  }
  function addExpense(event) {
    event.preventDefault();
    const name = $("expenseName").value.trim();
    const amount = Number($("expenseAmount").value);
    const category = $("expenseCategory").value;
    const date = $("expenseDate").value;
    const note = $("expenseNote").value.trim();
    if (!name || !date || !Number.isFinite(amount) || amount <= 0) {
      $("formError").textContent = "Enter a name, valid amount, and date.";
      return;
    }
    if (date > dateISO(today)) {
      $("formError").textContent = "Choose today or an earlier date.";
      return;
    }
    expenses.push({id: (crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random()}`), name, amount: Math.round(amount*100)/100, category, date, note});
    selectedMonth = date.slice(0,7);
    saveExpenses(); populateMonthOptions(); closeModal(); render();
    showToast("Expense added — dashboard updated.");
  }
  function render() {
    const items = monthExpenses();
    const total = items.reduce((sum,item) => sum + Number(item.amount), 0);
    $("totalSpent").textContent = money(total);
    $("donutTotal").textContent = money(total);
    $("transactionCount").textContent = items.length;
    const daysInMonth = new Date(Number(selectedMonth.slice(0,4)), Number(selectedMonth.slice(5,7)), 0).getDate();
    const elapsed = selectedMonth === monthKey(today) ? today.getDate() : daysInMonth;
    $("dailyAverage").textContent = money(total / Math.max(1,elapsed));
    $("spentCaption").textContent = selectedMonth === monthKey(today) ? "So far this month" : monthName(selectedMonth);
    const totals = {};
    items.forEach(item => totals[item.category] = (totals[item.category] || 0) + Number(item.amount));
    const top = Object.entries(totals).sort((a,b) => b[1]-a[1])[0];
    $("topCategory").textContent = top ? top[0] : "—";
    $("topCategoryCaption").textContent = top ? `${money(top[1])} in this category` : "Add expenses to see insights";
    renderDonut(items,total,totals);
    renderActivity(items,total);
    renderTransactions();
  }
  function renderDonut(items,total,totals) {
    const entries = Object.entries(totals).sort((a,b) => b[1]-a[1]);
    if (!entries.length || total <= 0) {
      $("donutChart").style.background = "conic-gradient(#e9eaf1 0 100%)";
      $("categoryLegend").innerHTML = `<div class="legend-empty">Your category breakdown will appear here once you record expenses.</div>`;
      return;
    }
    let cursor = 0;
    const stops = entries.map(([category,value]) => {
      const start = cursor; cursor += value/total*100;
      return `${formatCategory(category).color} ${start.toFixed(2)}% ${cursor.toFixed(2)}%`;
    });
    $("donutChart").style.background = `conic-gradient(${stops.join(",")})`;
    $("categoryLegend").innerHTML = entries.slice(0,5).map(([category,value]) => `
      <div class="legend-row"><span class="legend-dot" style="background:${formatCategory(category).color}"></span><span>${escapeHTML(category)}</span><strong>${Math.round(value/total*100)}%</strong></div>`).join("");
  }
  function renderActivity(items,total) {
    const [year,month] = selectedMonth.split("-").map(Number);
    const days = new Date(year,month,0).getDate();
    const byDay = {};
    items.forEach(item => { const d = Number(item.date.slice(8,10)); byDay[d] = (byDay[d] || 0) + Number(item.amount); });
    const currentDay = selectedMonth === monthKey(today) ? today.getDate() : days;
    const bucketCount = 7;
    const buckets = [];
    for (let i=0;i<bucketCount;i++) {
      const start = Math.floor(i*days/bucketCount)+1;
      const end = Math.floor((i+1)*days/bucketCount);
      let value = 0;
      for (let d=start;d<=end;d++) value += byDay[d] || 0;
      buckets.push({label:`${start}`,value,start,end});
    }
    const max = Math.max(1,...buckets.map(bucket=>bucket.value));
    $("activityChart").innerHTML = buckets.map(bucket => {
      const isCurrent = currentDay >= bucket.start && currentDay <= bucket.end;
      const height = bucket.value ? Math.max(5,bucket.value/max*100) : 3;
      return `<div class="bar-group" title="Days ${bucket.start}–${bucket.end}: ${money(bucket.value)}"><div class="bar ${isCurrent?"today":""}" style="height:${height}%"></div><span class="bar-label">${bucket.label}</span></div>`;
    }).join("");
    $("activityTotal").textContent = `${money(total)} total`;
  }
  function renderTransactions() {
    const items = monthExpenses().filter(item => {
      const matchesSearch = `${item.name} ${item.category} ${item.note || ""}`.toLowerCase().includes(searchTerm);
      return matchesSearch && (categoryTerm === "All" || item.category === categoryTerm);
    }).sort((a,b) => b.date.localeCompare(a.date) || b.id.localeCompare(a.id));
    $("transactionsBody").innerHTML = items.map(item => {
      const meta = formatCategory(item.category);
      return `<tr>
        <td><div class="transaction-name"><span class="transaction-icon" style="background:${meta.tint};color:${meta.color}">${meta.icon}</span><span>${escapeHTML(item.name)}${item.note ? `<small>${escapeHTML(item.note)}</small>` : ""}</span></div></td>
        <td><span class="category-pill"><span class="legend-dot" style="background:${meta.color}"></span>${escapeHTML(item.category)}</span></td>
        <td>${niceDate(item.date)}</td><td class="amount-cell">${money(Number(item.amount))}</td>
        <td><button class="delete-btn" data-delete="${escapeHTML(item.id)}" aria-label="Delete ${escapeHTML(item.name)}" title="Delete expense">×</button></td>
      </tr>`;
    }).join("");
    $("emptyState").classList.toggle("visible",items.length===0);
    $("showingCount").textContent = `Showing ${items.length} transaction${items.length===1?"":"s"}`;
  }
  function exportCSV() {
    const items = monthExpenses().slice().sort((a,b) => b.date.localeCompare(a.date));
    if (!items.length) { showToast("No transactions to export for this month."); return; }
    const csvCell = value => `"${String(value ?? "").replace(/"/g,'""')}"`;
    const rows = [["Name","Category","Amount (INR)","Date","Note"],...items.map(item=>[item.name,item.category,item.amount,item.date,item.note || ""])];
    const csv = rows.map(row=>row.map(csvCell).join(",")).join("\r\n");
    const blob = new Blob(["\uFEFF",csv],{type:"text/csv;charset=utf-8;"});
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url; link.download = `pulsetrack-${selectedMonth}.csv`;
    document.body.appendChild(link); link.click(); link.remove(); URL.revokeObjectURL(url);
    showToast("CSV export downloaded.");
  }
  function clearAll() {
    if (!expenses.length) { showToast("There is no data to clear."); return; }
    if (!confirm("Clear every expense saved in this browser? This cannot be undone. Export CSV first if you need a backup.")) return;
    expenses = []; saveExpenses(); selectedMonth = monthKey(today); populateMonthOptions(); render(); showToast("All expenses cleared.");
  }
  function showToast(message) {
    const toast = $("toast"); toast.textContent = message; toast.classList.add("show");
    clearTimeout(toastTimer); toastTimer = setTimeout(()=>toast.classList.remove("show"),2600);
  }
  init();
})();