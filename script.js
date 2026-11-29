// ==========================================
// STACKWRITE - UNDO REDO TEXT EDITOR
// DSA MINI PROJECT
// ==========================================

const editor = document.getElementById("editor");
const documentTitle = document.getElementById("documentTitle");

const undoStackElement = document.getElementById("undoStack");
const redoStackElement = document.getElementById("redoStack");

const undoBtn = document.getElementById("undoBtn");
const redoBtn = document.getElementById("redoBtn");
const clearBtn = document.getElementById("clearBtn");
const newBtn = document.getElementById("newBtn");
const downloadBtn = document.getElementById("downloadBtn");
const themeBtn = document.getElementById("themeBtn");
const stepBtn = document.getElementById("stepBtn");

const undoCountElement = document.getElementById("undoCount");
const redoCountElement = document.getElementById("redoCount");

const undoOperationsElement = document.getElementById("undoOperations");
const redoOperationsElement = document.getElementById("redoOperations");
const totalOperationsElement = document.getElementById("totalOperations");

const wordCountElement = document.getElementById("wordCount");
const charCountElement = document.getElementById("charCount");
const lineCountElement = document.getElementById("lineCount");

const historyList = document.getElementById("historyList");
const saveStatus = document.getElementById("saveStatus");
const toast = document.getElementById("toast");

const MAX_STACK_SIZE = 50;

// ==========================================
// STACKS
// ==========================================

let undoStack = [];
let redoStack = [];

let lastState = "";
let undoOperations = 0;
let redoOperations = 0;
let totalOperations = 0;

let history = [];
let toastTimer;

// ==========================================
// STORAGE
// ==========================================

const STORAGE_KEY = "stackwrite_data";

function saveData() {
    const data = {
        text: editor.value,
        title: documentTitle.value,
        undoStack,
        redoStack,
        lastState,
        undoOperations,
        redoOperations,
        totalOperations,
        history,
        darkMode: document.body.classList.contains("dark")
    };

    try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
        saveStatus.textContent = "● Saved";
    } catch (error) {
        saveStatus.textContent = "● Save unavailable";
        console.error(error);
    }
}

function loadData() {
    try {
        const saved = localStorage.getItem(STORAGE_KEY);

        if (!saved) {
            lastState = editor.value;
            return;
        }

        const data = JSON.parse(saved);

        editor.value = data.text || "";
        documentTitle.value = data.title || "Untitled Document";

        undoStack = Array.isArray(data.undoStack) ? data.undoStack : [];
        redoStack = Array.isArray(data.redoStack) ? data.redoStack : [];

        lastState = typeof data.lastState === "string"
            ? data.lastState
            : editor.value;

        undoOperations = Number(data.undoOperations) || 0;
        redoOperations = Number(data.redoOperations) || 0;
        totalOperations = Number(data.totalOperations) || 0;

        history = Array.isArray(data.history) ? data.history : [];

        if (data.darkMode) {
            document.body.classList.add("dark");
            themeBtn.textContent = "☀";
        }
    } catch (error) {
        console.error("Could not restore saved data:", error);
        lastState = editor.value;
    }
}

// ==========================================
// TOAST
// ==========================================

function showToast(message) {
    toast.textContent = message;
    toast.classList.add("show");

    clearTimeout(toastTimer);

    toastTimer = setTimeout(() => {
        toast.classList.remove("show");
    }, 2200);
}

// ==========================================
// HISTORY
// ==========================================

function addHistory(action, details = "") {
    history.unshift({
        action,
        details,
        time: new Date().toLocaleTimeString([], {
            hour: "2-digit",
            minute: "2-digit",
            second: "2-digit"
        })
    });

    // Keep only recent 100 entries
    history = history.slice(0, 100);

    renderHistory();
    saveData();
}

function renderHistory() {
    if (history.length === 0) {
        historyList.innerHTML =
            '<div class="history-empty">No operations yet.</div>';
        return;
    }

    historyList.innerHTML = history.map(item => {
        let type = "edit";
        let symbol = "✎";

        if (item.action === "Undo") {
            type = "undo";
            symbol = "↶";
        }

        if (item.action === "Redo") {
            type = "redo";
            symbol = "↷";
        }

        if (item.action === "Clear") {
            type = "clear";
            symbol = "⌫";
        }

        if (item.action === "New Document") {
            type = "new";
            symbol = "＋";
        }

        return `
            <div class="history-row">
                <div class="history-symbol ${type}">
                    ${symbol}
                </div>

                <div class="history-text">
                    <strong>${escapeHTML(item.action)}</strong>
                    <small>${escapeHTML(item.details)}</small>
                </div>

                <div class="history-time">
                    ${escapeHTML(item.time)}
                </div>
            </div>
        `;
    }).join("");
}

