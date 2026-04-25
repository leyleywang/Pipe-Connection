import { Pipe } from './Pipe.js';
import { LevelManager } from '../core/LevelManager.js';

const PIPE_TYPES = LevelManager.PIPE_TYPES;
const DIRECTIONS = LevelManager.DIRECTIONS;

const PIPE_RADIUS = 0.3;
const PIPE_LENGTH = 0.9;
const PIPE_SEGMENTS = 16;

const THEME_COLORS = {
    farm: {
        pipeBody: [0.3, 0.7, 0.3],
        pipeBorder: [0.2, 0.5, 0.2],
        water: [0.2, 0.6, 0.9],
        start: [1.0, 0.8, 0.2],
        end: [0.9, 0.3, 0.3],
        highlight: [1.0, 1.0, 0.0]
    },
    city: {
        pipeBody: [0.4, 0.4, 0.6],
        pipeBorder: [0.3, 0.3, 0.5],
        water: [0.3, 0.7, 0.9],
        start: [0.9, 0.6, 0.2],
        end: [0.8, 0.2, 0.4],
        highlight: [1.0, 0.8, 0.0]
    },
    factory: {
        pipeBody: [0.5, 0.4, 0.35],
        pipeBorder: [0.4, 0.3, 0.25],
        water: [0.2, 0.7, 0.8],
        start: [0.9, 0.5, 0.2],
        end: [0.8, 0.3, 0.3],
        highlight: [1.0, 1.0, 0.0]
    }
};

export class PipeFactory {
    constructor(renderer) {
        this.renderer = renderer;
        this.currentTheme = 'farm';
        this.pipeGeometries = this.createPipeGeometries();
    }

    createPipeGeometries() {
        return {
            straight: this.createStraightPipeGeometry(),
            corner: this.createCornerPipeGeometry(),
            t_shape: this.createTShapePipeGeometry(),
            cross: this.createCrossPipeGeometry(),
            start: this.createStartEndGeometry(true),
            end: this.createStartEndGeometry(false)
        };
    }

    createCylinderGeometry(radius, height, segments, topCap = true, bottomCap = true) {
        const positions = [];
        const normals = [];
        const indices = [];
        const uvs = [];
        
        const halfHeight = height / 2;
        
        for (let i = 0; i <= segments; i++) {
            const theta = (i / segments) * Math.PI * 2;
            const cosTheta = Math.cos(theta);
            const sinTheta = Math.sin(theta);
            
            positions.push(
                radius * cosTheta, halfHeight, radius * sinTheta
            );
            normals.push(cosTheta, 0, sinTheta);
            uvs.push(i / segments, 1);
            
            positions.push(
                radius * cosTheta, -halfHeight, radius * sinTheta
            );
            normals.push(cosTheta, 0, sinTheta);
            uvs.push(i / segments, 0);
        }
        
        for (let i = 0; i < segments; i++) {
            const a = i * 2;
            const b = a + 1;
            const c = a + 2;
            const d = a + 3;
            
            indices.push(a, b, c);
            indices.push(b, d, c);
        }
        
        if (topCap) {
            const topCenterIndex = positions.length / 3;
            positions.push(0, halfHeight, 0);
            normals.push(0, 1, 0);
            uvs.push(0.5, 1);
            
            for (let i = 0; i <= segments; i++) {
                const theta = (i / segments) * Math.PI * 2;
                positions.push(
                    radius * Math.cos(theta), halfHeight, radius * Math.sin(theta)
                );
                normals.push(0, 1, 0);
                uvs.push(
                    0.5 + Math.cos(theta) * 0.5,
                    0.5 + Math.sin(theta) * 0.5
                );
            }
            
            for (let i = 0; i < segments; i++) {
                indices.push(topCenterIndex, topCenterIndex + 1 + i, topCenterIndex + 2 + i);
            }
        }
        
        if (bottomCap) {
            const bottomCenterIndex = positions.length / 3;
            positions.push(0, -halfHeight, 0);
            normals.push(0, -1, 0);
            uvs.push(0.5, 0);
            
            for (let i = 0; i <= segments; i++) {
                const theta = (i / segments) * Math.PI * 2;
                positions.push(
                    radius * Math.cos(theta), -halfHeight, radius * Math.sin(theta)
                );
                normals.push(0, -1, 0);
                uvs.push(
                    0.5 + Math.cos(theta) * 0.5,
                    0.5 + Math.sin(theta) * 0.5
                );
            }
            
            for (let i = 0; i < segments; i++) {
                indices.push(bottomCenterIndex, bottomCenterIndex + 2 + i, bottomCenterIndex + 1 + i);
            }
        }
        
        return {
            positions: new Float32Array(positions),
            normals: new Float32Array(normals),
            indices: new Uint16Array(indices),
            uvs: new Float32Array(uvs)
        };
    }

