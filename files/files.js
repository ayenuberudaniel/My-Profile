// ================= SETTINGS =================
// Change this to the real path of your login page
const LOGIN_PAGE = "../index.html";

// ================= 1. LOGIN CHECK =================
const isLoggedIn = localStorage.getItem("isLoggedIn") || sessionStorage.getItem("isLoggedIn");

if (!isLoggedIn) {
    window.location.href = LOGIN_PAGE;
}

// ================= 2. THEME =================
const themeToggle = document.getElementById("themeToggle");
const htmlElement = document.documentElement;

if (localStorage.getItem("theme") === "dark") {
    htmlElement.classList.add("dark-theme");
}

themeToggle.addEventListener("click", function () {
    // toggle() adds the class if it's missing, removes it if it's there,
    // and returns true when the class is now ON
    const isDark = htmlElement.classList.toggle("dark-theme");
    localStorage.setItem("theme", isDark ? "dark" : "light");
});

// ================= 3. LOGOUT =================
document.getElementById("logoutBtn").addEventListener("click", function () {
    localStorage.removeItem("isLoggedIn");
    sessionStorage.removeItem("isLoggedIn");
    window.location.href = LOGIN_PAGE;
});

// ================= 4. LIVE CLOCK =================
function updateTime() {
    const now = new Date();

    let hours = now.getHours();
    const minutes = now.getMinutes();
    const period = hours >= 12 ? "PM" : "AM";

    hours = hours % 12;
    if (hours === 0) {
        hours = 12;
    }

    const formattedHours = hours.toString().padStart(2, "0");
    const formattedMinutes = minutes.toString().padStart(2, "0");

    document.getElementById("time").textContent = `${formattedHours}:${formattedMinutes} ${period}`;
}

updateTime();
setInterval(updateTime, 1000);

// ================= 5. MOBILE SIDEBAR =================
const sidebar = document.querySelector(".side-bar");

const overlay = document.createElement("div");
overlay.className = "sidebar-overlay";
document.body.appendChild(overlay);

const mobileBtn = document.createElement("button");
mobileBtn.className = "mobile-dashboard-btn";
mobileBtn.textContent = "Dashboard Menu";
document.body.appendChild(mobileBtn);

function toggleSidebar() {
    sidebar.classList.toggle("open");
    overlay.classList.toggle("active");
}

mobileBtn.addEventListener("click", toggleSidebar);
overlay.addEventListener("click", toggleSidebar);

let touchStartY = 0;

document.addEventListener("touchstart", function (e) {
    touchStartY = e.changedTouches[0].screenY;
}, false);

document.addEventListener("touchend", function (e) {
    const touchEndY = e.changedTouches[0].screenY;
    const isOpen = sidebar.classList.contains("open");

    if (touchStartY - touchEndY > 60 && !isOpen) {
        toggleSidebar();
    }
    if (touchEndY - touchStartY > 60 && isOpen) {
        toggleSidebar();
    }
}, false);

// ================= 6. FILE STORAGE (IndexedDB) =================
let db;

function openDB() {
    return new Promise(function (resolve, reject) {
        const request = indexedDB.open("omobaDB", 1);

        request.onupgradeneeded = function (event) {
            event.target.result.createObjectStore("files", { keyPath: "id", autoIncrement: true });
        };

        request.onsuccess = function (event) {
            db = event.target.result;
            resolve(db);
        };

        request.onerror = function () {
            reject(request.error);
        };
    });
}

function saveFile(record) {
    return new Promise(function (resolve, reject) {
        const request = db.transaction("files", "readwrite").objectStore("files").add(record);
        request.onsuccess = function () { resolve(request.result); };
        request.onerror = function () { reject(request.error); };
    });
}

function getAllFiles() {
    return new Promise(function (resolve, reject) {
        const request = db.transaction("files", "readonly").objectStore("files").getAll();
        request.onsuccess = function () { resolve(request.result); };
        request.onerror = function () { reject(request.error); };
    });
}

function removeFile(id) {
    return new Promise(function (resolve, reject) {
        const request = db.transaction("files", "readwrite").objectStore("files").delete(id);
        request.onsuccess = function () { resolve(); };
        request.onerror = function () { reject(request.error); };
    });
}

// ================= 7. HELPERS =================
function formatSize(bytes) {
    if (bytes < 1024) {
        return bytes + " B";
    }
    if (bytes < 1024 * 1024) {
        return Math.round(bytes / 1024) + " KB";
    }
    return (bytes / (1024 * 1024)).toFixed(1) + " MB";
}

function formatDate(timestamp) {
    return new Date(timestamp).toLocaleDateString("en-GB", {
        day: "2-digit",
        month: "short",
        year: "numeric"
    });
}

function isPdf(file) {
    return file.type === "application/pdf" || file.name.toLowerCase().endsWith(".pdf");
}

// Stops a file name like <b>hi</b> from being treated as real HTML
function escapeHTML(text) {
    const div = document.createElement("div");
    div.textContent = text;
    return div.innerHTML;
}

let toastTimer;

function showToast(message) {
    const toast = document.getElementById("toast");
    toast.textContent = message;
    toast.classList.add("show");

    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () {
        toast.classList.remove("show");
    }, 2500);
}

// ================= 8. PAGE STATE + RENDERING =================
let allFiles = [];
let activeFolder = null;
let searchText = "";

const folderSelect = document.getElementById("folderSelect");

function getVisibleFiles() {
    return allFiles
        .filter(function (file) {
            return !activeFolder || file.folder === activeFolder;
        })
        .filter(function (file) {
            return file.name.toLowerCase().includes(searchText);
        })
        .sort(function (a, b) {
            return b.modified - a.modified;
        });
}

