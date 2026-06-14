// ==========================================================================
// DATABASE STATE & INITIALIZATION
// ==========================================================================
const DB = {
    tasks: [
        { id: 1, title: "Read Chapter 3 of Calculus", course: "Mathematics", due_date: "2026-06-12", priority: 2, status: 0 },
        { id: 2, title: "Complete Physics Lab Report", course: "Physics", due_date: "2026-06-11", priority: 1, status: 1 },
        { id: 3, title: "Write Essay Intro", course: "English", due_date: "2026-06-15", priority: 0, status: 2 }
    ],
    schedule: [
        { day: 0, start_time: "09:00", end_time: "10:30", course: "Calculus Lecture", location: "Hall A" },
        { day: 0, start_time: "11:00", end_time: "12:30", course: "Physics Lab", location: "Lab 4" },
        { day: 2, start_time: "14:00", end_time: "15:30", course: "English Lit", location: "Room 201" },
        { day: 4, start_time: "10:00", end_time: "11:30", course: "Chemistry Sem", location: "Hall C" },
        { day: 0, start_time: "10:00", end_time: "11:00", course: "Maths Tutorial", location: "Room 102" }
    ],
    study_logs: [
        { course: "Mathematics", date: "2026-06-10", duration_mins: 50 },
        { course: "Physics", date: "2026-06-10", duration_mins: 25 },
        { course: "Mathematics", date: "2026-06-09", duration_mins: 45 },
        { course: "English", date: "2026-06-08", duration_mins: 30 }
    ]
};

// ==========================================================================
// CLI TERMINAL EMULATOR LOGIC
// ==========================================================================
const terminalScreen = document.getElementById('terminal-screen');
const terminalInput = document.getElementById('terminal-input');
const resetBtn = document.getElementById('reset-terminal-btn');

let termState = 'MAIN_MENU';
let isTimerRunning = false;
let termInterval = null;

// Temporary states for multi-step C prompt wizards
let wizardTask = {};
let wizardSchedule = {};
let wizardPomodoro = {};

// Helper: Get formatted today's date
function getTodayDate() {
    const today = new Date();
    const yyyy = today.getFullYear();
    const mm = String(today.getMonth() + 1).padStart(2, '0');
    const dd = String(today.getDate()).padStart(2, '0');
    return `${yyyy}-${mm}-${dd}`;
}

// Helper: Parse C style ANSI colors to HTML nodes
function ansiToHtml(str) {
    let html = str
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;");
    
    // Replace custom escapes
    const codes = {
        '\\033\\[1;31m': '<span class="term-red term-bold">',
        '\\033\\[1;32m': '<span class="term-green term-bold">',
        '\\033\\[1;33m': '<span class="term-yellow term-bold">',
        '\\033\\[1;34m': '<span class="term-blue term-bold">',
        '\\033\\[1;35m': '<span class="term-magenta term-bold">',
        '\\033\\[1;36m': '<span class="term-cyan term-bold">',
        '\\033\\[1m': '<span class="term-bold">',
        '\\033\\[0m': '</span>',
        '\r': '',
        '\n': '<br>'
    };

    for (const [key, val] of Object.entries(codes)) {
        html = html.replace(new RegExp(key, 'g'), val);
    }
    return html;
}

// Print lines to terminal screen
function printTerm(text, isCommand = false) {
    const p = document.createElement('div');
    if (isCommand) {
        p.className = 'term-command';
        p.innerHTML = `<span class="term-cyan term-bold">$</span> ${text}`;
    } else {
        p.innerHTML = ansiToHtml(text);
    }
    terminalScreen.appendChild(p);
    terminalScreen.scrollTop = terminalScreen.scrollHeight;
}

// Clear terminal screen
function clearTerm() {
    terminalScreen.innerHTML = '';
}

// Set up clickable options to make terminal mobile friendly
function makeInteractiveClicks() {
    const options = terminalScreen.querySelectorAll('.term-click-btn');
    options.forEach(opt => {
        opt.addEventListener('click', () => {
            if (isTimerRunning) return;
            const inputVal = opt.dataset.input;
            terminalInput.value = inputVal;
            handleTerminalSubmit();
        });
    });
}

// CLI Dashboard Rendering
function printCliDashboard() {
    let pending = 0;
    let high = 0;
    const today = getTodayDate();
    
    DB.tasks.forEach(t => {
        if (t.status !== 2) {
            pending++;
            if (t.priority === 2) high++;
        }
    });

    let studyToday = 0;
    DB.study_logs.forEach(l => {
        if (l.date === today) {
            studyToday += l.duration_mins;
        }
    });

    printTerm(`\\033[1;34m┌──────────────────────────────────────────────────┐\\033[0m`);
    printTerm(`\\033[1;34m│                \\033[1mSTUDENT DASHBOARD\\033[034m                 │\\033[0m`);
    printTerm(`\\033[1;34m├──────────────────────────────────────────────────┤\\033[0m`);
    printTerm(`\\033[1;34m│ \\033[1;33mPending Tasks:\\033[034m ${String(pending).padEnd(3)} │ \\033[1;31mHigh Priority:\\033[034m ${String(high).padEnd(3)} │ \\033[1;32mStudy Today:\\033[034m ${String(studyToday).padEnd(3)} m │\\033[0m`);
    printTerm(`\\033[1;34m└──────────────────────────────────────────────────┘\\033[0m`);
}

