const STORAGE_KEY = "hypercardLiteStack";

const makeId = () => {
  if (window.crypto && typeof window.crypto.randomUUID === "function") {
    return window.crypto.randomUUID();
  }
  return `card-${Date.now()}-${Math.random().toString(16).slice(2)}`;
};

const defaultStack = () => ({
  name: "Demo Stack",
  cards: [
    {
      id: makeId(),
      title: "Welcome",
      body:
        "This is a lightweight HyperCard-style stack.\n\n" +
        "Use the toolbar to add cards and buttons.",
      buttons: [
        {
          id: makeId(),
          label: "Go to card 2",
          targetIndex: 1,
        },
      ],
    },
    {
      id: makeId(),
      title: "Second Card",
      body: "You can link buttons to other cards.",
      buttons: [],
    },
  ],
});

let stack = defaultStack();
let currentIndex = 0;
let saveTimer = null;

const stackName = document.getElementById("stack-name");
const titleInput = document.getElementById("card-title");
const bodyInput = document.getElementById("card-body");
const cardButtons = document.getElementById("card-buttons");
const cardList = document.getElementById("card-list");
const buttonList = document.getElementById("button-list");
const saveStatus = document.getElementById("save-status");

const prevButton = document.getElementById("prev-card");
const nextButton = document.getElementById("next-card");
const newButton = document.getElementById("new-card");
const duplicateButton = document.getElementById("duplicate-card");
const deleteButton = document.getElementById("delete-card");
const addButton = document.getElementById("add-button");
const resetButton = document.getElementById("reset-stack");

const setSaveStatus = (message, isError = false) => {
  saveStatus.textContent = message;
  saveStatus.style.color = isError ? "#8a1c1c" : "#1a6f2b";
};

const scheduleSave = () => {
  setSaveStatus("Saving...");
  if (saveTimer) {
    clearTimeout(saveTimer);
  }
  saveTimer = setTimeout(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(stack));
      setSaveStatus("All changes saved.");
    } catch (error) {
      setSaveStatus("Unable to save to localStorage.", true);
    }
  }, 250);
};

const loadStack = () => {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored) {
      stack = JSON.parse(stored);
    }
  } catch (error) {
    stack = defaultStack();
  }
};

const getCurrentCard = () => stack.cards[currentIndex];

const clampIndex = (index) =>
  Math.max(0, Math.min(stack.cards.length - 1, index));

const updateInputs = () => {
  const card = getCurrentCard();
  titleInput.value = card.title;
  bodyInput.value = card.body;
  stackName.textContent = stack.name;
};

const renderCardButtons = () => {
  cardButtons.innerHTML = "";
  const card = getCurrentCard();

  card.buttons.forEach((button) => {
    const element = document.createElement("button");
    element.textContent = button.label;
    element.addEventListener("click", () => {
      if (typeof button.targetIndex === "number") {
        const target = clampIndex(button.targetIndex);
        currentIndex = target;
        render();
      }
    });
    cardButtons.appendChild(element);
  });
};

const renderCardList = () => {
  cardList.innerHTML = "";
  stack.cards.forEach((card, index) => {
    const item = document.createElement("li");
    if (index === currentIndex) {
      item.classList.add("active");
    }
    const label = document.createElement("span");
    label.textContent = `${index + 1}.`;
    item.appendChild(label);
    item.append(card.title || "Untitled");
    item.addEventListener("click", () => {
      currentIndex = index;
      render();
    });
    cardList.appendChild(item);
  });
};

const renderButtonList = () => {
  const card = getCurrentCard();
  buttonList.classList.toggle("empty", card.buttons.length === 0);

  if (card.buttons.length === 0) {
    buttonList.textContent = "No buttons on this card yet.";
    return;
  }

  buttonList.innerHTML = "";
  card.buttons.forEach((button) => {
    const item = document.createElement("div");
    item.className = "button-item";
    const meta = document.createElement("div");
    const targetLabel =
      typeof button.targetIndex === "number"
        ? `Card ${button.targetIndex + 1}`
        : "No target";
    meta.textContent = `${button.label} → ${targetLabel}`;

    const remove = document.createElement("button");
    remove.textContent = "Remove";
    remove.addEventListener("click", () => {
      const cardRef = getCurrentCard();
      cardRef.buttons = cardRef.buttons.filter(
        (entry) => entry.id !== button.id
      );
      scheduleSave();
      render();
    });

    item.appendChild(meta);
    item.appendChild(remove);
    buttonList.appendChild(item);
  });
};

const renderToolbarState = () => {
  prevButton.disabled = currentIndex === 0;
  nextButton.disabled = currentIndex === stack.cards.length - 1;
  deleteButton.disabled = stack.cards.length <= 1;
};

const render = () => {
  updateInputs();
  renderCardButtons();
  renderCardList();
  renderButtonList();
  renderToolbarState();
};

titleInput.addEventListener("input", (event) => {
  getCurrentCard().title = event.target.value;
  scheduleSave();
  renderCardList();
});

bodyInput.addEventListener("input", (event) => {
  getCurrentCard().body = event.target.value;
  scheduleSave();
});

prevButton.addEventListener("click", () => {
  currentIndex = clampIndex(currentIndex - 1);
  render();
});

nextButton.addEventListener("click", () => {
  currentIndex = clampIndex(currentIndex + 1);
  render();
});

newButton.addEventListener("click", () => {
  stack.cards.push({
    id: makeId(),
    title: "New Card",
    body: "",
    buttons: [],
  });
  currentIndex = stack.cards.length - 1;
  scheduleSave();
  render();
});

duplicateButton.addEventListener("click", () => {
  const card = getCurrentCard();
  stack.cards.splice(currentIndex + 1, 0, {
    id: makeId(),
    title: `${card.title} (copy)`,
    body: card.body,
    buttons: card.buttons.map((button) => ({
      ...button,
      id: makeId(),
    })),
  });
  currentIndex += 1;
  scheduleSave();
  render();
});

deleteButton.addEventListener("click", () => {
  if (stack.cards.length <= 1) {
    return;
  }
  stack.cards.splice(currentIndex, 1);
  currentIndex = clampIndex(currentIndex);
  scheduleSave();
  render();
});

addButton.addEventListener("click", () => {
  const label = window.prompt("Button label?");
  if (!label) {
    return;
  }
  const target = window.prompt(
    `Go to card number (1 - ${stack.cards.length})?`
  );
  const targetIndex = Number.parseInt(target, 10) - 1;
  if (Number.isNaN(targetIndex)) {
    return;
  }
  if (targetIndex < 0 || targetIndex >= stack.cards.length) {
    window.alert("That card does not exist yet.");
    return;
  }

  const card = getCurrentCard();
  card.buttons.push({
    id: makeId(),
    label,
    targetIndex,
  });
  scheduleSave();
  render();
});

resetButton.addEventListener("click", () => {
  const confirmed = window.confirm(
    "Reset the stack and clear localStorage?"
  );
  if (!confirmed) {
    return;
  }
  stack = defaultStack();
  currentIndex = 0;
  scheduleSave();
  render();
});

loadStack();
render();
