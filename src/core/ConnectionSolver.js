const DIRECTIONS = {
    UP: 0,
    RIGHT: 1,
    DOWN: 2,
    LEFT: 3
};

const OPPOSITE_DIRECTION = {
    [DIRECTIONS.UP]: DIRECTIONS.DOWN,
    [DIRECTIONS.RIGHT]: DIRECTIONS.LEFT,
    [DIRECTIONS.DOWN]: DIRECTIONS.UP,
    [DIRECTIONS.LEFT]: DIRECTIONS.RIGHT
};

const DIRECTION_OFFSET = {
    [DIRECTIONS.UP]: { row: -1, col: 0 },
    [DIRECTIONS.RIGHT]: { row: 0, col: 1 },
    [DIRECTIONS.DOWN]: { row: 1, col: 0 },
    [DIRECTIONS.LEFT]: { row: 0, col: -1 }
};

const PIPE_CONNECTIONS = {
    straight: {
        0: [DIRECTIONS.UP, DIRECTIONS.DOWN],
        1: [DIRECTIONS.LEFT, DIRECTIONS.RIGHT],
        2: [DIRECTIONS.UP, DIRECTIONS.DOWN],
        3: [DIRECTIONS.LEFT, DIRECTIONS.RIGHT]
    },
    corner: {
        0: [DIRECTIONS.UP, DIRECTIONS.RIGHT],
        1: [DIRECTIONS.RIGHT, DIRECTIONS.DOWN],
        2: [DIRECTIONS.DOWN, DIRECTIONS.LEFT],
        3: [DIRECTIONS.LEFT, DIRECTIONS.UP]
    },
    t_shape: {
        0: [DIRECTIONS.LEFT, DIRECTIONS.UP, DIRECTIONS.RIGHT],
        1: [DIRECTIONS.UP, DIRECTIONS.RIGHT, DIRECTIONS.DOWN],
        2: [DIRECTIONS.RIGHT, DIRECTIONS.DOWN, DIRECTIONS.LEFT],
        3: [DIRECTIONS.DOWN, DIRECTIONS.LEFT, DIRECTIONS.UP]
    },
    cross: {
        0: [DIRECTIONS.UP, DIRECTIONS.RIGHT, DIRECTIONS.DOWN, DIRECTIONS.LEFT],
        1: [DIRECTIONS.UP, DIRECTIONS.RIGHT, DIRECTIONS.DOWN, DIRECTIONS.LEFT],
        2: [DIRECTIONS.UP, DIRECTIONS.RIGHT, DIRECTIONS.DOWN, DIRECTIONS.LEFT],
        3: [DIRECTIONS.UP, DIRECTIONS.RIGHT, DIRECTIONS.DOWN, DIRECTIONS.LEFT]
    },
    start: {
        0: [DIRECTIONS.UP],
        1: [DIRECTIONS.RIGHT],
        2: [DIRECTIONS.DOWN],
        3: [DIRECTIONS.LEFT]
    },
    end: {
        0: [DIRECTIONS.UP],
        1: [DIRECTIONS.RIGHT],
        2: [DIRECTIONS.DOWN],
        3: [DIRECTIONS.LEFT]
    }
};

export class ConnectionSolver {
    constructor() {
        this.pipes = [];
        this.pipeMap = new Map();
        this.startPos = null;
        this.endPos = null;
        this.connectedPath = [];
    }

    setPipes(pipes, startPos, endPos) {
        this.pipes = pipes;
        this.startPos = startPos;
        this.endPos = endPos;
        this.connectedPath = [];
        
        this.pipeMap.clear();
        for (const pipe of pipes) {
            const key = `${pipe.row},${pipe.col}`;
            this.pipeMap.set(key, pipe);
        }
    }

    getPipeConnections(pipe) {
        if (!pipe) return [];
        
        const connections = PIPE_CONNECTIONS[pipe.type];
        if (!connections) return [];
        
        return connections[pipe.direction] || [];
    }

    hasConnection(pipe, direction) {
        const connections = this.getPipeConnections(pipe);
        return connections.includes(direction);
    }

