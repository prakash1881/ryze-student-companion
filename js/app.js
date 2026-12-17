// ======================================
// MOCO - MAIN APPLICATION
// Browser storage is local to this device/browser.
// ======================================
"use strict";

// STORAGE HELPERS
function saveData(key, value) {
    try {
        localStorage.setItem(key, JSON.stringify(value));
        return true;
    } catch (error) {
        console.error("MOCO could not save data:", error);
        return false;
    }
}

function getData(key, fallback) {
    try {
        const value = localStorage.getItem(key);
        return value === null ? fallback : JSON.parse(value);
    } catch (error) {
        console.error("MOCO could not read data:", error);
        return fallback;
    }
}

function todayKey() {
    const date = new Date();
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, "0");
    const d = String(date.getDate()).padStart(2, "0");
    return `${y}-${m}-${d}`;
}

function setText(id, value) {
    const element = document.getElementById(id);
    if (element) element.textContent = value;
}

// WELCOME + NAVIGATION
const pageNames = {
    home: "Home", mindspace: "Mindspace", flowboard: "Flowboard",
    planner: "Planner", focus: "Focus", creative: "Creative Space", unplug: "Unplug"
};

function showPage(name) {
    if (!pageNames[name]) return;
    const page = document.getElementById(`page-${name}`);
    if (!page) return;

    document.querySelectorAll(".page").forEach(p => p.classList.remove("active-page"));
    page.classList.add("active-page");

    document.querySelectorAll(".nav-item").forEach(button => {
        button.classList.toggle("active", button.dataset.page === name);
    });

    setText("current-section", pageNames[name]);
    window.scrollTo({ top: 0, behavior: "smooth" });
}

document.getElementById("enter-button")?.addEventListener("click", () => {
    document.getElementById("welcome-screen")?.classList.add("hidden");
    document.getElementById("app-screen")?.classList.remove("hidden");
    showPage("home");
});

document.addEventListener("click", event => {
    const control = event.target.closest("[data-page]");
    if (!control) return;
    event.preventDefault();
    showPage(control.dataset.page);
});

const dateNode = document.getElementById("today-date");
if (dateNode) {
    dateNode.textContent = new Date().toLocaleDateString(undefined, {
        weekday: "long", day: "numeric", month: "long"
    });
}

// MOOD CHECK-IN
function chooseMood(mood) {
    const history = getData("moco-mood-history", []);
    const today = todayKey();
    const index = history.findIndex(entry => entry.date === today);
    const entry = { mood, date: today, updatedAt: new Date().toISOString() };

    if (index >= 0) history[index] = entry;
    else history.unshift(entry);

    const saved = saveData("moco-mood-history", history) &&
                  saveData("moco-mood", mood);

    document.querySelectorAll(".mood-button").forEach(button => {
        button.classList.toggle("selected", button.dataset.mood === mood);
    });

    setText("home-mood-result", `Today's check-in: ${mood}. Thank you for checking in. ♡`);
    setText("mindspace-mood-result", `You selected ${mood}. Give yourself a little kindness today. ♡`);

    if (!saved) {
        setText("home-mood-result", "Could not save this check-in. Check browser storage settings.");
    }
}

document.querySelectorAll(".mood-button").forEach(button => {
    button.addEventListener("click", () => chooseMood(button.dataset.mood));
});

const oldMood = getData("moco-mood", null);
if (oldMood) {
    document.querySelectorAll(".mood-button").forEach(button => {
        button.classList.toggle("selected", button.dataset.mood === oldMood);
    });
    setText("home-mood-result", `Today's check-in: ${oldMood}. Thank you for checking in. ♡`);
    setText("mindspace-mood-result", `You selected ${oldMood}. Give yourself a little kindness today. ♡`);
}

