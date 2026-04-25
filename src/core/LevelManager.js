const PIPE_TYPES = {
    STRAIGHT: 'straight',
    CORNER: 'corner',
    T_SHAPE: 't_shape',
    CROSS: 'cross',
    START: 'start',
    END: 'end'
};

const DIRECTIONS = {
    UP: 0,
    RIGHT: 1,
    DOWN: 2,
    LEFT: 3
};

const LEVELS = [
    {
        level: 1,
        name: '入门',
        gridSize: { rows: 3, cols: 3 },
        startPos: { row: 0, col: 0 },
        endPos: { row: 2, col: 2 },
        pipes: [
            { row: 0, col: 0, type: PIPE_TYPES.START, direction: DIRECTIONS.DOWN, isFixed: true },
            { row: 0, col: 1, type: PIPE_TYPES.STRAIGHT, direction: DIRECTIONS.RIGHT },
            { row: 0, col: 2, type: PIPE_TYPES.CORNER, direction: DIRECTIONS.DOWN },
            { row: 1, col: 0, type: PIPE_TYPES.CORNER, direction: DIRECTIONS.RIGHT },
            { row: 1, col: 1, type: PIPE_TYPES.STRAIGHT, direction: DIRECTIONS.UP },
            { row: 1, col: 2, type: PIPE_TYPES.CORNER, direction: DIRECTIONS.LEFT },
            { row: 2, col: 0, type: PIPE_TYPES.CORNER, direction: DIRECTIONS.UP },
            { row: 2, col: 1, type: PIPE_TYPES.STRAIGHT, direction: DIRECTIONS.RIGHT },
            { row: 2, col: 2, type: PIPE_TYPES.END, direction: DIRECTIONS.LEFT, isFixed: true }
        ]
    },
    {
        level: 2,
        name: '转弯',
        gridSize: { rows: 3, cols: 4 },
        startPos: { row: 0, col: 0 },
        endPos: { row: 2, col: 3 },
        pipes: [
            { row: 0, col: 0, type: PIPE_TYPES.START, direction: DIRECTIONS.RIGHT, isFixed: true },
            { row: 0, col: 1, type: PIPE_TYPES.STRAIGHT, direction: DIRECTIONS.UP },
            { row: 0, col: 2, type: PIPE_TYPES.CORNER, direction: DIRECTIONS.DOWN },
            { row: 0, col: 3, type: PIPE_TYPES.CORNER, direction: DIRECTIONS.LEFT },
            { row: 1, col: 0, type: PIPE_TYPES.CORNER, direction: DIRECTIONS.DOWN },
            { row: 1, col: 1, type: PIPE_TYPES.CORNER, direction: DIRECTIONS.UP },
            { row: 1, col: 2, type: PIPE_TYPES.STRAIGHT, direction: DIRECTIONS.RIGHT },
            { row: 1, col: 3, type: PIPE_TYPES.CORNER, direction: DIRECTIONS.DOWN },
            { row: 2, col: 0, type: PIPE_TYPES.STRAIGHT, direction: DIRECTIONS.UP },
            { row: 2, col: 1, type: PIPE_TYPES.STRAIGHT, direction: DIRECTIONS.RIGHT },
            { row: 2, col: 2, type: PIPE_TYPES.CORNER, direction: DIRECTIONS.UP },
            { row: 2, col: 3, type: PIPE_TYPES.END, direction: DIRECTIONS.UP, isFixed: true }
        ]
    },
    {
        level: 3,
        name: '分支',
        gridSize: { rows: 4, cols: 4 },
        startPos: { row: 0, col: 0 },
        endPos: { row: 3, col: 3 },
        pipes: [
            { row: 0, col: 0, type: PIPE_TYPES.START, direction: DIRECTIONS.RIGHT, isFixed: true },
            { row: 0, col: 1, type: PIPE_TYPES.T_SHAPE, direction: DIRECTIONS.DOWN },
            { row: 0, col: 2, type: PIPE_TYPES.STRAIGHT, direction: DIRECTIONS.UP },
            { row: 0, col: 3, type: PIPE_TYPES.CORNER, direction: DIRECTIONS.DOWN },
            { row: 1, col: 0, type: PIPE_TYPES.CORNER, direction: DIRECTIONS.DOWN },
            { row: 1, col: 1, type: PIPE_TYPES.CORNER, direction: DIRECTIONS.RIGHT },
            { row: 1, col: 2, type: PIPE_TYPES.CORNER, direction: DIRECTIONS.UP },
            { row: 1, col: 3, type: PIPE_TYPES.STRAIGHT, direction: DIRECTIONS.RIGHT },
            { row: 2, col: 0, type: PIPE_TYPES.STRAIGHT, direction: DIRECTIONS.UP },
            { row: 2, col: 1, type: PIPE_TYPES.T_SHAPE, direction: DIRECTIONS.LEFT },
            { row: 2, col: 2, type: PIPE_TYPES.STRAIGHT, direction: DIRECTIONS.DOWN },
            { row: 2, col: 3, type: PIPE_TYPES.CORNER, direction: DIRECTIONS.LEFT },
            { row: 3, col: 0, type: PIPE_TYPES.CORNER, direction: DIRECTIONS.UP },
            { row: 3, col: 1, type: PIPE_TYPES.STRAIGHT, direction: DIRECTIONS.RIGHT },
            { row: 3, col: 2, type: PIPE_TYPES.CORNER, direction: DIRECTIONS.UP },
            { row: 3, col: 3, type: PIPE_TYPES.END, direction: DIRECTIONS.UP, isFixed: true }
        ]
    },
    {
        level: 4,
        name: '迷宫',
        gridSize: { rows: 4, cols: 5 },
        startPos: { row: 0, col: 2 },
        endPos: { row: 3, col: 2 },
        pipes: [
            { row: 0, col: 0, type: PIPE_TYPES.CORNER, direction: DIRECTIONS.DOWN },
            { row: 0, col: 1, type: PIPE_TYPES.STRAIGHT, direction: DIRECTIONS.UP },
            { row: 0, col: 2, type: PIPE_TYPES.START, direction: DIRECTIONS.DOWN, isFixed: true },
            { row: 0, col: 3, type: PIPE_TYPES.CORNER, direction: DIRECTIONS.LEFT },
            { row: 0, col: 4, type: PIPE_TYPES.CORNER, direction: DIRECTIONS.DOWN },
            { row: 1, col: 0, type: PIPE_TYPES.T_SHAPE, direction: DIRECTIONS.RIGHT },
            { row: 1, col: 1, type: PIPE_TYPES.CORNER, direction: DIRECTIONS.UP },
            { row: 1, col: 2, type: PIPE_TYPES.T_SHAPE, direction: DIRECTIONS.LEFT },
            { row: 1, col: 3, type: PIPE_TYPES.STRAIGHT, direction: DIRECTIONS.DOWN },
            { row: 1, col: 4, type: PIPE_TYPES.CORNER, direction: DIRECTIONS.LEFT },
            { row: 2, col: 0, type: PIPE_TYPES.STRAIGHT, direction: DIRECTIONS.UP },
            { row: 2, col: 1, type: PIPE_TYPES.CORNER, direction: DIRECTIONS.RIGHT },
            { row: 2, col: 2, type: PIPE_TYPES.CORNER, direction: DIRECTIONS.DOWN },
            { row: 2, col: 3, type: PIPE_TYPES.T_SHAPE, direction: DIRECTIONS.UP },
            { row: 2, col: 4, type: PIPE_TYPES.CORNER, direction: DIRECTIONS.UP },
            { row: 3, col: 0, type: PIPE_TYPES.CORNER, direction: DIRECTIONS.UP },
            { row: 3, col: 1, type: PIPE_TYPES.STRAIGHT, direction: DIRECTIONS.RIGHT },
            { row: 3, col: 2, type: PIPE_TYPES.END, direction: DIRECTIONS.UP, isFixed: true },
            { row: 3, col: 3, type: PIPE_TYPES.CORNER, direction: DIRECTIONS.LEFT },
            { row: 3, col: 4, type: PIPE_TYPES.STRAIGHT, direction: DIRECTIONS.UP }
        ]
    },
    {
        level: 5,
        name: '复杂',
        gridSize: { rows: 5, cols: 5 },
        startPos: { row: 0, col: 0 },
        endPos: { row: 4, col: 4 },
        pipes: [
            { row: 0, col: 0, type: PIPE_TYPES.START, direction: DIRECTIONS.RIGHT, isFixed: true },
            { row: 0, col: 1, type: PIPE_TYPES.T_SHAPE, direction: DIRECTIONS.DOWN },
            { row: 0, col: 2, type: PIPE_TYPES.STRAIGHT, direction: DIRECTIONS.UP },
            { row: 0, col: 3, type: PIPE_TYPES.CORNER, direction: DIRECTIONS.DOWN },
            { row: 0, col: 4, type: PIPE_TYPES.CORNER, direction: DIRECTIONS.LEFT },
            { row: 1, col: 0, type: PIPE_TYPES.CORNER, direction: DIRECTIONS.DOWN },
            { row: 1, col: 1, type: PIPE_TYPES.CORNER, direction: DIRECTIONS.RIGHT },
            { row: 1, col: 2, type: PIPE_TYPES.T_SHAPE, direction: DIRECTIONS.UP },
            { row: 1, col: 3, type: PIPE_TYPES.STRAIGHT, direction: DIRECTIONS.RIGHT },
            { row: 1, col: 4, type: PIPE_TYPES.CORNER, direction: DIRECTIONS.DOWN },
            { row: 2, col: 0, type: PIPE_TYPES.STRAIGHT, direction: DIRECTIONS.UP },
            { row: 2, col: 1, type: PIPE_TYPES.T_SHAPE, direction: DIRECTIONS.LEFT },
            { row: 2, col: 2, type: PIPE_TYPES.CROSS, direction: DIRECTIONS.UP },
            { row: 2, col: 3, type: PIPE_TYPES.T_SHAPE, direction: DIRECTIONS.DOWN },
            { row: 2, col: 4, type: PIPE_TYPES.STRAIGHT, direction: DIRECTIONS.UP },
            { row: 3, col: 0, type: PIPE_TYPES.CORNER, direction: DIRECTIONS.UP },
            { row: 3, col: 1, type: PIPE_TYPES.STRAIGHT, direction: DIRECTIONS.RIGHT },
            { row: 3, col: 2, type: PIPE_TYPES.T_SHAPE, direction: DIRECTIONS.UP },
            { row: 3, col: 3, type: PIPE_TYPES.CORNER, direction: DIRECTIONS.LEFT },
            { row: 3, col: 4, type: PIPE_TYPES.CORNER, direction: DIRECTIONS.DOWN },
            { row: 4, col: 0, type: PIPE_TYPES.CORNER, direction: DIRECTIONS.RIGHT },
            { row: 4, col: 1, type: PIPE_TYPES.T_SHAPE, direction: DIRECTIONS.UP },
            { row: 4, col: 2, type: PIPE_TYPES.STRAIGHT, direction: DIRECTIONS.UP },
            { row: 4, col: 3, type: PIPE_TYPES.CORNER, direction: DIRECTIONS.UP },
            { row: 4, col: 4, type: PIPE_TYPES.END, direction: DIRECTIONS.UP, isFixed: true }
        ]
    },
    {
        level: 6,
        name: '挑战',
        gridSize: { rows: 5, cols: 6 },
        startPos: { row: 0, col: 3 },
        endPos: { row: 4, col: 2 },
        pipes: [
            { row: 0, col: 0, type: PIPE_TYPES.CORNER, direction: DIRECTIONS.DOWN },
            { row: 0, col: 1, type: PIPE_TYPES.STRAIGHT, direction: DIRECTIONS.UP },
            { row: 0, col: 2, type: PIPE_TYPES.CORNER, direction: DIRECTIONS.DOWN },
            { row: 0, col: 3, type: PIPE_TYPES.START, direction: DIRECTIONS.DOWN, isFixed: true },
            { row: 0, col: 4, type: PIPE_TYPES.T_SHAPE, direction: DIRECTIONS.LEFT },
            { row: 0, col: 5, type: PIPE_TYPES.CORNER, direction: DIRECTIONS.DOWN },
            { row: 1, col: 0, type: PIPE_TYPES.T_SHAPE, direction: DIRECTIONS.RIGHT },
            { row: 1, col: 1, type: PIPE_TYPES.CORNER, direction: DIRECTIONS.UP },
            { row: 1, col: 2, type: PIPE_TYPES.T_SHAPE, direction: DIRECTIONS.UP },
            { row: 1, col: 3, type: PIPE_TYPES.CORNER, direction: DIRECTIONS.RIGHT },
            { row: 1, col: 4, type: PIPE_TYPES.STRAIGHT, direction: DIRECTIONS.DOWN },
            { row: 1, col: 5, type: PIPE_TYPES.CORNER, direction: DIRECTIONS.LEFT },
            { row: 2, col: 0, type: PIPE_TYPES.STRAIGHT, direction: DIRECTIONS.UP },
            { row: 2, col: 1, type: PIPE_TYPES.T_SHAPE, direction: DIRECTIONS.LEFT },
            { row: 2, col: 2, type: PIPE_TYPES.CROSS, direction: DIRECTIONS.UP },
            { row: 2, col: 3, type: PIPE_TYPES.T_SHAPE, direction: DIRECTIONS.DOWN },
            { row: 2, col: 4, type: PIPE_TYPES.CORNER, direction: DIRECTIONS.UP },
            { row: 2, col: 5, type: PIPE_TYPES.STRAIGHT, direction: DIRECTIONS.UP },
            { row: 3, col: 0, type: PIPE_TYPES.CORNER, direction: DIRECTIONS.UP },
            { row: 3, col: 1, type: PIPE_TYPES.STRAIGHT, direction: DIRECTIONS.RIGHT },
            { row: 3, col: 2, type: PIPE_TYPES.T_SHAPE, direction: DIRECTIONS.UP },
            { row: 3, col: 3, type: PIPE_TYPES.CORNER, direction: DIRECTIONS.LEFT },
            { row: 3, col: 4, type: PIPE_TYPES.T_SHAPE, direction: DIRECTIONS.DOWN },
            { row: 3, col: 5, type: PIPE_TYPES.CORNER, direction: DIRECTIONS.LEFT },
            { row: 4, col: 0, type: PIPE_TYPES.CORNER, direction: DIRECTIONS.RIGHT },
            { row: 4, col: 1, type: PIPE_TYPES.CORNER, direction: DIRECTIONS.UP },
            { row: 4, col: 2, type: PIPE_TYPES.END, direction: DIRECTIONS.UP, isFixed: true },
            { row: 4, col: 3, type: PIPE_TYPES.STRAIGHT, direction: DIRECTIONS.UP },
            { row: 4, col: 4, type: PIPE_TYPES.T_SHAPE, direction: DIRECTIONS.UP },
            { row: 4, col: 5, type: PIPE_TYPES.CORNER, direction: DIRECTIONS.UP }
        ]
    },
    {
        level: 7,
        name: '高级',
        gridSize: { rows: 6, cols: 6 },
        startPos: { row: 0, col: 0 },
        endPos: { row: 5, col: 5 },
        pipes: []
    },
    {
        level: 8,
        name: '专家',
        gridSize: { rows: 6, cols: 7 },
        startPos: { row: 0, col: 3 },
        endPos: { row: 5, col: 3 },
        pipes: []
    },
    {
        level: 9,
        name: '大师',
        gridSize: { rows: 7, cols: 7 },
        startPos: { row: 0, col: 0 },
        endPos: { row: 6, col: 6 },
        pipes: []
    },
    {
        level: 10,
        name: '终极',
        gridSize: { rows: 7, cols: 8 },
        startPos: { row: 0, col: 4 },
        endPos: { row: 6, col: 3 },
        pipes: []
    }
];

