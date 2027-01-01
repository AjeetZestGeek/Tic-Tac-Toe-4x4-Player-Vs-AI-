const TOKEN_OPTIONS = {
	alien: "Funny alien",
	robot: "Little robot",
	rocket: "Rocket",
	ufo: "UFO",
	crystal: "Crystal",
	dinosaur: "Tiny dinosaur",
	donut: "Happy donut",
	pumpkin: "Pumpkin pal",
	fish: "Puffy fish",
	crown: "Royal crown",
	ghost: "Friendly ghost"
};

export function createTokenSystem(THREE, token1Select, token2Select, environmentTexture = null) {
	let token1Type = "alien";
	let token2Type = "robot";
	try {
		token1Type = localStorage.getItem("token1") || token1Type;
		token2Type = localStorage.getItem("token2") || token2Type;
	} catch (error) {}

	if (!TOKEN_OPTIONS[token1Type]) token1Type = "alien";
	if (!TOKEN_OPTIONS[token2Type] || token2Type === token1Type) {
		token2Type = Object.keys(TOKEN_OPTIONS).find(type => type !== token1Type);
	}
	token1Select.value = token1Type;
	token2Select.value = token2Type;

	function updateTokenSelections(changedSelect) {
		if (token1Select.value === token2Select.value) {
			const otherSelect = changedSelect === token1Select ? token2Select : token1Select;
			const replacement = Object.keys(TOKEN_OPTIONS).find(type => type !== changedSelect.value);
			otherSelect.value = replacement;
		}
		token1Type = token1Select.value;
		token2Type = token2Select.value;
		for (const option of token1Select.options) option.disabled = option.value === token2Type;
		for (const option of token2Select.options) option.disabled = option.value === token1Type;
		try {
			localStorage.setItem("token1", token1Type);
			localStorage.setItem("token2", token2Type);
		} catch (error) {}
	}

	window.updateTokenSelections = function (selectId) {
		updateTokenSelections(selectId === "token1-select" ? token1Select : token2Select);
	};
	token1Select.addEventListener("change", () => updateTokenSelections(token1Select));
	token2Select.addEventListener("change", () => updateTokenSelections(token2Select));
	updateTokenSelections(token1Select);

	const materialCache = new Map();
	const textureMaps = new Map();

	function createTextureMaps(type, metalBody, roughness) {
		if (!textureMaps.has(type) && typeof document !== "undefined") {
			const size = 128;
			const makeCanvas = () => {
				const canvas = document.createElement("canvas");
				canvas.width = size;
				canvas.height = size;
				return canvas;
			};
			const colorCanvas = makeCanvas();
			const colorContext = colorCanvas.getContext("2d");
			colorContext.fillStyle = "#fff";
			colorContext.fillRect(0, 0, size, size);
			colorContext.strokeStyle = "rgba(30,35,45,.10)";
			colorContext.lineWidth = 2;
			if (type === "robot" || type === "rocket" || type === "ufo" || type === "crown") {
				for (let line = 0; line < 18; line++) {
					const y = line * 8;
					colorContext.beginPath();
					colorContext.moveTo(0, y);
					colorContext.lineTo(size, y + 3);
					colorContext.stroke();
				}
			} else if (type === "dinosaur" || type === "pumpkin" || type === "fish") {
				for (let y = 8; y < size; y += 16) {
					for (let x = (y / 16 % 2) * 8; x < size; x += 16) {
						colorContext.beginPath();
						colorContext.arc(x, y, 4, 0, Math.PI * 2);
						colorContext.stroke();
					}
				}
			} else {
				for (let index = 0; index < 36; index++) {
					const x = (index * 37) % size;
					const y = (index * 61) % size;
					colorContext.fillStyle = "rgba(40,50,70,.08)";
					colorContext.fillRect(x, y, 2, 2);
				}
			}

			const roughnessCanvas = makeCanvas();
			const roughnessContext = roughnessCanvas.getContext("2d");
			const roughnessValue = Math.round(roughness * 255);
			roughnessContext.fillStyle = `rgb(${roughnessValue},${roughnessValue},${roughnessValue})`;
			roughnessContext.fillRect(0, 0, size, size);
			roughnessContext.strokeStyle = "rgba(255,255,255,.12)";
			for (let y = 0; y < size; y += 12) {
				roughnessContext.beginPath();
				roughnessContext.moveTo(0, y);
				roughnessContext.lineTo(size, y + 2);
				roughnessContext.stroke();
			}

			const normalCanvas = makeCanvas();
			const normalContext = normalCanvas.getContext("2d");
			normalContext.fillStyle = "rgb(128,128,255)";
			normalContext.fillRect(0, 0, size, size);
			normalContext.strokeStyle = "rgba(128,138,245,.5)";
			normalContext.lineWidth = 2;
			for (let line = 0; line < size; line += 12) {
				normalContext.beginPath();
				normalContext.moveTo(0, line);
				normalContext.lineTo(size, line + 2);
				normalContext.stroke();
			}

			const colorMap = new THREE.CanvasTexture(colorCanvas);
			const roughnessMap = new THREE.CanvasTexture(roughnessCanvas);
			const normalMap = new THREE.CanvasTexture(normalCanvas);
			colorMap.encoding = THREE.sRGBEncoding;
			roughnessMap.encoding = THREE.LinearEncoding;
			normalMap.encoding = THREE.LinearEncoding;
			for (const texture of [colorMap, roughnessMap, normalMap]) {
				texture.anisotropy = 4;
				texture.needsUpdate = true;
			}
			textureMaps.set(type, {
				map: colorMap,
				roughnessMap,
				normalMap,
				metalnessMap: new THREE.CanvasTexture(makeMetalnessCanvas(metalBody, size))
			});
			const maps = textureMaps.get(type);
			maps.metalnessMap.encoding = THREE.LinearEncoding;
			maps.metalnessMap.anisotropy = 4;
			maps.metalnessMap.needsUpdate = true;
		}
		return textureMaps.get(type) || {};
	}

	function makeMetalnessCanvas(metalBody, size) {
		const canvas = document.createElement("canvas");
		canvas.width = size;
		canvas.height = size;
		const context = canvas.getContext("2d");
		const value = metalBody ? 190 : 35;
		context.fillStyle = `rgb(${value},${value},${value})`;
		context.fillRect(0, 0, size, size);
		return canvas;
	}

	function makeToken(type) {
		const group = new THREE.Group();
		const metalBody = ["robot", "rocket", "ufo", "crown"].includes(type);
		const material = (color, roughness = metalBody ? 0.24 : 0.34, metalness = metalBody ? 0.5 : 0.08) => {
			const key = `${type}:${color}:${roughness}:${metalness}`;
			if (!materialCache.has(key)) {
				const glowColors = {
					robot: [0xff334f, 0xffd84a],
					rocket: [0x58b8ff],
					ufo: [0xfff6b0],
					crystal: [0x66e8ff],
					crown: [0xff4b73, 0x57dfff],
					pumpkin: [0x26130a]
				};
				const emissive = glowColors[type]?.includes(color) ? color : 0x000000;
				const settings = {
					color,
					roughness,
					metalness,
					emissive,
					emissiveIntensity: emissive ? 0.62 : 0,
					...createTextureMaps(type, metalBody, roughness)
				};
				if (environmentTexture && metalness > 0.25) {
					settings.envMap = environmentTexture;
					settings.envMapIntensity = 0.28;
				}
				if (THREE.MeshPhysicalMaterial) {
					settings.clearcoat = 0.18;
					settings.clearcoatRoughness = 0.28;
				}
				materialCache.set(key, THREE.MeshPhysicalMaterial
					? new THREE.MeshPhysicalMaterial(settings)
					: new THREE.MeshStandardMaterial(settings));
			}
			return materialCache.get(key);
		};
		const addMesh = (geometry, color, x = 0, y = 0, z = 0, scale = 1) => {
			geometry.computeVertexNormals();
			const mesh = new THREE.Mesh(geometry, material(color));
			mesh.position.set(x, y, z);
			mesh.scale.setScalar(scale);
			group.add(mesh);
			return mesh;
		};

		if (type === "alien") {
			addMesh(new THREE.SphereGeometry(0.27, 24, 18), 0x54e36b);
			addMesh(new THREE.SphereGeometry(0.075, 12, 10), 0xffffff, -0.105, 0.07, 0.205);
			addMesh(new THREE.SphereGeometry(0.075, 12, 10), 0xffffff, 0.105, 0.07, 0.205);
			addMesh(new THREE.SphereGeometry(0.035, 10, 8), 0x171717, -0.105, 0.07, 0.265);
			addMesh(new THREE.SphereGeometry(0.035, 10, 8), 0x171717, 0.105, 0.07, 0.265);
			addMesh(new THREE.TorusGeometry(0.07, 0.018, 8, 18, Math.PI), 0x172017, 0, -0.08, 0.25);
		} else if (type === "robot") {
			addMesh(new THREE.BoxGeometry(0.42, 0.38, 0.32), 0x39bde8, 0, -0.025);
			addMesh(new THREE.BoxGeometry(0.32, 0.25, 0.28), 0x80e8ff, 0, 0.24);
			addMesh(new THREE.SphereGeometry(0.035, 10, 8), 0xff334f, -0.075, 0.27, 0.15);
			addMesh(new THREE.SphereGeometry(0.035, 10, 8), 0xff334f, 0.075, 0.27, 0.15);
			addMesh(new THREE.CylinderGeometry(0.018, 0.018, 0.12, 8), 0xffd84a, 0, 0.43);
			addMesh(new THREE.SphereGeometry(0.04, 12, 8), 0xffd84a, 0, 0.5);
		} else if (type === "rocket") {
			addMesh(new THREE.CylinderGeometry(0.12, 0.18, 0.42, 12), 0xff6457, 0, 0.02);
			addMesh(new THREE.ConeGeometry(0.12, 0.2, 12), 0xffd247, 0, 0.33);
			addMesh(new THREE.ConeGeometry(0.09, 0.16, 10), 0x58b8ff, 0, -0.24);
			addMesh(new THREE.SphereGeometry(0.055, 12, 8), 0x8feaff, 0, 0.04, 0.13);
		} else if (type === "ufo") {
			addMesh(new THREE.SphereGeometry(0.18, 18, 12), 0x8edbff, 0, 0.16);
			addMesh(new THREE.CylinderGeometry(0.33, 0.23, 0.12, 24), 0x995cff, 0, -0.02);
			addMesh(new THREE.TorusGeometry(0.3, 0.025, 8, 24), 0xffe45c, 0, -0.01);
			for (let i = 0; i < 5; i++) {
				const angle = i * Math.PI * 2 / 5;
				addMesh(new THREE.SphereGeometry(0.025, 8, 6), 0xfff6b0,
					Math.cos(angle) * 0.21, -0.09, Math.sin(angle) * 0.21);
			}
		} else if (type === "crystal") {
			addMesh(new THREE.DodecahedronGeometry(0.3, 0), 0xb06cff);
			addMesh(new THREE.OctahedronGeometry(0.12), 0x66e8ff, 0.22, 0.18, 0, 0.65);
		} else if (type === "dinosaur") {
			addMesh(new THREE.SphereGeometry(0.22, 16, 12), 0x65c66f);
			addMesh(new THREE.SphereGeometry(0.14, 14, 10), 0x7be183, 0.17, 0.17, 0.02);
			addMesh(new THREE.ConeGeometry(0.09, 0.17, 8), 0xffc857, 0.28, 0.22, 0.1);
			addMesh(new THREE.SphereGeometry(0.025, 8, 6), 0x152215, 0.22, 0.2, 0.14);
			addMesh(new THREE.ConeGeometry(0.06, 0.12, 6), 0x258a48, -0.08, 0.21);
			addMesh(new THREE.ConeGeometry(0.06, 0.12, 6), 0x258a48, 0.03, 0.22);
		} else if (type === "donut") {
			addMesh(new THREE.TorusGeometry(0.22, 0.12, 14, 24), 0xd8904b);
			addMesh(new THREE.TorusGeometry(0.22, 0.035, 8, 24), 0xff72b8, 0, 0.07);
			const colors = [0x43d9ff, 0xffef5b, 0x74ed83, 0xb783ff, 0xff805f];
			for (let i = 0; i < colors.length; i++) {
				const angle = i * Math.PI * 2 / colors.length;
				addMesh(new THREE.SphereGeometry(0.026, 8, 6), colors[i],
					Math.cos(angle) * 0.24, 0.12, Math.sin(angle) * 0.24);
			}
		} else if (type === "pumpkin") {
			const pumpkin = addMesh(new THREE.SphereGeometry(0.27, 18, 14), 0xff8a2c);
			pumpkin.scale.set(1, 0.82, 0.9);
			addMesh(new THREE.CylinderGeometry(0.045, 0.06, 0.14, 8), 0x4b9e46, 0, 0.27);
			addMesh(new THREE.SphereGeometry(0.035, 8, 6), 0x26130a, -0.09, 0.04, 0.22);
			addMesh(new THREE.SphereGeometry(0.035, 8, 6), 0x26130a, 0.09, 0.04, 0.22);
			addMesh(new THREE.ConeGeometry(0.04, 0.07, 8), 0x42210c, 0, -0.05, 0.23);
		} else if (type === "fish") {
			const body = addMesh(new THREE.SphereGeometry(0.25, 18, 14), 0xff8d4a);
			body.scale.set(1.25, 0.8, 0.65);
			addMesh(new THREE.ConeGeometry(0.14, 0.24, 3), 0xffd24a, -0.33);
			addMesh(new THREE.SphereGeometry(0.035, 8, 6), 0xffffff, 0.16, 0.07, 0.14);
			addMesh(new THREE.SphereGeometry(0.018, 8, 6), 0x171717, 0.18, 0.07, 0.16);
			const fin = addMesh(new THREE.ConeGeometry(0.1, 0.18, 3), 0xffd24a, -0.02, 0.16);
			fin.rotation.z = Math.PI / 2;
		} else if (type === "crown") {
			addMesh(new THREE.CylinderGeometry(0.24, 0.24, 0.12, 8), 0xffd84a, 0, -0.05);
			addMesh(new THREE.ConeGeometry(0.08, 0.2, 5), 0xffd84a, -0.18, 0.1);
			addMesh(new THREE.ConeGeometry(0.08, 0.2, 5), 0xffd84a, 0, 0.1);
			addMesh(new THREE.ConeGeometry(0.08, 0.2, 5), 0xffd84a, 0.18, 0.1);
			addMesh(new THREE.SphereGeometry(0.035, 8, 6), 0xff4b73, -0.15, -0.05, 0.22);
			addMesh(new THREE.SphereGeometry(0.035, 8, 6), 0x57dfff, 0.15, -0.05, 0.22);
		} else {
			addMesh(new THREE.SphereGeometry(0.24, 20, 16), 0xd9f5ff, 0, 0.08);
			addMesh(new THREE.CylinderGeometry(0.24, 0.24, 0.24, 20), 0xd9f5ff, 0, -0.12);
			addMesh(new THREE.SphereGeometry(0.035, 8, 6), 0x142232, -0.08, 0.1, 0.2);
			addMesh(new THREE.SphereGeometry(0.035, 8, 6), 0x142232, 0.08, 0.1, 0.2);
			addMesh(new THREE.TorusGeometry(0.045, 0.015, 8, 14, Math.PI), 0x142232, 0, 0.015, 0.22);
		}
		group.traverse(object => {
			if (object.isMesh) object.castShadow = true;
		});
		const bounds = new THREE.Box3().setFromObject(group);
		const center = bounds.getCenter(new THREE.Vector3());
		const size = bounds.getSize(new THREE.Vector3());
		const halfHeight = size.y / 2;
		const token = new THREE.Group();
		group.position.y = -center.y;
		token.add(group);
		token.userData.tokenHalfWidth = size.x / 2;
		token.userData.tokenHalfHeight = halfHeight;
		token.userData.tokenHalfDepth = size.z / 2;
		token.userData.surfaceY = 0.012;
		token.position.y = token.userData.surfaceY + halfHeight;
		return token;
	}

	return {
		makeToken,
		get token1Type() { return token1Type; },
		get token2Type() { return token2Type; }
	};
}