// REUSABLE HISTORY DISPLAY + SAVE
function renderTextHistory(containerId, entries, emptyMessage, limit = 5) {
    const container = document.getElementById(containerId);
    if (!container) return;

    container.replaceChildren();

    if (!entries.length) {
        container.textContent = emptyMessage;
        return;
    }

    entries.slice(0, limit).forEach(entry => {
        const paragraph = document.createElement("p");
        paragraph.textContent = `${entry.date || ""} — ${entry.text}`;
        container.appendChild(paragraph);
    });
}

function saveTextEntry(key, inputId, statusId, historyId, emptyMessage, successMessage) {
    const input = document.getElementById(inputId);
    if (!input) return;

    const text = input.value.trim();

    if (!text) {
        setText(statusId, emptyMessage);
        return;
    }

    const entries = getData(key, []);
    entries.unshift({
        text,
        date: todayKey(),
        createdAt: new Date().toISOString()
    });

    if (!saveData(key, entries)) {
        setText(statusId, "Could not save. Check your browser storage settings.");
        return;
    }

    input.value = "";
    setText(statusId, successMessage);

    if (historyId) {
        renderTextHistory(historyId, entries, "Nothing saved here yet.");
    }
}

// REFLECTIONS + SMALL WINS
document.getElementById("save-reflection")?.addEventListener("click", () => {
    saveTextEntry(
        "moco-reflection-history",
        "reflection-input",
        "reflection-status",
        "reflection-history",
        "Write something first.",
        "Your reflection is saved on this device. ♡"
    );
});

document.getElementById("save-win")?.addEventListener("click", () => {
    saveTextEntry(
        "moco-win-history",
        "win-input",
        "win-status",
        "win-history",
        "Add one little thing you're proud of.",
        "Your little win is saved. ♡"
    );
});

renderTextHistory(
    "reflection-history",
    getData("moco-reflection-history", []),
    "Your reflections will appear here."
);

renderTextHistory(
    "win-history",
    getData("moco-win-history", []),
    "Your small wins will appear here."
);

// DAILY WELLBEING
let wellbeingHistory = getData("moco-wellbeing-history", []);
if (!Array.isArray(wellbeingHistory)) wellbeingHistory = [];

function renderWellbeing() {
    const now = new Date();
    const midnight = new Date(now.getFullYear(), now.getMonth(), now.getDate());

    const recent = wellbeingHistory.filter(entry => {
        const entryDate = new Date(`${entry.date}T00:00:00`);
        const age = Math.floor((midnight - entryDate) / 86400000);
        return Number.isFinite(age) && age >= 0 && age < 7;
    });

    const summary = document.getElementById("weekly-summary");

    if (summary) {
        summary.replaceChildren();

        if (!recent.length) {
            summary.textContent = "Complete your first check-in to begin your weekly summary.";
        } else {
            const avg = key => (
                recent.reduce((sum, item) => sum + Number(item[key] || 0), 0) /
                recent.length
            ).toFixed(1);

            [
                `Check-ins completed: ${recent.length} of 7 days`,
                `Average energy: ${avg("energy")} / 5`,
                `Average stress: ${avg("stress")} / 5`,
                `Average sleep: ${avg("sleep")} hours`
            ].forEach(line => {
                const p = document.createElement("p");
                p.textContent = line;
                summary.appendChild(p);
            });
        }
    }

    const history = document.getElementById("wellbeing-history");
    if (!history) return;

    history.replaceChildren();

    if (!recent.length) {
        history.textContent = "No check-ins yet. Start whenever you're ready.";
    } else {
        recent.slice(0, 7).forEach(entry => {
            const p = document.createElement("p");
            p.textContent =
                `${entry.date} — Energy: ${entry.energy}/5 | ` +
                `Stress: ${entry.stress}/5 | Sleep: ${entry.sleep} hours`;
            history.appendChild(p);
        });
    }

    const gratitude = getData("moco-gratitude-history", []);

    if (gratitude.length) {
        const heading = document.createElement("h3");
        heading.textContent = "Recent gratitude entries";
        history.appendChild(heading);

        gratitude.slice(0, 5).forEach(entry => {
            const p = document.createElement("p");
            p.textContent = `${entry.date}: ${entry.text}`;
            history.appendChild(p);
        });
    }
}

