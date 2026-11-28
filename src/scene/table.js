import { TRI_TABLE } from "./marching-cubes-tables.js";

const DOMAIN = {
    minX: -1.6,
    maxX: 1.6,

    minY: -0.2,
    maxY: 1.8,

    minZ: -1.6,
    maxZ: 1.6,
}

const RESOLUTION = {
    x: 80,
    y: 50,
    z: 80,
};

const CORNER_OFFSETS = [
    [0, 0, 0],
    [1, 0, 0],
    [1, 1, 0],
    [0, 1, 0],
    [0, 0, 1],
    [1, 0, 1],
    [1, 1, 1],
    [0, 1, 1],
];

const EDGE_CONNECTIONS = [
    [0, 1],
    [1, 2],
    [2, 3],
    [3, 0],
    [4, 5],
    [5, 6],
    [6, 7],
    [7, 4],
    [0, 4],
    [1, 5],
    [2, 6],
    [3, 7],
];

export function implicitFunction(x, y, z){
    const a = x ** 2 + z ** 2 - 0.36 - 2.5 * (y - 0.8) ** 2;
    const b = -y;
    const c = y - 1.6;

    return Math.max(a, b, c);
}

export function getGridSpacing(){
    const a = (DOMAIN.maxX - DOMAIN.minX) / RESOLUTION.x;
    const b = (DOMAIN.maxY - DOMAIN.minY) / RESOLUTION.y;
    const c = (DOMAIN.maxZ - DOMAIN.minZ) / RESOLUTION.z;

    return {x: a, y: b, z: c};
}

export function getGridIndex(i, j, k){
    return i * (RESOLUTION.y + 1) * (RESOLUTION.z + 1) + j * (RESOLUTION.z + 1) + k;
}

export function createGrid(){
    const spacing = getGridSpacing();
    const nx = RESOLUTION.x + 1
    const ny = RESOLUTION.y + 1
    const nz = RESOLUTION.z + 1
    const qtdPontos = nx * ny * nz;

    const values = new Float32Array(qtdPontos);

    for (let i = 0; i < nx; i++){
        for (let j = 0; j < ny; j++){
            for (let k = 0; k < nz; k++){
                const x = DOMAIN.minX + i * spacing.x;
                const y = DOMAIN.minY + j * spacing.y;
                const z = DOMAIN.minZ + k * spacing.z;
                const value = implicitFunction(x, y, z);

                values[getGridIndex(i, j, k)] = value;
            }
        }
    }

    return {values, nx, ny, nz, spacing};
}

export function getCellValues(grid, i, j, k) {
    const cellValues = [];

    for (let a = 0; a < 8; a++){
        const [di, dj, dk] = CORNER_OFFSETS[a];

        const value = grid.values[getGridIndex(i + di, j + dj, k +dk)];

        cellValues[a] = value;
    }

    return cellValues;
}

export function getCubeIndex(cellValues) {
    let cubeIndex = 0;

    for (let i = 0; i < 8; i++){
        let result = cellValues[i];

        if (result < 0){
            cubeIndex |= (1 << i);
        }
    }
    return cubeIndex;
}

export function getCrossedEdges(cellValues) {
    const crossedEdges = [];
    let index = 0;

    for (let i = 0; i < 12; i++){
        const [x, y] = EDGE_CONNECTIONS[i];

        const valueX = cellValues[x];
        const valueY = cellValues[y];

        if ((valueX < 0) !== (valueY < 0)){
            crossedEdges[index] = i;
            index++;
        }
    }

    return crossedEdges;
}

export function getCellPositions(grid, i, j, k) {
    const positions = [];

    for (let a = 0; a < 8; a++) {
        const [di, dj, dk] = CORNER_OFFSETS[a];

        const x = DOMAIN.minX + (i + di) * grid.spacing.x;
        const y = DOMAIN.minY + (j + dj) * grid.spacing.y;
        const z = DOMAIN.minZ + (k + dk) * grid.spacing.z;

        positions[a] = [x, y, z];
    }

    return positions;
}

