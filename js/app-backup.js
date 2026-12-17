
// ======================================
// MOCO - MAIN APPLICATION
// ======================================

// A small helper for saving and retrieving browser data
function saveData(key, value) {
    localStorage.setItem(key, JSON.stringify(value));
}

function getData(key, fallback) {
    const saved = localStorage.getItem(key);
    return saved ? JSON.parse(saved) : fallback;
}


// ======================================
// 1. WELCOME SCREEN
// ======================================

const welcomeScreen = document.getElementById("welcome-screen");
const appScreen = document.getElementById("app-screen");

document.getElementById("enter-button").addEventListener("click", () => {
    welcomeScreen.classList.add("hidden");
    appScreen.classList.remove("hidden");
    showPage("home");
});


// ======================================
// 2. PAGE NAVIGATION
// ======================================

const pageNames = {
    home: "Home",
    mindspace: "Mindspace",
    flowboard: "Flowboard",
    planner: "Planner",
    focus: "Focus",
    creative: "Creative Space",
    unplug: "Unplug"
};

function showPage(pageName) {
    document.querySelectorAll(".page").forEach(page => {
        page.classList.remove("active-page");
    });

    const selectedPage = document.getElementById("page-" + pageName);

    if (!selectedPage) return;

    selectedPage.classList.add("active-page");

    document.querySelectorAll(".nav-item").forEach(button => {
        button.classList.toggle(
            "active",
            button.dataset.page === pageName
        );
    });

    document.getElementById("current-section").textContent =
        pageNames[pageName];

    window.scrollTo({ top: 0, behavior: "smooth" });
}

document.addEventListener("click", event => {
    const pageButton = event.target.closest("[data-page]");

    if (pageButton) {
        showPage(pageButton.dataset.page);
    }
});


// ======================================
// 3. DATE
// ======================================

const dateElement = document.getElementById("today-date");

dateElement.textContent = new Date().toLocaleDateString(
    undefined,
    {
        weekday: "long",
        day: "numeric",
        month: "long"
    }
);


// ======================================
// 4. MOOD CHECK-IN
// ======================================

function chooseMood(mood, source) {
    saveData("moco-mood", mood);

    document.querySelectorAll(".mood-button").forEach(button => {
        button.classList.toggle(
            "selected",
            button.dataset.mood === mood
        );
    });

    document.getElementById("home-mood-result").textContent =
        "Today's check-in: " + mood + ". Thank you for checking in. ♡";

    document.getElementById("mindspace-mood-result").textContent =
        "You selected " + mood + ". Give yourself a little kindness today. ♡";
}

document.querySelectorAll(".mood-button").forEach(button => {
    button.addEventListener("click", () => {
        chooseMood(button.dataset.mood);
    });
});

const savedMood = getData("moco-mood", null);

if (savedMood) {
    chooseMood(savedMood);
}


// ======================================
// 5. MINDSACE REFLECTION AND SMALL WINS
// ======================================

document.getElementById("save-reflection").addEventListener("click", () => {
    const reflection = document.getElementById("reflection-input").value.trim();

    if (!reflection) {
        document.getElementById("reflection-status").textContent =
            "Write something first. Even a small thought counts.";
        return;
    }

    saveData("moco-reflection", reflection);

    document.getElementById("reflection-status").textContent =
        "Your reflection has been saved on this device. ♡";
});

document.getElementById("save-win").addEventListener("click", () => {
    const win = document.getElementById("win-input").value.trim();

    if (!win) {
        document.getElementById("win-status").textContent =
            "Add one little thing you're proud of.";
        return;
    }

    saveData("moco-win", win);

    document.getElementById("win-status").textContent =
        "Your little win has been saved. Well done for noticing it. ♡";
});

document.getElementById("reflection-input").value =
    getData("moco-reflection", "");

document.getElementById("win-input").value =
    getData("moco-win", "");


// ======================================
// 6. FLOWBOARD
// ======================================

let notes = getData("moco-notes", []);

function renderNotes() {
    const board = document.getElementById("notes-board");
    board.replaceChildren();

    notes.forEach((note, index) => {
        const card = document.createElement("div");
        card.className = "sticky-note";

        const text = document.createElement("p");
        text.textContent = note;

        const removeButton = document.createElement("button");
        removeButton.className = "delete-note";
        removeButton.textContent = "Remove ×";

        removeButton.addEventListener("click", () => {
            notes.splice(index, 1);
            saveData("moco-notes", notes);
            renderNotes();
        });

        card.append(text, removeButton);
        board.appendChild(card);
    });
}

