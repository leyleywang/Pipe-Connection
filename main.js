import { WebGLRenderer } from './src/renderer/WebGLRenderer.js';
import { GameState } from './src/core/GameState.js';
import { LevelManager } from './src/core/LevelManager.js';
import { UIManager } from './src/ui/UIManager.js';
import { PipeFactory } from './src/models/PipeFactory.js';
import { ConnectionSolver } from './src/core/ConnectionSolver.js';
import { Storage } from './src/utils/Storage.js';

class PipeConnectionGame {
    constructor() {
        this.canvas = document.getElementById('gameCanvas');
        this.renderer = null;
        this.gameState = null;
        this.levelManager = null;
        this.uiManager = null;
        this.pipeFactory = null;
        this.connectionSolver = null;
        this.storage = null;
        
        this.isInitialized = false;
        this.isPaused = false;
        this.currentLevel = 1;
        this.moves = 0;
        
        this.animationFrameId = null;
        this.lastTime = 0;
        
        this.init();
    }
    
    async init() {
        try {
            this.storage = new Storage();
            await this.storage.init();
            
            this.renderer = new WebGLRenderer(this.canvas);
            await this.renderer.init();
            
            this.gameState = new GameState(this.storage);
            this.levelManager = new LevelManager();
            this.pipeFactory = new PipeFactory(this.renderer);
            this.connectionSolver = new ConnectionSolver();
            this.uiManager = new UIManager(this);
            
            this.setupEventListeners();
            this.resize();
            
            this.isInitialized = true;
            this.showMainMenu();
            
            this.startGameLoop();
            
            console.log('游戏初始化完成!');
        } catch (error) {
            console.error('游戏初始化失败:', error);
            this.showError('游戏初始化失败，请刷新页面重试');
        }
    }
    
    setupEventListeners() {
        window.addEventListener('resize', () => this.resize());
        
        this.canvas.addEventListener('click', (e) => this.handleCanvasClick(e));
        this.canvas.addEventListener('touchstart', (e) => this.handleCanvasTouch(e));
    }
    
    resize() {
        const dpr = window.devicePixelRatio || 1;
        const rect = this.canvas.getBoundingClientRect();
        
        this.canvas.width = rect.width * dpr;
        this.canvas.height = rect.height * dpr;
        
        if (this.renderer) {
            this.renderer.resize(this.canvas.width, this.canvas.height);
        }
    }
    
    startGameLoop() {
        const gameLoop = (timestamp) => {
            const deltaTime = (timestamp - this.lastTime) / 1000;
            this.lastTime = timestamp;
            
            if (!this.isPaused) {
                this.update(deltaTime);
            }
            
            this.render();
            
            this.animationFrameId = requestAnimationFrame(gameLoop);
        };
        
        this.animationFrameId = requestAnimationFrame(gameLoop);
    }
    
    update(deltaTime) {
        if (this.renderer) {
            this.renderer.update(deltaTime);
        }
    }
    
    render() {
        if (this.renderer) {
            this.renderer.render();
        }
    }
    
    showMainMenu() {
        this.uiManager.showMainMenu();
        this.renderer.showMenuScene();
    }
    
    startLevel(levelNumber) {
        this.currentLevel = levelNumber;
        this.moves = 0;
        this.isPaused = false;
        
        const levelData = this.levelManager.getLevel(levelNumber);
        if (!levelData) {
            this.showError('关卡数据不存在');
            return;
        }
        
        const pipes = this.pipeFactory.createPipesFromLevel(levelData);
        this.connectionSolver.setPipes(pipes, levelData.startPos, levelData.endPos);
        
        this.renderer.loadLevel(pipes, levelData);
        this.uiManager.showGameScreen();
        this.uiManager.updateMoves(0);
        this.uiManager.updateCurrentLevel(levelNumber);
        this.uiManager.updateGameScore(this.gameState.score);
    }
    