function generateLevelPipes(levelData) {
    if (levelData.pipes.length > 0) {
        return levelData;
    }
    
    const { rows, cols, startPos, endPos } = levelData;
    const pipes = [];
    
    pipes.push({
        row: startPos.row,
        col: startPos.col,
        type: PIPE_TYPES.START,
        direction: Math.floor(Math.random() * 4),
        isFixed: true
    });
    
    pipes.push({
        row: endPos.row,
        col: endPos.col,
        type: PIPE_TYPES.END,
        direction: Math.floor(Math.random() * 4),
        isFixed: true
    });
    
    const occupiedPositions = new Set();
    occupiedPositions.add(`${startPos.row},${startPos.col}`);
    occupiedPositions.add(`${endPos.row},${endPos.col}`);
    
    const pipeTypeWeights = [
        { type: PIPE_TYPES.STRAIGHT, weight: 40 },
        { type: PIPE_TYPES.CORNER, weight: 35 },
        { type: PIPE_TYPES.T_SHAPE, weight: 20 },
        { type: PIPE_TYPES.CROSS, weight: 5 }
    ];
    
    const totalWeight = pipeTypeWeights.reduce((sum, p) => sum + p.weight, 0);
    
    const getRandomPipeType = () => {
        let random = Math.random() * totalWeight;
        for (const pipeType of pipeTypeWeights) {
            random -= pipeType.weight;
            if (random <= 0) return pipeType.type;
        }
        return PIPE_TYPES.STRAIGHT;
    };
    
    for (let row = 0; row < rows; row++) {
        for (let col = 0; col < cols; col++) {
            const key = `${row},${col}`;
            if (occupiedPositions.has(key)) continue;
            
            pipes.push({
                row,
                col,
                type: getRandomPipeType(),
                direction: Math.floor(Math.random() * 4)
            });
        }
    }
    
    return {
        ...levelData,
        pipes
    };
}

