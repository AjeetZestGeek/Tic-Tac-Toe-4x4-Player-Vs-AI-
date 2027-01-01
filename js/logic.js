import * as THREE from './three.module.js';
		import { OrbitControls } from './OrbitControls.js';
		import { createBoard } from './board.js?v=6';
		import { createTokenSystem } from './tokens.js?v=6';
		import { createQualityController, getQualityProfile } from './rendering/quality.js?v=6';
		import { createStaticEnvironment } from './rendering/reflections.js';
		import { createBloomRenderer } from './rendering/postprocessing.js';

		const renderer = new THREE.WebGLRenderer({ antialias: true });

		renderer.shadowMap.enabled = true;
		renderer.shadowMap.type = THREE.PCFSoftShadowMap;
		renderer.outputEncoding = THREE.sRGBEncoding;
		renderer.toneMapping = THREE.ACESFilmicToneMapping;
		renderer.toneMappingExposure = 1.05;

		renderer.setSize(window.innerWidth, window.innerHeight);

		document.body.appendChild(renderer.domElement);

		const scene = new THREE.Scene();

		const camera = new THREE.PerspectiveCamera(
			15,
			window.innerWidth / window.innerHeight,
			0.1,
			1000
		);
		const orbit = new OrbitControls(camera, renderer.domElement);
		orbit.enablePan = true;
		orbit.enableRotate = true;
		orbit.enableZoom = true;
		orbit.screenSpacePanning = true;
		orbit.mouseButtons = {
			LEFT: THREE.MOUSE.PAN,
			MIDDLE: THREE.MOUSE.DOLLY,
			RIGHT: THREE.MOUSE.ROTATE
		};
		orbit.touches = {
			ONE: THREE.TOUCH.PAN,
			TWO: THREE.TOUCH.DOLLY_ROTATE
		};

		const ambientLight = new THREE.AmbientLight(0x555555);
		scene.add(ambientLight);
		scene.add(new THREE.HemisphereLight(0xc9dcf2, 0x3c3028, 0.42));

		const directionalLight = new THREE.DirectionalLight(0xFFFFFF, 0.8);
		scene.add(directionalLight);
		directionalLight.position.set(0, 50, 0);
		directionalLight.castShadow = true;
		directionalLight.shadow.mapSize.width = 1024;
		directionalLight.shadow.mapSize.height = 1024;
		const qualitySelect = document.querySelector("#quality-select");
		const qualityController = createQualityController(renderer, qualitySelect, scene, directionalLight);
		const environment = createStaticEnvironment(THREE, renderer, {
			...qualityController.profile,
			reflections: true,
			textureSize: Math.min(256, qualityController.profile.textureSize)
		});

		function delay(ms) {
			return new Promise(resolve => setTimeout(resolve, ms));
		}
		function readSavedNumber(key, fallback, min, max) {
			try {
				const value = parseInt(localStorage.getItem(key), 10);
				return Number.isInteger(value) ? Math.min(max, Math.max(min, value)) : fallback;
			} catch (error) {
				return fallback;
			}
		}

		let boardSize = readSavedNumber("boardSize", 4, 3, 7);
		document.querySelector("#board-size-select").value = String(boardSize);
		let board = [];
		for (var i = 0; i < boardSize; i++) {
			var demo = Array();
			for (var j = 0; j < boardSize; j++) {
				demo.push(null);
			}
			board.push(demo);
		}
		const p1 = 1;
		const p2 = 2;
		const ai = 2;
		const text = document.querySelector(".text");
		const playerTurn = document.querySelector(".turn");
		const resultPanel = document.querySelector("#game-result");
		const resultTitle = document.querySelector("#result-title");
		var level = readSavedNumber("level", 0, 0, 6);
		document.querySelector("#TicTacToe4level").value = String(level);
		let gameMode = "player-ai";
		try { gameMode = localStorage.getItem("gameMode") || "player-ai"; } catch (error) {}
		if (!["player-ai", "ai-player", "player-player"].includes(gameMode)) gameMode = "player-ai";
		document.querySelector("#game-mode").value = gameMode;
		function readSavedName(key, fallback) {
			try {
				const value = (localStorage.getItem(key) || "").trim().slice(0, 24);
				return value || fallback;
			} catch (error) {
				return fallback;
			}
		}
		let playerOneName = readSavedName("playerOneName", "Player 1");
		let playerTwoName = readSavedName("playerTwoName", "Player 2");
		let aiName = readSavedName("aiName", "AI");
		const winLengthSelect = document.querySelector("#win-length-select");
		for (let length = 3; length <= boardSize; length++) {
			const option = document.createElement("option");
			option.value = String(length);
			option.textContent = length + " in a row";
			winLengthSelect.appendChild(option);
		}
		let winLength = readSavedNumber("winLength", boardSize <= 3 ? 3 : boardSize <= 5 ? 4 : 5, 3, boardSize);
		winLengthSelect.value = String(winLength);
		playerTurn.innerText = gameMode === "ai-player" ? `${aiName} Starts` : gameMode === "player-player" ? `${playerOneName} Turn` : `${playerOneName} Turn`;
		let turn = gameMode === "ai-player" ? 2 : 1;
		let gameStat = 'Start';
		let aiThinking = false;
		let moveAnimating = false;
		let aino1stmove = 0;
		let gameHasStarted = false;
		let gameStartedAt = new Date();
		const moveHistory = [];
		let gameRecorded = false;

		function modeLabel(mode) {
			if (mode === 'player-player') return 'Player vs Player';
			if (mode === 'ai-player') return 'AI vs Player';
			return 'Player vs AI';
		}

		function loadGameHistory() {
			try { return JSON.parse(localStorage.getItem('gameHistory') || '[]'); }
			catch (error) { return []; }
		}

		function saveGameHistory(history) {
			try { localStorage.setItem('gameHistory', JSON.stringify(history.slice(0, 50))); }
			catch (error) {}
		}

		function recordMove(row, column, playerName) {
			moveHistory.push({
				number: moveHistory.length + 1,
				player: playerName,
				cell: String.fromCharCode(65 + column) + (row + 1),
				row: row + 1,
				column: column + 1
			});
		}

		function formatDuration(milliseconds) {
			const seconds = Math.max(0, Math.floor(milliseconds / 1000));
			const minutes = Math.floor(seconds / 60);
			return minutes ? `${minutes}m ${seconds % 60}s` : `${seconds}s`;
		}

		function winnerLabel(result) {
			if (/tie/i.test(result)) return 'Tie';
			if (result === 'You Win') return 'You';
			return result.replace(/\s+Wins?$/i, '') || result;
		}

		function recordFinishedGame(result) {
			if (gameRecorded) return;
			gameRecorded = true;
			const now = new Date();
			const history = loadGameHistory();
			history.unshift({
				id: `${now.getTime()}-${Math.random().toString(36).slice(2, 8)}`,
				timestamp: now.toISOString(),
				startedAt: gameStartedAt.toISOString(),
				mode: modeLabel(gameMode),
				boardSize,
				winLength,
				aiLevel: level,
				result,
				winner: winnerLabel(result),
				playerOneName,
				playerTwoName,
				aiName,
				moveCount: moveHistory.length,
				durationMs: now - gameStartedAt,
				moves: [...moveHistory]
			});
			saveGameHistory(history);
			renderGameHistory();
		}

		function renderGameHistory() {
			const list = document.querySelector('#history-list');
			const history = loadGameHistory();
			if (!history.length) {
				list.innerHTML = '<p class="history-empty">No completed games yet.</p>';
				return;
			}
			list.replaceChildren();
			history.forEach((game, index) => {
				const card = document.createElement('article');
				card.className = 'history-card';

				const meta = document.createElement('div');
				meta.className = 'history-meta';
				const fields = [
					['Game mode', game.mode || 'Unknown'],
					['Level', String(game.aiLevel ?? 0)],
					['Board size', `${game.boardSize} × ${game.boardSize}`],
					['Tokens to win', `${game.winLength} in a row`],
					['Winner', game.winner || winnerLabel(game.result || 'Unknown')]
				];
				fields.forEach(([label, value], fieldIndex) => {
					const line = document.createElement('div');
					if (label === 'Winner') line.className = 'history-winner';
					const strong = document.createElement('strong');
					strong.textContent = `${label}: `;
					line.append(strong, document.createTextNode(value));
					meta.appendChild(line);
					if (fieldIndex === 1) line.className = 'history-meta-separator';
				});
				card.appendChild(meta);

				const movesButton = document.createElement('button');
				movesButton.type = 'button';
				movesButton.className = 'action-button history-moves-toggle';
				movesButton.textContent = 'Check all moves';
				movesButton.setAttribute('aria-expanded', 'false');
				const moves = document.createElement('div');
				moves.className = 'history-moves';
				moves.hidden = true;
				(game.moves || []).forEach((move, moveIndex) => {
					const chip = document.createElement('span');
					chip.className = 'move-chip';
					chip.textContent = `${move.number || moveIndex + 1}. ${move.player || 'Player'}: ${move.cell || 'Unknown cell'}`;
					moves.appendChild(chip);
				});
				if (!(game.moves || []).length) {
					const empty = document.createElement('span');
					empty.className = 'history-empty';
					empty.textContent = 'No moves recorded.';
					moves.appendChild(empty);
				}
				movesButton.addEventListener('click', function () {
					const expanded = movesButton.getAttribute('aria-expanded') === 'true';
					movesButton.setAttribute('aria-expanded', String(!expanded));
					movesButton.textContent = expanded ? 'Check all moves' : 'Hide moves';
					moves.hidden = expanded;
				});
				card.append(movesButton, moves);
				list.appendChild(card);
			});
		}

		camera.position.set(-10, 30, 30);
		orbit.update();
		const boardModelSelect = document.querySelector("#board-model-select");
		let boardSystem = createBoard(THREE, scene, boardSize, boardModelSelect, qualityController.profile, environment.texture);
		let highlightMesh = boardSystem.highlight;
		let animateDelivery = boardSystem.animateDelivery;
		const bloomRenderer = createBloomRenderer(THREE, renderer, scene, camera, qualityController.profile);

		const mousePosition = new THREE.Vector2();
		const raycaster = new THREE.Raycaster();
		let intersects;

		renderer.domElement.addEventListener('pointermove', function (event) {
			updateHighlightFromPointer(event.clientX, event.clientY);
		});

		const tokenSystem = createTokenSystem(
			THREE,
			document.querySelector("#token1-select"),
			document.querySelector("#token2-select"),
			environment.texture
		);
		const { makeToken } = tokenSystem;

		function checkLine(x, y, dx, dy, player, winLen) {
			for (let k = 0; k < winLen; k++) {
				if (
					x + dx * k < 0 ||
					y + dy * k < 0 ||
					x + dx * k >= boardSize ||
					y + dy * k >= boardSize ||
					board[y + dy * k][x + dx * k] !== player
				) return false;
			}
			return true;
		}

		function getWinningLine() {
			for (let y = 0; y < boardSize; y++) {
				for (let x = 0; x < boardSize; x++) {
					const p = board[y][x];
					if (!p) continue;
					for (const [dx, dy, direction] of [
						[1, 0, "Horizontal"],
						[0, 1, "Vertical"],
						[1, 1, "Diagonal"],
						[-1, 1, "Diagonal"]
					]) {
						if (!checkLine(x, y, dx, dy, p, winLength)) continue;
						return {
							player: p,
							direction,
							cells: Array.from({ length: winLength }, (_, index) => ({
								row: y + dy * index,
								column: x + dx * index
							}))
						};
					}
				}
			}
			return null;
		}

		function getWinner() {
			return getWinningLine()?.player || 0;
		}

		function isWinOptimized() {
			const winner = getWinner();
			if (winner === ai) return 100;
			if (winner === p1) return -100;
			return 0;
		}

		function isMovesLeft() {
			return board.some(row => row.includes(null));
		}
		const objects = [];

		function updateHighlightFromPointer(clientX, clientY) {
			const bounds = renderer.domElement.getBoundingClientRect();
			if (clientY < bounds.top || clientY > bounds.bottom) return false;
			mousePosition.x = ((clientX - bounds.left) / bounds.width) * 2 - 1;
			mousePosition.y = -((clientY - bounds.top) / bounds.height) * 2 + 1;
			scene.updateMatrixWorld(true);
			camera.updateMatrixWorld();
			raycaster.setFromCamera(mousePosition, camera);
			intersects = raycaster.intersectObjects(scene.children);
			const groundIntersect = intersects.find(intersect => intersect.object.name === "ground");
			if (!groundIntersect) return false;

			if (boardSize % 2 == 0) {
				var highlightPos = new THREE.Vector3().copy(groundIntersect.point).floor().addScalar(0.5);
			} else {
				var highlightPos = new THREE.Vector3().copy(groundIntersect.point).addScalar(0.5).floor();
			}
			highlightMesh.position.set(highlightPos.x, 0, highlightPos.z);
			return true;
		}

		function getBoardCoordinates() {
			const x = highlightMesh.position.x + ((boardSize / 2) - 0.5);
			const z = highlightMesh.position.z + ((boardSize / 2) - 0.5);
			return {
				x: Number.isInteger(x) ? x : Math.round(x),
				z: Number.isInteger(z) ? z : Math.round(z)
			};
		}

		let pointerGesture = null;
		renderer.domElement.addEventListener("pointerdown", function (event) {
			if (event.button !== 0) return;
			pointerGesture = { x: event.clientX, y: event.clientY, moved: false };
		});
		renderer.domElement.addEventListener("pointermove", function (event) {
			if (pointerGesture && Math.hypot(event.clientX - pointerGesture.x, event.clientY - pointerGesture.y) > 6) {
				pointerGesture.moved = true;
			}
		});
		renderer.domElement.addEventListener("pointercancel", function () {
		pointerGesture = null;
		});
		renderer.domElement.addEventListener("pointerup", function (event) {
			if (!pointerGesture || pointerGesture.moved || !gameHasStarted || aiThinking || gameStat !== 'Start') {
				pointerGesture = null;
				return;
			}
			pointerGesture = null;
			if (!updateHighlightFromPointer(event.clientX, event.clientY)) return;
			playerOrAIMoves();
		});

		function playerNameFor(player) {
			if (gameMode === "player-player") return player === p1 ? playerOneName : playerTwoName;
			if (player === p1) return gameMode === "ai-player" ? playerTwoName : playerOneName;
			return aiName;
		}

		function discardToken(token) {
			token.traverse(child => {
				if (child.geometry) child.geometry.dispose();
			});
		}

		function finishGame(message) {
			gameStat = message;
			const winningLine = getWinningLine();
			if (winningLine) {
				const color = winningLine.player === p1 ? 0x55ff9a : 0x69cfff;
				const tokenSelect = document.querySelector(winningLine.player === p1 ? "#token1-select" : "#token2-select");
				const activeToken = winningLine.player === p1 ? activeSettings?.token1 : activeSettings?.token2;
				const tokenName = [...tokenSelect.options].find(option => option.value === activeToken)?.textContent || "token";
				boardSystem.showWinningLine(winningLine.cells, color);
				document.querySelector("#result-details").textContent =
					`Congratulations, ${playerNameFor(winningLine.player)}! Your ${tokenName} completed a ${winningLine.direction.toLowerCase()} line of ${winLength} tokens.`;
			} else {
				resultTitle.textContent = "Draw — Match tied";
				document.querySelector("#result-details").textContent =
					"All available cells were filled without a winning combination.";
			}
			recordFinishedGame(message);
			text.innerText = message;
			playerTurn.innerText = 'Game finished';
			if (winningLine) resultTitle.innerText = message;
			resultPanel.classList.add('show');
		}

		async function makeAIMove() {
			if (!gameHasStarted || aiThinking || gameStat !== 'Start') return;
			const generation = gameGeneration;
			aiThinking = true;
			playerTurn.innerText = `${aiName} Turn`;
			await delay(180);
			if (generation !== gameGeneration || gameStat !== "Start") return;

			let aiPos = { x: -1, z: -1 };
			if (aino1stmove > 1 || (boardSize == 3 && aino1stmove > 0) || level == 6) {
				aiPos = findBestMove();
				if (aiPos.x >= 0) board[aiPos.z][aiPos.x] = ai;
				if (isWinOptimized() != 100 && aiPos.x >= 0) {
					board[aiPos.z][aiPos.x] = null;
					for (let a = 0; a < boardSize * boardSize; a++) {
						const i = Math.floor(a / boardSize);
						const j = a % boardSize;
						if (board[i][j] == null) {
							board[i][j] = p1;
							if (isWinOptimized() == -100) {
								board[i][j] = ai;
								aiPos.z = i;
								aiPos.x = j;
								break;
							}
							board[i][j] = null;
						}
					}
					board[aiPos.z][aiPos.x] = ai;
				}
			} else {
				aino1stmove += 1;
				const emptyCells = [];
				for (let i = 0; i < boardSize; i++) {
					for (let j = 0; j < boardSize; j++) {
						if (board[i][j] == null) emptyCells.push({ x: j, z: i });
					}
				}
				if (emptyCells.length) {
					aiPos = emptyCells[Math.floor(Math.random() * emptyCells.length)];
					board[aiPos.z][aiPos.x] = ai;
				}
			}

			if (aiPos.x >= 0) {
				recordMove(aiPos.z, aiPos.x, aiName);
				const aiMesh = makeToken(tokenSystem.token2Type);
				aiMesh.position.x = aiPos.x - ((boardSize / 2) - 0.5);
				aiMesh.position.z = aiPos.z - ((boardSize / 2) - 0.5);
				await animateDelivery(aiMesh.position.x, aiMesh.position.z);
				if (generation !== gameGeneration || gameStat !== "Start") {
					discardToken(aiMesh);
					return;
				}
				aiMesh.userData.baseX = aiMesh.position.x;
				aiMesh.userData.baseZ = aiMesh.position.z;
				scene.add(aiMesh);
				objects.push(aiMesh);
			}
			await delay(100);

			if (isWinOptimized() == 100) {
				finishGame(`${aiName} Wins`);
			} else if (!isMovesLeft()) {
				finishGame('Tie - No moves left');
			} else {
				turn = 1;
				aiThinking = false;
				playerTurn.innerText = `${playerNameFor(p1)} Turn`;
			}
		}

		async function playerOrAIMoves() {
			if (!gameHasStarted || aiThinking || moveAnimating || gameStat !== 'Start') return;
			const generation = gameGeneration;

			const pos = getBoardCoordinates();
			if (pos.x < 0 || pos.x >= boardSize || pos.z < 0 || pos.z >= boardSize || board[pos.z][pos.x] !== null) return;

			if (gameMode === 'player-player') {
				const currentPlayer = turn;
				const playerMesh = makeToken(currentPlayer === 1 ? tokenSystem.token1Type : tokenSystem.token2Type);
				board[pos.z][pos.x] = currentPlayer;
				recordMove(pos.z, pos.x, playerNameFor(currentPlayer));
				playerMesh.position.x = highlightMesh.position.x;
				playerMesh.position.z = highlightMesh.position.z;
				moveAnimating = true;
				await animateDelivery(playerMesh.position.x, playerMesh.position.z);
				if (generation !== gameGeneration || gameStat !== "Start") {
					discardToken(playerMesh);
					return;
				}
				playerMesh.userData.baseX = playerMesh.position.x;
				playerMesh.userData.baseZ = playerMesh.position.z;
				scene.add(playerMesh);
				objects.push(playerMesh);
				moveAnimating = false;
				await delay(100);
				const winner = getWinner();
				if (winner) finishGame(`${playerNameFor(winner)} Wins`);
				else if (!isMovesLeft()) finishGame('Tie - No moves left');
				else {
					turn = turn === 1 ? 2 : 1;
					playerTurn.innerText = `${playerNameFor(turn)} Turn`;
				}
				return;
			}

			if (gameMode === 'player-ai' && turn !== 1) return;
			if (gameMode === 'ai-player' && turn !== 1) return;

			board[pos.z][pos.x] = p1;
			recordMove(pos.z, pos.x, playerNameFor(p1));
			const playerMesh = makeToken(tokenSystem.token1Type);
			playerMesh.position.x = highlightMesh.position.x;
			playerMesh.position.z = highlightMesh.position.z;
			moveAnimating = true;
			await animateDelivery(playerMesh.position.x, playerMesh.position.z);
			if (generation !== gameGeneration || gameStat !== "Start") {
				discardToken(playerMesh);
				return;
			}
			playerMesh.userData.baseX = playerMesh.position.x;
			playerMesh.userData.baseZ = playerMesh.position.z;
			scene.add(playerMesh);
			objects.push(playerMesh);
			moveAnimating = false;
			turn = 2;

			await delay(100);
			if (getWinner() === p1) finishGame(`${playerNameFor(p1)} Wins`);
			else if (!isMovesLeft()) finishGame('Tie - No moves left');
			else await makeAIMove();
		}
		let minimaxNodes = 0;
		const minimaxNodeLimit = 100000;

		function minimax(depth, alpha, beta, isMax) {
			minimaxNodes++;
			if (minimaxNodes > minimaxNodeLimit) return 0;
			let score = isWinOptimized();
			// If Maximizer has won the game
			// return his/her evaluated score
			if (score == 100 || score == -100) {
				return score;
			}

			// If there are no more moves and
			// no winner then it is a tie
			if (isMovesLeft() == false) {
				return 0;
			}

			if (depth == level) {
				return 0;
			}

			// If this maximizer's move
			if (isMax) {
				let best = -1000;

				// Traverse all cells
				for (var a = 0; a < boardSize * boardSize; a++) {
					var i = Math.floor(a / boardSize);
					var j = a % boardSize;

					// Check if cell is empty
					if (board[i][j] == null) {
						// Make the move
						board[i][j] = ai;

						// Call minimax recursively
						// and choose the maximum value
						var value = minimax(depth + 1, alpha, beta, !isMax);
						best = Math.max(best, value);
						alpha = Math.max(alpha, value);
						if (beta <= alpha) {
							board[i][j] = null;
							break;
						}

						// Undo the move
						board[i][j] = null;
					}
				}
				return best;
			}

			// If this minimizer's move
			else {
				let best = 1000;

				// Traverse all cells
				for (var a = 0; a < boardSize * boardSize; a++) {
					var i = Math.floor(a / boardSize);
					var j = a % boardSize;
					// Check if cell is empty
					if (board[i][j] == null) {
						// Make the move
						board[i][j] = p1;

						// Call minimax recursively and
						// choose the minimum value
						var value = minimax(depth + 1, alpha, beta, !isMax);
						best = Math.min(best, value);
						beta = Math.min(beta, value);
						if (beta <= alpha) {
							board[i][j] = null;
							break;
						}

						// Undo the move
						board[i][j] = null;
					}
				}
				return best;
			}
		}
		function findBestMove() {
			let bestVal = -1000;
			let bestMove = { x: -1, z: -1 };
			minimaxNodes = 0;

			// Traverse all cells, evaluate
			// minimax function for all empty
			// cells. And return the cell
			// with optimal value.
			for (var a = 0; a < boardSize * boardSize; a++) {
				var i = Math.floor(a / boardSize);
				var j = a % boardSize;

				// Check if cell is empty
				if (board[i][j] == null) {

					// Make the move
					board[i][j] = ai;

					// compute evaluation function
					// for this move.
					let moveVal = minimax(0, -1000, 1000, false);
					// Undo the move
					board[i][j] = null;

					// If the value of the current move
					// is more than the best value, then
					// update best
					if (moveVal > bestVal) {
						bestMove.x = j;
						bestMove.z = i;
						bestVal = moveVal;
					}
				}

			}
			return bestMove;
		}
		const motionToggle = document.querySelector("#motion-toggle");
		const animationModes = new Set(["off", "horizontal", "vertical", "diagonal", "zoom-in", "zoom-out", "face-up", "face-down", "rotate-h", "rotate-v", "rotate-d", "random"]);
		let tokenAnimation = "off";
		try {
			const savedAnimation = localStorage.getItem("tokenAnimations");
			if (animationModes.has(savedAnimation)) tokenAnimation = savedAnimation;
		} catch (error) {}
		motionToggle.value = tokenAnimation;
		function setTokenAnimation(mode) {
			tokenAnimation = animationModes.has(mode) ? mode : "off";
			motionToggle.value = tokenAnimation;
			try { localStorage.setItem("tokenAnimations", tokenAnimation); } catch (error) {}
			objects.forEach(object => {
				object.position.x = object.userData.baseX;
				object.position.z = object.userData.baseZ;
				object.rotation.set(0, 0, 0);
				object.scale.setScalar(1);
				object.position.y = object.userData.surfaceY + object.userData.tokenHalfHeight;
			});
		}
		objects.forEach(object => {
			object.userData.baseX = object.position.x;
			object.userData.baseZ = object.position.z;
		});
		function animateToken(object, time) {
			const phase = time / 650;
			const wave = Math.sin(phase);
			const halfHeight = object.userData.tokenHalfHeight;
			const surfaceY = object.userData.surfaceY;
			if (tokenAnimation === "random" && time >= (object.userData.nextRandomAnimationAt || 0)) {
				const randomModes = ["horizontal", "vertical", "diagonal", "zoom-in", "zoom-out", "face-up", "face-down", "rotate-h", "rotate-v", "rotate-d"];
				object.userData.randomAnimationMode = randomModes[Math.floor(Math.random() * randomModes.length)];
				object.userData.nextRandomAnimationAt = time + 1400 + Math.random() * 900;
			}
			const activeAnimation = tokenAnimation === "random" ? object.userData.randomAnimationMode : tokenAnimation;
			object.position.x = object.userData.baseX;
			object.position.z = object.userData.baseZ;
			object.rotation.set(0, 0, 0);
			object.scale.setScalar(1);
			switch (activeAnimation) {
				case "horizontal":
					object.position.x += wave * 0.18;
					break;
				case "vertical":
					object.position.z += wave * 0.18;
					break;
				case "diagonal":
					object.position.x += wave * 0.14;
					object.position.z += wave * 0.14;
					break;
				case "zoom-in":
					object.scale.setScalar(1 + (wave + 1) * 0.18);
					break;
				case "zoom-out":
					object.scale.setScalar(1.36 - (wave + 1) * 0.18);
					break;
				case "face-up":
					object.rotation.x = -0.3 - (wave + 1) * 0.12;
					break;
				case "face-down":
					object.rotation.x = 0.3 + (wave + 1) * 0.12;
					break;
				case "rotate-h":
					object.rotation.x = wave * 0.55;
					break;
				case "rotate-v":
					object.rotation.y = time / 700;
					break;
				case "rotate-d":
					object.rotation.x = wave * 0.5;
					object.rotation.z = wave * 0.5;
					break;
			}
			object.updateMatrix();
			const matrix = object.matrix.elements;
			const verticalExtent = Math.abs(matrix[1]) * object.userData.tokenHalfWidth
				+ Math.abs(matrix[5]) * halfHeight
				+ Math.abs(matrix[9]) * object.userData.tokenHalfDepth;
			object.position.y = surfaceY + verticalExtent;
		}

		function animateFrame(time) {
			text.innerText = gameStat;
			boardSystem.updateWinningLine(time);
			if (gameStat != 'Start') {
				highlightMesh.visible = false;
				bloomRenderer.render();
				return;
			}
			highlightMesh.material.opacity = 1 + Math.sin(time / 120);
			if (tokenAnimation !== "off") objects.forEach(object => animateToken(object, time));

			bloomRenderer.render();
		}
		renderer.setAnimationLoop(animateFrame);
		function applyResponsiveCamera(resetView = false) {
			const panel = document.querySelector('.control-panel');
			const boardTop = Math.min(
				Math.max(0, panel.getBoundingClientRect().bottom + 14),
				Math.max(0, window.innerHeight - 106)
			);
			const boardHeight = Math.max(100, window.innerHeight - boardTop);
			document.documentElement.style.setProperty('--board-top', `${boardTop}px`);
			camera.aspect = window.innerWidth / boardHeight;
			camera.fov = 28;
			if (resetView) {
				const halfBoard = boardSize * 0.72 + 0.8;
				const verticalFov = THREE.MathUtils.degToRad(camera.fov);
				const horizontalFov = 2 * Math.atan(Math.tan(verticalFov / 2) * camera.aspect);
				const cameraDistance = Math.max(
					halfBoard / Math.tan(verticalFov / 2),
					halfBoard / Math.tan(horizontalFov / 2)
				) * 1.12;
				camera.position.set(-cameraDistance * 0.24, cameraDistance * 0.72, cameraDistance * 0.72);
				orbit.target.set(0, 0, 0);
			}
			camera.updateProjectionMatrix();
			orbit.update();
			renderer.setSize(window.innerWidth, boardHeight);
			bloomRenderer.setSize(window.innerWidth, boardHeight);
		}
		applyResponsiveCamera(true);
		qualitySelect.addEventListener("qualitychange", event => {
			const profile = event.detail || getQualityProfile(qualityController.quality);
			boardSystem.setQuality(profile);
			bloomRenderer.setQuality(profile);
			applyResponsiveCamera(false);
		});
		let cameraWasAdjusted = false;
		orbit.addEventListener('start', () => { cameraWasAdjusted = true; });
		window.addEventListener('resize', () => applyResponsiveCamera(!cameraWasAdjusted));
		if (window.ResizeObserver) {
			new ResizeObserver(() => applyResponsiveCamera()).observe(document.querySelector('.control-panel'));
		}
		const navDropdowns = [...document.querySelectorAll('.nav-dropdown')];
		function closeNavDropdowns(except = null) {
			navDropdowns.forEach(dropdown => {
				if (dropdown === except) return;
				dropdown.classList.remove('open');
				dropdown.querySelector('.nav-trigger').setAttribute('aria-expanded', 'false');
			});
		}
		navDropdowns.forEach(dropdown => {
			const trigger = dropdown.querySelector('.nav-trigger');
			trigger.addEventListener('click', () => {
				const shouldOpen = !dropdown.classList.contains('open');
				closeNavDropdowns(dropdown);
				dropdown.classList.toggle('open', shouldOpen);
				trigger.setAttribute('aria-expanded', String(shouldOpen));
			});
		});
		document.addEventListener('click', event => {
			if (!(event.target instanceof Element) || !event.target.closest('.nav-dropdown')) closeNavDropdowns();
		});
		document.addEventListener('keydown', event => {
			if (event.key !== 'Escape') return;
			const openDropdown = navDropdowns.find(dropdown => dropdown.classList.contains('open'));
			if (!openDropdown) return;
			closeNavDropdowns();
			openDropdown.querySelector('.nav-trigger').focus();
		});
		const historyPanel = document.querySelector('#history-panel');
		const historyToggle = document.querySelector('#history-toggle');
		historyToggle.addEventListener('click', function () {
			const show = !historyPanel.classList.contains('show');
			historyPanel.classList.toggle('show', show);
			historyToggle.setAttribute('aria-expanded', String(show));
			if (show) renderGameHistory();
		});
		document.querySelector('#close-history').addEventListener('click', function () {
			historyPanel.classList.remove('show');
			historyToggle.setAttribute('aria-expanded', 'false');
		});
		document.querySelector('#clear-history').addEventListener('click', function () {
			saveGameHistory([]);
			renderGameHistory();
		});
		renderGameHistory();

		const welcomeScreen = document.querySelector("#welcome-screen");
		const welcomeMode = document.querySelector("#welcome-mode");
		const welcomeBoardSize = document.querySelector("#welcome-board-size");
		const welcomeWinLength = document.querySelector("#welcome-win-length");
		const welcomePlayerFields = document.querySelector("#welcome-player-fields");
		const welcomeForm = document.querySelector("#welcome-form");
		const welcomeError = document.querySelector("#welcome-error");
		const welcomeRule = document.querySelector("#welcome-rule");
		const welcomeLevel = document.querySelector("#welcome-level");
		const welcomeLevelField = document.querySelector("#welcome-level-field");
		const welcomeBoardModel = document.querySelector("#welcome-board-model");
		const welcomeTokenOne = document.querySelector("#welcome-token-one-select");
		const welcomeTokenTwo = document.querySelector("#welcome-token-two-select");
		const welcomeAnimation = document.querySelector("#welcome-animation");
		const welcomeQuality = document.querySelector("#welcome-quality");
		const rulesPage = document.querySelector("#rules-page");
		const closeRulesButton = document.querySelector("#close-rules-button");
		const welcomeNames = { playerOneName, playerTwoName, aiName };
		let activeSettings = null;
		let pendingSettings = null;
		let gameGeneration = 0;
		let rulesOpener = null;

		function buildWinLengthOptions(select, size, preferred) {
			const current = Number(preferred);
			select.replaceChildren();
			for (let length = 3; length <= size; length++) {
				const option = document.createElement("option");
				option.value = String(length);
				option.textContent = `${length} consecutive tokens`;
				select.appendChild(option);
			}
			select.value = String(Math.max(3, Math.min(size, current || Math.min(size, 4))));
			return Number(select.value);
		}

		function cleanPlayerName(value, fallback) {
			return String(value || "").trim().slice(0, 24) || fallback;
		}

		function readWelcomeSettings() {
			captureWelcomeNames();
			return {
				mode: welcomeMode.value,
				level: Number(welcomeLevel.value),
				boardSize: Number(welcomeBoardSize.value),
				winLength: Number(welcomeWinLength.value),
				playerOneName: cleanPlayerName(welcomeNames.playerOneName, "Player 1"),
				playerTwoName: cleanPlayerName(welcomeNames.playerTwoName, "Player 2"),
				aiName: cleanPlayerName(welcomeNames.aiName, "AI"),
				boardModel: welcomeBoardModel.value,
				token1: welcomeTokenOne.value,
				token2: welcomeTokenTwo.value,
				animation: welcomeAnimation.value,
				quality: welcomeQuality.value
			};
		}

		function readNavigationSettings() {
			return {
				mode: document.querySelector("#game-mode").value,
				level: Number(document.querySelector("#TicTacToe4level").value),
				boardSize: Number(document.querySelector("#board-size-select").value),
				winLength: Number(winLengthSelect.value),
				playerOneName: cleanPlayerName(document.querySelector("#settings-player-one-name").value, "Player 1"),
				playerTwoName: cleanPlayerName(document.querySelector("#settings-player-two-name").value, "Player 2"),
				aiName: cleanPlayerName(document.querySelector("#settings-ai-name").value, "AI"),
				boardModel: boardModelSelect.value,
				token1: document.querySelector("#token1-select").value,
				token2: document.querySelector("#token2-select").value,
				animation: motionToggle.value,
				quality: qualitySelect.value
			};
		}

		function settingsEqual(first, second) {
			return Boolean(first && second) && [
				"mode", "level", "boardSize", "winLength", "playerOneName", "playerTwoName",
				"aiName", "boardModel", "token1", "token2", "animation", "quality"
			].every(key => first[key] === second[key]);
		}

		function updateSettingsModeFields(mode, isWelcome = false) {
			const p1Field = isWelcome
				? welcomePlayerFields.querySelector('input[name="playerOneName"]')?.closest(".welcome-player-field")
				: document.querySelector("#settings-player-one-field");
			const p2Field = isWelcome
				? welcomePlayerFields.querySelector('input[name="playerTwoName"]')?.closest(".welcome-player-field")
				: document.querySelector("#settings-player-two-field");
			const aiField = isWelcome
				? welcomePlayerFields.querySelector('input[name="aiName"]')?.closest(".welcome-player-field")
				: document.querySelector("#settings-ai-name-field");
			const levelField = isWelcome ? welcomeLevelField : document.querySelector("#settings-ai-level-field");
			if (p1Field) p1Field.hidden = mode === "ai-player";
			if (p2Field) p2Field.hidden = mode === "player-ai";
			if (aiField) aiField.hidden = mode === "player-player";
			if (levelField) levelField.hidden = mode === "player-player";
		}

		function updateActiveRules(config) {
			if (!config) return;
			const tokenLabel = (selector, value) =>
				[...document.querySelector(selector).options].find(option => option.value === value)?.textContent || value;
			document.querySelector("#rules-active-mode").textContent = modeLabel(config.mode);
			document.querySelector("#rules-active-board").textContent = `${config.boardSize} × ${config.boardSize}`;
			document.querySelector("#rules-active-win").textContent = `${config.winLength} Consecutive Tokens`;
			document.querySelector("#rules-active-players").textContent = config.mode === "player-player"
				? `${config.playerOneName} and ${config.playerTwoName}`
				: config.mode === "ai-player"
					? `${config.aiName} (AI) and ${config.playerTwoName}`
					: `${config.playerOneName} and ${config.aiName} (AI)`;
			document.querySelector("#rules-active-level").textContent = config.mode === "player-player"
				? "Not applicable"
				: `Level ${config.level}`;
			document.querySelector("#rules-active-tokens").textContent =
				`${tokenLabel("#token1-select", config.token1)} vs ${tokenLabel("#token2-select", config.token2)}`;
			document.querySelector("#rules-active-theme").textContent =
				tokenLabel("#board-model-select", config.boardModel);
			document.querySelector("#rules-active-animation").textContent =
				tokenLabel("#motion-toggle", config.animation);
			document.querySelector("#rules-active-quality").textContent =
				tokenLabel("#quality-select", config.quality);
			document.querySelector("#rules-mode-instruction").textContent = config.mode === "player-player"
				? `${config.playerOneName} and ${config.playerTwoName} take turns on this device.`
				: config.mode === "ai-player"
					? `${config.aiName} (AI) makes the first move, then ${config.playerTwoName} plays.`
					: `${config.playerOneName} plays against the computer.`;
			document.querySelector("#rules-pending-notice").hidden =
				!gameHasStarted || settingsEqual(config, pendingSettings || readNavigationSettings());
		}

		function updatePendingSettings() {
			pendingSettings = readNavigationSettings();
			const hasPending = gameHasStarted && !settingsEqual(activeSettings, pendingSettings);
			document.querySelector("#settings-pending").hidden = !hasPending;
			document.querySelector("#restart-button").classList.toggle("restart-pending", hasPending);
			if (!rulesPage.hidden) updateRulesExamples();
		}

		function updateWinningCondition() {
			document.querySelector("#winning-condition").textContent =
				`Connect ${winLength} ${winLength === 1 ? "Token" : "Tokens"} to Win`;
		}

		function updateWelcomeRule() {
			const amount = Number(welcomeWinLength.value);
			welcomeRule.textContent =
				`Connect ${amount} consecutive tokens horizontally, vertically, or diagonally to win.`;
		}

		function renderRuleExample(containerId, size, direction, symbols) {
			const container = document.querySelector(`#${containerId}`);
			const safeSize = Math.max(3, Math.min(7, size));
			const middle = Math.floor(safeSize / 2);
			const winningCells = new Set();
			if (direction === "horizontal") {
				for (let column = 0; column < size; column++) winningCells.add(`${middle},${column}`);
			} else if (direction === "vertical") {
				for (let row = 0; row < size; row++) winningCells.add(`${row},${middle}`);
			} else if (direction === "diagonal") {
				for (let index = 0; index < size; index++) winningCells.add(`${index},${index}`);
			} else if (direction === "anti-diagonal") {
				for (let index = 0; index < size; index++) winningCells.add(`${index},${size - index - 1}`);
			}
			container.replaceChildren();
			container.style.setProperty("--example-size", String(size));
			container.style.gridTemplateColumns = `repeat(${safeSize}, 26px)`;
			container.setAttribute(
				"aria-label",
				`${safeSize} by ${safeSize} example board${direction ? ` showing ${size} consecutive tokens ${direction}` : " showing a draw"}`
			);
			for (let row = 0; row < safeSize; row++) {
				for (let column = 0; column < safeSize; column++) {
					const cell = document.createElement("span");
					const position = `${row},${column}`;
					cell.className = "rules-example-cell";
					if (winningCells.has(position)) {
						cell.textContent = symbols;
						cell.classList.add("is-winning");
						if (cell.textContent === "O") cell.classList.add("is-o");
					} else if (direction && row === 0 && column === 0 && !(direction === "anti-diagonal" && column === size - 1)) {
						cell.textContent = symbols === "O" ? "X" : "O";
						if (cell.textContent === "O") cell.classList.add("is-o");
					} else if (!direction) {
						const draw = ["X", "O", "X", "X", "O", "O", "O", "X", "X"];
						cell.textContent = draw[row * safeSize + column] || "";
						if (cell.textContent === "O") cell.classList.add("is-o");
					}
					cell.setAttribute("aria-hidden", "true");
					container.appendChild(cell);
				}
			}
		}

		function updateRulesExamples() {
			const config = gameHasStarted && activeSettings ? activeSettings : readWelcomeSettings();
			const target = config.winLength;
			const size = config.boardSize;
			document.querySelector("#rules-dynamic-instruction").textContent =
				`Connect ${target} consecutive tokens horizontally, vertically, or diagonally to win:`;
			[
				["horizontal-example", "horizontal-caption", "horizontal", "X"],
				["vertical-example", "vertical-caption", "vertical", "O"],
				["diagonal-example", "diagonal-caption", "diagonal", "X"],
				["anti-diagonal-example", "anti-diagonal-caption", "anti-diagonal", "O"]
			].forEach(([boardId, captionId, direction, token]) => {
				renderRuleExample(boardId, target, direction, token);
				document.querySelector(`#${captionId}`).textContent =
					`${target} ${token} tokens in a continuous ${direction === "anti-diagonal" ? "opposite diagonal" : direction} line`;
			});
			renderRuleExample("draw-example", 3, null, null);
			updateActiveRules(config);
		}

		function openRules(event) {
			rulesOpener = event.currentTarget;
			closeNavDropdowns();
			updateRulesExamples();
			rulesPage.hidden = false;
			closeRulesButton.focus();
		}

		function closeRules() {
			if (rulesPage.hidden) return;
			rulesPage.hidden = true;
			if (rulesOpener && rulesOpener.isConnected) rulesOpener.focus();
			rulesOpener = null;
		}

		function captureWelcomeNames() {
			welcomePlayerFields.querySelectorAll("input").forEach(input => {
				welcomeNames[input.name] = input.value;
			});
		}

		function renderWelcomePlayerFields() {
			captureWelcomeNames();
			const definitions = welcomeMode.value === "player-player"
				? [
					["playerOneName", "Player 1 name", "Player 1"],
					["playerTwoName", "Player 2 name", "Player 2"]
				]
				: welcomeMode.value === "ai-player"
					? [
						["aiName", "AI name (optional)", "AI"],
						["playerTwoName", "Player 2 name", "Player 2"]
					]
					: [
						["playerOneName", "Player 1 name", "Player 1"],
						["aiName", "AI name (optional)", "AI"]
					];
			welcomePlayerFields.replaceChildren();
			definitions.forEach(([key, labelText, fallback]) => {
				const wrapper = document.createElement("div");
				wrapper.className = "welcome-player-field";
				const label = document.createElement("label");
				const input = document.createElement("input");
				input.type = "text";
				input.name = key;
				input.id = `welcome-${key}`;
				input.maxLength = 24;
				input.autocomplete = "nickname";
				input.value = (welcomeNames[key] || fallback).slice(0, 24);
				label.htmlFor = input.id;
				label.textContent = labelText;
				wrapper.append(label, input);
				welcomePlayerFields.appendChild(wrapper);
			});
		}

		function updateWelcomeTokenPreview() {
			const tokenOne = welcomeTokenOne;
			const tokenTwo = welcomeTokenTwo;
			const glyphs = {
				alien: "👽", robot: "🤖", rocket: "🚀", ufo: "🛸", crystal: "💎",
				dinosaur: "🦖", donut: "🍩", pumpkin: "🎃", fish: "🐟", crown: "👑", ghost: "👻"
			};
			document.querySelector("#welcome-token-one").textContent = glyphs[tokenOne.value] || "●";
			document.querySelector("#welcome-token-two").textContent = glyphs[tokenTwo.value] || "●";
			document.querySelector("#welcome-token-one-name").textContent =
				tokenOne.options[tokenOne.selectedIndex]?.textContent || "Token 1";
			document.querySelector("#welcome-token-two-name").textContent =
				tokenTwo.options[tokenTwo.selectedIndex]?.textContent || "Token 2";
		}

		function persistGameSettings() {
			try {
				localStorage.setItem("level", String(level));
				localStorage.setItem("boardSize", String(boardSize));
				localStorage.setItem("winLength", String(winLength));
				localStorage.setItem("gameMode", gameMode);
				localStorage.setItem("playerOneName", playerOneName);
				localStorage.setItem("playerTwoName", playerTwoName);
				localStorage.setItem("aiName", aiName);
				localStorage.setItem("boardModel", boardModelSelect.value);
				localStorage.setItem("token1", tokenSystem.token1Type);
				localStorage.setItem("token2", tokenSystem.token2Type);
				localStorage.setItem("tokenAnimations", tokenAnimation);
				localStorage.setItem("renderQuality", qualitySelect.value);
			} catch (error) {
				console.error("Could not save game settings.", error);
			}
		}

		function resetMatch() {
			gameGeneration++;
			objects.forEach(object => {
				scene.remove(object);
				object.traverse(child => {
					if (child.geometry) child.geometry.dispose();
				});
			});
			objects.length = 0;
			boardSystem.clearWinningLine();
			board = Array.from({ length: boardSize }, () => Array(boardSize).fill(null));
			boardSystem.resizeBoard(boardSize);
			highlightMesh = boardSystem.highlight;
			animateDelivery = boardSystem.animateDelivery;
			turn = gameMode === "ai-player" ? 2 : 1;
			gameStat = "Start";
			aiThinking = false;
			moveAnimating = false;
			aino1stmove = 0;
			moveHistory.length = 0;
			gameRecorded = false;
			gameStartedAt = new Date();
			resultPanel.classList.remove("show");
			document.querySelector("#result-details").textContent = "";
			text.innerText = "Start";
			playerTurn.innerText = gameMode === "ai-player"
				? `${aiName} Starts`
				: `${playerNameFor(turn)} Turn`;
			updateWinningCondition();
			applyResponsiveCamera(true);
		}

		function startConfiguredGame(config) {
			const nextSize = Number(config.boardSize);
			const nextWinLength = Number(config.winLength);
			const nextLevel = Number(config.level);
			const validBoardModel = [...boardModelSelect.options].some(option => option.value === config.boardModel);
			const validTokens = [...document.querySelector("#token1-select").options].some(option => option.value === config.token1)
				&& [...document.querySelector("#token2-select").options].some(option => option.value === config.token2);
			const validQuality = ["auto", "low", "medium", "high"].includes(config.quality);
			if (!Number.isInteger(nextSize) || nextSize < 3 || nextSize > 7
				|| !Number.isInteger(nextWinLength) || nextWinLength < 3 || nextWinLength > nextSize
				|| !Number.isInteger(nextLevel) || nextLevel < 0 || nextLevel > 6
				|| !["player-ai", "ai-player", "player-player"].includes(config.mode)
				|| !validBoardModel || !validTokens || !validQuality || !animationModes.has(config.animation)
				|| config.token1 === config.token2) {
				welcomeError.textContent = "Some game settings are invalid. Review your selections and try again.";
				welcomeError.hidden = false;
				if (!gameHasStarted) welcomeError.focus();
				return;
			}
			welcomeError.hidden = true;
			gameMode = config.mode;
			level = nextLevel;
			boardSize = nextSize;
			winLength = nextWinLength;
			playerOneName = cleanPlayerName(config.playerOneName, "Player 1");
			playerTwoName = cleanPlayerName(config.playerTwoName, "Player 2");
			aiName = cleanPlayerName(config.aiName, "AI");
			document.querySelector("#game-mode").value = gameMode;
			document.querySelector("#TicTacToe4level").value = String(level);
			document.querySelector("#board-size-select").value = String(boardSize);
			buildWinLengthOptions(winLengthSelect, boardSize, winLength);
			winLengthSelect.value = String(winLength);
			document.querySelector("#settings-player-one-name").value = playerOneName;
			document.querySelector("#settings-player-two-name").value = playerTwoName;
			document.querySelector("#settings-ai-name").value = aiName;
			boardModelSelect.value = config.boardModel;
			document.querySelector("#token1-select").value = config.token1;
			document.querySelector("#token2-select").value = config.token2;
			motionToggle.value = config.animation;
			qualitySelect.value = config.quality;

			welcomeMode.value = gameMode;
			welcomeLevel.value = String(level);
			welcomeBoardSize.value = String(boardSize);
			buildWinLengthOptions(welcomeWinLength, boardSize, winLength);
			welcomeBoardModel.value = config.boardModel;
			welcomeTokenOne.value = config.token1;
			welcomeTokenTwo.value = config.token2;
			welcomeAnimation.value = config.animation;
			welcomeQuality.value = config.quality;
			welcomeNames.playerOneName = playerOneName;
			welcomeNames.playerTwoName = playerTwoName;
			welcomeNames.aiName = aiName;
			renderWelcomePlayerFields();
			updateSettingsModeFields(gameMode);
			updateSettingsModeFields(gameMode, true);
			tokenSystem.applySelections(config.token1, config.token2);
			qualityController.apply(config.quality);
			boardSystem.setBoardModel(config.boardModel);
			setTokenAnimation(config.animation);
			persistGameSettings();
			activeSettings = {
				mode: gameMode,
				level,
				boardSize,
				winLength,
				playerOneName,
				playerTwoName,
				aiName,
				boardModel: config.boardModel,
				token1: tokenSystem.token1Type,
				token2: tokenSystem.token2Type,
				animation: tokenAnimation,
				quality: qualitySelect.value
			};
			pendingSettings = { ...activeSettings };
			resetMatch();
			gameHasStarted = true;
			welcomeScreen.hidden = true;
			document.querySelector("#settings-pending").hidden = true;
			document.querySelector("#rules-pending-notice").hidden = true;
			updateWinningCondition();
			if (gameMode === "ai-player") makeAIMove();
		}

		welcomeNames.playerOneName = playerOneName;
		welcomeNames.playerTwoName = playerTwoName;
		welcomeNames.aiName = aiName;
		welcomeMode.value = gameMode;
		welcomeLevel.value = String(level);
		welcomeBoardSize.value = String(boardSize);
		buildWinLengthOptions(welcomeWinLength, boardSize, winLength);
		welcomeWinLength.value = String(winLength);
		welcomeBoardModel.value = boardModelSelect.value;
		welcomeTokenOne.value = tokenSystem.token1Type;
		welcomeTokenTwo.value = tokenSystem.token2Type;
		welcomeAnimation.value = tokenAnimation;
		welcomeQuality.value = qualitySelect.value;
		document.querySelector("#settings-player-one-name").value = playerOneName;
		document.querySelector("#settings-player-two-name").value = playerTwoName;
		document.querySelector("#settings-ai-name").value = aiName;
		renderWelcomePlayerFields();
		updateSettingsModeFields(gameMode);
		updateSettingsModeFields(gameMode, true);
		updateWelcomeRule();
		updateWelcomeTokenPreview();
		[
			[document.querySelector("#token1-select"), document.querySelector("#token2-select")],
			[welcomeTokenOne, welcomeTokenTwo]
		].forEach(([first, second]) => {
			const refreshPair = changed => {
				if (first.value === second.value) {
					const other = changed === first ? second : first;
					other.value = [...other.options].find(option => option.value !== changed.value)?.value || other.value;
				}
				for (const option of first.options) option.disabled = option.value === second.value;
				for (const option of second.options) option.disabled = option.value === first.value;
			};
			first.addEventListener("change", () => refreshPair(first));
			second.addEventListener("change", () => refreshPair(second));
			refreshPair(first);
		});
		welcomeMode.addEventListener("change", () => {
			renderWelcomePlayerFields();
			updateSettingsModeFields(welcomeMode.value, true);
			updateWelcomeRule();
		});
		welcomeBoardSize.addEventListener("change", () => {
			buildWinLengthOptions(welcomeWinLength, Number(welcomeBoardSize.value), welcomeWinLength.value);
			updateWelcomeRule();
			if (!rulesPage.hidden) updateRulesExamples();
		});
		[welcomeLevel, welcomeBoardModel, welcomeAnimation, welcomeQuality, welcomeTokenOne, welcomeTokenTwo]
			.forEach(select => select.addEventListener("change", () => {
				if (select === welcomeTokenOne || select === welcomeTokenTwo) updateWelcomeTokenPreview();
				if (!rulesPage.hidden) updateRulesExamples();
			}));
		welcomeWinLength.addEventListener("change", () => {
			updateWelcomeRule();
			if (!rulesPage.hidden) updateRulesExamples();
		});
		document.querySelector("#welcome-rules-button").addEventListener("click", openRules);
		document.querySelector("#game-rules-button").addEventListener("click", openRules);
		document.querySelector("#exit-button").addEventListener("click", () => window.location.reload());
		closeRulesButton.addEventListener("click", closeRules);
		rulesPage.addEventListener("click", event => {
			if (event.target === rulesPage) closeRules();
		});
		document.addEventListener("keydown", event => {
			if (rulesPage.hidden) return;
			if (event.key === "Escape") {
				event.preventDefault();
				closeRules();
				return;
			}
			if (event.key !== "Tab") return;
			const focusable = [...rulesPage.querySelectorAll(
				'button:not([disabled]), a[href], input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])'
			)].filter(element => !element.hidden);
			if (!focusable.length) return;
			const first = focusable[0];
			const last = focusable[focusable.length - 1];
			if (event.shiftKey && document.activeElement === first) {
				event.preventDefault();
				last.focus();
			} else if (!event.shiftKey && document.activeElement === last) {
				event.preventDefault();
				first.focus();
			}
		});
		const navMode = document.querySelector("#game-mode");
		const navBoardSize = document.querySelector("#board-size-select");
		navMode.addEventListener("change", () => {
			updateSettingsModeFields(navMode.value);
			updatePendingSettings();
		});
		document.querySelector("#TicTacToe4level").addEventListener("change", updatePendingSettings);
		navBoardSize.addEventListener("change", () => {
			const selectedWinLength = buildWinLengthOptions(winLengthSelect, Number(navBoardSize.value), winLengthSelect.value);
			winLengthSelect.value = String(selectedWinLength);
			updatePendingSettings();
		});
		winLengthSelect.addEventListener("change", updatePendingSettings);
		document.querySelector("#settings-player-one-name").addEventListener("input", updatePendingSettings);
		document.querySelector("#settings-player-two-name").addEventListener("input", updatePendingSettings);
		document.querySelector("#settings-ai-name").addEventListener("input", updatePendingSettings);
		[
			boardModelSelect,
			document.querySelector("#token1-select"),
			document.querySelector("#token2-select"),
			motionToggle,
			qualitySelect
		].forEach(select => select.addEventListener("change", updatePendingSettings));
		welcomeForm.addEventListener("submit", event => {
			event.preventDefault();
			startConfiguredGame(readWelcomeSettings());
		});
		document.querySelector("#close-result-button").addEventListener("click", () => {
			resultPanel.classList.remove("show");
		});

		function restartFun() {
			startConfiguredGame(readNavigationSettings());
		}
		window.restartFun = restartFun;
