export class UIManager {
    constructor(game) {
        this.game = game;
        
        this.elements = this.getElements();
        this.bindEvents();
        
        this.messageTimeout = null;
    }

    getElements() {
        return {
            mainMenu: document.getElementById('main-menu'),
            levelSelect: document.getElementById('level-select'),
            themeSelect: document.getElementById('theme-select'),
            dailyTasks: document.getElementById('daily-tasks'),
            gameScreen: document.getElementById('game-screen'),
            pauseMenu: document.getElementById('pause-menu'),
            winModal: document.getElementById('win-modal'),
            
            startBtn: document.getElementById('start-btn'),
            levelsBtn: document.getElementById('levels-btn'),
            themesBtn: document.getElementById('themes-btn'),
            dailyBtn: document.getElementById('daily-btn'),
            backToMenu: document.getElementById('back-to-menu'),
            backFromThemes: document.getElementById('back-from-themes'),
            backFromDaily: document.getElementById('back-from-daily'),
            
            pauseBtn: document.getElementById('pause-btn'),
            hintBtn: document.getElementById('hint-btn'),
            previewBtn: document.getElementById('preview-btn'),
            resetBtn: document.getElementById('reset-btn'),
            
            resumeBtn: document.getElementById('resume-btn'),
            restartBtn: document.getElementById('restart-btn'),
            quitBtn: document.getElementById('quit-btn'),
            
            nextLevelBtn: document.getElementById('next-level-btn'),
            winQuitBtn: document.getElementById('win-quit-btn'),
            
            scoreDisplay: document.getElementById('score-display'),
            completedDisplay: document.getElementById('completed-display'),
            currentLevel: document.getElementById('current-level'),
            movesDisplay: document.getElementById('moves-display'),
            gameScore: document.getElementById('game-score'),
            winMoves: document.getElementById('win-moves'),
            winScore: document.getElementById('win-score'),
            winTotalScore: document.getElementById('win-total-score'),
            
            levelGrid: document.getElementById('level-grid'),
            themeGrid: document.getElementById('theme-grid'),
            taskList: document.getElementById('task-list'),
            
            messageToast: document.getElementById('message-toast')
        };
    }

    bindEvents() {
        const { elements } = this;
        
        elements.startBtn.addEventListener('click', () => this.onStartGame());
        elements.levelsBtn.addEventListener('click', () => this.onShowLevelSelect());
        elements.themesBtn.addEventListener('click', () => this.onShowThemeSelect());
        elements.dailyBtn.addEventListener('click', () => this.onShowDailyTasks());
        elements.backToMenu.addEventListener('click', () => this.onShowMainMenu());
        elements.backFromThemes.addEventListener('click', () => this.onShowMainMenu());
        elements.backFromDaily.addEventListener('click', () => this.onShowMainMenu());
        
        elements.pauseBtn.addEventListener('click', () => this.onPause());
        elements.hintBtn.addEventListener('click', () => this.onHint());
        elements.previewBtn.addEventListener('click', () => this.onPreview());
        elements.resetBtn.addEventListener('click', () => this.onReset());
        
        elements.resumeBtn.addEventListener('click', () => this.onResume());
        elements.restartBtn.addEventListener('click', () => this.onRestart());
        elements.quitBtn.addEventListener('click', () => this.onQuit());
        
        elements.nextLevelBtn.addEventListener('click', () => this.onNextLevel());
        elements.winQuitBtn.addEventListener('click', () => this.onWinQuit());
    }

    onStartGame() {
        const gameState = this.game.getGameState();
        const levelManager = this.game.getLevelManager();
        const highestLevel = gameState.getHighestUnlockedLevel();
        const maxLevel = levelManager.getTotalLevels();
        
        const startLevel = Math.min(highestLevel, maxLevel);
        this.game.startLevel(startLevel);
    }

    onShowLevelSelect() {
        this.showLevelSelect();
        this.renderLevelGrid();
    }

