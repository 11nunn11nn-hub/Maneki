const STORAGE_KEY = "daily-finance-records";
const LEGACY_STORAGE_KEY = "daily-expense-records";
const CURRENCY_STORAGE_KEY = "daily-finance-currency";
const SAVING_STORAGE_KEY = "daily-saving-plan";
const PET_NAME_STORAGE_KEY = "maneki-pet-name";
const RECENT_LIMIT = 6;
const incomeCategories = ["工资", "奖金", "兼职", "礼金", "其他"];
const expenseCategories = ["餐饮", "购物", "交通", "娱乐", "学习"];
const shareColors = ["#6da58e", "#efc7b1", "#8ea7bb", "#d1b36a", "#d85b5b"];
const currencySymbols = {
  CNY: "¥",
  USD: "$",
  EUR: "€",
  GBP: "£",
  JPY: "¥",
  KRW: "₩",
  HKD: "HK$",
  TWD: "NT$",
  SGD: "S$",
  AUD: "A$",
  CAD: "C$",
  NZD: "NZ$",
  CHF: "CHF",
  INR: "₹",
};

const form = document.querySelector("#transactionForm");
const amountInput = document.querySelector("#amount");
const categoryInput = document.querySelector("#category");
const transactionDate = document.querySelector("#transactionDate");
const noteInput = document.querySelector("#note");
const currencyInput = document.querySelector("#currency");
const currencyMark = document.querySelector("#currencyMark");
const savingCurrencyMarks = document.querySelectorAll(".saving-currency-mark");
const expenseTotal = document.querySelector("#expenseTotal");
const incomeTotal = document.querySelector("#incomeTotal");
const balanceTotal = document.querySelector("#balanceTotal");
const heroBalanceTotal = document.querySelector("#heroBalanceTotal");
const recordCount = document.querySelector("#recordCount");
const recordsList = document.querySelector("#recordsList");
const emptyState = document.querySelector("#emptyState");
const recordTemplate = document.querySelector("#recordTemplate");
const formMessage = document.querySelector("#formMessage");
const modeButtons = document.querySelectorAll(".mode-btn");
const submitLabel = document.querySelector("#submitLabel");
const cancelEditBtn = document.querySelector("#cancelEditBtn");
const topTabs = document.querySelectorAll(".top-tab");
const workspaceViews = document.querySelectorAll(".workspace-view");
const monthlyChart = document.querySelector("#monthlyChart");
const categoryDonut = document.querySelector("#categoryDonut");
const categoryLegend = document.querySelector("#categoryLegend");
const savingForm = document.querySelector("#savingForm");
const savingTarget = document.querySelector("#savingTarget");
const savingCurrent = document.querySelector("#savingCurrent");
const savingDeadline = document.querySelector("#savingDeadline");
const savingNote = document.querySelector("#savingNote");
const savingRemaining = document.querySelector("#savingRemaining");
const savingDays = document.querySelector("#savingDays");
const savingDaily = document.querySelector("#savingDaily");
const savingStatus = document.querySelector("#savingStatus");
const savingNotePreview = document.querySelector("#savingNotePreview");
const savingProgressLabel = document.querySelector("#savingProgressLabel");
const savingProgressBar = document.querySelector("#savingProgressBar");
const exportDataBtn = document.querySelector("#exportDataBtn");
const importDataInput = document.querySelector("#importDataInput");
const toastMessage = document.querySelector("#toastMessage");
const petStage = document.querySelector("#petStage");
const petNameEditor = document.querySelector("#petNameEditor");
const petNameInput = document.querySelector("#petNameInput");
const savePetNameBtn = document.querySelector("#savePetNameBtn");
const petNameDisplay = document.querySelector("#petNameDisplay");
const petNameButton = document.querySelector("#petNameButton");
const editPetNameBtn = document.querySelector("#editPetNameBtn");

let records = loadRecords();
let currency = loadCurrency();
let savingPlan = loadSavingPlan();
let petName = localStorage.getItem(PET_NAME_STORAGE_KEY) || "";
let entryType = "expense";
let editingRecordId = null;

syncCurrency();
renderCategoryOptions();
hydrateSavingForm();
setDefaultTransactionDate();
renderPetName();
render();

