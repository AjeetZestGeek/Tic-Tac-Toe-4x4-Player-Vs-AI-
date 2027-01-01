export function createBeveledTileGeometry(THREE, size, depth, quality) {
	const bevel = quality === "high" ? 0.025 : 0.018;
	const half = size / 2 - bevel;
	const radius = Math.min(0.075, size * 0.09);
	const shape = new THREE.Shape();
	shape.moveTo(-half + radius, -half);
	shape.lineTo(half - radius, -half);
	shape.quadraticCurveTo(half, -half, half, -half + radius);
	shape.lineTo(half, half - radius);
	shape.quadraticCurveTo(half, half, half - radius, half);
	shape.lineTo(-half + radius, half);
	shape.quadraticCurveTo(-half, half, -half, half - radius);
	shape.lineTo(-half, -half + radius);
	shape.quadraticCurveTo(-half, -half, -half + radius, -half);

	const geometry = new THREE.ExtrudeGeometry(shape, {
		depth,
		bevelEnabled: true,
		bevelSegments: quality === "high" ? 3 : 2,
		bevelThickness: bevel * 0.6,
		bevelSize: bevel,
		curveSegments: quality === "high" ? 8 : 5,
		steps: 1
	});
	geometry.rotateX(-Math.PI / 2);
	geometry.computeVertexNormals();
	geometry.userData.topY = depth + bevel * 0.6;
	return geometry;
}

export function createSupportGeometry(THREE, boardSize, quality) {
	const base = new THREE.BoxGeometry(boardSize + 0.34, 0.12, boardSize + 0.34);
	const detail = quality === "low" ? null : new THREE.BoxGeometry(boardSize + 0.24, 0.045, boardSize + 0.24);
	return { base, detail };
}