document.getElementById("save-wellbeing")?.addEventListener("click", () => {
    const energy = Number(document.getElementById("energy-level").value);
    const stress = Number(document.getElementById("stress-level").value);
    const sleepField = document.getElementById("sleep-hours");
    const sleep = Number(sleepField.value);

    if (
        sleepField.value.trim() === "" ||
        !Number.isFinite(sleep) ||
        sleep < 0 ||
        sleep > 24
    ) {
        setText("wellbeing-status", "Please enter sleep between 0 and 24 hours.");
        return;
    }

    const today = todayKey();
    const index = wellbeingHistory.findIndex(entry => entry.date === today);

    const entry = {
        date: today,
        energy,
        stress,
        sleep,
        updatedAt: new Date().toISOString()
    };

    if (index >= 0) wellbeingHistory[index] = entry;
    else wellbeingHistory.unshift(entry);

    if (saveData("moco-wellbeing-history", wellbeingHistory)) {
        setText("wellbeing-status", "Your wellbeing check-in is saved on this device. ♡");
        renderWellbeing();
    } else {
        setText("wellbeing-status", "Could not save. Check your browser storage settings.");
    }
});

document.getElementById("save-gratitude")?.addEventListener("click", () => {
    saveTextEntry(
        "moco-gratitude-history",
        "gratitude-input",
        "gratitude-status",
        null,
        "Write one little thing first.",
        "Your gratitude entry is saved. ♡"
    );

    renderWellbeing();
});

const todayWellbeing = wellbeingHistory.find(entry => entry.date === todayKey());

if (todayWellbeing) {
    document.getElementById("energy-level").value = todayWellbeing.energy;
    document.getElementById("stress-level").value = todayWellbeing.stress;
    document.getElementById("sleep-hours").value = todayWellbeing.sleep;
}

renderWellbeing();

// FLOWBOARD + PLANNER
// Existing notes and tasks are migrated without deleting their saved content.

// FLOWBOARD
let notes = getData("moco-notes", []);
if (!Array.isArray(notes)) notes = [];

notes = notes.map(note => {
    if (typeof note === "string") {
        return { text: note, category: "Ideas", pinned: false, createdAt: new Date().toISOString() };
    }
    return {
        ...note,
        text: String(note.text || ""),
        category: note.category || "Ideas",
        pinned: Boolean(note.pinned)
    };
});

