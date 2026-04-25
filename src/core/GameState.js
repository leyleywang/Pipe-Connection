import { Storage } from '../utils/Storage.js';

export class GameState {
    constructor(storage) {
        this.storage = storage;
        this._score = storage.getScore();
        this._completedLevels = storage.getCompletedLevels();
        this._unlockedThemes = storage.getUnlockedThemes();
        this._currentTheme = storage.getCurrentTheme();
        
        this.usedHintThisLevel = false;
        this.movesThisLevel = 0;
    }

    get score() {
        return this._score;
    }

    addScore(amount) {
        this._score = Math.max(0, this._score + amount);
        this.storage.addScore(amount);
    }

    subtractScore(amount) {
        this._score = Math.max(0, this._score - amount);
        this.storage.subtractScore(amount);
    }

    get completedLevels() {
        return [...this._completedLevels];
    }

    isLevelCompleted(levelNumber) {
        return this._completedLevels.includes(levelNumber);
    }

    completeLevel(levelNumber) {
        if (!this.isLevelCompleted(levelNumber)) {
            this._completedLevels.push(levelNumber);
            this._completedLevels.sort((a, b) => a - b);
            this.storage.completeLevel(levelNumber);
            
            this.checkThemeUnlocks();
        }
    }

    getHighestUnlockedLevel() {
        return this.storage.getHighestUnlockedLevel();
    }

    get unlockedThemes() {
        return [...this._unlockedThemes];
    }

    isThemeUnlocked(themeId) {
        return this._unlockedThemes.includes(themeId);
    }

    unlockTheme(themeId) {
        if (!this.isThemeUnlocked(themeId)) {
            this._unlockedThemes.push(themeId);
            this.storage.unlockTheme(themeId);
        }
    }

    checkThemeUnlocks() {
        const totalCompleted = this._completedLevels.length;
        
        if (totalCompleted >= 3 && !this.isThemeUnlocked('city')) {
            this.unlockTheme('city');
        }
        
        if (totalCompleted >= 7 && !this.isThemeUnlocked('factory')) {
            this.unlockTheme('factory');
        }
    }

    get currentTheme() {
        return this._currentTheme;
    }

    set currentTheme(themeId) {
        if (this.isThemeUnlocked(themeId)) {
            this._currentTheme = themeId;
            this.storage.setCurrentTheme(themeId);
        }
    }

    startLevel() {
        this.usedHintThisLevel = false;
        this.movesThisLevel = 0;
    }

    useHint() {
        this.usedHintThisLevel = true;
    }

    addMove() {
        this.movesThisLevel++;
    }

    checkDailyTasks(completedLevel) {
        const dailyData = this.storage.getDailyTasks();
        
        this.storage.updateDailyTaskProgress('complete', 1);
        
        if (!this.usedHintThisLevel) {
            this.storage.updateDailyTaskProgress('no_hint', 1);
        }
        
        if (this.movesThisLevel < 10) {
            this.storage.updateDailyTaskProgress('efficient', 1);
        }
        
        this.checkDailyTaskCompletion();
    }

    checkDailyTaskCompletion() {
        const dailyData = this.storage.getDailyTasks();
        const tasks = dailyData.tasks;
        
        for (const task of tasks) {
            if (this.storage.isDailyTaskCompleted(task.id)) continue;
            
            const progress = this.storage.getTaskProgress(task.type);
            if (progress >= task.target) {
                this.storage.completeDailyTask(task.id);
                this.addScore(task.reward);
                console.log(`任务完成: ${task.title}, 获得 ${task.reward} 积分`);
            }
        }
    }

    getDailyTasks() {
        const dailyData = this.storage.getDailyTasks();
        return dailyData.tasks.map(task => ({
            ...task,
            progress: this.storage.getTaskProgress(task.type),
            completed: this.storage.isDailyTaskCompleted(task.id)
        }));
    }

    getCompletedCount() {
        return this._completedLevels.length;
    }
}