// ==========================================
// SAFE HTML
// ==========================================

function escapeHTML(text) {
    return String(text)
        .replaceAll("&", "&amp;")
        .replaceAll("<", "&lt;")
        .replaceAll(">", "&gt;")
        .replaceAll('"', "&quot;")
        .replaceAll("'", "&#039;");
}

// ==========================================
// STACK PUSH
// ==========================================

function pushUndo(state) {
    undoStack.push(state);

    if (undoStack.length > MAX_STACK_SIZE) {
        undoStack.shift();
    }
}

function pushRedo(state) {
    redoStack.push(state);

    if (redoStack.length > MAX_STACK_SIZE) {
        redoStack.shift();
    }
}

// ==========================================
// EDITOR INPUT
// ==========================================

editor.addEventListener("input", () => {

    const currentState = editor.value;

    if (currentState !== lastState) {

        pushUndo(lastState);

        // A new edit invalidates the redo branch
        redoStack = [];

        lastState = currentState;

        totalOperations++;

        addHistory(
            "Edit",
            `${currentState.length} characters in current document`
        );

        updateEverything();
    }
});

// ==========================================
// UNDO
// ==========================================

function undo() {

    if (undoStack.length === 0) {
        showToast("Nothing to undo");
        return;
    }

    pushRedo(editor.value);

    editor.value = undoStack.pop();

    lastState = editor.value;

    undoOperations++;
    totalOperations++;

    addHistory("Undo", "Previous text state restored");

    updateEverything();

    editor.focus();
}

// ==========================================
// REDO
// ==========================================

function redo() {

    if (redoStack.length === 0) {
        showToast("Nothing to redo");
        return;
    }

    pushUndo(editor.value);

    editor.value = redoStack.pop();

    lastState = editor.value;

    redoOperations++;
    totalOperations++;

    addHistory("Redo", "Undone text state restored");

    updateEverything();

    editor.focus();
}

// ==========================================
// BUTTONS
// ==========================================

undoBtn.addEventListener("click", undo);
redoBtn.addEventListener("click", redo);

// ==========================================
// CLEAR DOCUMENT
// ==========================================

clearBtn.addEventListener("click", () => {

    if (editor.value.length === 0) {
        showToast("Document is already empty");
        return;
    }

    const confirmed = confirm(
        "Are you sure you want to clear the document?\nYou can undo this action."
    );

    if (!confirmed) return;

    pushUndo(editor.value);

    redoStack = [];

    editor.value = "";

    lastState = "";

    totalOperations++;

    addHistory("Clear", "Document cleared");

    updateEverything();

    showToast("Document cleared. You can undo.");
});

// ==========================================
// NEW DOCUMENT
// ==========================================

newBtn.addEventListener("click", () => {

    const confirmed = confirm(
        "Create a new document?\nYour current text will be cleared, but you can undo."
    );

    if (!confirmed) return;

    pushUndo(editor.value);

    redoStack = [];

    editor.value = "";
    documentTitle.value = "Untitled Document";

    lastState = "";

    totalOperations++;

    addHistory("New Document", "Created a new blank document");

    updateEverything();

    showToast("New document created");
});

// ==========================================
// DOWNLOAD
// ==========================================