function renderNotes() {
    const board = document.getElementById("notes-board");
    if (!board) return;
    board.replaceChildren();

    const query = (document.getElementById("note-search")?.value || "").trim().toLowerCase();
    const visibleNotes = notes
        .map((note, index) => ({ note, index }))
        .filter(({ note }) =>
            !query ||
            note.text.toLowerCase().includes(query) ||
            String(note.category || "").toLowerCase().includes(query)
        )
        .sort((a, b) => Number(b.note.pinned) - Number(a.note.pinned));

    if (!visibleNotes.length) {
        const empty = document.createElement("p");
        empty.className = "muted-text";
        empty.textContent = query ? "No notes match your search." : "Your board is waiting for its first idea. ♡";
        board.appendChild(empty);
        return;
    }
        visibleNotes.forEach(({ note, index }) => {
        const card = document.createElement("article");
        card.className = "sticky-note";

        const top = document.createElement("div");
        top.className = "note-topline";
        const category = document.createElement("span");
        category.className = "note-category";
        category.textContent = note.category || "Ideas";
        const pinLabel = document.createElement("span");
        pinLabel.className = "note-pin-label";
        pinLabel.textContent = note.pinned ? "📌 Pinned" : "";
        top.append(category, pinLabel);

        const content = document.createElement("p");
        content.className = "note-content";
        content.textContent = note.text;

        const actions = document.createElement("div");
        actions.className = "note-actions";

        const edit = document.createElement("button");
        edit.type = "button";
        edit.textContent = "Edit";
        edit.addEventListener("click", () => {
            const updated = window.prompt("Edit your note:", note.text);
            if (updated === null) return;
            if (!updated.trim()) { window.alert("A note cannot be empty."); return; }
            notes[index].text = updated.trim();
            saveData("moco-notes", notes);
            renderNotes();
        });

        const pin = document.createElement("button");
        pin.type = "button";
        pin.textContent = note.pinned ? "Unpin" : "Pin";
        pin.addEventListener("click", () => {
            notes[index].pinned = !notes[index].pinned;
            saveData("moco-notes", notes);
            renderNotes();
        });

        const convert = document.createElement("button");
        convert.type = "button";
        convert.textContent = "Make a task";
        convert.addEventListener("click", () => {
            const categoryForTask = ["Study", "Career", "Personal"].includes(note.category) ? note.category : "Other";
            tasks.push({
                text: note.text, done: false, category: categoryForTask,
                priority: "Medium", deadline: "", createdAt: new Date().toISOString()
            });
            if (saveData("moco-tasks", tasks)) {
                setText("note-status", "Added to your Planner. ♡");
                renderTasks();
                window.refreshMocoMyDay?.();
            }
        });

        const remove = document.createElement("button");
        remove.type = "button";
        remove.textContent = "Delete";
        remove.addEventListener("click", () => {
            if (!window.confirm("Delete this note?")) return;
            notes.splice(index, 1);
            saveData("moco-notes", notes);
            renderNotes();
        });

        actions.append(edit, pin, convert, remove);
        card.append(top, content, actions);
        board.appendChild(card);
    });
}

document.getElementById("add-note")?.addEventListener("click", () => {
    const input = document.getElementById("note-input");
    const text = input?.value.trim() || "";
    if (!text) { setText("note-status", "Write an idea first."); return; }

    notes.unshift({
        text,
        category: document.getElementById("note-category")?.value || "Ideas",
        pinned: false,
        createdAt: new Date().toISOString()
    });

    if (saveData("moco-notes", notes)) {
        input.value = "";
        setText("note-status", "Your note has been added. ♡");
        renderNotes();
    } else {
        setText("note-status", "Could not save your note. Check browser storage.");
    }
});
document.getElementById("note-search")?.addEventListener("input", renderNotes);
saveData("moco-notes", notes);
renderNotes();

// PLANNER
let tasks = getData("moco-tasks", []);
if (!Array.isArray(tasks)) tasks = [];

tasks = tasks.map(task => {
    if (typeof task === "string") {
        return { text: task, done: false, category: "Other", priority: "Medium", deadline: "" };
    }
    return {
        ...task,
        text: String(task.text || ""),
        done: Boolean(task.done),
        category: task.category || "Other",
        priority: task.priority || "Medium",
        deadline: task.deadline || ""
    };
});

let activeTaskFilter = "all";