    createRingGeometry(innerRadius, outerRadius, segments) {
        const positions = [];
        const normals = [];
        const indices = [];
        const uvs = [];
        
        for (let i = 0; i <= segments; i++) {
            const theta = (i / segments) * Math.PI * 2;
            const cosTheta = Math.cos(theta);
            const sinTheta = Math.sin(theta);
            
            positions.push(
                outerRadius * cosTheta, 0, outerRadius * sinTheta,
                innerRadius * cosTheta, 0, innerRadius * sinTheta
            );
            normals.push(0, 1, 0, 0, 1, 0);
            uvs.push(1, i / segments, 0, i / segments);
        }
        
        for (let i = 0; i < segments; i++) {
            const a = i * 2;
            const b = a + 1;
            const c = a + 2;
            const d = a + 3;
            
            indices.push(a, b, c);
            indices.push(b, d, c);
        }
        
        return {
            positions: new Float32Array(positions),
            normals: new Float32Array(normals),
            indices: new Uint16Array(indices),
            uvs: new Float32Array(uvs)
        };
    }

    createStraightPipeGeometry() {
        const cylinder = this.createCylinderGeometry(PIPE_RADIUS, PIPE_LENGTH, PIPE_SEGMENTS, false, false);
        const topRing = this.createRingGeometry(PIPE_RADIUS * 0.9, PIPE_RADIUS * 1.1, PIPE_SEGMENTS);
        const bottomRing = this.createRingGeometry(PIPE_RADIUS * 0.9, PIPE_RADIUS * 1.1, PIPE_SEGMENTS);
        
        const halfLength = PIPE_LENGTH / 2;
        
        this.transformGeometry(topRing, 0, halfLength, 0);
        this.transformGeometry(bottomRing, 0, -halfLength, 0);
        
        return this.mergeGeometries([cylinder, topRing, bottomRing]);
    }