    onShowThemeSelect() {
        this.showThemeSelect();
        this.renderThemeGrid();
    }

    onShowDailyTasks() {
        this.showDailyTasks();
        this.renderTaskList();
    }

    onShowMainMenu() {
        this.showMainMenu();
        this.updatePlayerInfo();
    }

    onPause() {
        this.game.pauseGame();
    }

    onResume() {
        this.game.resumeGame();
    }

    onReset() {
        this.game.resetLevel();
    }

    onRestart() {
        this.game.resumeGame();
        this.game.resetLevel();
    }

    onQuit() {
        this.game.resumeGame();
        this.showMainMenu();
    }

    onHint() {
        this.game.useHint();
    }

    onPreview() {
        this.game.usePreview();
    }

    onNextLevel() {
        const levelManager = this.game.getLevelManager();
        const currentLevel = this.game.currentLevel;
        const nextLevel = currentLevel + 1;
        
        if (nextLevel <= levelManager.getTotalLevels()) {
            this.hideWinModal();
            this.game.startLevel(nextLevel);
        } else {
            this.showMessage('恭喜通关所有关卡！', 'success');
            this.onWinQuit();
        }
    }

    onWinQuit() {
        this.hideWinModal();
        this.showMainMenu();
        this.updatePlayerInfo();
    }

    showMainMenu() {
        this.hideAllScreens();
        this.elements.mainMenu.classList.remove('hidden');
        this.updatePlayerInfo();
    }

    showLevelSelect() {
        this.hideAllScreens();
        this.elements.levelSelect.classList.remove('hidden');
    }

    showThemeSelect() {
        this.hideAllScreens();
        this.elements.themeSelect.classList.remove('hidden');
    }

    showDailyTasks() {
        this.hideAllScreens();
        this.elements.dailyTasks.classList.remove('hidden');
    }

    showGameScreen() {
        this.hideAllScreens();
        this.elements.gameScreen.classList.remove('hidden');
    }

    showPauseMenu() {
        this.elements.pauseMenu.classList.remove('hidden');
    }

    hidePauseMenu() {
        this.elements.pauseMenu.classList.add('hidden');
    }

    showVictory(data) {
        this.elements.winMoves.textContent = data.moves;
        this.elements.winScore.textContent = `+${data.earnedScore}`;
        this.elements.winTotalScore.textContent = data.totalScore;
        
        if (data.isLastLevel) {
            this.elements.nextLevelBtn.textContent = '重新开始';
        } else {
            this.elements.nextLevelBtn.textContent = '下一关';
        }
        
        this.elements.winModal.classList.remove('hidden');
    }

    hideWinModal() {
        this.elements.winModal.classList.add('hidden');
    }

    hideAllScreens() {
        this.elements.mainMenu.classList.add('hidden');
        this.elements.levelSelect.classList.add('hidden');
        this.elements.themeSelect.classList.add('hidden');
        this.elements.dailyTasks.classList.add('hidden');
        this.elements.gameScreen.classList.add('hidden');
        this.elements.pauseMenu.classList.add('hidden');
    }

    updatePlayerInfo() {
        const gameState = this.game.getGameState();
        const levelManager = this.game.getLevelManager();
        
        this.elements.scoreDisplay.textContent = gameState.score;
        this.elements.completedDisplay.textContent = `${gameState.getCompletedCount()}/${levelManager.getTotalLevels()}`;
    }

    updateMoves(moves) {
        this.elements.movesDisplay.textContent = `操作: ${moves}`;
    }

    updateCurrentLevel(level) {
        this.elements.currentLevel.textContent = level;
    }

    updateGameScore(score) {
        this.elements.gameScore.textContent = score;
    }