form.addEventListener("submit", (event) => {
  event.preventDefault();

  const amount = Number.parseFloat(amountInput.value);
  const category = categoryInput.value;
  const note = noteInput.value.trim();
  const selectedDate = transactionDate.value;

  if (!Number.isFinite(amount) || amount <= 0) {
    showMessage("请输入大于 0 的金额。", true);
    amountInput.focus();
    return;
  }

  if (!selectedDate) {
    showMessage("请选择记录日期。", true);
    transactionDate.focus();
    return;
  }

  const existingRecord = records.find((record) => record.id === editingRecordId);
  const nextRecord = {
    id: existingRecord?.id || (crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random()}`),
    amount: Number(amount.toFixed(2)),
    type: entryType,
    category,
    note: note || `${category}${entryType === "income" ? "收入" : "支出"}`,
    createdAt: existingRecord?.createdAt || new Date().toISOString(),
    transactionDate: selectedDate,
  };

  records = editingRecordId
    ? records.map((record) => (record.id === editingRecordId ? nextRecord : record))
    : [nextRecord, ...records];
  saveRecords(records);
  form.reset();
  transactionDate.value = selectedDate;
  renderCategoryOptions();
  amountInput.focus();
  showToast(editingRecordId ? "修改成功" : "添加成功");
  exitEditMode();
  render();
});

modeButtons.forEach((button) => {
  button.addEventListener("click", () => {
    entryType = button.dataset.entryType;
    modeButtons.forEach((item) => item.classList.toggle("is-active", item === button));
    submitLabel.textContent = editingRecordId ? "保存修改" : entryType === "income" ? "添加收入" : "添加支出";
    noteInput.placeholder = entryType === "income" ? "例如：月薪、奖金、兼职" : "例如：午餐、地铁、书籍";
    renderCategoryOptions();
  });
});

currencyInput.addEventListener("change", () => {
  currency = currencyInput.value;
  localStorage.setItem(CURRENCY_STORAGE_KEY, currency);
  syncCurrency();
  render();
});

recordsList.addEventListener("click", (event) => {
  const editButton = event.target.closest("[data-edit-id]");
  if (editButton) {
    enterEditMode(editButton.dataset.editId);
    return;
  }

  const deleteButton = event.target.closest("[data-delete-id]");
  if (!deleteButton) {
    return;
  }

  records = records.filter((record) => record.id !== deleteButton.dataset.deleteId);
  saveRecords(records);
  showMessage("记录已删除。");
  render();
});

cancelEditBtn.addEventListener("click", () => {
  exitEditMode();
  form.reset();
  renderCategoryOptions();
  setDefaultTransactionDate();
  showMessage("已取消编辑。");
});

topTabs.forEach((tab) => {
  tab.addEventListener("click", () => {
    const targetView = tab.dataset.view;
    topTabs.forEach((item) => item.classList.toggle("is-active", item === tab));
    workspaceViews.forEach((view) => view.classList.toggle("is-active", view.dataset.viewPanel === targetView));
  });
});

savingForm.addEventListener("submit", (event) => {
  event.preventDefault();

  const target = Number.parseFloat(savingTarget.value);
  const current = Number.parseFloat(savingCurrent.value || "0");
  const deadline = savingDeadline.value;

  if (!Number.isFinite(target) || target <= 0) {
    showMessage("请输入有效的存钱目标金额。", true);
    savingTarget.focus();
    return;
  }

  if (!Number.isFinite(current) || current < 0) {
    showMessage("已存金额不能小于 0。", true);
    savingCurrent.focus();
    return;
  }

  if (!deadline) {
    showMessage("请选择目标日期。", true);
    savingDeadline.focus();
    return;
  }

  savingPlan = {
    target: Number(target.toFixed(2)),
    current: Number(current.toFixed(2)),
    deadline,
    note: savingNote.value.trim(),
  };

  localStorage.setItem(SAVING_STORAGE_KEY, JSON.stringify(savingPlan));
  showToast("保存成功");
  renderSavingPlan();
});

exportDataBtn.addEventListener("click", () => {
  const payload = {
    version: 1,
    exportedAt: new Date().toISOString(),
    currency,
    records,
    savingPlan,
    petName,
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = `rihe-ledger-backup-${getTodayInputValue()}.json`;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);
  showMessage("导出成功。");
});

importDataInput.addEventListener("change", async (event) => {
  const [file] = event.target.files || [];
  if (!file) {
    return;
  }

  try {
    const raw = await file.text();
    const imported = JSON.parse(raw);
    const importedRecords = Array.isArray(imported.records) ? imported.records : [];

    records = importedRecords.map((record) => ({
      id: record.id || (crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random()}`),
      amount: Number(record.amount || 0),
      type: record.type === "income" ? "income" : "expense",
      category: String(record.category || "其他"),
      note: String(record.note || ""),
      createdAt: record.createdAt || new Date().toISOString(),
      transactionDate: record.transactionDate || record.createdAt?.slice(0, 10) || getTodayInputValue(),
    }));
    currency = currencySymbols[imported.currency] ? imported.currency : currency;
    savingPlan = imported.savingPlan || null;
    petName = typeof imported.petName === "string" ? imported.petName.trim() : petName;

    saveRecords(records);
    localStorage.setItem(CURRENCY_STORAGE_KEY, currency);
    if (savingPlan) {
      localStorage.setItem(SAVING_STORAGE_KEY, JSON.stringify(savingPlan));
    } else {
      localStorage.removeItem(SAVING_STORAGE_KEY);
    }
    if (petName) {
      localStorage.setItem(PET_NAME_STORAGE_KEY, petName);
    } else {
      localStorage.removeItem(PET_NAME_STORAGE_KEY);
    }

    syncCurrency();
    hydrateSavingForm();
    renderPetName();
    render();
    showMessage("导入成功。");
  } catch {
    showMessage("导入失败，请选择有效的 JSON 备份文件。", true);
  } finally {
    event.target.value = "";
  }
});