downloadBtn.addEventListener("click", () => {

    const title = documentTitle.value.trim() || "Untitled Document";

    const safeTitle = title
        .replace(/[<>:"/\\|?*]/g, "_")
        .replace(/\s+/g, "_");

    const blob = new Blob(
        [editor.value],
        { type: "text/plain;charset=utf-8" }
    );

    const url = URL.createObjectURL(blob);

    const link = document.createElement("a");

    link.href = url;
    link.download = safeTitle + ".txt";

    document.body.appendChild(link);
    link.click();
    link.remove();

    URL.revokeObjectURL(url);

    showToast("Text file downloaded");
});

// ==========================================
// DOCUMENT TITLE
// ==========================================

documentTitle.addEventListener("input", () => {
    saveData();
});

// ==========================================
// DARK / LIGHT MODE
// ==========================================

themeBtn.addEventListener("click", () => {

    document.body.classList.toggle("dark");

    const isDark = document.body.classList.contains("dark");

    themeBtn.textContent = isDark ? "☀" : "☾";

    saveData();

    showToast(isDark ? "Dark mode enabled" : "Light mode enabled");
});

// ==========================================
// KEYBOARD SHORTCUTS
// ==========================================

document.addEventListener("keydown", (event) => {

    const ctrl = event.ctrlKey || event.metaKey;

    if (!ctrl) return;

    const key = event.key.toLowerCase();

    // Undo
    if (key === "z" && !event.shiftKey) {
        event.preventDefault();
        undo();
        return;
    }

    // Redo
    if (
        (key === "y") ||
        (key === "z" && event.shiftKey)
    ) {
        event.preventDefault();
        redo();
        return;
    }

    // Save
    if (key === "s") {
        event.preventDefault();
        saveData();
        showToast("Document saved");
    }
});

// ==========================================
// STACK VISUALIZATION
// ==========================================

function renderStack(stack, container, label) {

    if (stack.length === 0) {
        container.innerHTML =
            '<div class="stack-empty">Stack is empty</div>';
        return;
    }

    // Show TOP first
    const reversed = [...stack].reverse();

    container.innerHTML = reversed.map((state, index) => {

        const isTop = index === 0;

        const preview = state.length === 0
            ? "(Empty document)"
            : state.length > 100
                ? state.substring(0, 100) + "..."
                : state;

        return `
            <div class="stack-item ${isTop ? "top-item" : ""}">
                ${escapeHTML(preview)}
            </div>
        `;
    }).join("");
}

// ==========================================
// COUNTERS
// ==========================================

function updateCounters() {

    const text = editor.value;

    const words = text.trim()
        ? text.trim().split(/\s+/).length
        : 0;

    const characters = text.length;

    const lines = text.length === 0
        ? 1
        : text.split("\n").length;

    wordCountElement.textContent = `${words} words`;

    charCountElement.textContent =
        `${characters} characters`;

    lineCountElement.textContent =
        `${lines} ${lines === 1 ? "line" : "lines"}`;
}

// ==========================================
// STATISTICS
// ==========================================

function updateStatistics() {

    undoCountElement.textContent = undoStack.length;
    redoCountElement.textContent = redoStack.length;

    undoOperationsElement.textContent = undoOperations;
    redoOperationsElement.textContent = redoOperations;
    totalOperationsElement.textContent = totalOperations;

    undoBtn.disabled = undoStack.length === 0;
    redoBtn.disabled = redoStack.length === 0;
}

// ==========================================
// UPDATE EVERYTHING
// ==========================================

function updateEverything() {

    updateCounters();
    updateStatistics();

    renderStack(undoStack, undoStackElement, "Undo");
    renderStack(redoStack, redoStackElement, "Redo");

    saveData();
}

// ==========================================
// STEP-BY-STEP SIMULATION
// ==========================================

const simulationSteps = [
    "Stack",
    "StackWrite",
    "StackWrite - DSA Project"
];

let simulationIndex = 0;

stepBtn.addEventListener("click", () => {

    const nextText = simulationSteps[simulationIndex];

    simulationIndex = (simulationIndex + 1) % simulationSteps.length;

    // Use the same state logic as normal typing
    if (nextText !== editor.value) {

        pushUndo(editor.value);

        redoStack = [];

        editor.value = nextText;

        lastState = nextText;

        totalOperations++;

        addHistory(
            "Edit",
            "Simulation step: example text added"
        );

        updateEverything();
    }

    editor.focus();

    showToast("Simulation step: " + nextText);
});

// ==========================================
// CLEAR HISTORY
// ==========================================

document.getElementById("clearHistoryBtn")
    .addEventListener("click", () => {

        history = [];

        renderHistory();

        saveData();

        showToast("History cleared");
    });

// ==========================================
// NAVIGATION
// ==========================================

document.getElementById("editorNav")
    .addEventListener("click", () => {
        editor.scrollIntoView({
            behavior: "smooth",
            block: "center"
        });
    });

document.getElementById("historyNav")
    .addEventListener("click", () => {
        document.getElementById("historySection")
            .scrollIntoView({
                behavior: "smooth"
            });
    });

document.getElementById("visualizerNav")
    .addEventListener("click", () => {
        document.querySelector(".stack-section")
            .scrollIntoView({
                behavior: "smooth"
            });
    });

// ==========================================
// INITIALIZE
// ==========================================

loadData();

updateEverything();

renderHistory();