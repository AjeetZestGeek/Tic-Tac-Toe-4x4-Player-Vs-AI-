export function createBloomRenderer(THREE, renderer, scene, camera, initialProfile) {
	let profile = initialProfile;
	let target = null;
	let postScene = null;
	let postCamera = null;
	let material = null;
	let quad = null;
	let bloomAvailable = false;

	function disposePass() {
		if (target) target.dispose();
		if (material) material.dispose();
		if (quad) quad.geometry.dispose();
		target = null;
		postScene = null;
		postCamera = null;
		material = null;
		quad = null;
		bloomAvailable = false;
	}

	function createPass() {
		disposePass();
		if (!profile.bloom || !THREE.WebGLRenderTarget || !THREE.ShaderMaterial) return;
		try {
			target = new THREE.WebGLRenderTarget(1, 1, {
				minFilter: THREE.LinearFilter,
				magFilter: THREE.LinearFilter,
				format: THREE.RGBAFormat,
				depthBuffer: true,
				stencilBuffer: false
			});
			material = new THREE.ShaderMaterial({
				uniforms: {
					tDiffuse: { value: target.texture },
					resolution: { value: new THREE.Vector2(1, 1) },
					strength: { value: profile.bloomStrength }
				},
				vertexShader: `
					varying vec2 vUv;
					void main() {
						vUv = uv;
						gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
					}
				`,
				fragmentShader: `
					uniform sampler2D tDiffuse;
					uniform vec2 resolution;
					uniform float strength;
					varying vec2 vUv;
					vec3 bright(vec2 uv) {
						vec3 color = texture2D(tDiffuse, uv).rgb;
						float luminance = dot(color, vec3(0.2126, 0.7152, 0.0722));
						return color * smoothstep(0.78, 1.18, luminance);
					}
					void main() {
						vec2 texel = 1.0 / resolution;
						vec3 glow = bright(vUv) * 0.20;
						glow += bright(vUv + vec2(texel.x * 2.0, 0.0)) * 0.12;
						glow += bright(vUv - vec2(texel.x * 2.0, 0.0)) * 0.12;
						glow += bright(vUv + vec2(0.0, texel.y * 2.0)) * 0.12;
						glow += bright(vUv - vec2(0.0, texel.y * 2.0)) * 0.12;
						glow += bright(vUv + texel * 4.0) * 0.08;
						glow += bright(vUv - texel * 4.0) * 0.08;
						glow += bright(vUv + vec2(texel.x * 4.0, -texel.y * 4.0)) * 0.08;
						glow += bright(vUv + vec2(-texel.x * 4.0, texel.y * 4.0)) * 0.08;
						vec3 color = texture2D(tDiffuse, vUv).rgb + glow * strength;
						gl_FragColor = vec4(pow(max(color, vec3(0.0)), vec3(0.454545)), 1.0);
					}
				`,
				depthTest: false,
				depthWrite: false,
				toneMapped: false
			});
			postScene = new THREE.Scene();
			postCamera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
			quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), material);
			postScene.add(quad);
			bloomAvailable = true;
		} catch (error) {
			disposePass();
			console.warn("Bloom initialization failed; using the standard renderer.", error);
		}
	}

	function setSize(width, height) {
		if (!bloomAvailable) return;
		const ratio = renderer.getPixelRatio();
		const bufferWidth = Math.max(1, Math.floor(width * ratio));
		const bufferHeight = Math.max(1, Math.floor(height * ratio));
		target.setSize(bufferWidth, bufferHeight);
		material.uniforms.resolution.value.set(bufferWidth, bufferHeight);
	}

	createPass();
	return {
		render() {
			if (!bloomAvailable) {
				renderer.render(scene, camera);
				return;
			}
			const previousTarget = renderer.getRenderTarget();
			renderer.setRenderTarget(target);
			renderer.clear();
			renderer.render(scene, camera);
			renderer.setRenderTarget(previousTarget);
			renderer.clear();
			renderer.render(postScene, postCamera);
		},
		setSize,
		setQuality(nextProfile) {
			profile = nextProfile;
			createPass();
		},
		dispose: disposePass
	};
}