function renderTasks() {
    const list = document.getElementById("task-list");
    if (!list) return;
    list.replaceChildren();

    const visibleTasks = tasks
        .map((task, index) => ({ task, index }))
        .filter(({ task }) => {
            if (activeTaskFilter === "pending") return !task.done;
            if (activeTaskFilter === "completed") return task.done;
            return true;
        });

    if (!visibleTasks.length) {
        const empty = document.createElement("li");
        empty.className = "muted-text";
        empty.textContent = tasks.length ? "Nothing in this filter yet." : "No tasks yet. Start with one small step.";
        list.appendChild(empty);
    }

    visibleTasks.forEach(({ task, index }) => {
        const item = document.createElement("li");
        item.className = "task-item";
        if (task.done) item.classList.add("done");

        const checkbox = document.createElement("input");
        checkbox.type = "checkbox";
        checkbox.checked = task.done;
        checkbox.setAttribute("aria-label", `Mark ${task.text} as complete`);
        checkbox.addEventListener("change", () => {
            tasks[index].done = checkbox.checked;
            saveData("moco-tasks", tasks);
            renderTasks();
            window.refreshMocoMyDay?.();
        });

        const details = document.createElement("div");
        details.className = "task-details";
        const title = document.createElement("strong");
        title.textContent = task.text;
        const meta = document.createElement("small");
        const metaParts = [task.category || "Other", `${task.priority || "Medium"} priority`];
        if (task.deadline) metaParts.push(`Due ${task.deadline}`);
        meta.textContent = metaParts.join(" · ");
        details.append(title, meta);

        const actions = document.createElement("div");
        actions.className = "task-actions";

        const edit = document.createElement("button");
        edit.type = "button";
        edit.textContent = "Edit";
        edit.addEventListener("click", () => {
            const updated = window.prompt("Edit your task:", task.text);
            if (updated === null) return;
            if (!updated.trim()) { window.alert("A task cannot be empty."); return; }
            tasks[index].text = updated.trim();
            saveData("moco-tasks", tasks);
            renderTasks();
        });

        const remove = document.createElement("button");
        remove.type = "button";
        remove.textContent = "Delete";
        remove.addEventListener("click", () => {
            if (!window.confirm("Delete this task?")) return;
            tasks.splice(index, 1);
            saveData("moco-tasks", tasks);
            renderTasks();
            window.refreshMocoMyDay?.();
        });

        actions.append(edit, remove);
        item.append(checkbox, details, actions);
        list.appendChild(item);
    });

    const completed = tasks.filter(task => task.done).length;
    setText("task-count", tasks.length
        ? `${completed} of ${tasks.length} tasks completed · ${tasks.length - completed} remaining`
        : "No tasks yet. Start with one small step.");

    document.querySelectorAll("[data-task-filter]").forEach(button => {
        button.classList.toggle("active", button.dataset.taskFilter === activeTaskFilter);
    });
}

function addTask() {
    const input = document.getElementById("task-input");
    const text = input?.value.trim() || "";
    if (!text) { setText("task-status", "Write a task first."); return; }

    tasks.unshift({
        text,
        done: false,
        category: document.getElementById("task-category")?.value || "Other",
        priority: document.getElementById("task-priority")?.value || "Medium",
        deadline: document.getElementById("task-deadline")?.value || "",
        createdAt: new Date().toISOString()
    });

    if (saveData("moco-tasks", tasks)) {
        input.value = "";
        const deadline = document.getElementById("task-deadline");
        if (deadline) deadline.value = "";
        const priority = document.getElementById("task-priority");
        if (priority) priority.value = "Medium";
        activeTaskFilter = "all";
        setText("task-status", "Your task has been added. ♡");
        renderTasks();
        window.refreshMocoMyDay?.();
    } else {
        setText("task-status", "Could not save your task. Check browser storage.");
    }
}

document.getElementById("add-task")?.addEventListener("click", addTask);
document.getElementById("task-input")?.addEventListener("keydown", event => {
    if (event.key === "Enter") addTask();
});
document.querySelectorAll("[data-task-filter]").forEach(button => {
    button.addEventListener("click", () => {
        activeTaskFilter = button.dataset.taskFilter;
        renderTasks();
    });
});
saveData("moco-tasks", tasks);
renderTasks();

// FOCUS TIMER
const FOCUS_SECONDS = 25 * 60;
let remainingSeconds = FOCUS_SECONDS;
let timerInterval = null;

function updateTimer() {
    const minutes = Math.floor(remainingSeconds / 60);
    const seconds = remainingSeconds % 60;

    setText(
        "timer-display",
        `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`
    );
}

document.getElementById("start-timer")?.addEventListener("click", () => {
    if (timerInterval !== null) return;

    if (remainingSeconds <= 0) remainingSeconds = FOCUS_SECONDS;

    setText("timer-message", "You're doing great. Stay with one thing.");

    timerInterval = setInterval(() => {
        remainingSeconds--;
        updateTimer();

        if (remainingSeconds <= 0) {
            clearInterval(timerInterval);
            timerInterval = null;
            setText("timer-message", "Session complete! Time for a little break. ♡");
        }
    }, 1000);
});