export class LevelManager {
    constructor() {
        this.levels = LEVELS.map(level => generateLevelPipes({ ...level }));
    }

    getLevel(levelNumber) {
        const index = levelNumber - 1;
        if (index < 0 || index >= this.levels.length) {
            return null;
        }
        return { ...this.levels[index] };
    }

    getTotalLevels() {
        return this.levels.length;
    }

    getLevelInfo(levelNumber) {
        const level = this.getLevel(levelNumber);
        if (!level) return null;
        
        return {
            level: level.level,
            name: level.name,
            gridSize: level.gridSize,
            difficulty: this.getDifficultyLevel(levelNumber)
        };
    }

    getDifficultyLevel(levelNumber) {
        if (levelNumber <= 3) return 'easy';
        if (levelNumber <= 6) return 'medium';
        return 'hard';
    }

    getAllLevelsInfo() {
        const infos = [];
        for (let i = 1; i <= this.getTotalLevels(); i++) {
            const info = this.getLevelInfo(i);
            if (info) infos.push(info);
        }
        return infos;
    }

    createRandomizedLevel(levelData) {
        const randomized = { ...levelData };
        
        randomized.pipes = levelData.pipes.map(pipe => {
            if (pipe.isFixed) {
                return { ...pipe };
            }
            
            const rotations = Math.floor(Math.random() * 4);
            let newDirection = (pipe.direction + rotations) % 4;
            
            return {
                ...pipe,
                direction: newDirection
            };
        });
        
        return randomized;
    }

    static get PIPE_TYPES() {
        return PIPE_TYPES;
    }

    static get DIRECTIONS() {
        return DIRECTIONS;
    }
}