    handleCanvasClick(event) {
        if (!this.isInitialized || this.isPaused) return;
        
        const rect = this.canvas.getBoundingClientRect();
        const x = (event.clientX - rect.left) / rect.width * 2 - 1;
        const y = -((event.clientY - rect.top) / rect.height * 2 - 1);
        
        console.log(`点击位置 - screenX: ${event.clientX}, screenY: ${event.clientY}`);
        console.log(`NDC坐标 - x: ${x.toFixed(3)}, y: ${y.toFixed(3)}`);
        console.log(`水管数量: ${this.renderer.pipes.length}`);
        
        const clickedPipe = this.renderer.getPipeAtPosition(x, y);
        if (clickedPipe) {
            console.log('检测到点击水管:', clickedPipe.type, 'at row:', clickedPipe.row, 'col:', clickedPipe.col);
            this.rotatePipe(clickedPipe);
        } else {
            console.log('未检测到水管');
        }
    }
    
    handleCanvasTouch(event) {
        event.preventDefault();
        const touch = event.touches[0];
        this.handleCanvasClick({ clientX: touch.clientX, clientY: touch.clientY });
    }
    
    rotatePipe(pipe) {
        if (!pipe || pipe.isFixed) return;
        
        pipe.rotate();
        this.moves++;
        this.uiManager.updateMoves(this.moves);
        
        if (this.connectionSolver.checkConnection()) {
            this.onLevelComplete();
        }
    }
    
    onLevelComplete() {
        const baseScore = 100;
        const moveBonus = Math.max(0, 50 - this.moves * 2);
        const totalEarned = baseScore + moveBonus;
        
        this.gameState.addScore(totalEarned);
        this.gameState.completeLevel(this.currentLevel);
        
        this.renderer.showVictoryAnimation();
        
        this.uiManager.showVictory({
            moves: this.moves,
            earnedScore: totalEarned,
            totalScore: this.gameState.score,
            isLastLevel: this.currentLevel >= this.levelManager.getTotalLevels()
        });
        
        this.gameState.checkDailyTasks(this.currentLevel);
    }
    
    pauseGame() {
        this.isPaused = true;
        this.uiManager.showPauseMenu();
    }
    
    resumeGame() {
        this.isPaused = false;
        this.uiManager.showGameScreen();
    }
    
    resetLevel() {
        this.startLevel(this.currentLevel);
    }
    
    useHint() {
        const hintCost = 10;
        if (this.gameState.score < hintCost) {
            this.showMessage('积分不足，无法使用提示', 'warning');
            return;
        }
        
        const hintPipe = this.connectionSolver.getHintPipe();
        if (!hintPipe) {
            this.showMessage('所有水管都已正确连接', 'success');
            return;
        }
        
        this.gameState.subtractScore(hintCost);
        this.uiManager.updateGameScore(this.gameState.score);
        
        this.renderer.highlightPipe(hintPipe);
        this.showMessage(`提示: 旋转该水管到正确角度`, 'info');
    }
    
    usePreview() {
        const previewCost = 50;
        if (this.gameState.score < previewCost) {
            this.showMessage('积分不足，无法使用预览', 'warning');
            return;
        }
        
        this.gameState.subtractScore(previewCost);
        this.uiManager.updateGameScore(this.gameState.score);
        
        this.renderer.showWaterFlowPreview();
        this.showMessage('水流预览已显示', 'info');
    }
    
    showMessage(text, type = 'info') {
        this.uiManager.showMessage(text, type);
    }
    
    showError(text) {
        this.uiManager.showMessage(text, 'error');
    }
    
    getGameState() {
        return this.gameState;
    }
    
    getLevelManager() {
        return this.levelManager;
    }
    
    getStorage() {
        return this.storage;
    }
    
    destroy() {
        if (this.animationFrameId) {
            cancelAnimationFrame(this.animationFrameId);
        }
        if (this.renderer) {
            this.renderer.destroy();
        }
    }
}

window.addEventListener('DOMContentLoaded', () => {
    new PipeConnectionGame();
});