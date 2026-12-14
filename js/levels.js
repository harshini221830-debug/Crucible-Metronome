
const LEVELS = [
    {
        id: 1,
        name: "The First Forge",
        difficulty: "Easy",
        theme: "#d85b18",
        speed: 1,
        platforms: 3,
        hazards: 0
    },
    {
        id: 2,
        name: "Shifting Platforms",
        difficulty: "Easy",
        theme: "#e47720",
        speed: 1.2,
        platforms: 4,
        hazards: 1
    },
    {
        id: 3,
        name: "Gear Furnace",
        difficulty: "Medium",
        theme: "#a94b20",
        speed: 1.5,
        platforms: 5,
        hazards: 2
    },
    {
        id: 4,
        name: "Molten Bridge",
        difficulty: "Medium",
        theme: "#f05b16",
        speed: 1.8,
        platforms: 5,
        hazards: 3
    },
    {
        id: 5,
        name: "Gravity Collapse",
        difficulty: "Hard",
        theme: "#9b321b",
        speed: 2.1,
        platforms: 6,
        hazards: 3
    },
    {
        id: 6,
        name: "Split Furnace",
        difficulty: "Hard",
        theme: "#c04418",
        speed: 2.4,
        platforms: 7,
        hazards: 4
    },
    {
        id: 7,
        name: "Crucible Storm",
        difficulty: "Very Hard",
        theme: "#812b20",
        speed: 2.8,
        platforms: 8,
        hazards: 5
    },
    {
        id: 8,
        name: "The Final Metronome",
        difficulty: "Extreme",
        theme: "#ff3d0b",
        speed: 3.2,
        platforms: 9,
        hazards: 6
    }
];

// Save unlocked progress in the browser
let currentLevel = 0;

let unlockedLevel = Math.max(
    1,
    Math.min(
        8,
        Number(localStorage.getItem("crucibleUnlocked")) || 1
    )
);

function getCurrentLevel() {
    return LEVELS[currentLevel];
}

function selectLevel(levelNumber) {
    if (
        levelNumber < 1 ||
        levelNumber > 8 ||
        levelNumber > unlockedLevel
    ) {
        return false;
    }

    currentLevel = levelNumber - 1;
    return true;
}

function completeCurrentLevel() {
    if (currentLevel < 7) {
        unlockedLevel = Math.max(
            unlockedLevel,
            currentLevel + 2
        );

        localStorage.setItem(
            "crucibleUnlocked",
            unlockedLevel
        );

        return true;
    }

    return false;
}

function getUnlockedLevel() {
    return unlockedLevel;
}