document.getElementById("add-note").addEventListener("click", () => {
    const input = document.getElementById("note-input");
    const note = input.value.trim();

    if (!note) return;

    notes.unshift(note);
    saveData("moco-notes", notes);

    input.value = "";
    renderNotes();
});

renderNotes();


// ======================================
// 7. PLANNER
// ======================================

let tasks = getData("moco-tasks", []);

function renderTasks() {
    const list = document.getElementById("task-list");
    list.replaceChildren();

    tasks.forEach((task, index) => {
        const item = document.createElement("li");
        item.className = "task-item";

        if (task.done) item.classList.add("done");

        const checkbox = document.createElement("input");
        checkbox.type = "checkbox";
        checkbox.checked = task.done;

        checkbox.addEventListener("change", () => {
            tasks[index].done = checkbox.checked;
            saveData("moco-tasks", tasks);
            renderTasks();
        });

        const label = document.createElement("span");
        label.textContent = task.text;

        item.append(checkbox, label);
        list.appendChild(item);
    });

    const completed = tasks.filter(task => task.done).length;

    document.getElementById("task-count").textContent =
        tasks.length === 0
            ? "No tasks yet. Start with one small step."
            : completed + " of " + tasks.length + " tasks completed. Keep going! ♡";
}

document.getElementById("add-task").addEventListener("click", () => {
    const input = document.getElementById("task-input");
    const text = input.value.trim();

    if (!text) return;

    tasks.push({
        text: text,
        done: false
    });

    saveData("moco-tasks", tasks);

    input.value = "";
    renderTasks();
});

document.getElementById("task-input").addEventListener("keydown", event => {
    if (event.key === "Enter") {
        document.getElementById("add-task").click();
    }
});

renderTasks();


// ======================================
// 8. FOCUS TIMER
// ======================================

let remainingSeconds = 25 * 60;
let timerInterval = null;

const timerDisplay = document.getElementById("timer-display");
const timerMessage = document.getElementById("timer-message");

function updateTimerDisplay() {
    const minutes = Math.floor(remainingSeconds / 60);
    const seconds = remainingSeconds % 60;

    timerDisplay.textContent =
        String(minutes).padStart(2, "0") + ":" +
        String(seconds).padStart(2, "0");
}

document.getElementById("start-timer").addEventListener("click", () => {
    if (timerInterval !== null) return;

    if (remainingSeconds === 0) {
        remainingSeconds = 25 * 60;
    }

    timerMessage.textContent = "You're doing great. Stay with one thing.";

    timerInterval = setInterval(() => {
        remainingSeconds--;
        updateTimerDisplay();

        if (remainingSeconds <= 0) {
            clearInterval(timerInterval);
            timerInterval = null;
            timerMessage.textContent = "Session complete! Time for a little break. ♡";
        }
    }, 1000);
});

document.getElementById("pause-timer").addEventListener("click", () => {
    clearInterval(timerInterval);
    timerInterval = null;
    timerMessage.textContent = "Paused. Take your time.";
});

document.getElementById("reset-timer").addEventListener("click", () => {
    clearInterval(timerInterval);
    timerInterval = null;
    remainingSeconds = 25 * 60;
    updateTimerDisplay();
    timerMessage.textContent = "One thing at a time.";
});

updateTimerDisplay();


// ======================================
// 9. CREATIVE SPACE
// ======================================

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

document.getElementById("new-prompt").addEventListener("click", () => {
    promptIndex = (promptIndex + 1) % prompts.length;

    document.getElementById("creative-prompt-text").textContent =
        prompts[promptIndex];
});

document.getElementById("save-journal").addEventListener("click", () => {
    const journal = document.getElementById("journal-input").value.trim();

    if (!journal) {
        document.getElementById("journal-status").textContent =
            "Write a little something first.";
        return;
    }

    saveData("moco-journal", journal);

    document.getElementById("journal-status").textContent =
        "Your creative thoughts have been saved on this device. ♡";
});

document.getElementById("journal-input").value =
    getData("moco-journal", "");

console.log("MOCO is ready. Welcome to your little world! ♡");
