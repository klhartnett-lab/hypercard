const STORAGE_KEY = "hypercard.stack.v1";

const DEFAULT_STACK = {
  name: "Demo Stack",
  version: 1,
  cards: [
    {
      id: "card-welcome",
      title: "Welcome",
      body:
        "This is a simple HyperCard-inspired stack. Each card has a title and body text.",
    },
    {
      id: "card-shortcuts",
      title: "Try navigating",
      body:
        "Use the Previous and Next buttons, or the left and right arrow keys. Cards are listed on the left.",
    },
    {
      id: "card-actions",
      title: "Build your stack",
      body:
        "Create new cards, duplicate existing ones, or export your stack as JSON.",
    },
  ],
};

const clone = (value) =>
  typeof structuredClone === "function"
    ? structuredClone(value)
    : JSON.parse(JSON.stringify(value));

const elements = {
  stackName: document.getElementById("stackName"),
  cardTitle: document.getElementById("cardTitle"),
  cardBody: document.getElementById("cardBody"),
  cardIndex: document.getElementById("cardIndex"),
  cardTotal: document.getElementById("cardTotal"),
  cardCount: document.getElementById("cardCount"),
  cardList: document.getElementById("cardList"),
  prevBtn: document.getElementById("prevBtn"),
  nextBtn: document.getElementById("nextBtn"),
  newBtn: document.getElementById("newBtn"),
  duplicateBtn: document.getElementById("duplicateBtn"),
  deleteBtn: document.getElementById("deleteBtn"),
  exportBtn: document.getElementById("exportBtn"),
  importBtn: document.getElementById("importBtn"),
  importInput: document.getElementById("importInput"),
  resetBtn: document.getElementById("resetBtn"),
  status: document.getElementById("status"),
};

let stack = loadStack();
let currentIndex = 0;
let statusTimer = null;

function generateId() {
  return `card-${Date.now().toString(36)}-${Math.random()
    .toString(36)
    .slice(2, 8)}`;
}

function createBlankCard() {
  return {
    id: generateId(),
    title: "Untitled card",
    body: "",
  };
}

function loadStack() {
  const saved = localStorage.getItem(STORAGE_KEY);
  if (!saved) {
    return clone(DEFAULT_STACK);
  }

  try {
    const parsed = JSON.parse(saved);
    return normalizeStack(parsed);
  } catch (error) {
    return clone(DEFAULT_STACK);
  }
}

function normalizeStack(data) {
  const normalized = {
    name: typeof data?.name === "string" ? data.name : "Untitled Stack",
    version: 1,
    cards: Array.isArray(data?.cards) ? data.cards : [],
  };

  normalized.cards = normalized.cards.map((card, index) => ({
    id: typeof card?.id === "string" ? card.id : generateId(),
    title:
      typeof card?.title === "string"
        ? card.title
        : `Card ${index + 1}`,
    body: typeof card?.body === "string" ? card.body : "",
  }));

  if (normalized.cards.length === 0) {
    normalized.cards.push(createBlankCard());
  }

  return normalized;
}

function saveStack() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(stack));
}

function showStatus(message, tone = "info") {
  elements.status.textContent = message;
  elements.status.dataset.tone = tone;
  window.clearTimeout(statusTimer);
  statusTimer = window.setTimeout(() => {
    elements.status.textContent = "";
    elements.status.dataset.tone = "";
  }, 2000);
}

function updateStack(updateFn, successMessage) {
  updateFn();
  saveStack();
  render();
  if (successMessage) {
    showStatus(successMessage, "success");
  }
}

function updateCard(partial) {
  const card = stack.cards[currentIndex];
  Object.assign(card, partial);
  saveStack();
  renderList();
}

function renderList() {
  elements.cardList.innerHTML = "";
  stack.cards.forEach((card, index) => {
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = `${index + 1}. ${card.title || "Untitled"}`;
    button.className = index === currentIndex ? "active" : "";
    button.addEventListener("click", () => {
      currentIndex = index;
      render();
    });
    elements.cardList.appendChild(button);
  });
}

