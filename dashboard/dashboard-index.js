const isLoggedIn = localStorage.getItem("isLoggedIn") || sessionStorage.getItem("isLoggedIn");

if (!isLoggedIn) {
  window.location.href = "login.html";
}

const themeToggle = document.getElementById("themeToggle");
const htmlElement = document.documentElement;

const savedTheme = localStorage.getItem("theme");

if (savedTheme === "dark") {
    htmlElement.classList.add("dark-theme");
}

themeToggle.addEventListener("click", function () {
    const isDark = htmlElement.classList.contains("dark-theme");

    if (isDark) {
        htmlElement.classList.remove("dark-theme");
        localStorage.setItem("theme", "light");
    } else {
        htmlElement.classList.add("dark-theme");
        localStorage.setItem("theme", "dark");
    }
});

function updateTime() {
    const time = document.getElementById("time");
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

    time.textContent = `${formattedHours}:${formattedMinutes} ${period}`;
}

updateTime();

setInterval(updateTime, 1000);

document.addEventListener("DOMContentLoaded", () => {
    const sidebar = document.querySelector(".side-bar");

    let overlay = document.querySelector(".sidebar-overlay");
    if (!overlay) {
        overlay = document.createElement("div");
        overlay.className = "sidebar-overlay";
        document.body.appendChild(overlay);
    }

    let mobileBtn = document.querySelector(".mobile-dashboard-btn");
    if (!mobileBtn) {
        mobileBtn = document.createElement("button");
        mobileBtn.className = "mobile-dashboard-btn";
        mobileBtn.textContent = "Dashboard Menu";
        document.body.appendChild(mobileBtn);
    }

    function toggleSidebar() {
        sidebar.classList.toggle("open");
        overlay.classList.toggle("active");
    }

    mobileBtn.addEventListener("click", toggleSidebar);
    overlay.addEventListener("click", toggleSidebar);

    let touchStartY = 0;
    let touchEndY = 0;

    document.addEventListener("touchstart", (e) => {
        touchStartY = e.changedTouches[0].screenY;
    }, false);

    document.addEventListener("touchend", (e) => {
        touchEndY = e.changedTouches[0].screenY;
        handleSwipe();
    }, false);

    function handleSwipe() {
        if (touchStartY - touchEndY > 60 && !sidebar.classList.contains("open")) {
            sidebar.classList.add("open");
            overlay.classList.add("active");
        }
        if (touchEndY - touchStartY > 60 && sidebar.classList.contains("open")) {
            sidebar.classList.remove("open");
            overlay.classList.remove("active");
        }
    }
});

const logoutBtn = document.getElementById("logoutBtn");

logoutBtn.addEventListener("click", function () {
    localStorage.removeItem("isLoggedIn");
    sessionStorage.removeItem("isLoggedIn");
    window.location.href = "../index.html";
});