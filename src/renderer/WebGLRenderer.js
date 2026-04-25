import { PipeFactory } from '../models/PipeFactory.js';

const VERTEX_SHADER_SOURCE = `#version 300 es
precision highp float;

in vec3 aPosition;
in vec3 aNormal;
in vec2 aUV;

uniform mat4 uProjection;
uniform mat4 uView;
uniform mat4 uModel;
uniform mat3 uNormalMatrix;

out vec3 vPosition;
out vec3 vNormal;
out vec2 vUV;
out vec3 vWorldPosition;

void main() {
    vec4 worldPos = uModel * vec4(aPosition, 1.0);
    vWorldPosition = worldPos.xyz;
    vPosition = (uView * worldPos).xyz;
    vNormal = normalize(uNormalMatrix * aNormal);
    vUV = aUV;
    
    gl_Position = uProjection * uView * worldPos;
}
`;

const FRAGMENT_SHADER_SOURCE = `#version 300 es
precision highp float;

in vec3 vPosition;
in vec3 vNormal;
in vec2 vUV;
in vec3 vWorldPosition;

out vec4 fragColor;

uniform vec3 uColor;
uniform vec3 uHighlightColor;
uniform float uIsHighlighted;
uniform float uHighlightTime;
uniform vec3 uLightPosition;
uniform vec3 uViewPosition;
uniform float uShininess;

void main() {
    vec3 normal = normalize(vNormal);
    
    vec3 lightDir = normalize(uLightPosition - vWorldPosition);
    vec3 viewDir = normalize(uViewPosition - vWorldPosition);
    vec3 halfDir = normalize(lightDir + viewDir);
    
    float diff = max(dot(normal, lightDir), 0.0);
    
    float spec = pow(max(dot(normal, halfDir), 0.0), uShininess);
    
    vec3 ambient = 0.2 * uColor;
    vec3 diffuse = diff * 0.7 * uColor;
    vec3 specular = spec * 0.5 * vec3(1.0, 1.0, 1.0);
    
    vec3 finalColor = ambient + diffuse + specular;
    
    if (uIsHighlighted > 0.5) {
        float pulse = 0.5 + 0.5 * sin(uHighlightTime * 10.0);
        finalColor = mix(finalColor, uHighlightColor, pulse * 0.5);
    }
    
    fragColor = vec4(finalColor, 1.0);
}
`;

const WATER_VERTEX_SHADER = `#version 300 es
precision highp float;

in vec3 aPosition;
in vec2 aUV;

uniform mat4 uProjection;
uniform mat4 uView;
uniform mat4 uModel;

out vec3 vPosition;
out vec2 vUV;

void main() {
    vPosition = aPosition;
    vUV = aUV;
    gl_Position = uProjection * uView * uModel * vec4(aPosition, 1.0);
}
`;

const WATER_FRAGMENT_SHADER = `#version 300 es
precision highp float;

in vec3 vPosition;
in vec2 vUV;

out vec4 fragColor;

uniform float uTime;
uniform float uProgress;
uniform vec3 uWaterColor;

void main() {
    float wave = 0.5 + 0.5 * sin(vUV.x * 10.0 + uTime * 5.0);
    float alpha = 0.7 * smoothstep(uProgress - 0.1, uProgress, vUV.y);
    
    vec3 color = uWaterColor * (0.8 + 0.2 * wave);
    fragColor = vec4(color, alpha);
}
`;

export class WebGLRenderer {
    constructor(canvas) {
        this.canvas = canvas;
        this.gl = null;
        
        this.programs = {};
        this.buffers = {};
        
        this.projectionMatrix = new Float32Array(16);
        this.viewMatrix = new Float32Array(16);
        
        this.cameraPosition = [0, 8, 12];
        this.cameraTarget = [0, 0, 0];
        this.cameraRotationX = 0;
        this.cameraRotationY = 0;
        this.cameraZoom = 12;
        this.isDragging = false;
        this.lastMouseX = 0;
        this.lastMouseY = 0;
        
        this.pipes = [];
        this.pipeBuffers = new Map();
        this.pipeFactory = null;
        
        this.theme = 'farm';
        this.themeColors = null;
        
        this.isVictoryAnimation = false;
        this.victoryTime = 0;
        this.isWaterPreview = false;
        this.previewTime = 0;
        
        this.time = 0;
    }

