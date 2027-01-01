import { createBeveledTileGeometry, createSupportGeometry } from './rendering/geometry.js';
import { applyThemeEnvironment, createThemeMaterials } from './rendering/materials.js';
import { applyThemeFog } from './rendering/fog.js';

export function createBoard(THREE, scene, boardSize, boardModelSelect, profile, environmentTexture) {
	const ground = new THREE.Mesh(
		new THREE.PlaneGeometry(boardSize, boardSize),
		new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, visible: false })
	);
	ground.rotateX(-Math.PI / 2);
	ground.name = "ground";
	scene.add(ground);

	const highlight = new THREE.Mesh(
		new THREE.PlaneGeometry(1, 1),
		new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, transparent: true })
	);
	highlight.rotateX(-Math.PI / 2);
	if (boardSize % 2 === 0) highlight.position.set(0.5, 0, 0.5);
	scene.add(highlight);

	let grid = new THREE.GridHelper(boardSize, boardSize);
	scene.add(grid);

	const themes = {
		wood: { base: 0x68472a, tile: 0xc99a68, alternate: 0xaa7645, trim: 0xe2ad64, grid: 0x51331c },
		neon: { base: 0x13212b, tile: 0x355868, alternate: 0x284550, trim: 0x00e5ff, grid: 0x9befff },
		candy: { base: 0x682b65, tile: 0xff8fc7, alternate: 0x9fe8ff, trim: 0xfff3a6, grid: 0xffffff },
		ice: { base: 0x47738a, tile: 0xc9f1ff, alternate: 0x89d5f3, trim: 0xe4ffff, grid: 0x35657c },
		lava: { base: 0x52241b, tile: 0xb4694b, alternate: 0x8e4939, trim: 0xffa52f, grid: 0x562b20 },
		forest: { base: 0x36563a, tile: 0x91b68c, alternate: 0x759c78, trim: 0x9acb63, grid: 0x2d5237 },
		garden: { base: 0x49623b, tile: 0xa5c67a, alternate: 0x84a85e, trim: 0xc3a36a, grid: 0x395534 },
		village: { base: 0x604633, tile: 0xd5b68f, alternate: 0xbd9469, trim: 0xe7c58d, grid: 0x523b2a },
		city: { base: 0x3c4652, tile: 0xb3c2cf, alternate: 0x94a7b6, trim: 0x6ba8c7, grid: 0x313d4a },
		flowers: { base: 0x51643b, tile: 0xb5c989, alternate: 0x95b66d, trim: 0xf5c1d5, grid: 0x435535 },
		spikes: { base: 0x494052, tile: 0xa99db7, alternate: 0x877b9a, trim: 0x9d8caf, grid: 0x463d50 },
		galaxy: { base: 0x25203e, tile: 0x625381, alternate: 0x47365d, trim: 0xb68bff, grid: 0x211c38 },
		marble: { base: 0x303743, tile: 0xbfc6d1, alternate: 0x8995a5, trim: 0xf3f5f8, grid: 0xffffff },
		ocean: { base: 0x245b66, tile: 0x72c6c8, alternate: 0x4ea4b2, trim: 0x62e7d4, grid: 0x174d5b },
		gold: { base: 0x6a5320, tile: 0xe2c76f, alternate: 0xc8a951, trim: 0xffe189, grid: 0x5c481b }
	};

	let boardModel = "wood";
	try {
		boardModel = localStorage.getItem("boardModel") || boardModel;
	} catch (error) {}
	if (!themes[boardModel]) boardModel = "wood";
	boardModelSelect.value = boardModel;
	let boardModelGroup = null;
	let themeMaterials = null;
	let instanceMaterials = new Set();
	let qualityProfile = profile;
	let tileGeometry = createBeveledTileGeometry(THREE, 0.94, 0.07, scene.userData.renderQuality);

	function makeDeliveryCharacter(themeName) {
		const actor = new THREE.Group();
		const style = {
			person: { body: 0x397bb5, head: 0xf0bf91, accent: 0x523528 },
			rabbit: { body: 0xe9e1d3, head: 0xfff4e3, accent: 0xd887a6 },
			butterfly: { body: 0x49365f, head: 0xffd469, accent: 0xe868a7 },
			robot: { body: 0x42b8d5, head: 0x8feaff, accent: 0xffd35e },
			fire: { body: 0xff5b22, head: 0xffc247, accent: 0xffed9b },
			fish: { body: 0x43bfd0, head: 0x81e8e4, accent: 0xffa64a },
			penguin: { body: 0x24384b, head: 0xf4f5ed, accent: 0xffa43d },
			crystal: { body: 0x8e72b8, head: 0xc3a3f2, accent: 0xefe1ff }
		};
		const characterType = {
			wood: "person", neon: "robot", candy: "rabbit", ice: "penguin",
			lava: "fire", forest: "rabbit", garden: "rabbit", village: "person",
			city: "robot", flowers: "butterfly", spikes: "crystal", galaxy: "crystal",
			marble: "person", ocean: "fish", gold: "robot"
		}[themeName] || "person";
		const colors = style[characterType];
		const material = (color, roughness = 0.6, emissive = 0x000000) =>
			new THREE.MeshStandardMaterial({ color, roughness, emissive, emissiveIntensity: emissive ? 0.45 : 0 });
		const add = (geometry, color, x, y, z, scale = [1, 1, 1]) => {
			const mesh = new THREE.Mesh(geometry, material(color, 0.6, characterType === "fire" ? 0x9b1600 : 0x000000));
			mesh.position.set(x, y, z);
			mesh.scale.set(...scale);
			mesh.castShadow = true;
			actor.add(mesh);
			return mesh;
		};

		if (characterType === "person") {
			add(new THREE.CylinderGeometry(0.13, 0.17, 0.36, 8), colors.body, 0, 0.34, 0);
			add(new THREE.SphereGeometry(0.14, 12, 10), colors.head, 0, 0.62, 0);
			add(new THREE.SphereGeometry(0.15, 10, 8), colors.accent, 0, 0.72, -0.015, [1.05, 0.48, 1]);
			add(new THREE.CylinderGeometry(0.045, 0.055, 0.24, 6), colors.head, -0.19, 0.36, 0);
			add(new THREE.CylinderGeometry(0.045, 0.055, 0.24, 6), colors.head, 0.19, 0.36, 0);
			add(new THREE.CylinderGeometry(0.05, 0.06, 0.23, 6), colors.accent, -0.075, 0.11, 0);
			add(new THREE.CylinderGeometry(0.05, 0.06, 0.23, 6), colors.accent, 0.075, 0.11, 0);
		} else if (characterType === "rabbit") {
			add(new THREE.SphereGeometry(0.2, 12, 10), colors.body, 0, 0.22, 0, [1.25, 0.8, 0.85]);
			add(new THREE.SphereGeometry(0.145, 12, 10), colors.head, 0.13, 0.43, 0.015);
			const ear = add(new THREE.ConeGeometry(0.06, 0.31, 8), colors.head, 0.075, 0.68, 0);
			ear.rotation.z = 0.12;
			const ear2 = add(new THREE.ConeGeometry(0.06, 0.27, 8), colors.accent, 0.19, 0.66, 0.015);
			ear2.rotation.z = -0.18;
			add(new THREE.SphereGeometry(0.035, 8, 6), 0x26303a, 0.23, 0.46, 0.135);
		} else if (characterType === "butterfly") {
			add(new THREE.CylinderGeometry(0.035, 0.04, 0.32, 7), colors.body, 0, 0.36, 0);
			add(new THREE.SphereGeometry(0.06, 8, 6), colors.accent, 0, 0.57, 0);
			for (const side of [-1, 1]) {
				add(new THREE.SphereGeometry(0.14, 10, 8), colors.accent, side * 0.14, 0.43, 0, [1.15, 0.8, 0.35]);
				add(new THREE.SphereGeometry(0.1, 10, 8), 0xffd469, side * 0.11, 0.28, 0, [1, 0.75, 0.4]);
			}
		} else if (characterType === "robot") {
			add(new THREE.BoxGeometry(0.28, 0.32, 0.22), colors.body, 0, 0.3, 0);
			add(new THREE.BoxGeometry(0.25, 0.22, 0.22), colors.head, 0, 0.58, 0);
			add(new THREE.SphereGeometry(0.028, 8, 6), colors.accent, -0.06, 0.6, 0.115);
			add(new THREE.SphereGeometry(0.028, 8, 6), colors.accent, 0.06, 0.6, 0.115);
			add(new THREE.CylinderGeometry(0.025, 0.025, 0.14, 6), colors.accent, 0, 0.77, 0);
			add(new THREE.SphereGeometry(0.045, 8, 6), colors.accent, 0, 0.85, 0);
			add(new THREE.CylinderGeometry(0.045, 0.055, 0.2, 6), colors.body, -0.08, 0.1, 0);
			add(new THREE.CylinderGeometry(0.045, 0.055, 0.2, 6), colors.body, 0.08, 0.1, 0);
		} else if (characterType === "fire") {
			add(new THREE.SphereGeometry(0.2, 12, 10), colors.body, 0, 0.25, 0, [0.85, 1.15, 0.8]);
			add(new THREE.ConeGeometry(0.11, 0.28, 8), colors.head, 0, 0.52, 0);
			add(new THREE.ConeGeometry(0.06, 0.17, 6), colors.accent, -0.12, 0.49, 0);
			add(new THREE.ConeGeometry(0.06, 0.17, 6), colors.accent, 0.12, 0.49, 0);
		} else if (characterType === "fish") {
			add(new THREE.SphereGeometry(0.2, 12, 10), colors.body, 0, 0.28, 0, [1.2, 0.72, 0.65]);
			add(new THREE.ConeGeometry(0.12, 0.22, 3), colors.accent, -0.26, 0.28, 0);
			add(new THREE.SphereGeometry(0.035, 8, 6), 0xffffff, 0.16, 0.34, 0.1);
			add(new THREE.SphereGeometry(0.018, 8, 6), 0x17202b, 0.18, 0.34, 0.16);
		} else if (characterType === "penguin") {
			add(new THREE.SphereGeometry(0.22, 12, 10), colors.body, 0, 0.27, 0, [0.85, 1.2, 0.85]);
			add(new THREE.SphereGeometry(0.15, 12, 10), colors.head, 0, 0.49, 0.035);
			add(new THREE.ConeGeometry(0.07, 0.13, 6), colors.accent, 0, 0.42, 0.17, [1, 0.7, 1]);
			add(new THREE.CylinderGeometry(0.055, 0.06, 0.08, 6), colors.accent, -0.1, 0.055, 0);
			add(new THREE.CylinderGeometry(0.055, 0.06, 0.08, 6), colors.accent, 0.1, 0.055, 0);
		} else {
			add(new THREE.OctahedronGeometry(0.24, 0), colors.body, 0, 0.3, 0, [0.9, 1.2, 0.9]);
			add(new THREE.OctahedronGeometry(0.15, 0), colors.head, 0, 0.58, 0);
			add(new THREE.ConeGeometry(0.08, 0.2, 5), colors.accent, -0.14, 0.62, 0);
			add(new THREE.ConeGeometry(0.08, 0.2, 5), colors.accent, 0.14, 0.62, 0);
		}
		return actor;
	}

	function animateDelivery(targetX, targetZ) {
		const actor = makeDeliveryCharacter(boardModel);
		const edge = boardSize / 2 + 0.85;
		const cornerX = targetX < 0 ? -edge : edge;
		const cornerZ = targetZ < 0 ? -edge : edge;
		const start = new THREE.Vector3(cornerX, 0, cornerZ);
		const destination = new THREE.Vector3(targetX, 0, targetZ);
		const direction = destination.clone().sub(start);
		actor.position.copy(start);
		actor.rotation.y = Math.atan2(direction.x, direction.z);
		scene.add(actor);
		const startedAt = performance.now();
		const duration = 720;

		return new Promise(resolve => {
			let resolved = false;
			const finish = () => {
				if (resolved) return;
				resolved = true;
				scene.remove(actor);
				actor.traverse(object => {
					if (object.geometry) object.geometry.dispose();
					if (object.material) object.material.dispose();
				});
				resolve();
			};
			const fallback = setTimeout(finish, duration + 450);
			function step(now) {
				if (resolved) return;
				const progress = Math.min(1, (now - startedAt) / duration);
				const eased = progress * progress * (3 - 2 * progress);
				actor.position.lerpVectors(start, destination, eased);
				actor.position.y = Math.sin(progress * Math.PI) * 0.12;
				if (boardModel === "flowers" || boardModel === "candy" || boardModel === "ice") {
					actor.position.y += Math.sin(progress * Math.PI * 4) * 0.06;
				}
				if (progress < 1) {
					requestAnimationFrame(step);
					return;
				}
				clearTimeout(fallback);
				setTimeout(finish, 120);
			}
			requestAnimationFrame(step);
		});
	}

	function setBoardModel(themeName, nextProfile = qualityProfile) {
		boardModel = themes[themeName] ? themeName : "wood";
		const theme = themes[boardModel];
		qualityProfile = nextProfile;
		if (boardModelGroup) {
			scene.remove(boardModelGroup);
			const disposedGeometries = new Set();
			const sharedMaterials = new Set(themeMaterials
				? [themeMaterials.tile, themeMaterials.alternate, themeMaterials.base, themeMaterials.trim]
				: []);
			boardModelGroup.traverse(object => {
				if (object.geometry && object.geometry !== tileGeometry && !disposedGeometries.has(object.geometry)) {
					object.geometry.dispose();
					disposedGeometries.add(object.geometry);
				}
				if (object.material && !sharedMaterials.has(object.material) && !instanceMaterials.has(object.material)) object.material.dispose();
			});
			if (themeMaterials) themeMaterials.dispose();
			instanceMaterials.forEach(material => material.dispose());
		}

		boardModelSelect.value = boardModel;
		boardModelGroup = new THREE.Group();
		instanceMaterials = new Set();
		themeMaterials = createThemeMaterials(THREE, boardModel, qualityProfile);
		applyThemeEnvironment(themeMaterials, boardModel, qualityProfile.reflections ? environmentTexture : null);
		const centerOffset = (boardSize / 2) - 0.5;
		const supportGeometry = createSupportGeometry(THREE, boardSize, scene.userData.renderQuality);
		const support = new THREE.Mesh(supportGeometry.base, themeMaterials.base);
		support.position.y = -0.29;
		boardModelGroup.add(support);
		if (supportGeometry.detail) {
			const supportTrim = new THREE.Mesh(supportGeometry.detail, themeMaterials.trim);
			supportTrim.position.y = -0.205;
			boardModelGroup.add(supportTrim);
		}
		const slab = new THREE.Mesh(
			new THREE.BoxGeometry(boardSize + 0.18, 0.18, boardSize + 0.18),
			themeMaterials.base
		);
		slab.position.y = -0.15;
		boardModelGroup.add(slab);

		for (let row = 0; row < boardSize; row++) {
			for (let column = 0; column < boardSize; column++) {
				const alternate = (row + column) % 2 === 1;
				const tile = new THREE.Mesh(tileGeometry, alternate ? themeMaterials.alternate : themeMaterials.tile);
				tile.position.set(column - centerOffset, 0.01 - tileGeometry.userData.topY, row - centerOffset);
				boardModelGroup.add(tile);
			}
		}

		const railMaterial = themeMaterials.trim;
		for (const side of [-1, 1]) {
			const xRail = new THREE.Mesh(
				new THREE.BoxGeometry(0.08, 0.08, boardSize + 0.16),
				railMaterial
			);
			xRail.position.set(side * (boardSize / 2 + 0.04), -0.045, 0);
			boardModelGroup.add(xRail);

			const zRail = new THREE.Mesh(
				new THREE.BoxGeometry(boardSize + 0.16, 0.08, 0.08),
				railMaterial
			);
			zRail.position.set(0, -0.045, side * (boardSize / 2 + 0.04));
			boardModelGroup.add(zRail);
		}

		function addScenery(geometry, color, x, y, z, options = {}) {
			const mesh = new THREE.Mesh(geometry, new THREE.MeshStandardMaterial({
				color,
				roughness: options.roughness ?? 0.72,
				metalness: options.metalness ?? 0.02,
				emissive: options.emissive ?? 0x000000,
				emissiveIntensity: options.emissiveIntensity ?? 0
			}));
			mesh.position.set(x, y, z);
			if (options.rotationY) mesh.rotation.y = options.rotationY;
			if (options.scale) mesh.scale.set(...options.scale);
			mesh.castShadow = true;
			boardModelGroup.add(mesh);
			return mesh;
		}

		function addInstancedScenery(geometry, material, entries) {
			if (!entries.length) {
				geometry.dispose();
				material.dispose();
				return;
			}
			instanceMaterials.add(material);
			if (!THREE.InstancedMesh) {
				entries.forEach(entry => {
					const instanceMaterial = material.clone();
					if (entry.color) instanceMaterial.color.setHex(entry.color);
					instanceMaterials.add(instanceMaterial);
					const mesh = new THREE.Mesh(geometry, instanceMaterial);
					mesh.position.set(entry.x, entry.y, entry.z);
					mesh.rotation.set(entry.rx || 0, entry.ry || 0, entry.rz || 0);
					mesh.scale.set(...(entry.scale || [1, 1, 1]));
					boardModelGroup.add(mesh);
				});
				return;
			}
			const instances = new THREE.InstancedMesh(geometry, material, entries.length);
			const transform = new THREE.Object3D();
			entries.forEach((entry, index) => {
				transform.position.set(entry.x, entry.y, entry.z);
				transform.rotation.set(entry.rx || 0, entry.ry || 0, entry.rz || 0);
				transform.scale.set(...(entry.scale || [1, 1, 1]));
				transform.updateMatrix();
				instances.setMatrixAt(index, transform.matrix);
				if (entry.color) instances.setColorAt(index, new THREE.Color(entry.color));
			});
			instances.instanceMatrix.needsUpdate = true;
			instances.castShadow = true;
			instances.receiveShadow = true;
			boardModelGroup.add(instances);
		}

		const edge = boardSize / 2 + 0.48;
		if (boardModel === "garden") {
			for (const x of [-edge, edge]) {
				for (const z of [-edge, edge]) {
					addScenery(new THREE.CylinderGeometry(0.09, 0.13, 0.62, 8), 0x76502d, x, 0.27, z);
					addScenery(new THREE.SphereGeometry(0.43, 12, 10), 0x3c7b3b, x, 0.75, z, { scale: [1, 1.12, 1] });
					addScenery(new THREE.SphereGeometry(0.29, 10, 8), 0x579447, x + 0.23, 0.58, z - 0.12);
				}
			}
			for (let index = 0; index < boardSize; index++) {
				const along = index - (boardSize - 1) / 2;
				for (const side of [-1, 1]) {
					addScenery(new THREE.SphereGeometry(0.2, 10, 8), 0x477a35, along, 0.12, side * edge, { scale: [1.35, 0.7, 1] });
				}
			}
		} else if (boardModel === "village") {
			for (const x of [-edge, edge]) {
				for (const z of [-edge, edge]) {
					addScenery(new THREE.BoxGeometry(0.72, 0.52, 0.64), 0xe2c18d, x, 0.29, z);
					addScenery(new THREE.ConeGeometry(0.56, 0.48, 4), 0x8f4936, x, 0.78, z, { rotationY: Math.PI / 4 });
					addScenery(new THREE.BoxGeometry(0.16, 0.31, 0.04), 0x543d2d, x, 0.2, z + 0.34);
					addScenery(new THREE.BoxGeometry(0.18, 0.16, 0.04), 0x8ed3dc, x - 0.22, 0.38, z + 0.34, { emissive: 0x24434a });
					addScenery(new THREE.CylinderGeometry(0.08, 0.12, 0.3, 7), 0x4d7139, x + 0.62, 0.16, z + 0.1);
				}
			}
		} else if (boardModel === "city") {
			for (const x of [-edge, edge]) {
				for (const z of [-edge, edge]) {
					const height = 0.9 + ((Math.round(x + z) + boardSize + 8) % 3) * 0.28;
					addScenery(new THREE.BoxGeometry(0.62, height, 0.62), 0x596777, x, height / 2, z);
					addScenery(new THREE.BoxGeometry(0.68, 0.08, 0.68), 0x899aa7, x, height + 0.04, z);
					for (let floor = 0; floor < 3; floor++) {
						for (const side of [-1, 1]) {
							addScenery(new THREE.BoxGeometry(0.1, 0.12, 0.025), 0xffd779, x + side * 0.17, 0.2 + floor * 0.25, z + 0.32, { emissive: 0x6a4510, emissiveIntensity: 0.35 });
						}
					}
				}
			}
		} else if (boardModel === "flowers") {
			const petals = [];
			const flowerCenters = [];
			const flowerCount = qualityProfile.decorativeDetail < 0.8 ? Math.ceil(boardSize / 2) : boardSize;
			for (let index = 0; index < flowerCount; index++) {
				const along = index - (flowerCount - 1) / 2;
				for (const side of [-1, 1]) {
					const x = along;
					const z = side * edge;
					addScenery(new THREE.CylinderGeometry(0.025, 0.035, 0.32, 6), 0x3d7b3e, x, 0.16, z);
					const flowerColor = [0xf08ab4, 0xffd44f, 0x9c83ee, 0xf4f0e2][index % 4];
					const petalCount = qualityProfile.decorativeDetail < 0.8 ? 4 : 5;
					for (let petal = 0; petal < petalCount; petal++) {
						const angle = petal * Math.PI * 2 / 5;
						petals.push({
							x: x + Math.cos(angle) * 0.12,
							y: 0.34,
							z: z + Math.sin(angle) * 0.12,
							scale: [1.15, 0.8, 0.35],
							color: flowerColor
						});
					}
					flowerCenters.push({ x, y: 0.35, z, scale: [1, 1, 1], color: 0xffbd3d });
				}
			}
			addInstancedScenery(new THREE.SphereGeometry(0.09, 8, 6),
				new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.55 }), petals);
			addInstancedScenery(new THREE.SphereGeometry(0.065, 8, 6),
				new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.55 }), flowerCenters);
		} else if (boardModel === "spikes") {
			for (let index = 0; index < boardSize + 1; index++) {
				const along = index - boardSize / 2;
				for (const side of [-1, 1]) {
					addScenery(new THREE.ConeGeometry(0.22, 0.72, 7), 0x777080, along, 0.36, side * edge, { metalness: 0.26 });
					addScenery(new THREE.ConeGeometry(0.22, 0.72, 7), 0x625a6c, side * edge, 0.36, along, { rotationY: Math.PI / 2, metalness: 0.26 });
				}
			}
		} else if (boardModel === "ice") {
			for (const x of [-edge, edge]) {
				for (const z of [-edge, edge]) {
					addScenery(new THREE.OctahedronGeometry(0.32, 0), 0xb9efff, x, 0.34, z,
						{ scale: [0.72, 1.8, 0.72], metalness: 0.16, roughness: 0.18 });
					addScenery(new THREE.OctahedronGeometry(0.18, 0), 0x68c9f0, x + 0.28, 0.2, z - 0.16,
						{ scale: [0.7, 1.25, 0.7], metalness: 0.16, roughness: 0.18 });
				}
			}
		} else if (boardModel === "ocean") {
			const coralColors = [0xf07f65, 0xf1bd62, 0x8c79c7, 0x57c5b9];
			for (let index = 0; index < boardSize; index++) {
				const along = index - (boardSize - 1) / 2;
				for (const side of [-1, 1]) {
					const z = side * edge;
					const color = coralColors[index % coralColors.length];
					addScenery(new THREE.CylinderGeometry(0.08, 0.12, 0.25, 7), color, along, 0.13, z);
					addScenery(new THREE.ConeGeometry(0.12, 0.32, 6), color, along - 0.1, 0.38, z, { rotationY: 0.3 });
					addScenery(new THREE.ConeGeometry(0.1, 0.27, 6), color, along + 0.12, 0.35, z + side * 0.12, { rotationY: -0.25 });
					addScenery(new THREE.SphereGeometry(0.18, 8, 6), 0x5c7770, along, 0.08, z + side * 0.12);
				}
			}
		} else if (boardModel === "lava") {
			for (let index = 0; index < boardSize + 1; index++) {
				const along = index - boardSize / 2;
				for (const side of [-1, 1]) {
					const rock = addScenery(new THREE.DodecahedronGeometry(0.28, 0), 0x342523,
						along, 0.19, side * edge, { scale: [1.2, 0.8, 0.9] });
					rock.rotation.set(index * 0.4, index * 0.7, index * 0.2);
					addScenery(new THREE.BoxGeometry(0.45, 0.035, 0.07), 0xff5a13,
						along, 0.08, side * (boardSize / 2 + 0.16),
						{ emissive: 0xff3100, emissiveIntensity: 1.2, rotationY: index % 2 ? 0.25 : -0.2 });
				}
			}
		}

		boardModelGroup.traverse(object => {
			if (object.isMesh) object.receiveShadow = true;
		});
		scene.add(boardModelGroup);
		grid.material.color.setHex(theme.grid);
		applyThemeFog(THREE, scene, boardModel, qualityProfile);
		try {
			localStorage.setItem("boardModel", boardModel);
		} catch (error) {}
	}

	boardModelSelect.addEventListener("change", () => setBoardModel(boardModelSelect.value));
	setBoardModel(boardModel);
	function setQuality(nextProfile) {
		tileGeometry = createBeveledTileGeometry(THREE, 0.94, 0.07, scene.userData.renderQuality);
		setBoardModel(boardModel, nextProfile);
	}
	let winningLine = null;
	let winningHighlights = [];
	let winningStartedAt = 0;
	let winningLineStart = null;
	let winningLineDirection = null;

	function clearWinningLine() {
		if (winningLine) {
			scene.remove(winningLine);
			winningLine.geometry.dispose();
			winningLine.material.dispose();
			winningLine = null;
		}
		winningLineStart = null;
		winningLineDirection = null;
		winningHighlights.forEach(mesh => {
			scene.remove(mesh);
			mesh.geometry.dispose();
			mesh.material.dispose();
		});
		winningHighlights = [];
	}

	function showWinningLine(cells, color) {
		clearWinningLine();
		if (!cells || cells.length < 2) return;
		const offset = boardSize / 2 - 0.5;
		const first = cells[0];
		const last = cells[cells.length - 1];
		const start = new THREE.Vector3(first.column - offset, 0.2, first.row - offset);
		const end = new THREE.Vector3(last.column - offset, 0.2, last.row - offset);
		const direction = end.clone().sub(start);
		const geometry = new THREE.CylinderGeometry(0.035, 0.035, direction.length(), 12);
		const material = new THREE.MeshBasicMaterial({
			color,
			depthTest: false,
			transparent: true,
			opacity: 0.96
		});
		winningLine = new THREE.Mesh(geometry, material);
		winningLine.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), direction.clone().normalize());
		winningLine.position.copy(start);
		winningLine.scale.y = 0.001;
		winningLine.renderOrder = 20;
		scene.add(winningLine);
		winningLineStart = start;
		winningLineDirection = direction;
		const ringGeometry = new THREE.TorusGeometry(0.35, 0.025, 8, 28);
		cells.forEach(cell => {
			const ring = new THREE.Mesh(ringGeometry.clone(), new THREE.MeshBasicMaterial({
				color,
				transparent: true,
				opacity: 0.75,
				depthTest: false
			}));
			ring.rotation.x = -Math.PI / 2;
			ring.position.set(cell.column - offset, 0.1, cell.row - offset);
			ring.renderOrder = 19;
			scene.add(ring);
			winningHighlights.push(ring);
		});
		ringGeometry.dispose();
		winningStartedAt = performance.now();
	}

	function updateWinningLine(time) {
		if (!winningLine) return;
		const progress = Math.min(1, (time - winningStartedAt) / 650);
		winningLine.scale.y = Math.max(0.001, progress);
		winningLine.position.copy(winningLineStart).addScaledVector(winningLineDirection, progress / 2);
		const pulse = 0.72 + (Math.sin(time / 180) + 1) * 0.14;
		winningHighlights.forEach(ring => {
			ring.material.opacity = pulse;
			ring.scale.setScalar(1 + (1 - pulse) * 0.12);
		});
	}

	function resizeBoard(nextBoardSize) {
		boardSize = nextBoardSize;
		clearWinningLine();
		ground.geometry.dispose();
		ground.geometry = new THREE.PlaneGeometry(boardSize, boardSize);
		highlight.geometry.dispose();
		highlight.geometry = new THREE.PlaneGeometry(1, 1);
		scene.remove(grid);
		grid.geometry.dispose();
		grid.material.dispose();
		grid = new THREE.GridHelper(boardSize, boardSize);
		scene.add(grid);
		tileGeometry = createBeveledTileGeometry(THREE, 0.94, 0.07, scene.userData.renderQuality);
		setBoardModel(boardModel);
	}

	function dispose() {
		clearWinningLine();
		scene.remove(ground, highlight, grid);
		ground.geometry.dispose();
		ground.material.dispose();
		highlight.geometry.dispose();
		highlight.material.dispose();
		grid.geometry.dispose();
		grid.material.dispose();
		if (boardModelGroup) {
			scene.remove(boardModelGroup);
			boardModelGroup.traverse(object => {
				if (object.geometry && object.geometry !== tileGeometry) object.geometry.dispose();
			});
		}
		if (themeMaterials) themeMaterials.dispose();
		instanceMaterials.forEach(material => material.dispose());
		tileGeometry.dispose();
	}

	return { ground, highlight, get grid() { return grid; }, setBoardModel, setQuality, animateDelivery, resizeBoard, showWinningLine, updateWinningLine, clearWinningLine, dispose };
}