// CLI Print Header Helper
function printCliHeader(title) {
    printTerm(`\\033[1;36m================================================================================\\033[0m`);
    printTerm(`\\033[1m   ${title}\\033[0m`);
    printTerm(`\\033[1;36m================================================================================\\033[0m`);
}

// Main Boot / Refresh Flow
function bootTerminal() {
    clearTerm();
    printTerm(`\\033[1;36m================================================================================\\033[0m`);
    printTerm(`\\033[1m   REVA AIML-OS v1.0.4 - CLI STUDENT TIME MANAGER\\033[0m`);
    printTerm(`\\033[1;36m================================================================================\\033[0m`);
    printTerm(`Loading database records...`);
    printTerm(`  - Loading tasks: \\033[1;32mSUCCESS\\033[0m (${DB.tasks.length} loaded)`);
    printTerm(`  - Loading weekly schedule: \\033[1;32mSUCCESS\\033[0m (${DB.schedule.length} loaded)`);
    printTerm(`  - Loading study logs: \\033[1;32mSUCCESS\\033[0m (${DB.study_logs.length} loaded)`);
    printTerm(`<br>System initialized. Initial dashboard loaded.<br>`);
    
    termState = 'MAIN_MENU';
    showMainMenu();
}

function showMainMenu() {
    printCliDashboard();
    printCliHeader("MAIN MENU");
    printTerm(`\\033[1m<span class="term-click-btn text-cyan" data-input="1">1</span>\\033[0m. Task Manager`);
    printTerm(`\\033[1m<span class="term-click-btn text-cyan" data-input="2">2</span>\\033[0m. Weekly Timetable`);
    printTerm(`\\033[1m<span class="term-click-btn text-cyan" data-input="3">3</span>\\033[0m. Pomodoro Study Timer`);
    printTerm(`\\033[1m<span class="term-click-btn text-cyan" data-input="4">4</span>\\033[0m. Study Statistics & Analytics`);
    printTerm(`\\033[1m<span class="term-click-btn text-cyan" data-input="5">5</span>\\033[0m. Exit Program`);
    printTerm(`<br>Choose option: `);
    makeInteractiveClicks();
}

// Handle all submission commands
function handleTerminalSubmit() {
    if (isTimerRunning) return;
    const input = terminalInput.value.trim();
    printTerm(input, true);
    terminalInput.value = '';

    routeTerminalCommand(input);
}

terminalInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
        handleTerminalSubmit();
    }
});

resetBtn.addEventListener('click', () => {
    if (termInterval) clearInterval(termInterval);
    isTimerRunning = false;
    terminalInput.disabled = false;
    bootTerminal();
});