    async init() {
        this.gl = this.canvas.getContext('webgl2');
        if (!this.gl) {
            throw new Error('WebGL 2 不支持');
        }
        
        const gl = this.gl;
        
        this.createShaderPrograms();
        
        gl.enable(gl.DEPTH_TEST);
        gl.enable(gl.CULL_FACE);
        gl.cullFace(gl.BACK);
        
        gl.clearColor(0.1, 0.12, 0.18, 1.0);
        
        this.pipeFactory = new PipeFactory(this);
        this.themeColors = PipeFactory.THEME_COLORS[this.theme];
        
        this.setupCameraControls();
        
        this.updateProjectionMatrix();
        this.updateViewMatrix();
    }

    createShaderPrograms() {
        this.programs.main = this.createProgram(VERTEX_SHADER_SOURCE, FRAGMENT_SHADER_SOURCE);
        this.programs.water = this.createProgram(WATER_VERTEX_SHADER, WATER_FRAGMENT_SHADER);
    }

    createProgram(vsSource, fsSource) {
        const gl = this.gl;
        
        const vs = this.createShader(gl.VERTEX_SHADER, vsSource);
        const fs = this.createShader(gl.FRAGMENT_SHADER, fsSource);
        
        const program = gl.createProgram();
        gl.attachShader(program, vs);
        gl.attachShader(program, fs);
        gl.linkProgram(program);
        
        if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
            console.error('程序链接失败:', gl.getProgramInfoLog(program));
            gl.deleteProgram(program);
            return null;
        }
        