    createCornerPipeGeometry() {
        const quarterAngle = Math.PI / 2;
        const pipeRadius = PIPE_RADIUS;
        const arcRadius = PIPE_LENGTH * 0.4;
        const segments = PIPE_SEGMENTS;
        
        const positions = [];
        const normals = [];
        const indices = [];
        const uvs = [];
        
        const arcSegments = 16;
        
        for (let i = 0; i <= arcSegments; i++) {
            const angle = (i / arcSegments) * quarterAngle;
            const cosAngle = Math.cos(angle);
            const sinAngle = Math.sin(angle);
            
            const centerX = arcRadius * cosAngle;
            const centerZ = arcRadius * sinAngle;
            
            const normalX = sinAngle;
            const normalZ = -cosAngle;
            
            for (let j = 0; j <= segments; j++) {
                const theta = (j / segments) * Math.PI * 2;
                const cosTheta = Math.cos(theta);
                const sinTheta = Math.sin(theta);
                
                const nx = normalX * cosTheta;
                const ny = sinTheta;
                const nz = normalZ * cosTheta;
                
                const px = centerX + pipeRadius * nx;
                const py = pipeRadius * ny;
                const pz = centerZ + pipeRadius * nz;
                
                positions.push(px, py, pz);
                normals.push(nx, ny, nz);
                uvs.push(i / arcSegments, j / segments);
            }
        }
        
        for (let i = 0; i < arcSegments; i++) {
            for (let j = 0; j < segments; j++) {
                const a = i * (segments + 1) + j;
                const b = a + 1;
                const c = a + (segments + 1);
                const d = c + 1;
                
                indices.push(a, b, c);
                indices.push(b, d, c);
            }
        }
        
        const endCap1 = this.createRingGeometry(pipeRadius * 0.9, pipeRadius * 1.1, segments);
        this.transformGeometry(endCap1, arcRadius, 0, 0);
        this.rotateGeometryX(endCap1, Math.PI / 2);
        
        const endCap2 = this.createRingGeometry(pipeRadius * 0.9, pipeRadius * 1.1, segments);
        this.transformGeometry(endCap2, 0, 0, arcRadius);
        this.rotateGeometryZ(endCap2, -Math.PI / 2);
        
        return this.mergeGeometries([
            { positions, normals, indices: new Uint16Array(indices), uvs: new Float32Array(uvs) },
            endCap1,
            endCap2
        ]);
    }

    createTShapePipeGeometry() {
        const straight1 = this.createStraightPipeGeometry();
        const straight2 = this.createCylinderGeometry(PIPE_RADIUS, PIPE_LENGTH, PIPE_SEGMENTS, false, false);
        
        const halfLength = PIPE_LENGTH / 2;
        
        this.transformGeometry(straight2, 0, 0, halfLength);
        this.rotateGeometryX(straight2, Math.PI / 2);
        
        const endCap = this.createRingGeometry(PIPE_RADIUS * 0.9, PIPE_RADIUS * 1.1, PIPE_SEGMENTS);
        this.transformGeometry(endCap, 0, 0, PIPE_LENGTH);
        
        return this.mergeGeometries([straight1, straight2, endCap]);
    }

    createCrossPipeGeometry() {
        const straight1 = this.createStraightPipeGeometry();
        const straight2 = this.createStraightPipeGeometry();
        
        this.rotateGeometryY(straight2, Math.PI / 2);
        
        return this.mergeGeometries([straight1, straight2]);
    }

    createStartEndGeometry(isStart) {
        const baseCylinder = this.createCylinderGeometry(PIPE_RADIUS * 1.2, PIPE_LENGTH * 0.3, PIPE_SEGMENTS);
        const pipeCylinder = this.createCylinderGeometry(PIPE_RADIUS, PIPE_LENGTH * 0.5, PIPE_SEGMENTS, false, true);
        
        this.transformGeometry(pipeCylinder, 0, PIPE_LENGTH * 0.25, 0);
        
        const marker = this.createCylinderGeometry(PIPE_RADIUS * 0.5, PIPE_LENGTH * 0.1, PIPE_SEGMENTS);
        this.transformGeometry(marker, 0, -PIPE_LENGTH * 0.1, 0);
        
        return this.mergeGeometries([baseCylinder, pipeCylinder, marker]);
    }

    transformGeometry(geometry, tx, ty, tz) {
        const positions = geometry.positions;
        for (let i = 0; i < positions.length; i += 3) {
            positions[i] += tx;
            positions[i + 1] += ty;
            positions[i + 2] += tz;
        }
    }

    rotateGeometryX(geometry, angle) {
        const cos = Math.cos(angle);
        const sin = Math.sin(angle);
        const positions = geometry.positions;
        const normals = geometry.normals;
        
        for (let i = 0; i < positions.length; i += 3) {
            const y = positions[i + 1];
            const z = positions[i + 2];
            positions[i + 1] = y * cos - z * sin;
            positions[i + 2] = y * sin + z * cos;
            
            const ny = normals[i + 1];
            const nz = normals[i + 2];
            normals[i + 1] = ny * cos - nz * sin;
            normals[i + 2] = ny * sin + nz * cos;
        }
    }