// State Router
function routeTerminalCommand(val) {
    switch(termState) {
        case 'MAIN_MENU':
            handleMainMenuCmd(val);
            break;
            
        case 'TASK_MENU':
            handleTaskMenuCmd(val);
            break;
        case 'TASK_ADD_TITLE':
            if (!val) {
                printTerm(`\\033[1;31mTitle cannot be empty. Returning to Task Menu.\\033[0m`);
                termState = 'TASK_MENU';
                showTaskMenu();
            } else {
                wizardTask.title = val;
                printTerm(`Enter course/subject: `);
                termState = 'TASK_ADD_COURSE';
            }
            break;
        case 'TASK_ADD_COURSE':
            wizardTask.course = val || "General";
            printTerm(`Enter due date (YYYY-MM-DD) [Press Enter for today]: `);
            termState = 'TASK_ADD_DATE';
            break;
        case 'TASK_ADD_DATE':
            const today = getTodayDate();
            let dateVal = val || today;
            if (dateVal !== today && !validateDateStr(dateVal)) {
                printTerm(`\\033[1;31mInvalid date format. Enter as YYYY-MM-DD: \\033[0m`);
            } else {
                wizardTask.due_date = dateVal;
                printTerm(`Enter priority (0 = LOW, 1 = MEDIUM, 2 = HIGH) [default 1]: `);
                termState = 'TASK_ADD_PRIORITY';
            }
            break;
        case 'TASK_ADD_PRIORITY':
            let priorityVal = parseInt(val);
            if (isNaN(priorityVal) || priorityVal < 0 || priorityVal > 2) {
                priorityVal = 1;
            }
            wizardTask.priority = priorityVal;
            wizardTask.status = 0; // PENDING
            
            // Add to DB
            const maxId = DB.tasks.reduce((max, t) => t.id > max ? t.id : max, 0);
            wizardTask.id = maxId + 1;
            DB.tasks.push({...wizardTask});
            
            printTerm(`\\033[1;32mTask added successfully! ID: ${wizardTask.id}\\033[0m`);
            
            // Sync with visual dashboard
            syncVisualDashboard();
            
            termState = 'TASK_MENU';
            showTaskMenu();
            break;

        case 'TASK_UPDATE_ID':
            let updId = parseInt(val);
            let updTask = DB.tasks.find(t => t.id === updId);
            if (!updTask) {
                printTerm(`\\033[1;31mTask ID not found. Returning to Task Menu.\\033[0m`);
                termState = 'TASK_MENU';
                showTaskMenu();
            } else {
                wizardTask.id = updId;
                printTerm(`Select status (0 = PENDING, 1 = IN PROGRESS, 2 = COMPLETED): `);
                termState = 'TASK_UPDATE_STATUS';
            }
            break;
        case 'TASK_UPDATE_STATUS':
            let statusVal = parseInt(val);
            if (isNaN(statusVal) || statusVal < 0 || statusVal > 2) {
                printTerm(`\\033[1;31mInvalid choice. Returning to Task Menu.\\033[0m`);
            } else {
                let target = DB.tasks.find(t => t.id === wizardTask.id);
                target.status = statusVal;
                printTerm(`\\033[1;32mTask status updated!\\033[0m`);
                syncVisualDashboard();
            }
            termState = 'TASK_MENU';
            showTaskMenu();
            break;

        case 'TASK_DELETE_ID':
            let delId = parseInt(val);
            let delIdx = DB.tasks.findIndex(t => t.id === delId);
            if (delIdx === -1) {
                printTerm(`\\033[1;31mTask ID not found.\\033[0m`);
            } else {
                DB.tasks.splice(delIdx, 1);
                printTerm(`\\033[1;32mTask deleted successfully.\\033[0m`);
                syncVisualDashboard();
            }
            termState = 'TASK_MENU';
            showTaskMenu();
            break;

        case 'SCHEDULE_MENU':
            handleScheduleMenuCmd(val);
            break;
        case 'SCHEDULE_ADD_DAY':
            let dayIdx = parseInt(val);
            if (isNaN(dayIdx) || dayIdx < 0 || dayIdx > 6) {
                printTerm(`\\033[1;31mInvalid day index. Returning to Timetable Menu.\\033[0m`);
                termState = 'SCHEDULE_MENU';
                showScheduleMenu();
            } else {
                wizardSchedule.day = dayIdx;
                printTerm(`Enter Start Time (HH:MM): `);
                termState = 'SCHEDULE_ADD_START';
            }
            break;
        case 'SCHEDULE_ADD_START':
            if (!validateTimeStr(val)) {
                printTerm(`\\033[1;31mInvalid time format. Enter as HH:MM: \\033[0m`);
            } else {
                wizardSchedule.start_time = val;
                printTerm(`Enter End Time (HH:MM): `);
                termState = 'SCHEDULE_ADD_END';
            }
            break;
        case 'SCHEDULE_ADD_END':
            if (!validateTimeStr(val)) {
                printTerm(`\\033[1;31mInvalid time format. Enter as HH:MM: \\033[0m`);
            } else {
                wizardSchedule.end_time = val;
                printTerm(`Enter Course/Activity: `);
                termState = 'SCHEDULE_ADD_COURSE';
            }
            break;
        case 'SCHEDULE_ADD_COURSE':
            if (!val) {
                printTerm(`\\033[1;31mActivity name cannot be empty. Returning to Timetable Menu.\\033[0m`);
                termState = 'SCHEDULE_MENU';
                showScheduleMenu();
            } else {
                wizardSchedule.course = val;
                printTerm(`Enter Location/Link [default: N/A]: `);
                termState = 'SCHEDULE_ADD_LOC';
            }
            break;
        case 'SCHEDULE_ADD_LOC':
            wizardSchedule.location = val || "N/A";
            DB.schedule.push({...wizardSchedule});
            printTerm(`\\033[1;32mSchedule block added successfully!\\033[0m`);
            syncVisualDashboard();
            termState = 'SCHEDULE_MENU';
            showScheduleMenu();
            break;

        case 'SCHEDULE_REMOVE_IDX':
            let rmIdx = parseInt(val) - 1;
            if (isNaN(rmIdx) || rmIdx < 0 || rmIdx >= DB.schedule.length) {
                printTerm(`\\033[1;31mInvalid index. Returning to Timetable Menu.\\033[0m`);
            } else {
                // We sort it the same way as view to ensure index matches
                const sortedSched = [...DB.schedule].sort(compareScheduleBlocks);
                const itemToRemove = sortedSched[rmIdx];
                const realIdx = DB.schedule.findIndex(s => s === itemToRemove);
                
                if (realIdx !== -1) {
                    DB.schedule.splice(realIdx, 1);
                    printTerm(`\\033[1;32mSchedule block removed successfully.\\033[0m`);
                    syncVisualDashboard();
                }
            }
            termState = 'SCHEDULE_MENU';
            showScheduleMenu();
            break;

        case 'POMODORO_MENU':
            handlePomodoroMenuCmd(val);
            break;
        case 'POMODORO_COURSE':
            wizardPomodoro.course = val || "Self-Study";
            showTimerSpeedSelection();
            break;
        case 'POMODORO_CUSTOM_MINS':
            let minsVal = parseInt(val);
            if (isNaN(minsVal) || minsVal <= 0) {
                printTerm(`\\033[1;31mInvalid duration. Returning to Timer Menu.\\033[0m`);
                termState = 'POMODORO_MENU';
                showPomodoroMenu();
            } else {
                wizardPomodoro.duration = minsVal;
                printTerm(`Enter course name: `);
                termState = 'POMODORO_CUSTOM_COURSE';
            }
            break;
        case 'POMODORO_CUSTOM_COURSE':
            wizardPomodoro.course = val || "Self-Study";
            showTimerSpeedSelection();
            break;
        case 'POMODORO_SPEED':
            let speedChoice = parseInt(val) || 1;
            let tickMs = 1000;
            if (speedChoice === 2) {
                tickMs = 1.6; // Speed up simulation mode (approx 1000x speed)
                printTerm(`Simulating timer...`);
            } else {
                printTerm(`Timer active. Press Ctrl+C is not supported in browser, click Reset button above to cancel.`);
            }
            
            startRunningTimer(wizardPomodoro.label, wizardPomodoro.duration, wizardPomodoro.course, tickMs);
            break;

        default:
            printTerm(`\\033[1;31mError state encountered. Booting CLI system...\\033[0m`);
            bootTerminal();
            break;
    }
}

