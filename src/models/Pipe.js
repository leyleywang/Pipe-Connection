const DIRECTIONS = {
    UP: 0,
    RIGHT: 1,
    DOWN: 2,
    LEFT: 3
};

const PIPE_TYPES = {
    STRAIGHT: 'straight',
    CORNER: 'corner',
    T_SHAPE: 't_shape',
    CROSS: 'cross',
    START: 'start',
    END: 'end'
};

export class Pipe {
    constructor(options = {}) {
        this.row = options.row || 0;
        this.col = options.col || 0;
        this.type = options.type || PIPE_TYPES.STRAIGHT;
        this._direction = options.direction || DIRECTIONS.UP;
        this.isFixed = options.isFixed || false;
        
        this.x = 0;
        this.y = 0;
        this.z = 0;
        
        this.rotation = 0;
        this.targetRotation = 0;
        this.rotationSpeed = 0;
        this.isRotating = false;
        
        this.scale = 1;
        this.targetScale = 1;
        
        this.isHighlighted = false;
        this.highlightTime = 0;
        
        this.isWaterFlowing = false;
        this.waterProgress = 0;
        
        this.mesh = null;
        this.material = null;
        
        this.onRotateCallback = null;
    }

    get direction() {
        return this._direction;
    }

    set direction(value) {
        this._direction = value % 4;
        this.targetRotation = this._direction * (Math.PI / 2);
    }

    rotate() {
        if (this.isFixed) return false;
        
        this._direction = (this._direction + 1) % 4;
        this.targetRotation = this._direction * (Math.PI / 2);
        this.isRotating = true;
        this.rotationSpeed = 8;
        
        if (this.onRotateCallback) {
            this.onRotateCallback(this);
        }
        
        return true;
    }

    setPosition(x, y, z) {
        this.x = x;
        this.y = y;
        this.z = z;
    }

    setScale(scale) {
        this.targetScale = scale;
    }

    highlight() {
        this.isHighlighted = true;
        this.highlightTime = 0;
    }

    stopHighlight() {
        this.isHighlighted = false;
    }

    startWaterFlow() {
        this.isWaterFlowing = true;
        this.waterProgress = 0;
    }

    stopWaterFlow() {
        this.isWaterFlowing = false;
        this.waterProgress = 0;
    }

    update(deltaTime) {
        if (this.isRotating) {
            const diff = this.targetRotation - this.rotation;
            if (Math.abs(diff) > 0.01) {
                this.rotation += diff * this.rotationSpeed * deltaTime;
            } else {
                this.rotation = this.targetRotation;
                this.isRotating = false;
                this.rotationSpeed = 0;
            }
        }
        
        if (this.scale !== this.targetScale) {
            const scaleDiff = this.targetScale - this.scale;
            this.scale += scaleDiff * 5 * deltaTime;
            if (Math.abs(this.scale - this.targetScale) < 0.001) {
                this.scale = this.targetScale;
            }
        }
        
        if (this.isHighlighted) {
            this.highlightTime += deltaTime;
            if (this.highlightTime > 2) {
                this.isHighlighted = false;
            }
        }
        
        if (this.isWaterFlowing) {
            this.waterProgress += deltaTime * 2;
            if (this.waterProgress > 1) {
                this.waterProgress = 0;
            }
        }
    }

    getWorldMatrix() {
        const matrix = new Float32Array(16);
        this.identityMatrix(matrix);
        
        this.translateMatrix(matrix, this.x, this.y, this.z);
        this.rotateYMatrix(matrix, this.rotation);
        this.scaleMatrix(matrix, this.scale, this.scale, this.scale);
        
        return matrix;
    }

    identityMatrix(mat) {
        mat[0] = 1; mat[1] = 0; mat[2] = 0; mat[3] = 0;
        mat[4] = 0; mat[5] = 1; mat[6] = 0; mat[7] = 0;
        mat[8] = 0; mat[9] = 0; mat[10] = 1; mat[11] = 0;
        mat[12] = 0; mat[13] = 0; mat[14] = 0; mat[15] = 1;
    }

    translateMatrix(mat, x, y, z) {
        mat[12] += x;
        mat[13] += y;
        mat[14] += z;
    }

    rotateYMatrix(mat, angle) {
        const cos = Math.cos(angle);
        const sin = Math.sin(angle);
        const m0 = mat[0], m1 = mat[1], m2 = mat[2], m3 = mat[3];
        const m8 = mat[8], m9 = mat[9], m10 = mat[10], m11 = mat[11];
        
        mat[0] = m0 * cos - m8 * sin;
        mat[1] = m1 * cos - m9 * sin;
        mat[2] = m2 * cos - m10 * sin;
        mat[3] = m3 * cos - m11 * sin;
        mat[8] = m0 * sin + m8 * cos;
        mat[9] = m1 * sin + m9 * cos;
        mat[10] = m2 * sin + m10 * cos;
        mat[11] = m3 * sin + m11 * cos;
    }

    scaleMatrix(mat, x, y, z) {
        mat[0] *= x; mat[1] *= x; mat[2] *= x; mat[3] *= x;
        mat[4] *= y; mat[5] *= y; mat[6] *= y; mat[7] *= y;
        mat[8] *= z; mat[9] *= z; mat[10] *= z; mat[11] *= z;
    }

    onRotate(callback) {
        this.onRotateCallback = callback;
    }

    static get DIRECTIONS() {
        return DIRECTIONS;
    }

    static get TYPES() {
        return PIPE_TYPES;
    }
}