document.getElementById("pause-timer")?.addEventListener("click", () => {
    if (timerInterval !== null) clearInterval(timerInterval);

    timerInterval = null;
    setText("timer-message", "Paused. Take your time.");
});

document.getElementById("reset-timer")?.addEventListener("click", () => {
    if (timerInterval !== null) clearInterval(timerInterval);

    timerInterval = null;
    remainingSeconds = FOCUS_SECONDS;

    updateTimer();
    setText("timer-message", "One thing at a time.");
});

updateTimer();

// CREATIVE SPACE
const prompts = [
    "Write about a place where you feel completely at peace.",
    "If you could learn any skill without worrying about time, what would it be?",
    "Describe a small moment that made you smile recently.",
    "Imagine your ideal ordinary day. What would it look like?",
    "Write a letter to your future self.",
    "Create a story beginning with: 'One morning, everything felt different...'",
    "Draw or describe something that represents who you are."
];

let promptIndex = 0;

document.getElementById("new-prompt")?.addEventListener("click", () => {
    promptIndex = (promptIndex + 1) % prompts.length;
    setText("creative-prompt-text", prompts[promptIndex]);
});

let journalEntries = getData("moco-journal-history", []);
if (!Array.isArray(journalEntries)) journalEntries = [];

const previousJournal = getData("moco-journal", "");

if (previousJournal && journalEntries.length === 0) {
    journalEntries.push({
        text: previousJournal,
        date: "Previously saved"
    });
}

document.getElementById("save-journal")?.addEventListener("click", () => {
    const input = document.getElementById("journal-input");
    const text = input.value.trim();

    if (!text) {
        setText("journal-status", "Write a little something first.");
        return;
    }

    journalEntries.unshift({
        text,
        date: todayKey(),
        createdAt: new Date().toISOString()
    });

    if (
        saveData("moco-journal-history", journalEntries) &&
        saveData("moco-journal", text)
    ) {
        input.value = "";
        setText("journal-status", "Your creative thoughts have been saved. ♡");

        renderTextHistory(
            "journal-history",
            journalEntries,
            "Your journal entries will appear here."
        );
    } else {
        setText("journal-status", "Could not save. Check your browser storage settings.");
    }
});

renderTextHistory(
    "journal-history",
    journalEntries,
    "Your journal entries will appear here."
);

console.log("MOCO is ready. Welcome to your little world! ♡");

/* =================================
   MOCO - MY DAY DASHBOARD
================================= */