// State Handlers: Main Menu
function handleMainMenuCmd(val) {
    switch(val) {
        case '1':
            termState = 'TASK_MENU';
            showTaskMenu();
            break;
        case '2':
            termState = 'SCHEDULE_MENU';
            showScheduleMenu();
            break;
        case '3':
            termState = 'POMODORO_MENU';
            showPomodoroMenu();
            break;
        case '4':
            displayCliStatistics();
            break;
        case '5':
            clearTerm();
            printTerm(`\\033[1;35mProgram terminated.\\033[0m`);
            printTerm(`Thank you for using REVA AIML Student Time Manager. Good luck with your studies!`);
            printTerm(`<br>Click Reset button on the top right to restart the program.`);
            break;
        default:
            printTerm(`\\033[1;31mInvalid option. Choose from 1 to 5.\\033[0m`);
            showMainMenu();
            break;
    }
}

// State Handlers: Task Menu
function showTaskMenu() {
    printCliHeader("TASK MANAGER");
    printTerm(`\\033[1m<span class="term-click-btn text-cyan" data-input="1">1</span>\\033[0m. View Tasks (Sorted by status/priority)`);
    printTerm(`\\033[1m<span class="term-click-btn text-cyan" data-input="2">2</span>\\033[0m. Add New Task`);
    printTerm(`\\033[1m<span class="term-click-btn text-cyan" data-input="3">3</span>\\033[0m. Update Task Status`);
    printTerm(`\\033[1m<span class="term-click-btn text-cyan" data-input="4">4</span>\\033[0m. Delete Task`);
    printTerm(`\\033[1m<span class="term-click-btn text-cyan" data-input="5">5</span>\\033[0m. Back to Main Menu`);
    printTerm(`<br>Choose choice: `);
    makeInteractiveClicks();
}

function handleTaskMenuCmd(val) {
    switch(val) {
        case '1':
            listCliTasks();
            showTaskMenu();
            break;
        case '2':
            wizardTask = {};
            printTerm(`Enter task title: `);
            termState = 'TASK_ADD_TITLE';
            break;
        case '3':
            listCliTasks();
            printTerm(`Enter Task ID to update: `);
            termState = 'TASK_UPDATE_ID';
            break;
        case '4':
            listCliTasks();
            printTerm(`Enter Task ID to delete: `);
            termState = 'TASK_DELETE_ID';
            break;
        case '5':
            termState = 'MAIN_MENU';
            showMainMenu();
            break;
        default:
            printTerm(`\\033[1;31mInvalid option. Choose from 1 to 5.\\033[0m`);
            showTaskMenu();
            break;
    }
}

function listCliTasks() {
    if (DB.tasks.length === 0) {
        printTerm(`\\033[1;33mNo tasks found! Add some tasks to get started.\\033[0m`);
        return;
    }

    const sortedTasks = [...DB.tasks].sort((a, b) => {
        if (a.status !== b.status) return a.status - b.status;
        if (b.priority !== a.priority) return b.priority - a.priority;
        return a.due_date.localeCompare(b.due_date);
    });

    const headers = ["ID", "Task Title", "Course", "Due Date", "Priority", "Status"];
    printTerm(`\\033[1mID   | Task Title           | Course     | Due Date   | Priority | Status\\033[0m`);
    printTerm(`-------------------------------------------------------------------------------`);
    
    sortedTasks.forEach(t => {
        const idS = String(t.id).padEnd(4);
        const titleS = t.title.substring(0, 20).padEnd(20);
        const courseS = t.course.substring(0, 10).padEnd(10);
        const dateS = t.due_date.padEnd(10);
        
        let priorityS = "";
        if (t.priority === 2) priorityS = "\\033[1;31mHIGH\\033[0m     ";
        else if (t.priority === 1) priorityS = "\\033[1;33mMED\\033[0m      ";
        else priorityS = "\\033[1;32mLOW\\033[0m      ";

        let statusS = "";
        if (t.status === 2) statusS = "\\033[1;32mCOMPLETED\\033[0m";
        else if (t.status === 1) statusS = "\\033[1;33mIN PROGRESS\\033[0m";
        else statusS = "\\033[1;31mPENDING\\033[0m";

        printTerm(`${idS} | ${titleS} | ${courseS} | ${dateS} | ${priorityS} | ${statusS}`);
    });
    printTerm(``);
}