        return {
            program,
            attributes: this.getProgramAttributes(program),
            uniforms: this.getProgramUniforms(program)
        };
    }

    createShader(type, source) {
        const gl = this.gl;
        const shader = gl.createShader(type);
        gl.shaderSource(shader, source);
        gl.compileShader(shader);
        
        if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
            console.error('着色器编译失败:', gl.getShaderInfoLog(shader));
            gl.deleteShader(shader);
            return null;
        }
        
        return shader;
    }

    getProgramAttributes(program) {
        const gl = this.gl;
        const attributes = {};
        
        const numAttributes = gl.getProgramParameter(program, gl.ACTIVE_ATTRIBUTES);
        for (let i = 0; i < numAttributes; i++) {
            const info = gl.getActiveAttrib(program, i);
            if (info) {
                attributes[info.name] = gl.getAttribLocation(program, info.name);
            }
        }
        
        return attributes;
    }

    getProgramUniforms(program) {
        const gl = this.gl;
        const uniforms = {};
        
        const numUniforms = gl.getProgramParameter(program, gl.ACTIVE_UNIFORMS);
        for (let i = 0; i < numUniforms; i++) {
            const info = gl.getActiveUniform(program, i);
            if (info) {
                uniforms[info.name] = gl.getUniformLocation(program, info.name);
            }
        }
        
        return uniforms;
    }

    setupCameraControls() {
        this.canvas.addEventListener('mousedown', (e) => {
            if (e.button === 2 || (e.button === 0 && e.shiftKey)) {
                this.isDragging = true;
                this.lastMouseX = e.clientX;
                this.lastMouseY = e.clientY;
            }
        });
        
        this.canvas.addEventListener('mousemove', (e) => {
            if (this.isDragging) {
                const deltaX = e.clientX - this.lastMouseX;
                const deltaY = e.clientY - this.lastMouseY;
                
                this.cameraRotationY += deltaX * 0.01;
                this.cameraRotationX += deltaY * 0.01;
                
                this.cameraRotationX = Math.max(-Math.PI / 3, Math.min(Math.PI / 3, this.cameraRotationX));
                
                this.lastMouseX = e.clientX;
                this.lastMouseY = e.clientY;
                
                this.updateViewMatrix();
            }
        });
        
        this.canvas.addEventListener('mouseup', () => {
            this.isDragging = false;
        });
        
        this.canvas.addEventListener('mouseleave', () => {
            this.isDragging = false;
        });
        
        this.canvas.addEventListener('wheel', (e) => {
            e.preventDefault();
            this.cameraZoom += e.deltaY * 0.01;
            this.cameraZoom = Math.max(5, Math.min(25, this.cameraZoom));
            this.updateViewMatrix();
        });
        
        this.canvas.addEventListener('contextmenu', (e) => {
            e.preventDefault();
        });
    }

    updateProjectionMatrix() {
        const gl = this.gl;
        const aspect = gl.canvas.width / gl.canvas.height;
        const fov = Math.PI / 4;
        const near = 0.1;
        const far = 100;
        
        this.perspectiveMatrix(this.projectionMatrix, fov, aspect, near, far);
    }

    updateViewMatrix() {
        const cosY = Math.cos(this.cameraRotationY);
        const sinY = Math.sin(this.cameraRotationY);
        const cosX = Math.cos(this.cameraRotationX);
        const sinX = Math.sin(this.cameraRotationX);
        
        this.cameraPosition = [
            this.cameraZoom * sinY * cosX,
            this.cameraZoom * sinX + 3,
            this.cameraZoom * cosY * cosX
        ];
        
        this.lookAtMatrix(
            this.viewMatrix,
            this.cameraPosition,
            this.cameraTarget,
            [0, 1, 0]
        );
    }

    perspectiveMatrix(mat, fov, aspect, near, far) {
        const f = 1.0 / Math.tan(fov / 2);
        const nf = 1 / (near - far);
        
        mat[0] = f / aspect; mat[1] = 0; mat[2] = 0; mat[3] = 0;
        mat[4] = 0; mat[5] = f; mat[6] = 0; mat[7] = 0;
        mat[8] = 0; mat[9] = 0; mat[10] = (far + near) * nf; mat[11] = -1;
        mat[12] = 0; mat[13] = 0; mat[14] = (2 * far * near) * nf; mat[15] = 0;
    }

    lookAtMatrix(mat, eye, target, up) {
        const zAxis = this.normalizeVector([
            eye[0] - target[0],
            eye[1] - target[1],
            eye[2] - target[2]
        ]);
        const xAxis = this.normalizeVector(this.crossVector(up, zAxis));
        const yAxis = this.crossVector(zAxis, xAxis);
        
        mat[0] = xAxis[0]; mat[1] = yAxis[0]; mat[2] = zAxis[0]; mat[3] = 0;
        mat[4] = xAxis[1]; mat[5] = yAxis[1]; mat[6] = zAxis[1]; mat[7] = 0;
        mat[8] = xAxis[2]; mat[9] = yAxis[2]; mat[10] = zAxis[2]; mat[11] = 0;
        mat[12] = -this.dotVector(xAxis, eye);
        mat[13] = -this.dotVector(yAxis, eye);
        mat[14] = -this.dotVector(zAxis, eye);
        mat[15] = 1;
    }

    normalizeVector(v) {
        const len = Math.sqrt(v[0] * v[0] + v[1] * v[1] + v[2] * v[2]);
        if (len === 0) return [0, 0, 0];
        return [v[0] / len, v[1] / len, v[2] / len];
    }

    crossVector(a, b) {
        return [
            a[1] * b[2] - a[2] * b[1],
            a[2] * b[0] - a[0] * b[2],
            a[0] * b[1] - a[1] * b[0]
        ];
    }

    dotVector(a, b) {
        return a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
    }

    multiplyMatrix(a, b) {
        const result = new Float32Array(16);
        
        for (let i = 0; i < 4; i++) {
            for (let j = 0; j < 4; j++) {
                result[i * 4 + j] = 0;
                for (let k = 0; k < 4; k++) {
                    result[i * 4 + j] += a[k * 4 + j] * b[i * 4 + k];
                }
            }
        }
        
        return result;
    }

    invertMatrix(mat) {
        const inv = new Float32Array(16);
        
        inv[0] = mat[5] * mat[10] * mat[15] -
            mat[5] * mat[11] * mat[14] -
            mat[9] * mat[6] * mat[15] +
            mat[9] * mat[7] * mat[14] +
            mat[13] * mat[6] * mat[11] -
            mat[13] * mat[7] * mat[10];

        inv[4] = -mat[4] * mat[10] * mat[15] +
            mat[4] * mat[11] * mat[14] +
            mat[8] * mat[6] * mat[15] -
            mat[8] * mat[7] * mat[14] -
            mat[12] * mat[6] * mat[11] +
            mat[12] * mat[7] * mat[10];

        inv[8] = mat[4] * mat[9] * mat[15] -
            mat[4] * mat[11] * mat[13] -
            mat[8] * mat[5] * mat[15] +
            mat[8] * mat[7] * mat[13] +
            mat[12] * mat[5] * mat[11] -
            mat[12] * mat[7] * mat[9];

        inv[12] = -mat[4] * mat[9] * mat[14] +
            mat[4] * mat[10] * mat[13] +
            mat[8] * mat[5] * mat[14] -
            mat[8] * mat[6] * mat[13] -
            mat[12] * mat[5] * mat[10] +
            mat[12] * mat[6] * mat[9];

        inv[1] = -mat[1] * mat[10] * mat[15] +
            mat[1] * mat[11] * mat[14] +
            mat[9] * mat[2] * mat[15] -
            mat[9] * mat[3] * mat[14] -
            mat[13] * mat[2] * mat[11] +
            mat[13] * mat[3] * mat[10];

        inv[5] = mat[0] * mat[10] * mat[15] -
            mat[0] * mat[11] * mat[14] -
            mat[8] * mat[2] * mat[15] +
            mat[8] * mat[3] * mat[14] +
            mat[12] * mat[2] * mat[11] -
            mat[12] * mat[3] * mat[10];

        inv[9] = -mat[0] * mat[9] * mat[15] +
            mat[0] * mat[11] * mat[13] +
            mat[8] * mat[1] * mat[15] -
            mat[8] * mat[3] * mat[13] -
            mat[12] * mat[1] * mat[11] +
            mat[12] * mat[3] * mat[9];

        inv[13] = mat[0] * mat[9] * mat[14] -
            mat[0] * mat[10] * mat[13] -
            mat[8] * mat[1] * mat[14] +
            mat[8] * mat[2] * mat[13] +
            mat[12] * mat[1] * mat[10] -
            mat[12] * mat[2] * mat[9];

        inv[2] = mat[1] * mat[6] * mat[15] -
            mat[1] * mat[7] * mat[14] -
            mat[5] * mat[2] * mat[15] +
            mat[5] * mat[3] * mat[14] +
            mat[13] * mat[2] * mat[7] -
            mat[13] * mat[3] * mat[6];

        inv[6] = -mat[0] * mat[6] * mat[15] +
            mat[0] * mat[7] * mat[14] +
            mat[4] * mat[2] * mat[15] -
            mat[4] * mat[3] * mat[14] -
            mat[12] * mat[2] * mat[7] +
            mat[12] * mat[3] * mat[6];

        inv[10] = mat[0] * mat[5] * mat[15] -
            mat[0] * mat[7] * mat[13] -
            mat[4] * mat[1] * mat[15] +
            mat[4] * mat[3] * mat[13] +
            mat[12] * mat[1] * mat[7] -
            mat[12] * mat[3] * mat[5];

        inv[14] = -mat[0] * mat[5] * mat[14] +
            mat[0] * mat[6] * mat[13] +
            mat[4] * mat[1] * mat[14] -
            mat[4] * mat[2] * mat[13] -
            mat[12] * mat[1] * mat[6] +
            mat[12] * mat[2] * mat[5];

        inv[3] = -mat[1] * mat[6] * mat[11] +
            mat[1] * mat[7] * mat[10] +
            mat[5] * mat[2] * mat[11] -
            mat[5] * mat[3] * mat[10] -
            mat[9] * mat[2] * mat[7] +
            mat[9] * mat[3] * mat[6];

        inv[7] = mat[0] * mat[6] * mat[11] -
            mat[0] * mat[7] * mat[10] -
            mat[4] * mat[2] * mat[11] +
            mat[4] * mat[3] * mat[10] +
            mat[8] * mat[2] * mat[7] -
            mat[8] * mat[3] * mat[6];

        inv[11] = -mat[0] * mat[5] * mat[11] +
            mat[0] * mat[7] * mat[9] +
            mat[4] * mat[1] * mat[11] -
            mat[4] * mat[3] * mat[9] -
            mat[8] * mat[1] * mat[7] +
            mat[8] * mat[3] * mat[5];

        inv[15] = mat[0] * mat[5] * mat[10] -
            mat[0] * mat[6] * mat[9] -
            mat[4] * mat[1] * mat[10] +
            mat[4] * mat[2] * mat[9] +
            mat[8] * mat[1] * mat[6] -
            mat[8] * mat[2] * mat[5];

        let det = mat[0] * inv[0] + mat[1] * inv[4] + mat[2] * inv[8] + mat[3] * inv[12];

        if (det === 0) return null;

        det = 1.0 / det;

        for (let i = 0; i < 16; i++) {
            inv[i] *= det;
        }

        return inv;
    }

    transposeMatrix(mat) {
        const result = new Float32Array(16);
        
        for (let i = 0; i < 4; i++) {
            for (let j = 0; j < 4; j++) {
                result[i * 4 + j] = mat[j * 4 + i];
            }
        }
        
        return result;
    }

    createBufferForGeometry(geometry) {
        const gl = this.gl;
        
        const positionBuffer = gl.createBuffer();
        gl.bindBuffer(gl.ARRAY_BUFFER, positionBuffer);
        gl.bufferData(gl.ARRAY_BUFFER, geometry.positions, gl.STATIC_DRAW);
        
        const normalBuffer = gl.createBuffer();
        gl.bindBuffer(gl.ARRAY_BUFFER, normalBuffer);
        gl.bufferData(gl.ARRAY_BUFFER, geometry.normals, gl.STATIC_DRAW);
        
        const uvBuffer = gl.createBuffer();
        gl.bindBuffer(gl.ARRAY_BUFFER, uvBuffer);
        gl.bufferData(gl.ARRAY_BUFFER, geometry.uvs, gl.STATIC_DRAW);
        
        const indexBuffer = gl.createBuffer();
        gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, indexBuffer);
        gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, geometry.indices, gl.STATIC_DRAW);
        
        return {
            positionBuffer,
            normalBuffer,
            uvBuffer,
            indexBuffer,
            indexCount: geometry.indices.length
        };
    }

    loadLevel(pipes, levelData) {
        this.pipes = pipes;
        this.pipeBuffers.clear();
        
        for (const pipe of pipes) {
            const geometry = this.pipeFactory.getGeometryForType(pipe.type);
            const buffers = this.createBufferForGeometry(geometry);
            this.pipeBuffers.set(pipe, buffers);
        }
        
        const gridSize = levelData.gridSize;
        const spacing = 2.0;
        const gridWidth = gridSize.cols * spacing;
        const gridHeight = gridSize.rows * spacing;
        
        this.cameraTarget = [0, 0, 0];
        
        const maxDim = Math.max(gridWidth, gridHeight);
        this.cameraZoom = Math.max(8, maxDim * 0.8);
        
        this.updateViewMatrix();
    }

    showMenuScene() {
        this.pipes = [];
        this.pipeBuffers.clear();
        
        this.cameraZoom = 10;
        this.cameraRotationX = 0;
        this.cameraRotationY = 0;
        this.updateViewMatrix();
    }

    update(deltaTime) {
        this.time += deltaTime;
        
        for (const pipe of this.pipes) {
            pipe.update(deltaTime);
        }
        
        if (this.isVictoryAnimation) {
            this.victoryTime += deltaTime;
            
            this.cameraRotationY += deltaTime * 0.5;
            this.cameraZoom = Math.max(6, this.cameraZoom - deltaTime * 2);
            this.updateViewMatrix();
            
            if (this.victoryTime > 5) {
                this.isVictoryAnimation = false;
            }
        }
        
        if (this.isWaterPreview) {
            this.previewTime += deltaTime;
        }
    }

    render() {
        const gl = this.gl;
        
        gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
        
        this.renderPipes();
        this.renderWater();
        this.renderGround();
    }

    renderPipes() {
        const gl = this.gl;
        const program = this.programs.main;
        
        gl.useProgram(program.program);
        
        gl.uniformMatrix4fv(program.uniforms.uProjection, false, this.projectionMatrix);
        gl.uniformMatrix4fv(program.uniforms.uView, false, this.viewMatrix);
        
        gl.uniform3fv(program.uniforms.uLightPosition, [0, 10, 5]);
        gl.uniform3fv(program.uniforms.uViewPosition, this.cameraPosition);
        gl.uniform1f(program.uniforms.uShininess, 32.0);
        
        for (const pipe of this.pipes) {
            const buffers = this.pipeBuffers.get(pipe);
            if (!buffers) continue;
            
            const modelMatrix = pipe.getWorldMatrix();
            gl.uniformMatrix4fv(program.uniforms.uModel, false, modelMatrix);
            
            const normalMatrix = this.calculateNormalMatrix(modelMatrix);
            gl.uniformMatrix3fv(program.uniforms.uNormalMatrix, false, normalMatrix);
            
            let color = this.getPipeColor(pipe);
            gl.uniform3fv(program.uniforms.uColor, color);
            
            gl.uniform1f(program.uniforms.uIsHighlighted, pipe.isHighlighted ? 1.0 : 0.0);
            gl.uniform1f(program.uniforms.uHighlightTime, pipe.highlightTime);
            gl.uniform3fv(program.uniforms.uHighlightColor, this.themeColors.highlight);
            
            this.bindBuffersAndDraw(program, buffers);
        }
    }

    calculateNormalMatrix(modelMatrix) {
        const normalMatrix = new Float32Array(9);
        
        const invModel = this.invertMatrix(modelMatrix);
        if (!invModel) {
            normalMatrix[0] = 1; normalMatrix[1] = 0; normalMatrix[2] = 0;
            normalMatrix[3] = 0; normalMatrix[4] = 1; normalMatrix[5] = 0;
            normalMatrix[6] = 0; normalMatrix[7] = 0; normalMatrix[8] = 1;
            return normalMatrix;
        }
        
        const transInv = this.transposeMatrix(invModel);
        
        normalMatrix[0] = transInv[0];
        normalMatrix[1] = transInv[1];
        normalMatrix[2] = transInv[2];
        normalMatrix[3] = transInv[4];
        normalMatrix[4] = transInv[5];
        normalMatrix[5] = transInv[6];
        normalMatrix[6] = transInv[8];
        normalMatrix[7] = transInv[9];
        normalMatrix[8] = transInv[10];
        
        return normalMatrix;
    }

    getPipeColor(pipe) {
        if (pipe.type === 'start') {
            return this.themeColors.start;
        }
        if (pipe.type === 'end') {
            return this.themeColors.end;
        }
        if (pipe.isFixed) {
            return this.themeColors.pipeBorder;
        }
        return this.themeColors.pipeBody;
    }

    bindBuffersAndDraw(program, buffers) {
        const gl = this.gl;
        
        gl.bindBuffer(gl.ARRAY_BUFFER, buffers.positionBuffer);
        gl.enableVertexAttribArray(program.attributes.aPosition);
        gl.vertexAttribPointer(program.attributes.aPosition, 3, gl.FLOAT, false, 0, 0);
        
        gl.bindBuffer(gl.ARRAY_BUFFER, buffers.normalBuffer);
        gl.enableVertexAttribArray(program.attributes.aNormal);
        gl.vertexAttribPointer(program.attributes.aNormal, 3, gl.FLOAT, false, 0, 0);
        
        gl.bindBuffer(gl.ARRAY_BUFFER, buffers.uvBuffer);
        gl.enableVertexAttribArray(program.attributes.aUV);
        gl.vertexAttribPointer(program.attributes.aUV, 2, gl.FLOAT, false, 0, 0);
        
        gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, buffers.indexBuffer);
        gl.drawElements(gl.TRIANGLES, buffers.indexCount, gl.UNSIGNED_SHORT, 0);
    }

    renderWater() {
        if (!this.isWaterPreview) return;
        
    }

    renderGround() {
        const gl = this.gl;
        
    }

    getPipeAtPosition(screenX, screenY) {
        console.log('getPipeAtPosition - NDC:', screenX.toFixed(3), screenY.toFixed(3));
        
        const ray = this.screenPointToRay(screenX, screenY);
        if (!ray) {
            console.log('射线创建失败');
            return null;
        }
        
        console.log('射线起点:', ray.origin.map(v => v.toFixed(3)));
        console.log('射线方向:', ray.direction.map(v => v.toFixed(3)));
        console.log('水管数量:', this.pipes.length);
        
        let closestPipe = null;
        let closestDistance = Infinity;
        
        for (const pipe of this.pipes) {
            const sphereCenter = [pipe.x, pipe.y, pipe.z];
            const sphereRadius = 1.0;
            
            console.log('检测水管:', pipe.type, '位置:', sphereCenter.map(v => v.toFixed(3)));
            
            const distance = this.raySphereIntersection(
                ray.origin, ray.direction, sphereCenter, sphereRadius
            );
            
            if (distance !== null) {
                console.log('命中! 距离:', distance.toFixed(3));
            }
            
            if (distance !== null && distance < closestDistance) {
                closestDistance = distance;
                closestPipe = pipe;
            }
        }
        
        if (closestPipe) {
            console.log('最近水管:', closestPipe.type, '距离:', closestDistance.toFixed(3));
        } else {
            console.log('未命中任何水管');
        }
        
        return closestPipe;
    }

    screenPointToRay(ndcX, ndcY) {
        const invProjection = this.invertMatrix(this.projectionMatrix);
        if (!invProjection) {
            console.log('投影矩阵求逆失败');
            return null;
        }
        
        const invView = this.invertMatrix(this.viewMatrix);
        if (!invView) {
            console.log('视图矩阵求逆失败');
            return null;
        }
        
        console.log('相机位置:', this.cameraPosition.map(v => v.toFixed(3)));
        
        const nearPoint = this.unprojectPoint(ndcX, ndcY, -1, invProjection, invView);
        const farPoint = this.unprojectPoint(ndcX, ndcY, 1, invProjection, invView);
        
        if (!nearPoint || !farPoint) {
            console.log('反投影失败');
            return null;
        }
        
        console.log('近点:', nearPoint.map(v => v.toFixed(3)));
        console.log('远点:', farPoint.map(v => v.toFixed(3)));
        
        const direction = [
            farPoint[0] - nearPoint[0],
            farPoint[1] - nearPoint[1],
            farPoint[2] - nearPoint[2]
        ];
        
        const len = Math.sqrt(
            direction[0] * direction[0] +
            direction[1] * direction[1] +
            direction[2] * direction[2]
        );
        
        if (len === 0) return null;
        
        return {
            origin: nearPoint,
            direction: [
                direction[0] / len,
                direction[1] / len,
                direction[2] / len
            ]
        };
    }

    unprojectPoint(x, y, z, invProjection, invView) {
        const clipPoint = [x, y, z, 1];
        
        const eyePoint = this.multiplyPointByMatrix4(clipPoint, invProjection);
        if (eyePoint[3] === 0) return null;
        
        const eyePointNormalized = [
            eyePoint[0] / eyePoint[3],
            eyePoint[1] / eyePoint[3],
            eyePoint[2] / eyePoint[3],
            1
        ];
        
        const worldPoint = this.multiplyPointByMatrix4(eyePointNormalized, invView);
        if (worldPoint[3] === 0) return null;
        
        return [
            worldPoint[0] / worldPoint[3],
            worldPoint[1] / worldPoint[3],
            worldPoint[2] / worldPoint[3]
        ];
    }

    raySphereIntersection(rayOrigin, rayDir, sphereCenter, sphereRadius) {
        const oc = [
            rayOrigin[0] - sphereCenter[0],
            rayOrigin[1] - sphereCenter[1],
            rayOrigin[2] - sphereCenter[2]
        ];
        
        const a = this.dotVector(rayDir, rayDir);
        const b = 2.0 * this.dotVector(oc, rayDir);
        const c = this.dotVector(oc, oc) - sphereRadius * sphereRadius;
        
        const discriminant = b * b - 4 * a * c;
        
        if (discriminant < 0) return null;
        
        const t = (-b - Math.sqrt(discriminant)) / (2.0 * a);
        
        if (t > 0) return t;
        
        return null;
    }

    multiplyPointByMatrix4(point, matrix) {
        const x = matrix[0] * point[0] + matrix[4] * point[1] + matrix[8] * point[2] + matrix[12] * point[3];
        const y = matrix[1] * point[0] + matrix[5] * point[1] + matrix[9] * point[2] + matrix[13] * point[3];
        const z = matrix[2] * point[0] + matrix[6] * point[1] + matrix[10] * point[2] + matrix[14] * point[3];
        const w = matrix[3] * point[0] + matrix[7] * point[1] + matrix[11] * point[2] + matrix[15] * point[3];
        
        return [x, y, z, w];
    }

    worldToScreen(worldPos) {
        const homogenous = [worldPos[0], worldPos[1], worldPos[2], 1];
        
        const viewPoint = this.multiplyPointByMatrix4(homogenous, this.viewMatrix);
        const clipPoint = this.multiplyPointByMatrix4(viewPoint, this.projectionMatrix);
        
        if (clipPoint[3] <= 0) return null;
        
        const ndcX = clipPoint[0] / clipPoint[3];
        const ndcY = clipPoint[1] / clipPoint[3];
        
        return [ndcX, ndcY];
    }

    multiplyPointByMatrix(point, matrix) {
        const homogenous = point.length === 3 ? [point[0], point[1], point[2], 1] : point;
        return this.multiplyPointByMatrix4(homogenous, matrix);
    }

    invertMatrix(mat) {
        const inv = new Float32Array(16);
        
        inv[0] = mat[5] * mat[10] * mat[15] -
            mat[5] * mat[11] * mat[14] -
            mat[9] * mat[6] * mat[15] +
            mat[9] * mat[7] * mat[14] +
            mat[13] * mat[6] * mat[11] -
            mat[13] * mat[7] * mat[10];

        inv[4] = -mat[4] * mat[10] * mat[15] +
            mat[4] * mat[11] * mat[14] +
            mat[8] * mat[6] * mat[15] -
            mat[8] * mat[7] * mat[14] -
            mat[12] * mat[6] * mat[11] +
            mat[12] * mat[7] * mat[10];

        inv[8] = mat[4] * mat[9] * mat[15] -
            mat[4] * mat[11] * mat[13] -
            mat[8] * mat[5] * mat[15] +
            mat[8] * mat[7] * mat[13] +
            mat[12] * mat[5] * mat[11] -
            mat[12] * mat[7] * mat[9];

        inv[12] = -mat[4] * mat[9] * mat[14] +
            mat[4] * mat[10] * mat[13] +
            mat[8] * mat[5] * mat[14] -
            mat[8] * mat[6] * mat[13] -
            mat[12] * mat[5] * mat[10] +
            mat[12] * mat[6] * mat[9];

        inv[1] = -mat[1] * mat[10] * mat[15] +
            mat[1] * mat[11] * mat[14] +
            mat[9] * mat[2] * mat[15] -
            mat[9] * mat[3] * mat[14] -
            mat[13] * mat[2] * mat[11] +
            mat[13] * mat[3] * mat[10];

        inv[5] = mat[0] * mat[10] * mat[15] -
            mat[0] * mat[11] * mat[14] -
            mat[8] * mat[2] * mat[15] +
            mat[8] * mat[3] * mat[14] +
            mat[12] * mat[2] * mat[11] -
            mat[12] * mat[3] * mat[10];

        inv[9] = -mat[0] * mat[9] * mat[15] +
            mat[0] * mat[11] * mat[13] +
            mat[8] * mat[1] * mat[15] -
            mat[8] * mat[3] * mat[13] -
            mat[12] * mat[1] * mat[11] +
            mat[12] * mat[3] * mat[9];

        inv[13] = mat[0] * mat[9] * mat[14] -
            mat[0] * mat[10] * mat[13] -
            mat[8] * mat[1] * mat[14] +
            mat[8] * mat[2] * mat[13] +
            mat[12] * mat[1] * mat[10] -
            mat[12] * mat[2] * mat[9];

        inv[2] = mat[1] * mat[6] * mat[15] -
            mat[1] * mat[7] * mat[14] -
            mat[5] * mat[2] * mat[15] +
            mat[5] * mat[3] * mat[14] +
            mat[13] * mat[2] * mat[7] -
            mat[13] * mat[3] * mat[6];

        inv[6] = -mat[0] * mat[6] * mat[15] +
            mat[0] * mat[7] * mat[14] +
            mat[4] * mat[2] * mat[15] -
            mat[4] * mat[3] * mat[14] -
            mat[12] * mat[2] * mat[7] +
            mat[12] * mat[3] * mat[6];

        inv[10] = mat[0] * mat[5] * mat[15] -
            mat[0] * mat[7] * mat[13] -
            mat[4] * mat[1] * mat[15] +
            mat[4] * mat[3] * mat[13] +
            mat[12] * mat[1] * mat[7] -
            mat[12] * mat[3] * mat[5];

        inv[14] = -mat[0] * mat[5] * mat[14] +
            mat[0] * mat[6] * mat[13] +
            mat[4] * mat[1] * mat[14] -
            mat[4] * mat[2] * mat[13] -
            mat[12] * mat[1] * mat[6] +
            mat[12] * mat[2] * mat[5];

        inv[3] = -mat[1] * mat[6] * mat[11] +
            mat[1] * mat[7] * mat[10] +
            mat[5] * mat[2] * mat[11] -
            mat[5] * mat[3] * mat[10] -
            mat[9] * mat[2] * mat[7] +
            mat[9] * mat[3] * mat[6];

        inv[7] = mat[0] * mat[6] * mat[11] -
            mat[0] * mat[7] * mat[10] -
            mat[4] * mat[2] * mat[11] +
            mat[4] * mat[3] * mat[10] +
            mat[8] * mat[2] * mat[7] -
            mat[8] * mat[3] * mat[6];

        inv[11] = -mat[0] * mat[5] * mat[11] +
            mat[0] * mat[7] * mat[9] +
            mat[4] * mat[1] * mat[11] -
            mat[4] * mat[3] * mat[9] -
            mat[8] * mat[1] * mat[7] +
            mat[8] * mat[3] * mat[5];

        inv[15] = mat[0] * mat[5] * mat[10] -
            mat[0] * mat[6] * mat[9] -
            mat[4] * mat[1] * mat[10] +
            mat[4] * mat[2] * mat[9] +
            mat[8] * mat[1] * mat[6] -
            mat[8] * mat[2] * mat[5];

        let det = mat[0] * inv[0] + mat[1] * inv[4] + mat[2] * inv[8] + mat[3] * inv[12];

        if (det === 0) return null;

        det = 1.0 / det;

        for (let i = 0; i < 16; i++) {
            inv[i] *= det;
        }

        return inv;
    }

    dotVector(a, b) {
        return a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
    }

    normalizeVector(v) {
        const len = Math.sqrt(v[0] * v[0] + v[1] * v[1] + v[2] * v[2]);
        if (len === 0) return [0, 0, 0];
        return [v[0] / len, v[1] / len, v[2] / len];
    }

    highlightPipe(pipe) {
        if (pipe) {
            pipe.highlight();
        }
    }

    showVictoryAnimation() {
        this.isVictoryAnimation = true;
        this.victoryTime = 0;
    }

    showWaterFlowPreview() {
        this.isWaterPreview = true;
        this.previewTime = 0;
        
        setTimeout(() => {
            this.isWaterPreview = false;
        }, 5000);
    }

    setTheme(theme) {
        this.theme = theme;
        this.themeColors = PipeFactory.THEME_COLORS[theme] || this.themeColors;
        this.pipeFactory.setTheme(theme);
    }

    resize(width, height) {
        const gl = this.gl;
        if (gl) {
            gl.viewport(0, 0, width, height);
            this.updateProjectionMatrix();
        }
    }

    destroy() {
        const gl = this.gl;
        if (gl) {
            
        }
    }
}