function renderCounts() {
    document.querySelectorAll(".card[data-folder]").forEach(function (card) {
        const folder = card.dataset.folder;
        const count = allFiles.filter(function (file) {
            return file.folder === folder;
        }).length;

        card.querySelector(".folder-count").textContent = count;
    });
}

function renderFiles() {
    const rows = document.getElementById("fileRows");
    const emptyState = document.getElementById("emptyState");
    const visible = getVisibleFiles();

    rows.innerHTML = visible.map(function (file) {
        const icon = isPdf(file) ? "../images/pdf.svg" : "../images/document.svg";

        return `
            <div class="file-row" data-id="${file.id}">
                <div class="file-name-cell">
                    <img class="file-icon" src="${icon}" alt="">
                    <div class="file-text">
                        <div class="file-name">${escapeHTML(file.name)}</div>
                        <div class="file-meta">${escapeHTML(file.folder)} · ${formatSize(file.size)} · ${formatDate(file.modified)}</div>
                    </div>
                </div>
                <span class="cell col-hide-mobile">${escapeHTML(file.folder)}</span>
                <span class="cell col-hide-mobile">${formatSize(file.size)}</span>
                <span class="cell col-hide-mobile">${formatDate(file.modified)}</span>
                <div class="file-actions">
                    <button class="action-btn" data-action="view">View</button>
                    <button class="action-btn" data-action="download">Download</button>
                    <button class="action-btn danger" data-action="delete">Delete</button>
                </div>
            </div>
        `;
    }).join("");

    // Empty state message
    emptyState.hidden = visible.length > 0;

    if (allFiles.length === 0) {
        emptyState.textContent = "No files yet. Pick a folder, then click Upload.";
    } else {
        emptyState.textContent = "No files match what you're looking for.";
    }

    // Title, "Show all" button, highlighted folder card
    document.getElementById("listTitle").textContent = activeFolder || "All Files";
    document.getElementById("clearFilter").hidden = !activeFolder;

    document.querySelectorAll(".card[data-folder]").forEach(function (card) {
        card.classList.toggle("selected", card.dataset.folder === activeFolder);
    });
}

// Saves simple totals so the dashboard's Quick Overview can read them
function saveStats() {
    const stats = {
        total: allFiles.length,
        pdfs: allFiles.filter(isPdf).length
    };
    localStorage.setItem("fileStats", JSON.stringify(stats));
}

async function refreshFiles() {
    allFiles = await getAllFiles();
    renderCounts();
    renderFiles();
    saveStats();
}

// ================= 9. UPLOAD =================
const uploadBtn = document.getElementById("uploadBtn");
const fileInput = document.getElementById("fileInput");

uploadBtn.addEventListener("click", function () {
    fileInput.click();
});

fileInput.addEventListener("change", async function () {
    const chosen = Array.from(fileInput.files); // copy BEFORE we clear the input
    const folder = folderSelect.value;

    if (chosen.length === 0) {
        return;
    }

    try {
        for (const file of chosen) {
            await saveFile({
                name: file.name,
                type: file.type,
                size: file.size,
                folder: folder,
                modified: Date.now(),
                data: file
            });
        }

        fileInput.value = "";
        await refreshFiles();
        showToast(`${chosen.length} file${chosen.length > 1 ? "s" : ""} added to ${folder}`);
    } catch (error) {
        console.error(error);
        showToast("Couldn't save the file. Storage may be full.");
    }
});

// ================= 10. VIEW / DOWNLOAD / DELETE =================
function viewFile(file) {
    const type = file.type || (isPdf(file) ? "application/pdf" : "");
    const blob = new Blob([file.data], { type: type });
    const url = URL.createObjectURL(blob);

    window.open(url, "_blank");

    // Free the memory after a few minutes
    setTimeout(function () {
        URL.revokeObjectURL(url);
    }, 5 * 60 * 1000);
}

function downloadFile(file) {
    const url = URL.createObjectURL(file.data);
    const link = document.createElement("a");

    link.href = url;
    link.download = file.name;
    link.click();

    setTimeout(function () {
        URL.revokeObjectURL(url);
    }, 1000);
}

// One listener on the whole list handles every row's buttons
document.getElementById("fileRows").addEventListener("click", async function (event) {
    const button = event.target.closest(".action-btn");

    if (!button) {
        return;
    }

    const id = Number(button.closest(".file-row").dataset.id);
    const file = allFiles.find(function (item) {
        return item.id === id;
    });

    if (!file) {
        return;
    }

    const action = button.dataset.action;

    if (action === "view") {
        viewFile(file);
    }

    if (action === "download") {
        downloadFile(file);
    }

    if (action === "delete") {
        if (confirm(`Delete "${file.name}"? This can't be undone.`)) {
            await removeFile(id);
            await refreshFiles();
            showToast("File deleted");
        }
    }
});

// ================= 11. SEARCH + FOLDER FILTER =================
document.getElementById("searchInput").addEventListener("input", function (event) {
    searchText = event.target.value.trim().toLowerCase();
    renderFiles();
});

document.querySelectorAll(".card[data-folder]").forEach(function (card) {
    card.addEventListener("click", function () {
        // Click the same folder again to un-filter
        activeFolder = activeFolder === card.dataset.folder ? null : card.dataset.folder;

        // Make uploads go to the folder you're looking at
        if (activeFolder) {
            folderSelect.value = activeFolder;
        }

        renderFiles();
    });
});

document.getElementById("clearFilter").addEventListener("click", function () {
    activeFolder = null;
    renderFiles();
});

// ================= 12. START =================
openDB()
    .then(refreshFiles)
    .catch(function (error) {
        console.error(error);
        showToast("Couldn't open file storage.");
    });

// Asks the browser not to wipe stored files when space runs low
if (navigator.storage && navigator.storage.persist) {
    navigator.storage.persist();
}