    rotateGeometryY(geometry, angle) {
        const cos = Math.cos(angle);
        const sin = Math.sin(angle);
        const positions = geometry.positions;
        const normals = geometry.normals;
        
        for (let i = 0; i < positions.length; i += 3) {
            const x = positions[i];
            const z = positions[i + 2];
            positions[i] = x * cos + z * sin;
            positions[i + 2] = -x * sin + z * cos;
            
            const nx = normals[i];
            const nz = normals[i + 2];
            normals[i] = nx * cos + nz * sin;
            normals[i + 2] = -nx * sin + nz * cos;
        }
    }

    rotateGeometryZ(geometry, angle) {
        const cos = Math.cos(angle);
        const sin = Math.sin(angle);
        const positions = geometry.positions;
        const normals = geometry.normals;
        
        for (let i = 0; i < positions.length; i += 3) {
            const x = positions[i];
            const y = positions[i + 1];
            positions[i] = x * cos - y * sin;
            positions[i + 1] = x * sin + y * cos;
            
            const nx = normals[i];
            const ny = normals[i + 1];
            normals[i] = nx * cos - ny * sin;
            normals[i + 1] = nx * sin + ny * cos;
        }
    }

    mergeGeometries(geometries) {
        let totalVertices = 0;
        let totalIndices = 0;
        
        for (const geo of geometries) {
            totalVertices += geo.positions.length / 3;
            totalIndices += geo.indices.length;
        }
        
        const positions = new Float32Array(totalVertices * 3);
        const normals = new Float32Array(totalVertices * 3);
        const indices = new Uint16Array(totalIndices);
        const uvs = new Float32Array(totalVertices * 2);
        
        let vertexOffset = 0;
        let indexOffset = 0;
        
        for (const geo of geometries) {
            const vertexCount = geo.positions.length / 3;
            const indexCount = geo.indices.length;
            
            positions.set(geo.positions, vertexOffset * 3);
            normals.set(geo.normals, vertexOffset * 3);
            
            for (let i = 0; i < indexCount; i++) {
                indices[indexOffset + i] = geo.indices[i] + vertexOffset;
            }
            
            if (geo.uvs) {
                uvs.set(geo.uvs, vertexOffset * 2);
            }
            
            vertexOffset += vertexCount;
            indexOffset += indexCount;
        }
        
        return { positions, normals, indices, uvs };
    }

    createPipesFromLevel(levelData) {
        const pipes = [];
        const { gridSize, pipes: pipeData } = levelData;
        
        const gridWidth = gridSize.cols;
        const gridHeight = gridSize.rows;
        const spacing = 2.0;
        
        const offsetX = -((gridWidth - 1) * spacing) / 2;
        const offsetZ = -((gridHeight - 1) * spacing) / 2;
        
        for (const data of pipeData) {
            const pipe = new Pipe({
                row: data.row,
                col: data.col,
                type: data.type,
                direction: data.direction,
                isFixed: data.isFixed
            });
            
            const x = offsetX + data.col * spacing;
            const y = 0;
            const z = offsetZ + data.row * spacing;
            
            pipe.setPosition(x, y, z);
            pipe.rotation = data.direction * (Math.PI / 2);
            pipe.targetRotation = pipe.rotation;
            
            pipes.push(pipe);
        }
        
        return pipes;
    }

    getGeometryForType(type) {
        return this.pipeGeometries[type] || this.pipeGeometries.straight;
    }

    getThemeColors(theme) {
        return THEME_COLORS[theme] || THEME_COLORS.farm;
    }

    setTheme(theme) {
        if (THEME_COLORS[theme]) {
            this.currentTheme = theme;
        }
    }

    getCurrentTheme() {
        return this.currentTheme;
    }

    static get THEME_COLORS() {
        return THEME_COLORS;
    }
}
