const STORAGE_KEY = "hypercard.stack.v1";

const state = {
  mode: "browse",
  stack: loadStack(),
};

const elements = {
  stackName: document.getElementById("stack-name"),
  renameStack: document.getElementById("rename-stack"),
  firstCard: document.getElementById("first-card"),
  prevCard: document.getElementById("prev-card"),
  nextCard: document.getElementById("next-card"),
  lastCard: document.getElementById("last-card"),
  newCard: document.getElementById("new-card"),
  deleteCard: document.getElementById("delete-card"),
  modeToggle: document.getElementById("mode-toggle"),
  addField: document.getElementById("add-field"),
  addButton: document.getElementById("add-button"),
  cardIndicator: document.getElementById("card-indicator"),
  card: document.getElementById("card"),
};

elements.renameStack.addEventListener("click", () => {
  const name = prompt("Stack name:", state.stack.name);
  if (name === null) {
    return;
  }
  state.stack.name = name.trim() || "Untitled Stack";
  saveStack();
  render();
});

elements.firstCard.addEventListener("click", () => goToCard(0));
elements.prevCard.addEventListener("click", () =>
  goToCard(state.stack.currentCardIndex - 1)
);
elements.nextCard.addEventListener("click", () =>
  goToCard(state.stack.currentCardIndex + 1)
);
elements.lastCard.addEventListener("click", () =>
  goToCard(state.stack.cards.length - 1)
);

elements.newCard.addEventListener("click", () => {
  const newCard = createCard();
  state.stack.cards.splice(state.stack.currentCardIndex + 1, 0, newCard);
  state.stack.currentCardIndex += 1;
  saveStack();
  render();
});

elements.deleteCard.addEventListener("click", () => {
  if (state.stack.cards.length <= 1) {
    return;
  }
  state.stack.cards.splice(state.stack.currentCardIndex, 1);
  if (state.stack.currentCardIndex >= state.stack.cards.length) {
    state.stack.currentCardIndex = state.stack.cards.length - 1;
  }
  saveStack();
  render();
});

elements.modeToggle.addEventListener("click", () => {
  state.mode = state.mode === "edit" ? "browse" : "edit";
  render();
});

elements.addField.addEventListener("click", () => {
  if (state.mode !== "edit") {
    return;
  }
  const card = currentCard();
  card.fields.push({
    id: nextId(),
    text: "",
  });
  saveStack();
  render();
});

elements.addButton.addEventListener("click", () => {
  if (state.mode !== "edit") {
    return;
  }
  const label = prompt("Button label:", "New Button");
  if (label === null) {
    return;
  }
  const action = prompt(
    "Action (next, prev, first, last, goto):",
    "next"
  );
  if (action === null) {
    return;
  }
  const button = {
    id: nextId(),
    label: label.trim() || "Button",
    action: normalizeAction(action),
  };
  const card = currentCard();
  card.buttons.push(button);
  saveStack();
  render();
});

render();