// State Handlers: Timetable / Schedule Menu
function showScheduleMenu() {
    printCliHeader("WEEKLY TIMETABLE");
    printTerm(`\\033[1m<span class="term-click-btn text-cyan" data-input="1">1</span>\\033[0m. View Schedule`);
    printTerm(`\\033[1m<span class="term-click-btn text-cyan" data-input="2">2</span>\\033[0m. Add Class / Block`);
    printTerm(`\\033[1m<span class="term-click-btn text-cyan" data-input="3">3</span>\\033[0m. Remove Class / Block`);
    printTerm(`\\033[1m<span class="term-click-btn text-cyan" data-input="4">4</span>\\033[0m. Back to Main Menu`);
    printTerm(`<br>Choose choice: `);
    makeInteractiveClicks();
}

function handleScheduleMenuCmd(val) {
    switch(val) {
        case '1':
            listCliSchedule();
            showScheduleMenu();
            break;
        case '2':
            wizardSchedule = {};
            printTerm(`Select Day (0=Mon, 1=Tue, 2=Wed, 3=Thu, 4=Fri, 5=Sat, 6=Sun): `);
            termState = 'SCHEDULE_ADD_DAY';
            break;
        case '3':
            listCliSchedule();
            printTerm(`Enter index (1 to ${DB.schedule.length}) to remove: `);
            termState = 'SCHEDULE_REMOVE_IDX';
            break;
        case '4':
            termState = 'MAIN_MENU';
            showMainMenu();
            break;
        default:
            printTerm(`\\033[1;31mInvalid option. Choose from 1 to 4.\\033[0m`);
            showScheduleMenu();
            break;
    }
}

const weekdayNames = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];

function compareScheduleBlocks(a, b) {
    if (a.day !== b.day) return a.day - b.day;
    return a.start_time.localeCompare(b.start_time);
}

function listCliSchedule() {
    if (DB.schedule.length === 0) {
        printTerm(`\\033[1;33mYour schedule is empty. Add classes or study blocks!\\033[0m`);
        return;
    }

    const sortedSched = [...DB.schedule].sort(compareScheduleBlocks);
    
    printTerm(`\\033[1mIdx | Day          | Time Window     | Course/Activity      | Location/Link\\033[0m`);
    printTerm(`----------------------------------------------------------------------------------------`);
    
    sortedSched.forEach((s, i) => {
        const idxS = String(i + 1).padEnd(3);
        const dayS = weekdayNames[s.day].padEnd(12);
        const timeWindowS = `${s.start_time} - ${s.end_time}`.padEnd(15);
        const courseS = s.course.substring(0, 20).padEnd(20);
        const locS = s.location.substring(0, 20).padEnd(20);
        
        printTerm(`${idxS} | ${dayS} | ${timeWindowS} | ${courseS} | ${locS}`);
    });
    printTerm(``);
}

// State Handlers: Pomodoro / Study Timer
function showPomodoroMenu() {
    printCliHeader("POMODORO / STUDY TIMER");
    printTerm(`\\033[1m<span class="term-click-btn text-cyan" data-input="1">1</span>\\033[0m. Start Pomodoro Study Session (25 min)`);
    printTerm(`\\033[1m<span class="term-click-btn text-cyan" data-input="2">2</span>\\033[0m. Start Short Break (5 min)`);
    printTerm(`\\033[1m<span class="term-click-btn text-cyan" data-input="3">3</span>\\033[0m. Start Long Break (15 min)`);
    printTerm(`\\033[1m<span class="term-click-btn text-cyan" data-input="4">4</span>\\033[0m. Start Custom Study Session`);
    printTerm(`\\033[1m<span class="term-click-btn text-cyan" data-input="5">5</span>\\033[0m. Back to Main Menu`);
    printTerm(`<br>Choose option: `);
    makeInteractiveClicks();
}

function handlePomodoroMenuCmd(val) {
    switch(val) {
        case '1':
            wizardPomodoro = { label: "Study Session", duration: 25 };
            printTerm(`Enter course name to study: `);
            termState = 'POMODORO_COURSE';
            break;
        case '2':
            wizardPomodoro = { label: "Short Break", duration: 5, course: null };
            showTimerSpeedSelection();
            break;
        case '3':
            wizardPomodoro = { label: "Long Break", duration: 15, course: null };
            showTimerSpeedSelection();
            break;
        case '4':
            wizardPomodoro = { label: "Custom Study Session" };
            printTerm(`Enter session length in minutes: `);
            termState = 'POMODORO_CUSTOM_MINS';
            break;
        case '5':
            termState = 'MAIN_MENU';
            showMainMenu();
            break;
        default:
            printTerm(`\\033[1;31mInvalid option. Choose from 1 to 5.\\033[0m`);
            showPomodoroMenu();
            break;
    }
}

