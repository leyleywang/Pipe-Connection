const STORAGE_KEY = 'pipe_connection_game';

const DEFAULT_GAME_DATA = {
    score: 0,
    completedLevels: [],
    unlockedThemes: ['farm'],
    currentTheme: 'farm',
    lastPlayed: null,
    dailyTasks: {
        date: null,
        completed: [],
        progress: {}
    }
};

export class Storage {
    constructor() {
        this.gameData = null;
    }

    async init() {
        try {
            const saved = localStorage.getItem(STORAGE_KEY);
            if (saved) {
                this.gameData = this.validateAndUpgrade(JSON.parse(saved));
            } else {
                this.gameData = { ...DEFAULT_GAME_DATA };
            }
            this.save();
        } catch (error) {
            console.error('Storage初始化失败:', error);
            this.gameData = { ...DEFAULT_GAME_DATA };
        }
    }

    validateAndUpgrade(data) {
        const result = { ...DEFAULT_GAME_DATA };
        
        if (data.score !== undefined) {
            result.score = Math.max(0, data.score);
        }
        
        if (Array.isArray(data.completedLevels)) {
            result.completedLevels = data.completedLevels.filter(l => typeof l === 'number' && l > 0);
        }
        
        if (Array.isArray(data.unlockedThemes)) {
            result.unlockedThemes = data.unlockedThemes.filter(t => typeof t === 'string');
        }
        
        if (data.currentTheme && typeof data.currentTheme === 'string') {
            result.currentTheme = data.currentTheme;
        }
        
        if (data.dailyTasks) {
            result.dailyTasks = {
                date: data.dailyTasks.date || null,
                completed: Array.isArray(data.dailyTasks.completed) ? data.dailyTasks.completed : [],
                progress: typeof data.dailyTasks.progress === 'object' ? data.dailyTasks.progress : {}
            };
        }
        
        return result;
    }

    save() {
        try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(this.gameData));
        } catch (error) {
            console.error('保存游戏数据失败:', error);
        }
    }

    getScore() {
        return this.gameData.score;
    }

    addScore(amount) {
        this.gameData.score = Math.max(0, this.gameData.score + amount);
        this.save();
    }

    subtractScore(amount) {
        this.gameData.score = Math.max(0, this.gameData.score - amount);
        this.save();
    }

    isLevelCompleted(levelNumber) {
        return this.gameData.completedLevels.includes(levelNumber);
    }

    completeLevel(levelNumber) {
        if (!this.isLevelCompleted(levelNumber)) {
            this.gameData.completedLevels.push(levelNumber);
            this.gameData.completedLevels.sort((a, b) => a - b);
            
            this.checkThemeUnlocks();
            this.save();
        }
    }

    getCompletedLevels() {
        return [...this.gameData.completedLevels];
    }

    getHighestUnlockedLevel() {
        const completed = this.getCompletedLevels();
        if (completed.length === 0) return 1;
        return Math.max(...completed) + 1;
    }

    isThemeUnlocked(themeId) {
        return this.gameData.unlockedThemes.includes(themeId);
    }

    unlockTheme(themeId) {
        if (!this.isThemeUnlocked(themeId)) {
            this.gameData.unlockedThemes.push(themeId);
            this.save();
        }
    }

    checkThemeUnlocks() {
        const completed = this.getCompletedLevels();
        const totalCompleted = completed.length;
        
        if (totalCompleted >= 3 && !this.isThemeUnlocked('city')) {
            this.unlockTheme('city');
        }
        
        if (totalCompleted >= 7 && !this.isThemeUnlocked('factory')) {
            this.unlockTheme('factory');
        }
    }

    getCurrentTheme() {
        return this.gameData.currentTheme;
    }

    setCurrentTheme(themeId) {
        if (this.isThemeUnlocked(themeId)) {
            this.gameData.currentTheme = themeId;
            this.save();
            return true;
        }
        return false;
    }

    getUnlockedThemes() {
        return [...this.gameData.unlockedThemes];
    }

    getDailyTasks() {
        const today = this.getTodayString();
        
        if (this.gameData.dailyTasks.date !== today) {
            this.gameData.dailyTasks = {
                date: today,
                completed: [],
                progress: {}
            };
            this.save();
        }
        
        return {
            ...this.gameData.dailyTasks,
            tasks: this.generateDailyTasks()
        };
    }

    generateDailyTasks() {
        return [
            {
                id: 'complete_1',
                title: '完成1个关卡',
                reward: 50,
                type: 'complete',
                target: 1
            },
            {
                id: 'complete_3',
                title: '完成3个关卡',
                reward: 150,
                type: 'complete',
                target: 3
            },
            {
                id: 'no_hint',
                title: '不使用提示完成1个关卡',
                reward: 100,
                type: 'no_hint',
                target: 1
            },
            {
                id: 'efficient',
                title: '用少于10步完成1个关卡',
                reward: 100,
                type: 'efficient',
                target: 1
            }
        ];
    }

    getTodayString() {
        const now = new Date();
        return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
    }

    updateDailyTaskProgress(taskType, value = 1) {
        const dailyData = this.getDailyTasks();
        
        if (!this.gameData.dailyTasks.progress[taskType]) {
            this.gameData.dailyTasks.progress[taskType] = 0;
        }
        this.gameData.dailyTasks.progress[taskType] += value;
        this.save();
    }

    completeDailyTask(taskId) {
        if (!this.gameData.dailyTasks.completed.includes(taskId)) {
            this.gameData.dailyTasks.completed.push(taskId);
            this.save();
        }
    }

    isDailyTaskCompleted(taskId) {
        return this.gameData.dailyTasks.completed.includes(taskId);
    }

    getTaskProgress(taskType) {
        return this.gameData.dailyTasks.progress[taskType] || 0;
    }

    reset() {
        this.gameData = { ...DEFAULT_GAME_DATA };
        this.save();
    }
}