    getNeighbor(pipe, direction) {
        const offset = DIRECTION_OFFSET[direction];
        if (!offset) return null;
        
        const neighborRow = pipe.row + offset.row;
        const neighborCol = pipe.col + offset.col;
        const key = `${neighborRow},${neighborCol}`;
        
        return this.pipeMap.get(key) || null;
    }

    checkConnection() {
        this.connectedPath = [];
        
        if (!this.startPos || !this.endPos) {
            return false;
        }
        
        const startKey = `${this.startPos.row},${this.startPos.col}`;
        const startPipe = this.pipeMap.get(startKey);
        
        if (!startPipe) {
            return false;
        }
        
        const visited = new Set();
        const queue = [{ pipe: startPipe, fromDirection: null }];
        const path = [];
        
        while (queue.length > 0) {
            const { pipe, fromDirection } = queue.shift();
            const pipeKey = `${pipe.row},${pipe.col}`;
            
            if (visited.has(pipeKey)) continue;
            visited.add(pipeKey);
            path.push(pipe);
            
            if (pipe.row === this.endPos.row && pipe.col === this.endPos.col) {
                this.connectedPath = [...path];
                return true;
            }
            
            const connections = this.getPipeConnections(pipe);
            
            for (const direction of connections) {
                if (fromDirection !== null && direction === fromDirection) continue;
                
                const neighbor = this.getNeighbor(pipe, direction);
                if (!neighbor) continue;
                
                const oppositeDirection = OPPOSITE_DIRECTION[direction];
                if (this.hasConnection(neighbor, oppositeDirection)) {
                    const neighborKey = `${neighbor.row},${neighbor.col}`;
                    if (!visited.has(neighborKey)) {
                        queue.push({ pipe: neighbor, fromDirection: oppositeDirection });
                    }
                }
            }
        }
        
        return false;
    }

    getConnectedPath() {
        return [...this.connectedPath];
    }

    getHintPipe() {
        for (const pipe of this.pipes) {
            if (pipe.isFixed) continue;
            
            const originalDirection = pipe.direction;
            
            for (let testDirection = 0; testDirection < 4; testDirection++) {
                if (testDirection === originalDirection) continue;
                
                pipe.direction = testDirection;
                
                if (this.checkConnection()) {
                    pipe.direction = originalDirection;
                    return {
                        pipe,
                        correctDirection: testDirection,
                        currentDirection: originalDirection
                    };
                }
            }
            
            pipe.direction = originalDirection;
        }
        
        for (const pipe of this.pipes) {
            if (pipe.isFixed) continue;
            
            if (!this.isPipeInCorrectPosition(pipe)) {
                return {
                    pipe,
                    isPartialHint: true
                };
            }
        }
        
        return null;
    }

    isPipeInCorrectPosition(pipe) {
        const connections = this.getPipeConnections(pipe);
        
        for (const direction of connections) {
            const neighbor = this.getNeighbor(pipe, direction);
            if (!neighbor) continue;
            
            const oppositeDirection = OPPOSITE_DIRECTION[direction];
            const neighborConnections = this.getPipeConnections(neighbor);
            
            if (neighborConnections.includes(oppositeDirection)) {
                return true;
            }
        }
        
        return false;
    }

    getAllPossibleRotations(pipe) {
        if (pipe.isFixed) return [pipe.direction];
        
        const rotations = [];
        for (let i = 0; i < 4; i++) {
            rotations.push((pipe.direction + i) % 4);
        }
        return rotations;
    }

    findCorrectRotation(pipe) {
        if (pipe.isFixed) return pipe.direction;
        
        const originalDirection = pipe.direction;
        
        for (let testDirection = 0; testDirection < 4; testDirection++) {
            pipe.direction = testDirection;
            
            if (this.checkConnection()) {
                pipe.direction = originalDirection;
                return testDirection;
            }
        }
        
        pipe.direction = originalDirection;
        return null;
    }

    static get DIRECTIONS() {
        return DIRECTIONS;
    }

    static get OPPOSITE_DIRECTION() {
        return OPPOSITE_DIRECTION;
    }

    static get DIRECTION_OFFSET() {
        return DIRECTION_OFFSET;
    }

    static get PIPE_CONNECTIONS() {
        return PIPE_CONNECTIONS;
    }
}