function showTimerSpeedSelection() {
    printTerm(`<br>\\033[1;33m--- ${wizardPomodoro.label.toUpperCase()} TIMER STARTED ---\\033[0m`);
    printTerm(`Speed Settings:`);
    printTerm(`\\033[1m<span class="term-click-btn text-cyan" data-input="1">1</span>\\033[0m. Normal Mode (1 second = 1 second)`);
    printTerm(`\\033[1m<span class="term-click-btn text-cyan" data-input="2">2</span>\\033[0m. Simulation Mode (1 millisecond = 1 second, for speed testing)`);
    printTerm(`<br>Choose setting [1]: `);
    termState = 'POMODORO_SPEED';
    makeInteractiveClicks();
}

// High-fidelity CLI Pomodoro Progress bar
function drawCliTimerUi(label, elapsed, total) {
    const remaining = total - elapsed;
    const barWidth = 30;
    const ratio = elapsed / total;
    const filled = Math.floor(ratio * barWidth);
    
    let barStr = "";
    for (let i = 0; i < barWidth; i++) {
        if (i < filled) barStr += "█";
        else barStr += "░";
    }
    
    const minStr = String(Math.floor(remaining / 60)).padStart(2, '0');
    const secStr = String(remaining % 60).padStart(2, '0');
    const pct = Math.floor(ratio * 100);

    return `\\r\\033[K\\033[1m${label}:\\033[0m [\\033[1;32m${barStr}\\033[0m] ${pct}% | ${minStr}:${secStr} remaining`;
}

function startRunningTimer(label, minutes, courseName, tickMs) {
    isTimerRunning = true;
    terminalInput.disabled = true;
    
    const totalSeconds = minutes * 60;
    let elapsedSeconds = 0;
    
    // Create element for inline progress updating
    const progressEl = document.createElement('div');
    terminalScreen.appendChild(progressEl);
    
    termInterval = setInterval(() => {
        progressEl.innerHTML = ansiToHtml(drawCliTimerUi(label, elapsedSeconds, totalSeconds));
        terminalScreen.scrollTop = terminalScreen.scrollHeight;
        
        if (elapsedSeconds >= totalSeconds) {
            clearInterval(termInterval);
            isTimerRunning = false;
            terminalInput.disabled = false;
            
            printTerm(`<br><br>\\033[1;32m🎉 session completed!\\033[0m`);
            
            if (courseName) {
                const today = getTodayDate();
                DB.study_logs.push({
                    course: courseName,
                    date: today,
                    duration_mins: minutes
                });
                printTerm(`\\033[1;32mLogged ${minutes} minutes of study for '${courseName}'!\\033[0m<br>`);
                syncVisualDashboard();
            }
            
            termState = 'POMODORO_MENU';
            showPomodoroMenu();
        }
        elapsedSeconds++;
    }, tickMs);
}

// State Handlers: Statistics Module
function displayCliStatistics() {
    printCliHeader("STUDY STATISTICS & ANALYTICS");
    
    if (DB.study_logs.length === 0) {
        printTerm(`\\033[1;33mNo study logs recorded. Log study hours by running the Pomodoro timer!\\033[0m`);
        showMainMenu();
        return;
    }

    const totals = {};
    let grandMins = 0;

    DB.study_logs.forEach(l => {
        grandMins += l.duration_mins;
        const cLower = l.course.trim();
        totals[cLower] = (totals[cLower] || 0) + l.duration_mins;
    });

    const hr = Math.floor(grandMins / 60);
    const min = grandMins % 60;
    printTerm(`Total Study Time Logged: \\033[1;36m${hr} hours, ${min} minutes (${grandMins} mins total)\\033[0m<br>`);
    printTerm(`Subject Breakdown:`);
    printTerm(`----------------------------------------`);
    
    for (const [course, mins] of Object.entries(totals)) {
        const cHr = Math.floor(mins / 60);
        const cMin = mins % 60;
        const barCharCount = Math.min(Math.ceil(mins / 10), 30);
        const bar = "█".repeat(barCharCount).padEnd(30, ' ');
        printTerm(`- \\033[1;35m${course.padEnd(12)}\\033[0m: ${cHr}h ${cMin}m (${mins} mins) [\\033[1;34m${bar}\\033[0m]`);
    }
    printTerm(`<br>Press Enter to return to Main Menu...`);
    
    // Create a temporary state so we catch the keypress to return
    termState = 'MAIN_MENU';
}

// Utility Validation functions
function validateDateStr(str) {
    if (str.length !== 10) return false;
    if (str[4] !== '-' || str[7] !== '-') return false;
    const parts = str.split('-');
    if (parts.length !== 3) return false;
    const y = parseInt(parts[0]);
    const m = parseInt(parts[1]);
    const d = parseInt(parts[2]);
    if (isNaN(y) || isNaN(m) || isNaN(d)) return false;
    if (y < 2000 || y > 2100) return false;
    if (m < 1 || m > 12) return false;
    if (d < 1 || d > 31) return false;
    return true;
}

function validateTimeStr(str) {
    if (str.length !== 5) return false;
    if (str[2] !== ':') return false;
    const parts = str.split(':');
    if (parts.length !== 2) return false;
    const h = parseInt(parts[0]);
    const m = parseInt(parts[1]);
    if (isNaN(h) || isNaN(m)) return false;
    if (h < 0 || h > 23) return false;
    if (m < 0 || m > 59) return false;
    return true;
}

