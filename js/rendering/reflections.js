export function createStaticEnvironment(THREE, renderer, profile) {
	if (!profile.reflections || !THREE.PMREMGenerator || typeof document === "undefined") {
		return { texture: null, dispose() {} };
	}
	let generator;
	let source;
	let target;
	try {
		const canvas = document.createElement("canvas");
		canvas.width = profile.textureSize * 2;
		canvas.height = profile.textureSize;
		const context = canvas.getContext("2d");
		if (!context) return { texture: null, dispose() {} };
		const gradient = context.createLinearGradient(0, 0, 0, canvas.height);
		gradient.addColorStop(0, "#9db8d0");
		gradient.addColorStop(0.48, "#53677b");
		gradient.addColorStop(0.52, "#27313b");
		gradient.addColorStop(1, "#080b10");
		context.fillStyle = gradient;
		context.fillRect(0, 0, canvas.width, canvas.height);
		for (let index = 0; index < 12; index++) {
			context.fillStyle = `rgba(255,255,255,${0.04 + Math.random() * 0.08})`;
			context.fillRect(Math.random() * canvas.width, Math.random() * canvas.height * 0.45, 16 + Math.random() * 80, 2 + Math.random() * 10);
		}
		source = new THREE.CanvasTexture(canvas);
		source.mapping = THREE.EquirectangularReflectionMapping;
		source.encoding = THREE.sRGBEncoding;
		generator = new THREE.PMREMGenerator(renderer);
		target = generator.fromEquirectangular(source);
		source.dispose();
		generator.dispose();
		return {
			texture: target.texture,
			dispose() {
				target.dispose();
			}
		};
	} catch (error) {
		if (source) source.dispose();
		if (target) target.dispose();
		if (generator) generator.dispose();
		console.warn("Static environment reflections are unavailable; using non-reflective materials.", error);
		return { texture: null, dispose() {} };
	}
}