savePetNameBtn.addEventListener("click", savePetName);
petNameInput.addEventListener("keydown", (event) => {
  if (event.key === "Enter") {
    event.preventDefault();
    savePetName();
  }
});

petNameButton.addEventListener("click", () => {
  editPetNameBtn.classList.toggle("is-hidden");
});

editPetNameBtn.addEventListener("click", () => {
  petNameEditor.classList.remove("is-hidden");
  petNameDisplay.classList.add("is-hidden");
  petNameInput.value = petName;
  petNameInput.focus();
});

function loadRecords() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    const legacyRaw = localStorage.getItem(LEGACY_STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : legacyRaw ? JSON.parse(legacyRaw) : [];
    return Array.isArray(parsed)
      ? parsed.map((record) => ({
          ...record,
          type: record.type === "income" ? "income" : "expense",
          transactionDate: record.transactionDate || record.createdAt?.slice(0, 10) || getTodayInputValue(),
        }))
      : [];
  } catch {
    return [];
  }
}

function loadCurrency() {
  return localStorage.getItem(CURRENCY_STORAGE_KEY) || "CNY";
}

function loadSavingPlan() {
  try {
    const raw = localStorage.getItem(SAVING_STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function saveRecords(items) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
}

function render() {
  const expenseValue = records
    .filter((record) => record.type === "expense")
    .reduce((sum, record) => sum + Number(record.amount || 0), 0);
  const incomeValue = records
    .filter((record) => record.type === "income")
    .reduce((sum, record) => sum + Number(record.amount || 0), 0);

  expenseTotal.textContent = formatMoney(expenseValue);
  incomeTotal.textContent = formatMoney(incomeValue);
  balanceTotal.textContent = formatMoney(incomeValue - expenseValue);
  heroBalanceTotal.textContent = formatMoney(incomeValue - expenseValue);
  recordCount.textContent = String(records.length);

  const recentRecords = [...records]
    .sort(
      (a, b) =>
        new Date(`${b.transactionDate}T23:59:59`) - new Date(`${a.transactionDate}T23:59:59`) ||
        new Date(b.createdAt) - new Date(a.createdAt),
    )
    .slice(0, RECENT_LIMIT);

  recordsList.replaceChildren();
  emptyState.classList.toggle("is-hidden", recentRecords.length > 0);

  recentRecords.forEach((record) => {
    const fragment = recordTemplate.content.cloneNode(true);
    const categoryPill = fragment.querySelector(".category-pill");
    const recordAmount = fragment.querySelector(".record-amount");
    categoryPill.textContent = record.category;
    categoryPill.dataset.type = record.type;
    fragment.querySelector(".record-note").textContent = record.note;
    fragment.querySelector(".record-date").textContent = formatDate(record.transactionDate);
    recordAmount.textContent = `${record.type === "income" ? "+" : "-"} ${formatMoney(record.amount)}`;
    recordAmount.dataset.type = record.type;
    fragment.querySelector(".edit-btn").dataset.editId = record.id;
    fragment.querySelector(".delete-btn").dataset.deleteId = record.id;
    recordsList.appendChild(fragment);
  });

  renderMonthlyChart();
  renderCategoryShare();
  renderSavingPlan();
}

function formatMoney(value) {
  return new Intl.NumberFormat("zh-CN", {
    style: "currency",
    currency,
    minimumFractionDigits: 2,
  }).format(Number(value) || 0);
}

function formatDate(value) {
  const formatter = new Intl.DateTimeFormat("zh-CN", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  });
  return formatter.format(new Date(`${value}T12:00:00`));
}

function showMessage(message, isError = false) {
  formMessage.textContent = message;
  formMessage.style.color = isError ? "#a46059" : "var(--accent-deep)";
}

function showToast(message) {
  toastMessage.textContent = message;
  toastMessage.classList.remove("is-hidden");
  window.clearTimeout(showToast.timeoutId);
  showToast.timeoutId = window.setTimeout(() => {
    toastMessage.classList.add("is-hidden");
  }, 1000);
}

function renderCategoryOptions() {
  const categories = entryType === "income" ? incomeCategories : expenseCategories;
  categoryInput.replaceChildren();
  categories.forEach((category) => {
    const option = document.createElement("option");
    option.value = category;
    option.textContent = category;
    categoryInput.appendChild(option);
  });
}

function syncCurrency() {
  currencyInput.value = currency;
  const symbol = currencySymbols[currency] || currency;
  currencyMark.textContent = symbol;
  savingCurrencyMarks.forEach((mark) => {
    mark.textContent = symbol;
  });
}

function hydrateSavingForm() {
  if (!savingPlan) {
    return;
  }

  savingTarget.value = savingPlan.target ?? "";
  savingCurrent.value = savingPlan.current ?? "";
  savingDeadline.value = savingPlan.deadline ?? "";
  savingNote.value = savingPlan.note ?? "";
}

function renderSavingPlan() {
  if (!savingPlan) {
    savingRemaining.textContent = formatMoney(0);
    savingDays.textContent = "0 天";
    savingDaily.textContent = formatMoney(0);
    savingStatus.textContent = "尚未设置目标";
    savingProgressLabel.textContent = "0%";
    savingProgressBar.style.width = "0%";
    savingNotePreview.textContent = "设置一个目标，页面会自动拆成每天的存钱进度。";
    return;
  }

  const target = Number(savingPlan.target || 0);
  const current = Number(savingPlan.current || 0);
  const remaining = Math.max(target - current, 0);
  const deadlineDate = new Date(`${savingPlan.deadline}T23:59:59`);
  const today = new Date();
  const msPerDay = 1000 * 60 * 60 * 24;
  const dayCount = Math.max(Math.ceil((deadlineDate - today) / msPerDay), 1);
  const daily = remaining / dayCount;
  const completed = remaining === 0;
  const progress = target > 0 ? Math.min((current / target) * 100, 100) : 0;

  savingRemaining.textContent = formatMoney(remaining);
  savingDays.textContent = `${dayCount} 天`;
  savingDaily.textContent = formatMoney(completed ? 0 : daily);
  savingStatus.textContent = completed ? "目标已完成" : "计划进行中";
  savingProgressLabel.textContent = `${progress.toFixed(0)}%`;
  savingProgressBar.style.width = `${progress}%`;
  savingNotePreview.textContent = savingPlan.note
    ? `${savingPlan.note} · 距离目标还差 ${formatMoney(remaining)}`
    : `距离目标还差 ${formatMoney(remaining)}，每天存 ${formatMoney(completed ? 0 : daily)}。`;
}

function setDefaultTransactionDate() {
  transactionDate.value = getTodayInputValue();
}

function getTodayInputValue() {
  const now = new Date();
  const offset = now.getTimezoneOffset() * 60 * 1000;
  return new Date(now.getTime() - offset).toISOString().slice(0, 10);
}

function enterEditMode(recordId) {
  const record = records.find((item) => item.id === recordId);
  if (!record) {
    return;
  }

  editingRecordId = recordId;
  entryType = record.type;
  modeButtons.forEach((button) => button.classList.toggle("is-active", button.dataset.entryType === entryType));
  submitLabel.textContent = "保存修改";
  cancelEditBtn.classList.remove("is-hidden");
  noteInput.placeholder = entryType === "income" ? "例如：月薪、奖金、兼职" : "例如：午餐、地铁、书籍";
  renderCategoryOptions();
  amountInput.value = record.amount;
  categoryInput.value = record.category;
  transactionDate.value = record.transactionDate;
  noteInput.value = record.note;
  showMessage("正在编辑这条记录。");
}

function exitEditMode() {
  editingRecordId = null;
  submitLabel.textContent = entryType === "income" ? "添加收入" : "添加支出";
  cancelEditBtn.classList.add("is-hidden");
}

function renderMonthlyChart() {
  const months = getRecentMonths(6);
  const expenseByMonth = months.map((month) => {
    const total = records
      .filter((record) => record.type === "expense" && record.transactionDate?.startsWith(month.key))
      .reduce((sum, record) => sum + Number(record.amount || 0), 0);
    return { ...month, total };
  });
  const maxValue = Math.max(...expenseByMonth.map((month) => month.total), 1);

  monthlyChart.replaceChildren();
  expenseByMonth.forEach((month) => {
    const column = document.createElement("div");
    column.className = "month-column";
    column.innerHTML = `
      <strong>${formatCompactNumber(month.total)}</strong>
      <span class="month-bar"><i style="height:${Math.max((month.total / maxValue) * 100, month.total ? 10 : 4)}%"></i></span>
      <em>${month.label}</em>
    `;
    monthlyChart.appendChild(column);
  });
}

function renderCategoryShare() {
  const totals = expenseCategories.map((category) => ({
    category,
    total: records
      .filter((record) => record.type === "expense" && record.category === category)
      .reduce((sum, record) => sum + Number(record.amount || 0), 0),
  }));
  const totalExpense = totals.reduce((sum, item) => sum + item.total, 0);
  let accumulated = 0;
  const segments = totals
    .filter((item) => item.total > 0)
    .map((item, index) => {
      const start = accumulated;
      accumulated += (item.total / totalExpense) * 100;
      return `${shareColors[index % shareColors.length]} ${start}% ${accumulated}%`;
    });

  categoryDonut.style.background = totalExpense
    ? `conic-gradient(${segments.join(", ")})`
    : "conic-gradient(#e7ece7 0 100%)";
  categoryLegend.replaceChildren();

  totals.forEach((item, index) => {
    const row = document.createElement("li");
    const percent = totalExpense ? ((item.total / totalExpense) * 100).toFixed(0) : "0";
    row.innerHTML = `
      <span><i style="background:${shareColors[index % shareColors.length]}"></i>${item.category}</span>
      <strong>${percent}%</strong>
    `;
    categoryLegend.appendChild(row);
  });
}

function getRecentMonths(count) {
  const now = new Date();
  return Array.from({ length: count }, (_, index) => {
    const date = new Date(now.getFullYear(), now.getMonth() - (count - 1 - index), 1);
    return {
      key: `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`,
      label: `${date.getMonth() + 1}月`,
    };
  });
}

function formatCompactNumber(value) {
  if (!value) {
    return "0";
  }

  return new Intl.NumberFormat("zh-CN", {
    notation: "compact",
    maximumFractionDigits: 1,
  }).format(value);
}

function savePetName() {
  const nextName = petNameInput.value.trim();
  if (!nextName) {
    petNameInput.focus();
    return;
  }

  petName = nextName;
  localStorage.setItem(PET_NAME_STORAGE_KEY, petName);
  renderPetName();
}

function renderPetName() {
  if (!petName) {
    petNameEditor.classList.remove("is-hidden");
    petNameDisplay.classList.add("is-hidden");
    petNameInput.value = "";
    return;
  }

  petNameButton.textContent = petName;
  petNameEditor.classList.add("is-hidden");
  petNameDisplay.classList.remove("is-hidden");
  editPetNameBtn.classList.add("is-hidden");
}