// ==========================================================================
// VISUAL DASHBOARD LOGIC (SYNCHRONIZED COMPANION WIDGET)
// ==========================================================================
const valPending = document.getElementById('dashboard-pending-count');
const valHigh = document.getElementById('dashboard-high-count');
const valStudyToday = document.getElementById('dashboard-study-count');
const listTasksDash = document.getElementById('dashboard-task-list');
const chartContainer = document.getElementById('dashboard-analytics-chart');
const valGrandTotal = document.getElementById('dashboard-grand-total');
const timetableBody = document.getElementById('timetable-body');

// Form status indicator
const formStatus = document.getElementById('form-status');

// Sync visual values
function syncVisualDashboard() {
    // 1. Counters
    let pending = 0;
    let high = 0;
    const today = getTodayDate();
    
    DB.tasks.forEach(t => {
        if (t.status !== 2) {
            pending++;
            if (t.priority === 2) high++;
        }
    });

    let studyToday = 0;
    DB.study_logs.forEach(l => {
        if (l.date === today) {
            studyToday += l.duration_mins;
        }
    });

    valPending.innerText = pending;
    valHigh.innerText = high;
    valStudyToday.innerText = studyToday;

    // 2. Task List
    listTasksDash.innerHTML = '';
    
    // Sort tasks logically
    const displayTasks = [...DB.tasks].sort((a, b) => {
        if (a.status !== b.status) return a.status - b.status;
        return b.priority - a.priority;
    });

    displayTasks.forEach(t => {
        const li = document.createElement('li');
        li.className = `task-check-item glass ${t.status === 2 ? 'completed' : ''}`;
        
        let priorityLabel = "Low";
        if (t.priority === 2) priorityLabel = "High";
        else if (t.priority === 1) priorityLabel = "Medium";

        li.innerHTML = `
            <label class="task-checkbox-container">
                <input type="checkbox" ${t.status === 2 ? 'checked' : ''} data-id="${t.id}">
                <span class="checkbox-custom"></span>
            </label>
            <div class="task-detail">
                <span class="task-title-lbl">${t.title}</span>
                <div class="task-meta-row">
                    <span class="task-badge badge-priority-${t.priority}">${priorityLabel}</span>
                    <span class="task-badge badge-course">${t.course}</span>
                    <span><i class="fa-regular fa-calendar-days"></i> Due: ${t.due_date}</span>
                </div>
            </div>
            <button class="task-action-btn delete-task-dash-btn" data-id="${t.id}" title="Delete Task">
                <i class="fa-solid fa-trash-can"></i>
            </button>
        `;

        // Checkbox event
        const chk = li.querySelector('input[type="checkbox"]');
        chk.addEventListener('change', (e) => {
            const taskId = parseInt(chk.dataset.id);
            const foundTask = DB.tasks.find(tk => tk.id === taskId);
            if (foundTask) {
                foundTask.status = e.target.checked ? 2 : 0;
                syncVisualDashboard();
                // If CLI is in viewing state, refresh CLI screen too
                if (termState === 'MAIN_MENU' || termState === 'TASK_MENU') {
                    printTerm(`<br>\\033[1;33m[Database Notification: Task Status Toggled via Dashboard]\\033[0m`);
                    if (termState === 'MAIN_MENU') showMainMenu();
                    else showTaskMenu();
                }
            }
        });

        // Trash event
        const trash = li.querySelector('.delete-task-dash-btn');
        trash.addEventListener('click', () => {
            const taskId = parseInt(trash.dataset.id);
            const idx = DB.tasks.findIndex(tk => tk.id === taskId);
            if (idx !== -1) {
                DB.tasks.splice(idx, 1);
                syncVisualDashboard();
                printTerm(`<br>\\033[1;31m[Database Notification: Task Deleted via Dashboard]\\033[0m`);
                if (termState === 'MAIN_MENU') showMainMenu();
                else if (termState === 'TASK_MENU') showTaskMenu();
            }
        });

        listTasksDash.appendChild(li);
    });

    // 3. Analytics Chart
    chartContainer.innerHTML = '';
    const totals = {};
    let grandMins = 0;

    DB.study_logs.forEach(l => {
        grandMins += l.duration_mins;
        const key = l.course;
        totals[key] = (totals[key] || 0) + l.duration_mins;
    });

    const hr = Math.floor(grandMins / 60);
    const min = grandMins % 60;
    valGrandTotal.innerText = `${hr}h ${min}m`;

    const courses = Object.keys(totals);
    const maxVal = Math.max(...Object.values(totals), 30); // scale reference

    courses.forEach(course => {
        const mins = totals[course];
        const pct = (mins / maxVal) * 100;
        const col = document.createElement('div');
        col.className = 'chart-col';
        
        const cH = Math.floor(mins / 60);
        const cM = mins % 60;

        col.innerHTML = `
            <div class="chart-bar-container">
                <div class="chart-bar-fill" style="height: ${pct}%"></div>
                <div class="chart-tooltip">${cH}h ${cM}m</div>
            </div>
            <div class="chart-label">${course}</div>
        `;
        chartContainer.appendChild(col);
    });

    // 4. Timetable
    timetableBody.innerHTML = '';
    const dayLabels = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
    
    // Group schedule blocks by unique start times to create neat table rows
    const uniqueTimes = [...new Set(DB.schedule.map(s => s.start_time))].sort();
    
    if (uniqueTimes.length === 0) {
        timetableBody.innerHTML = `<tr><td colspan="8" style="text-align: center; color: var(--text-muted);">No timetable sessions scheduled. Add blocks in the C program CLI!</td></tr>`;
    } else {
        uniqueTimes.forEach(timeKey => {
            const tr = document.createElement('tr');
            
            // First cell: Time window
            // Find end time for this block (just matching the first matching start time)
            const matchedBlock = DB.schedule.find(s => s.start_time === timeKey);
            const endTime = matchedBlock ? matchedBlock.end_time : "N/A";
            tr.innerHTML = `<td>${timeKey} - ${endTime}</td>`;
            
            // Cells 1-7 (Mon to Sun)
            for (let d = 0; d < 7; d++) {
                const cellTd = document.createElement('td');
                
                // Find blocks on day `d` starting at `timeKey`
                const blocksOnDay = DB.schedule.filter(s => s.day === d && s.start_time === timeKey);
                
                blocksOnDay.forEach(block => {
                    const blockDiv = document.createElement('div');
                    
                    // Assign colors dynamically based on subject categories
                    let colClass = "";
                    if (block.course.toLowerCase().includes("math") || block.course.toLowerCase().includes("calc")) colClass = "";
                    else if (block.course.toLowerCase().includes("phys") || block.course.toLowerCase().includes("chem")) colClass = "col-purple";
                    else colClass = "col-magenta";
                    
                    blockDiv.className = `schedule-block-widget ${colClass}`;
                    blockDiv.innerHTML = `
                        <div class="schedule-course">${block.course}</div>
                        <div class="schedule-time"><i class="fa-regular fa-clock"></i> ${block.start_time} - ${block.end_time}</div>
                        <div class="schedule-loc"><i class="fa-solid fa-location-dot"></i> ${block.location}</div>
                    `;
                    cellTd.appendChild(blockDiv);
                });
                
                tr.appendChild(cellTd);
            }
            timetableBody.appendChild(tr);
        });
    }
}