function render() {
  const { stack, mode } = state;
  const card = currentCard();

  elements.stackName.textContent = stack.name;
  elements.cardIndicator.textContent = `Card ${
    stack.currentCardIndex + 1
  } of ${stack.cards.length}`;
  elements.modeToggle.textContent =
    mode === "edit" ? "Switch to Browse" : "Switch to Edit";
  elements.addField.disabled = mode !== "edit";
  elements.addButton.disabled = mode !== "edit";
  elements.deleteCard.disabled = stack.cards.length <= 1;

  elements.card.innerHTML = "";
  const fields = document.createElement("div");
  fields.className = "fields";

  if (card.fields.length === 0) {
    const empty = document.createElement("div");
    empty.className = "empty-state";
    empty.textContent =
      mode === "edit"
        ? "No fields yet. Add one with 'Add Field'."
        : "No fields on this card.";
    fields.appendChild(empty);
  }

  card.fields.forEach((field) => {
    const row = document.createElement("div");
    row.className = "field-row";

    const textarea = document.createElement("textarea");
    textarea.value = field.text;
    textarea.readOnly = mode !== "edit";
    textarea.addEventListener("input", (event) => {
      field.text = event.target.value;
      saveStack();
    });
    row.appendChild(textarea);

    if (mode === "edit") {
      const deleteButton = document.createElement("button");
      deleteButton.type = "button";
      deleteButton.className = "delete-field";
      deleteButton.textContent = "Delete";
      deleteButton.addEventListener("click", () => {
        card.fields = card.fields.filter((item) => item.id !== field.id);
        saveStack();
        render();
      });
      row.appendChild(deleteButton);
    }

    fields.appendChild(row);
  });

  elements.card.appendChild(fields);

  const buttons = document.createElement("div");
  buttons.className = "button-row";

  if (card.buttons.length === 0) {
    const hint = document.createElement("div");
    hint.className = "hint";
    hint.textContent =
      mode === "edit"
        ? "No buttons yet. Add one with 'Add Button'."
        : "No buttons on this card.";
    buttons.appendChild(hint);
  }

  card.buttons.forEach((button) => {
    const buttonEl = document.createElement("button");
    buttonEl.type = "button";
    buttonEl.className = "card-button";
    buttonEl.textContent = button.label || "Button";

    if (mode === "edit") {
      buttonEl.addEventListener("click", () => configureButton(button));
    } else {
      buttonEl.addEventListener("click", () => runAction(button.action));
    }

    buttons.appendChild(buttonEl);
  });

  elements.card.appendChild(buttons);
}

function configureButton(button) {
  const label = prompt("Button label:", button.label || "Button");
  if (label === null) {
    return;
  }
  const action = prompt(
    "Action (next, prev, first, last, goto):",
    button.action?.type || "next"
  );
  if (action === null) {
    return;
  }
  button.label = label.trim() || "Button";
  button.action = normalizeAction(action, button.action);
  saveStack();
  render();
}

function normalizeAction(input, existingAction = {}) {
  const cleaned = String(input).trim().toLowerCase();
  if (cleaned === "goto") {
    const targetInput = prompt(
      "Card number to go to:",
      existingAction.target || "1"
    );
    const target = Number.parseInt(targetInput, 10);
    if (Number.isNaN(target) || target < 1) {
      return { type: "first" };
    }
    return { type: "goto", target };
  }

  const allowed = new Set(["next", "prev", "first", "last"]);
  return allowed.has(cleaned) ? { type: cleaned } : { type: "next" };
}

function runAction(action) {
  if (!action || !action.type) {
    return;
  }
  const { type, target } = action;
  const index = state.stack.currentCardIndex;
  switch (type) {
    case "next":
      goToCard(index + 1);
      break;
    case "prev":
      goToCard(index - 1);
      break;
    case "first":
      goToCard(0);
      break;
    case "last":
      goToCard(state.stack.cards.length - 1);
      break;
    case "goto":
      if (typeof target === "number") {
        goToCard(target - 1);
      }
      break;
    default:
      break;
  }
}

function goToCard(nextIndex) {
  const clamped = clamp(nextIndex, 0, state.stack.cards.length - 1);
  state.stack.currentCardIndex = clamped;
  saveStack();
  render();
}

function loadStack() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return createDefaultStack();
    }
    const parsed = JSON.parse(raw);
    if (!parsed || !Array.isArray(parsed.cards)) {
      return createDefaultStack();
    }
    return {
      ...createDefaultStack(),
      ...parsed,
    };
  } catch (error) {
    return createDefaultStack();
  }
}

function saveStack() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state.stack));
}

function createDefaultStack() {
  return {
    name: "New Stack",
    nextId: 2,
    cards: [
      {
        id: 1,
        fields: [],
        buttons: [],
      },
    ],
    currentCardIndex: 0,
  };
}

function createCard() {
  return {
    id: nextId(),
    fields: [],
    buttons: [],
  };
}

function currentCard() {
  const card = state.stack.cards[state.stack.currentCardIndex];
  if (card) {
    return card;
  }
  const fallback = createCard();
  state.stack.cards.push(fallback);
  state.stack.currentCardIndex = state.stack.cards.length - 1;
  return fallback;
}

function nextId() {
  const id = state.stack.nextId;
  state.stack.nextId += 1;
  return id;
}

function clamp(value, min, max) {
  return Math.min(Math.max(value, min), max);
}