    renderLevelGrid() {
        const gameState = this.game.getGameState();
        const levelManager = this.game.getLevelManager();
        const levelsInfo = levelManager.getAllLevelsInfo();
        const completedLevels = gameState.getCompletedLevels();
        const highestUnlocked = gameState.getHighestUnlockedLevel();
        
        const grid = this.elements.levelGrid;
        grid.innerHTML = '';
        
        for (const levelInfo of levelsInfo) {
            const levelNum = levelInfo.level;
            const isCompleted = completedLevels.includes(levelNum);
            const isUnlocked = levelNum <= highestUnlocked;
            
            const item = document.createElement('div');
            item.className = `level-item ${isCompleted ? 'completed' : ''} ${!isUnlocked ? 'locked' : ''}`;
            item.dataset.level = levelNum;
            
            if (isUnlocked) {
                item.innerHTML = `
                    <span class="level-number">${levelNum}</span>
                    ${isCompleted ? '<span class="level-stars">⭐⭐⭐</span>' : ''}
                `;
                item.addEventListener('click', () => {
                    this.game.startLevel(levelNum);
                });
            } else {
                item.innerHTML = `<span class="level-lock">🔒</span>`;
            }
            
            grid.appendChild(item);
        }
    }

    renderThemeGrid() {
        const gameState = this.game.getGameState();
        const unlockedThemes = gameState.getUnlockedThemes();
        const currentTheme = gameState.currentTheme;
        
        const themeItems = this.elements.themeGrid.querySelectorAll('.theme-item');
        
        themeItems.forEach(item => {
            const themeId = item.dataset.theme;
            const isUnlocked = unlockedThemes.includes(themeId);
            const isSelected = themeId === currentTheme;
            
            if (isUnlocked) {
                item.classList.remove('locked');
                if (item.querySelector('.theme-lock')) {
                    item.querySelector('.theme-lock').style.display = 'none';
                }
                
                if (isSelected) {
                    item.classList.add('selected');
                } else {
                    item.classList.remove('selected');
                }
                
                item.addEventListener('click', () => {
                    this.selectTheme(themeId);
                });
            } else {
                item.classList.add('locked');
            }
        });
    }

    selectTheme(themeId) {
        const gameState = this.game.getGameState();
        
        if (gameState.isThemeUnlocked(themeId)) {
            gameState.currentTheme = themeId;
            this.showMessage(`已切换到${this.getThemeName(themeId)}主题`, 'success');
            this.renderThemeGrid();
        } else {
            this.showMessage('该主题尚未解锁，继续通关更多关卡吧！', 'warning');
        }
    }

    getThemeName(themeId) {
        const names = {
            city: '城市',
            farm: '农场',
            factory: '工厂'
        };
        return names[themeId] || themeId;
    }

    renderTaskList() {
        const gameState = this.game.getGameState();
        const tasks = gameState.getDailyTasks();
        
        const list = this.elements.taskList;
        list.innerHTML = '';
        
        for (const task of tasks) {
            const item = document.createElement('div');
            item.className = `task-item ${task.completed ? 'completed' : ''}`;
            
            const progress = Math.min(task.progress, task.target);
            const percentage = Math.floor((progress / task.target) * 100);
            
            item.innerHTML = `
                <div class="task-checkbox">
                    <span class="task-checkmark">✓</span>
                </div>
                <div class="task-content">
                    <div class="task-title">${task.title}</div>
                    <div class="task-progress">进度: ${progress}/${task.target} (${percentage}%)</div>
                </div>
                <div class="task-reward">+${task.reward} ⭐</div>
            `;
            
            list.appendChild(item);
        }
    }

    showMessage(text, type = 'info') {
        const toast = this.elements.messageToast;
        
        if (this.messageTimeout) {
            clearTimeout(this.messageTimeout);
        }
        
        toast.textContent = text;
        toast.className = `message-toast ${type}`;
        
        toast.classList.add('show');
        
        this.messageTimeout = setTimeout(() => {
            toast.classList.remove('show');
            setTimeout(() => {
                toast.classList.add('hidden');
            }, 300);
        }, 3000);
    }

    update() {
        this.updatePlayerInfo();
    }
}