// ==========================================================================
// FORM SUBMISSION & MODALS
// ==========================================================================
const taskModal = document.getElementById('task-modal');
const addTaskBtn = document.getElementById('add-task-btn');
const closeModalBtn = document.getElementById('close-modal-btn');
const addTaskForm = document.getElementById('add-task-form');

addTaskBtn.addEventListener('click', () => {
    // Pre-populate modal form with default date
    document.getElementById('modal-task-due').value = getTodayDate();
    taskModal.classList.add('active');
});

closeModalBtn.addEventListener('click', () => {
    taskModal.classList.remove('active');
});

// Close modal when clicking backdrop
taskModal.addEventListener('click', (e) => {
    if (e.target === taskModal) {
        taskModal.classList.remove('active');
    }
});

addTaskForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const title = document.getElementById('modal-task-title').value.trim();
    const course = document.getElementById('modal-task-course').value.trim();
    const due_date = document.getElementById('modal-task-due').value;
    const priority = parseInt(document.getElementById('modal-task-priority').value);
    
    const maxId = DB.tasks.reduce((max, t) => t.id > max ? t.id : max, 0);
    
    DB.tasks.push({
        id: maxId + 1,
        title,
        course,
        due_date,
        priority,
        status: 0
    });
    
    syncVisualDashboard();
    
    // Log in CLI terminal
    printTerm(`<br>\\033[1;32m[Database Notification: Task '${title}' Added via Dashboard]\\033[0m`);
    if (termState === 'MAIN_MENU') showMainMenu();
    else if (termState === 'TASK_MENU') showTaskMenu();
    
    addTaskForm.reset();
    taskModal.classList.remove('active');
});

// Contact Form Handler
const contactForm = document.getElementById('contact-form');
contactForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const name = document.getElementById('form-name').value;
    const email = document.getElementById('form-email').value;
    const subject = document.getElementById('form-subject').value;
    const msg = document.getElementById('form-message').value;

    formStatus.innerText = "Sending message...";
    formStatus.className = "form-status";
    
    // Simulate API request delay
    setTimeout(() => {
        formStatus.innerText = `Thank you, ${name}! Your inquiry about "${subject}" has been successfully simulation-sent.`;
        formStatus.className = "form-status success";
        contactForm.reset();
        
        // Dynamic easter egg: Log a terminal alert when contact form is submitted!
        printTerm(`<br>\\033[1;36m[System Notification: Incoming message received from ${name} (${email}) regarding "${subject}"]\\033[0m`);
        if (termState === 'MAIN_MENU') showMainMenu();
        else if (termState === 'TASK_MENU') showTaskMenu();
    }, 1200);
});

// ==========================================================================
// SYSTEM BOOT ON LAUNCH
// ==========================================================================
document.addEventListener('DOMContentLoaded', () => {
    bootTerminal();
    syncVisualDashboard();
});
