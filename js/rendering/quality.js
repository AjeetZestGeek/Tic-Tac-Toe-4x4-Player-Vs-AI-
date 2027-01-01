const PROFILES = {
	low: {
		pixelRatio: 1,
		shadowMapSize: 512,
		shadows: false,
		bloom: false,
		reflections: false,
		fogDensityScale: 0.65,
		textureSize: 128,
		decorativeDetail: 0.55,
		bloomStrength: 0
	},
	medium: {
		pixelRatio: 1.5,
		shadowMapSize: 1024,
		shadows: true,
		bloom: true,
		reflections: true,
		fogDensityScale: 1,
		textureSize: 256,
		decorativeDetail: 1,
		bloomStrength: 0.16
	},
	high: {
		pixelRatio: 2,
		shadowMapSize: 2048,
		shadows: true,
		bloom: true,
		reflections: true,
		fogDensityScale: 1.15,
		textureSize: 512,
		decorativeDetail: 1.35,
		bloomStrength: 0.22
	}
};

export function detectQuality() {
	const mobile = /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent);
	const lowMemory = Number(navigator.deviceMemory) > 0 && Number(navigator.deviceMemory) <= 4;
	const fewCores = Number(navigator.hardwareConcurrency) > 0 && Number(navigator.hardwareConcurrency) <= 4;
	return mobile || lowMemory || fewCores ? "low" : "medium";
}

export function getQualityProfile(name) {
	return PROFILES[name] || PROFILES.medium;
}

export function createQualityController(renderer, qualitySelect, scene, directionalLight) {
	let quality = "medium";
	let activeProfile = PROFILES.medium;
	try {
		const saved = localStorage.getItem("renderQuality");
		quality = saved === "auto" || !PROFILES[saved] ? detectQuality() : saved;
	} catch (error) {
		quality = detectQuality();
	}

	function apply(name, persist = true) {
		const profileName = name === "auto" ? detectQuality() : (PROFILES[name] ? name : detectQuality());
		const profile = PROFILES[profileName];
		quality = profileName;
		activeProfile = profile;
		renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, profile.pixelRatio));
		renderer.shadowMap.enabled = profile.shadows;
		directionalLight.shadow.mapSize.set(profile.shadowMapSize, profile.shadowMapSize);
		directionalLight.shadow.needsUpdate = true;
		scene.userData.renderQuality = quality;
		if (persist) {
			try { localStorage.setItem("renderQuality", name); } catch (error) {}
		}
		qualitySelect.value = name;
		qualitySelect.dispatchEvent(new CustomEvent("qualitychange", { detail: profile }));
		return profile;
	}

	const savedQuality = (() => {
		try { return localStorage.getItem("renderQuality") || "auto"; }
		catch (error) { return "auto"; }
	})();
	apply(savedQuality, false);
	qualitySelect.value = savedQuality;
	qualitySelect.addEventListener("change", () => apply(qualitySelect.value));

	return {
		get quality() { return quality; },
		get profile() { return activeProfile; },
		apply
	};
}