function render() {
  const card = stack.cards[currentIndex];
  elements.stackName.value = stack.name;
  elements.cardTitle.value = card.title;
  elements.cardBody.value = card.body;
  elements.cardIndex.textContent = String(currentIndex + 1);
  elements.cardTotal.textContent = String(stack.cards.length);
  elements.cardCount.textContent = String(stack.cards.length);
  elements.prevBtn.disabled = currentIndex === 0;
  elements.nextBtn.disabled = currentIndex >= stack.cards.length - 1;
  elements.deleteBtn.disabled = stack.cards.length === 0;
  renderList();
}

function goToPrevious() {
  if (currentIndex > 0) {
    currentIndex -= 1;
    render();
  }
}

function goToNext() {
  if (currentIndex < stack.cards.length - 1) {
    currentIndex += 1;
    render();
  }
}

function addCard() {
  updateStack(() => {
    const newCard = createBlankCard();
    const insertIndex = Math.min(currentIndex + 1, stack.cards.length);
    stack.cards.splice(insertIndex, 0, newCard);
    currentIndex = insertIndex;
  }, "New card added.");
}

function duplicateCard() {
  updateStack(() => {
    const original = stack.cards[currentIndex];
    const copy = {
      id: generateId(),
      title: `${original.title} (copy)`,
      body: original.body,
    };
    stack.cards.splice(currentIndex + 1, 0, copy);
    currentIndex += 1;
  }, "Card duplicated.");
}

function deleteCard() {
  updateStack(() => {
    if (stack.cards.length === 1) {
      stack.cards[0] = createBlankCard();
      currentIndex = 0;
      return;
    }
    stack.cards.splice(currentIndex, 1);
    currentIndex = Math.max(0, currentIndex - 1);
  }, "Card deleted.");
}

function exportStack() {
  const data = JSON.stringify(stack, null, 2);
  const blob = new Blob([data], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `${stack.name || "stack"}.json`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
  showStatus("Exported stack.", "success");
}

function importStack(file) {
  const reader = new FileReader();
  reader.onload = () => {
    try {
      const parsed = JSON.parse(reader.result);
      const normalized = normalizeStack(parsed);
      stack = normalized;
      currentIndex = 0;
      saveStack();
      render();
      showStatus("Stack imported.", "success");
    } catch (error) {
      showStatus("Import failed. Invalid JSON.", "warning");
    }
  };
  reader.readAsText(file);
}

function resetStack() {
  updateStack(() => {
    stack = clone(DEFAULT_STACK);
    currentIndex = 0;
  }, "Stack reset to demo.");
}

elements.stackName.addEventListener("input", (event) => {
  stack.name = event.target.value;
  saveStack();
});

elements.cardTitle.addEventListener("input", (event) => {
  updateCard({ title: event.target.value });
});

elements.cardBody.addEventListener("input", (event) => {
  updateCard({ body: event.target.value });
});

elements.prevBtn.addEventListener("click", goToPrevious);
elements.nextBtn.addEventListener("click", goToNext);
elements.newBtn.addEventListener("click", addCard);
elements.duplicateBtn.addEventListener("click", duplicateCard);
elements.deleteBtn.addEventListener("click", deleteCard);
elements.exportBtn.addEventListener("click", exportStack);
elements.importBtn.addEventListener("click", () => elements.importInput.click());
elements.resetBtn.addEventListener("click", resetStack);

elements.importInput.addEventListener("change", (event) => {
  const [file] = event.target.files;
  if (file) {
    importStack(file);
    event.target.value = "";
  }
});

document.addEventListener("keydown", (event) => {
  const activeTag = document.activeElement?.tagName;
  if (activeTag === "INPUT" || activeTag === "TEXTAREA") {
    return;
  }

  if (event.key === "ArrowLeft") {
    goToPrevious();
  }

  if (event.key === "ArrowRight") {
    goToNext();
  }
});

render();
