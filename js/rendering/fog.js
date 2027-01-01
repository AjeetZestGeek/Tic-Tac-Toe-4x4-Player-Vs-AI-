const FOG = {
	wood: [0x100b08, 0.008],
	neon: [0x07121b, 0.01],
	candy: [0x160d17, 0.002],
	ice: [0x163044, 0.012],
	lava: [0x260d09, 0.016],
	forest: [0x102016, 0.014],
	garden: [0x192316, 0.008],
	village: [0x25170f, 0.01],
	city: [0x111820, 0.012],
	flowers: [0x182313, 0.003],
	spikes: [0x100d17, 0.01],
	galaxy: [0x0b0920, 0.014],
	marble: [0x171b21, 0.006],
	ocean: [0x07313b, 0.016],
	gold: [0x211a0d, 0.008]
};

export function applyThemeFog(THREE, scene, themeName, profile) {
	const [color, density] = FOG[themeName] || FOG.wood;
	scene.fog = new THREE.FogExp2(color, density * profile.fogDensityScale);
}