(() => {    const energyKey = "moco-daily-energy";
    const prioritiesKey = "moco-daily-priorities";

    const today = () => {
        const date = new Date();
        return [
            date.getFullYear(),
            String(date.getMonth() + 1).padStart(2, "0"),
            String(date.getDate()).padStart(2, "0")
        ].join("-");
    };

    const energyMessages = {
        low: {
            message: "Take it gently. You don't have to do everything today.",
            suggestion: "Choose one small task, organise your thoughts, and give yourself time to rest."
        },
        medium: {
            message: "A balanced day is a good day.",
            suggestion: "Try one focused study session, make progress on an assignment, and take a proper break."
        },
        high: {
            message: "You've got energy. Use it wisely!",
            suggestion: "Start with your most challenging task, complete a focus session, and make progress on a bigger goal."
        }
    };

    const getTasks = () => {
        try {
            const tasks = JSON.parse(localStorage.getItem("moco-tasks")) || [];
            return Array.isArray(tasks) ? tasks : [];
        } catch {
            return [];
        }
    };

    function renderDate() {
        const element = document.getElementById("myday-date");
        if (element) {
            element.textContent = new Date().toLocaleDateString(
                undefined,
                { weekday: "long", month: "long", day: "numeric" }
            );
        }
    }

    function renderEnergy() {
        let saved = {};

        try {
            saved = JSON.parse(localStorage.getItem(energyKey)) || {};
        } catch {}

        const selected = saved.date === today() ? saved.energy : "";

        document.querySelectorAll("[data-energy]").forEach(button => {
            button.classList.toggle(
                "selected-energy",
                button.dataset.energy === selected
            );
        });

        const message = document.getElementById("energy-message");
        const suggestion = document.getElementById("myday-suggestion");

        if (selected && energyMessages[selected]) {
            message.textContent = energyMessages[selected].message;
            suggestion.textContent = energyMessages[selected].suggestion;
        } else {
            message.textContent = "Choose your energy level.";
            suggestion.textContent = "Choose your energy level to receive a suggestion.";
        }
    }

    function renderPriorities() {
        let saved = {};

        try {
            saved = JSON.parse(localStorage.getItem(prioritiesKey)) || {};
        } catch {}

        const priorities = saved.date === today() ? saved.items || [] : [];

        ["priority-one", "priority-two", "priority-three"].forEach((id, index) => {
            const input = document.getElementById(id);
            if (input) input.value = priorities[index] || "";
        });
    }

    function renderProgress() {
        const tasks = getTasks();
        const total = tasks.length;
        const completed = tasks.filter(task => task.done === true).length;
        const percentage = total ? Math.round((completed / total) * 100) : 0;

        const number = document.getElementById("myday-progress");
        const bar = document.getElementById("myday-progress-bar");
        const count = document.getElementById("myday-task-count");

        if (number) number.textContent = percentage + "%";
        if (bar) bar.style.width = percentage + "%";
        if (count) {
            count.textContent = `${completed} of ${total} tasks completed`;
        }
    }

    document.querySelectorAll("[data-energy]").forEach(button => {
        button.addEventListener("click", () => {
            const energy = button.dataset.energy;

            localStorage.setItem(energyKey, JSON.stringify({
                date: today(),
                energy
            }));

            renderEnergy();
        });
    });

    const saveButton = document.getElementById("save-priorities");

    if (saveButton) {
        saveButton.addEventListener("click", () => {
            const items = [
                document.getElementById("priority-one").value.trim(),
                document.getElementById("priority-two").value.trim(),
                document.getElementById("priority-three").value.trim()
            ];

            localStorage.setItem(prioritiesKey, JSON.stringify({
                date: today(),
                items
            }));

            document.getElementById("priority-message").textContent =
                "Your priorities are saved for today. 🌿";
        });
    }

    function refreshDashboard() {
        renderDate();
        renderEnergy();
        renderPriorities();
        renderProgress();
    }

    refreshDashboard();

    // Keep progress updated when tasks change elsewhere in MOCO.
    window.addEventListener("storage", renderProgress);

    // Refresh when returning to the page.
    document.addEventListener("visibilitychange", () => {
        if (!document.hidden) refreshDashboard();
    });

    // Make the refresh function available to other MOCO features.
    window.refreshMocoMyDay = refreshDashboard;
})();

/* =====================================
   MOCO - NAVIGATION + CIRCLE
===================================== */

// Add Circle to the existing page list.
pageNames.circle = "MOCO Circle";

// Keep track of visited pages.
const mocoOriginalShowPage = showPage;
let mocoPageHistory = ["home"];

showPage = function (name, fromBrowserBack = false) {
    if (!pageNames[name]) return;

    if (!fromBrowserBack) {
        if (mocoPageHistory[mocoPageHistory.length - 1] !== name) {
            mocoPageHistory.push(name);
            window.history.pushState({ mocoPage: name }, "", "#" + name);
        }
    }

    mocoOriginalShowPage(name);

    // Update bottom navigation.
    document.querySelectorAll(".bottom-nav button").forEach(button => {
        button.classList.toggle("active", button.dataset.page === name);
    });

    const backButton = document.getElementById("back-button");
    if (backButton) {
        backButton.style.visibility = name === "home" ? "hidden" : "visible";
    }
};