export function interpolateVertex(positionA, positionB, valueA, valueB) {
    const denominator = valueB - valueA;

    if (Math.abs(denominator) < 1e-8) {
        return [...positionA];
    }

    const t = -valueA / denominator;

    return [
        positionA[0] + t * (positionB[0] - positionA[0]),
        positionA[1] + t * (positionB[1] - positionA[1]),
        positionA[2] + t * (positionB[2] - positionA[2])
    ];
}

export function getEdgeVertices(cellPositions, cellValues) {
    const edgeVertices = new Array(12).fill(null);

    for (let i = 0; i < 12; i++) {
        const [a, b] = EDGE_CONNECTIONS[i];

        const valueA = cellValues[a];
        const valueB = cellValues[b];

        if ((valueA < 0) !== (valueB < 0)) {
            edgeVertices[i] = interpolateVertex(
                cellPositions[a],
                cellPositions[b],
                valueA,
                valueB
            );
        }
    }

    return edgeVertices;
}

export function polygonizeCell(grid, i, j, k) {
    const cellValues = getCellValues(grid, i, j, k);
    const cubeIndex = getCubeIndex(cellValues);

    if (cubeIndex === 0 || cubeIndex === 255) {
        return [];
    }

    const cellPositions = getCellPositions(grid, i, j, k);
    const edgeVertices = getEdgeVertices(cellPositions, cellValues);

    const triangles = [];
    const triangulation = TRI_TABLE[cubeIndex];

    for (let t = 0; t < triangulation.length && triangulation[t] !== -1; t += 3) {
        const edgeA = triangulation[t];
        const edgeB = triangulation[t + 1];
        const edgeC = triangulation[t + 2];
        
        triangles.push([
            edgeVertices[edgeA],
            edgeVertices[edgeC],
            edgeVertices[edgeB]
        ]);
    }

    return triangles;
}

export function createTableMesh(grid) {
    const positions = [];
    const indices = [];

    for (let i = 0; i < RESOLUTION.x; i++) {
        for (let j = 0; j < RESOLUTION.y; j++) {
            for (let k = 0; k < RESOLUTION.z; k++) {
                const triangles = polygonizeCell(grid, i, j, k);

                for (const triangle of triangles) {
                    for (const vertex of triangle) {
                        const index = positions.length / 3;

                        positions.push(
                            vertex[0],
                            vertex[1],
                            vertex[2]
                        );

                        indices.push(index);
                    }
                }
            }
        }
    }

    return {positions, indices};
}

export function calculateNormal(x, y, z) {
    const h = 0.001;

    const dx = (implicitFunction(x + h, y, z) - implicitFunction(x - h, y, z)) / (2 * h);

    const dy = (implicitFunction(x, y - h, z) - implicitFunction(x, y + h, z)) / (2 * h);

    const dz = (implicitFunction(x, y, z + h) - implicitFunction(x, y, z - h)) / (2 * h);

    const length = Math.sqrt(dx * dx + dy * dy + dz * dz);

    if (length < 1e-8) {
        return [0, 1, 0];
    }

    return [dx / length, dy / length, dz / length];
}

export function createTableNormals(positions) {
    const normals = [];

    for (let i = 0; i < positions.length; i += 3) {
        const x = positions[i];
        const y = positions[i + 1];
        const z = positions[i + 2];

        const normal = calculateNormal(x, y, z);

        normals.push(
            normal[0],
            normal[1],
            normal[2]
        );
    }

    return normals;
}

export function createTableGeometry() {
    const grid = createGrid();
    const mesh = createTableMesh(grid);
    const normals = createTableNormals(mesh.positions);
    const positions4 = [];

    for (let i = 0; i < mesh.positions.length; i += 3) {
        positions4.push(
            mesh.positions[i],
            mesh.positions[i + 1],
            mesh.positions[i + 2],
            1
        );
    }

    const normals4 = [];

    for (let i = 0; i < normals.length; i += 3) {
        normals4.push(normals[i], normals[i + 1], normals[i + 2], 0);
    }

    return {
        positions: new Float32Array(positions4),
        normals: new Float32Array(normals4),
        indices: new Uint32Array(mesh.indices),
        vertexCount: positions4.length / 4
    };
}