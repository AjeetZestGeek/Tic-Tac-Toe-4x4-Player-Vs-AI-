const PRESETS = {
	wood: { tile: 0x94613a, alternate: 0x774722, base: 0x4a2d18, trim: 0xe2ad64, roughness: 0.68, metalness: 0.04 },
	neon: { tile: 0x102936, alternate: 0x0b202b, base: 0x07121b, trim: 0x00e5ff, roughness: 0.32, metalness: 0.48, emissive: 0x002f3b },
	candy: { tile: 0xff8fc7, alternate: 0x9fe8ff, base: 0x682b65, trim: 0xfff3a6, roughness: 0.24, metalness: 0.04, clearcoat: 0.65 },
	ice: { tile: 0x9ce8ff, alternate: 0x64bde4, base: 0x194f73, trim: 0xe4ffff, roughness: 0.2, metalness: 0.18, clearcoat: 0.7 },
	lava: { tile: 0x751e12, alternate: 0x9d3515, base: 0x42130e, trim: 0xffa52f, roughness: 0.82, metalness: 0.05, emissive: 0x3f0800 },
	forest: { tile: 0x38734a, alternate: 0x28573a, base: 0x173b29, trim: 0x9acb63, roughness: 0.86, metalness: 0.02 },
	garden: { tile: 0x527b3d, alternate: 0x71964d, base: 0x26452a, trim: 0xc3a36a, roughness: 0.8, metalness: 0.02 },
	village: { tile: 0x9b704b, alternate: 0xb48b60, base: 0x4b3325, trim: 0xe7c58d, roughness: 0.72, metalness: 0.04 },
	city: { tile: 0x515e6b, alternate: 0x424e5b, base: 0x252b37, trim: 0x6ba8c7, roughness: 0.48, metalness: 0.24 },
	flowers: { tile: 0x73934d, alternate: 0x8eaa60, base: 0x405333, trim: 0xf5c1d5, roughness: 0.7, metalness: 0.02 },
	spikes: { tile: 0x494052, alternate: 0x342e3c, base: 0x201c2b, trim: 0x9d8caf, roughness: 0.82, metalness: 0.16 },
	galaxy: { tile: 0x34245f, alternate: 0x241943, base: 0x15122e, trim: 0xb68bff, roughness: 0.3, metalness: 0.36, emissive: 0x180b31 },
	marble: { tile: 0xbfc6d1, alternate: 0x8995a5, base: 0x303743, trim: 0xf3f5f8, roughness: 0.22, metalness: 0.08, clearcoat: 0.5 },
	ocean: { tile: 0x087d91, alternate: 0x0a6278, base: 0x073a50, trim: 0x62e7d4, roughness: 0.28, metalness: 0.18, clearcoat: 0.45 },
	gold: { tile: 0xb78a2c, alternate: 0x88621d, base: 0x4f3910, trim: 0xffe189, roughness: 0.32, metalness: 0.62 }
};

function createTexture(THREE, theme, profile, roughness = false) {
	if (typeof document === "undefined") return null;
	const size = profile.textureSize;
	const canvas = document.createElement("canvas");
	canvas.width = size;
	canvas.height = size;
	const context = canvas.getContext("2d");
	if (!context) return null;
	const preset = PRESETS[theme] || PRESETS.wood;

	if (roughness) {
		const base = Math.round(preset.roughness * 220 + 20);
		context.fillStyle = `rgb(${base},${base},${base})`;
		context.fillRect(0, 0, size, size);
		for (let index = 0; index < size / 3; index++) {
			const variation = Math.floor(Math.random() * 36) - 18;
			context.fillStyle = `rgba(${variation > 0 ? 255 : 0},${variation > 0 ? 255 : 0},${variation > 0 ? 255 : 0},${Math.abs(variation) / 180})`;
			context.fillRect(Math.random() * size, Math.random() * size, 1 + Math.random() * 5, 1 + Math.random() * 5);
		}
	} else {
		context.fillStyle = `#${preset.tile.toString(16).padStart(6, "0")}`;
		context.fillRect(0, 0, size, size);
		if (theme === "wood" || theme === "village" || theme === "garden" || theme === "forest") {
			context.strokeStyle = "rgba(35,20,8,.12)";
			context.lineWidth = Math.max(1, size / 100);
			for (let line = 0; line < 9; line++) {
				const y = size * line / 8;
				context.beginPath();
				context.moveTo(0, y + Math.sin(line) * 4);
				context.bezierCurveTo(size * 0.3, y - 9, size * 0.7, y + 9, size, y + Math.cos(line) * 4);
				context.stroke();
			}
		} else if (theme === "lava" || theme === "marble" || theme === "ice" || theme === "ocean") {
			context.strokeStyle = theme === "lava" ? "rgba(255,111,25,.34)" : "rgba(255,255,255,.13)";
			context.lineWidth = Math.max(1, size / 65);
			for (let line = 0; line < 7; line++) {
				context.beginPath();
				context.moveTo(Math.random() * size, Math.random() * size);
				context.lineTo(Math.random() * size, Math.random() * size);
				context.stroke();
			}
		}
	}

	const texture = new THREE.CanvasTexture(canvas);
	texture.encoding = roughness ? THREE.LinearEncoding : THREE.sRGBEncoding;
	texture.anisotropy = 4;
	texture.needsUpdate = true;
	return texture;
}

export function createThemeMaterials(THREE, themeName, profile) {
	const preset = PRESETS[themeName] || PRESETS.wood;
	const colorMap = createTexture(THREE, themeName, profile);
	const roughnessMap = createTexture(THREE, themeName, profile, true);
	const createMaterial = (color, options = {}) => {
		const parameters = {
			color,
			map: options.map ? colorMap : null,
			roughnessMap: options.roughnessMap ? roughnessMap : null,
			roughness: options.roughness ?? preset.roughness,
			metalness: options.metalness ?? preset.metalness,
			emissive: options.emissive ?? 0x000000,
			emissiveIntensity: options.emissiveIntensity ?? 0
		};
		if (THREE.MeshPhysicalMaterial && preset.clearcoat) parameters.clearcoat = preset.clearcoat;
		return THREE.MeshPhysicalMaterial
			? new THREE.MeshPhysicalMaterial(parameters)
			: new THREE.MeshStandardMaterial(parameters);
	};

	const tile = createMaterial(0xffffff, { map: true, roughnessMap: true });
	const alternate = createMaterial(preset.alternate, { roughness: Math.min(1, preset.roughness + 0.05) });
	const base = createMaterial(preset.base, { roughness: Math.min(1, preset.roughness + 0.1) });
	const trim = createMaterial(preset.trim, {
		roughness: Math.max(0.18, preset.roughness - 0.12),
		metalness: Math.min(0.8, preset.metalness + 0.16),
		emissive: preset.emissive || 0x000000,
		emissiveIntensity: preset.emissive ? 0.55 : 0
	});

	return {
		tile,
		alternate,
		base,
		trim,
		dispose() {
			for (const material of [tile, alternate, base, trim]) material.dispose();
			if (colorMap) colorMap.dispose();
			if (roughnessMap) roughnessMap.dispose();
		}
	};
}

export function applyThemeEnvironment(materials, themeName, environmentTexture) {
	if (!environmentTexture || !["ice", "marble", "ocean", "gold", "neon"].includes(themeName)) return;
	for (const material of [materials.tile, materials.alternate, materials.trim]) {
		material.envMap = environmentTexture;
		material.envMapIntensity = themeName === "gold" ? 0.45 : 0.22;
		material.needsUpdate = true;
	}
}