// Back button.
document.getElementById("back-button")?.addEventListener("click", () => {
    if (mocoPageHistory.length > 1) {
        window.history.back();
    } else {
        showPage("home");
    }
});

// Browser back button.
window.addEventListener("popstate", () => {
    if (mocoPageHistory.length > 1) {
        mocoPageHistory.pop();
    }

    const previousPage =
        mocoPageHistory[mocoPageHistory.length - 1] || "home";

    showPage(previousPage, true);
});

// Also support Alt + Left Arrow.
document.addEventListener("keydown", event => {
    if (event.altKey && event.key === "ArrowLeft") {
        event.preventDefault();

        if (mocoPageHistory.length > 1) {
            window.history.back();
        } else {
            showPage("home");
        }
    }
});

// Initial navigation state.
document.querySelectorAll(".bottom-nav button").forEach(button => {
    button.classList.toggle(
        "active",
        button.dataset.page === "home"
    );
});

// =====================================
// MOCO CIRCLE - LOCAL COMMUNITY
// =====================================

const circleKey = "moco-circle-posts";

let circlePosts = getData(circleKey, []);
if (!Array.isArray(circlePosts)) circlePosts = [];

function saveCirclePosts() {
    saveData(circleKey, circlePosts);
}

function renderCirclePosts() {
    const container = document.getElementById("circle-posts");
    if (!container) return;

    container.replaceChildren();

    if (!circlePosts.length) {
        container.textContent =
            "No conversations yet. Be the first to share something! ♡";
        return;
    }

    circlePosts.forEach(post => {
        const card = document.createElement("article");
        card.className = "circle-post";

        const category = document.createElement("span");
        category.className = "circle-category";
        category.textContent = post.category;

        const content = document.createElement("p");
        content.textContent = post.text;

        const date = document.createElement("small");
        date.textContent = post.date;

        const actions = document.createElement("div");
        actions.className = "circle-actions";

        const like = document.createElement("button");
        like.type = "button";
        like.textContent = `♡ Like (${post.likes || 0})`;

        like.addEventListener("click", () => {
            post.likes = (post.likes || 0) + 1;
            saveCirclePosts();
            renderCirclePosts();
        });

        const commentInput = document.createElement("input");
        commentInput.placeholder = "Write a comment...";
        commentInput.setAttribute("aria-label", "Write a comment");

        const commentButton = document.createElement("button");
        commentButton.type = "button";
        commentButton.textContent = "Comment";

        commentButton.addEventListener("click", () => {
            const text = commentInput.value.trim();
            if (!text) return;

            if (!Array.isArray(post.comments)) post.comments = [];

            post.comments.push({
                text,
                date: new Date().toLocaleDateString()
            });

            saveCirclePosts();
            renderCirclePosts();
        });

        const comments = document.createElement("div");
        comments.className = "circle-comments";

        (post.comments || []).forEach(comment => {
            const paragraph = document.createElement("p");
            paragraph.textContent = "↳ " + comment.text;
            comments.appendChild(paragraph);
        });

        actions.append(like, commentInput, commentButton);
        card.append(category, content, date, actions, comments);
        container.appendChild(card);
    });
}

// Create a post.
document.getElementById("circle-post-form")?.addEventListener("submit", event => {
    event.preventDefault();

    const input = document.getElementById("circle-post-input");
    const category = document.getElementById("circle-category");
    const text = input.value.trim();

    if (!text) {
        setText("circle-status", "Write something before sharing.");
        return;
    }

    circlePosts.unshift({
        id: Date.now(),
        text,
        category: category.value,
        date: new Date().toLocaleDateString(),
        likes: 0,
        comments: []
    });

    if (saveData(circleKey, circlePosts)) {
        input.value = "";
        setText("circle-status", "Your post has been added to Circle. ♡");
        renderCirclePosts();
    } else {
        setText("circle-status", "Could not save your post.");
    }
});

renderCirclePosts();

console.log("MOCO navigation and Circle are ready! ♡");