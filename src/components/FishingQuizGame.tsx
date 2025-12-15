import { useEffect, useRef } from "react";
import Phaser from "phaser";

interface QuizData {
  question: string;
  answers: { text: string; isCorrect: boolean }[];
}

const BOAT_TO_WATER_OFFSET = 80;

// EditorScene - Teacher Setup
class EditorScene extends Phaser.Scene {
  private question: string = "";
  private answers: { text: string; isCorrect: boolean }[] = [];
  private answerInputs: HTMLInputElement[] = [];
  private answerCheckboxes: HTMLInputElement[] = [];
  private questionInput: HTMLInputElement | null = null;
  private editorContainer: HTMLDivElement | null = null;

  constructor() {
    super({ key: "EditorScene" });
  }

  create() {
    const { width, height } = this.scale;

    // Background gradient
    const graphics = this.add.graphics();
    graphics.fillGradientStyle(0x87ceeb, 0x87ceeb, 0xe0f7fa, 0xe0f7fa, 1);
    graphics.fillRect(0, 0, width, height);

    // Title
    this.add
      .text(width / 2, 60, "🐟 Fish Quiz Setup 🐟", {
        fontSize: "36px",
        color: "#1565C0",
        fontFamily: "Arial, sans-serif",
        fontStyle: "bold",
      })
      .setOrigin(0.5);

    // Create HTML form overlay
    this.createEditorForm();
  }

  createEditorForm() {
    const container = document.createElement("div");
    container.id = "editor-container";
    container.style.cssText = `
      position: absolute;
      top: 50%;
      left: 50%;
      transform: translate(-50%, -50%);
      background: linear-gradient(135deg, #fff9c4 0%, #ffecb3 100%);
      padding: 30px;
      border-radius: 20px;
      box-shadow: 0 8px 32px rgba(0,0,0,0.2);
      max-width: 500px;
      width: 90%;
      font-family: 'Comic Sans MS', cursive, sans-serif;
      z-index: 1000;
    `;

    container.innerHTML = `
      <h2 style="color: #e65100; text-align: center; margin-bottom: 20px; font-size: 24px;">📝 Create Your Quiz!</h2>
      
      <label style="display: block; color: #1565C0; font-weight: bold; margin-bottom: 8px; font-size: 18px;">
        Your Question:
      </label>
      <input type="text" id="question-input" placeholder="What is 2 + 2?" style="
        width: 100%;
        padding: 12px;
        font-size: 18px;
        border: 3px solid #4FC3F7;
        border-radius: 10px;
        margin-bottom: 20px;
        box-sizing: border-box;
        font-family: inherit;
      " />
      
      <label style="display: block; color: #1565C0; font-weight: bold; margin-bottom: 8px; font-size: 18px;">
        Answers (check ✓ for correct ones):
      </label>
      <div id="answers-container"></div>
      
      <button id="add-answer-btn" style="
        background: #81C784;
        color: white;
        border: none;
        padding: 10px 20px;
        font-size: 16px;
        border-radius: 10px;
        cursor: pointer;
        margin: 10px 0;
        font-family: inherit;
        font-weight: bold;
      ">+ Add Answer</button>
      
      <button id="start-game-btn" style="
        display: block;
        width: 100%;
        background: linear-gradient(135deg, #FF6B6B 0%, #FF8E53 100%);
        color: white;
        border: none;
        padding: 15px;
        font-size: 22px;
        border-radius: 15px;
        cursor: pointer;
        margin-top: 20px;
        font-family: inherit;
        font-weight: bold;
        box-shadow: 0 4px 15px rgba(255,107,107,0.4);
      ">🎣 Start Fishing! 🐟</button>
    `;

    document.body.appendChild(container);
    this.editorContainer = container;

    const answersContainer = document.getElementById("answers-container")!;

    // Add initial answers
    for (let i = 0; i < 3; i++) {
      this.addAnswerField(answersContainer, i === 0);
    }

    // Add answer button
    document.getElementById("add-answer-btn")!.onclick = () => {
      this.addAnswerField(answersContainer, false);
    };

    // Start button
    document.getElementById("start-game-btn")!.onclick = () => {
      this.startGame();
    };

    this.questionInput = document.getElementById(
      "question-input"
    ) as HTMLInputElement;
  }

  addAnswerField(container: HTMLElement, isCorrect: boolean) {
    const index = this.answerInputs.length;
    const div = document.createElement("div");
    div.style.cssText =
      "display: flex; align-items: center; margin-bottom: 10px; gap: 10px;";

    const checkbox = document.createElement("input");
    checkbox.type = "checkbox";
    checkbox.checked = isCorrect;
    checkbox.style.cssText = "width: 24px; height: 24px; cursor: pointer;";

    const input = document.createElement("input");
    input.type = "text";
    input.placeholder = `Answer ${index + 1}`;
    input.style.cssText = `
      flex: 1;
      padding: 10px;
      font-size: 16px;
      border: 2px solid ${isCorrect ? "#81C784" : "#BDBDBD"};
      border-radius: 8px;
      font-family: inherit;
    `;

    checkbox.onchange = () => {
      input.style.borderColor = checkbox.checked ? "#81C784" : "#BDBDBD";
    };

    div.appendChild(checkbox);
    div.appendChild(input);
    container.appendChild(div);

    this.answerInputs.push(input);
    this.answerCheckboxes.push(checkbox);
  }

  startGame() {
    const question =
      this.questionInput?.value.trim() || "What is the answer?";
    const answers: { text: string; isCorrect: boolean }[] = [];

    this.answerInputs.forEach((input, index) => {
      const text = input.value.trim();
      if (text) {
        answers.push({
          text,
          isCorrect: this.answerCheckboxes[index].checked,
        });
      }
    });

    if (answers.length < 2) {
      alert("Please add at least 2 answers!");
      return;
    }

    if (!answers.some((a) => a.isCorrect)) {
      alert("Please mark at least one correct answer!");
      return;
    }

    // Remove editor
    if (this.editorContainer) {
      this.editorContainer.remove();
    }

    // Start game
    this.scene.start("GameScene", { question, answers });
  }

  shutdown() {
    if (this.editorContainer) {
      this.editorContainer.remove();
    }
  }
}

// GameScene - Main Gameplay
class GameScene extends Phaser.Scene {
  private fisherman!: Phaser.GameObjects.Container;
  private fishGroup!: Phaser.Physics.Arcade.Group;
  private quizData!: QuizData;
  private score: number = 0;
  private totalAnswered: number = 0;
  private answeredTexts: Set<string> = new Set();
  private questionText!: Phaser.GameObjects.Text;
  private scoreText!: Phaser.GameObjects.Text;
  private spawnTimer!: Phaser.Time.TimerEvent;
  private clouds: Phaser.GameObjects.Graphics[] = [];
  private waves: Phaser.GameObjects.Graphics[] = [];
  private audioContext: AudioContext | null = null;

  constructor() {
    super({ key: "GameScene" });
  }

  init(data: QuizData) {
    this.quizData = data;
    this.score = 0;
    this.totalAnswered = 0;
    this.answeredTexts = new Set();
  }

  create() {
    const { width, height } = this.scale;

    // Initialize audio
    this.audioContext = new (window.AudioContext ||
      (window as any).webkitAudioContext)();

    // Draw background
    this.drawBackground(width, height);

    // Create fisherman
    this.createFisherman(width, height);

    // Fish group
    this.fishGroup = this.physics.add.group();

    // UI
    this.questionText = this.add
      .text(width / 2, 30, this.quizData.question, {
        fontSize: "28px",
        color: "#1565C0",
        fontFamily: "Arial, sans-serif",
        fontStyle: "bold",
        backgroundColor: "#FFFFFF",
        padding: { x: 20, y: 10 },
      })
      .setOrigin(0.5)
      .setDepth(100);

    this.scoreText = this.add
      .text(20, 20, "Score: 0", {
        fontSize: "24px",
        color: "#FFFFFF",
        fontFamily: "Arial, sans-serif",
        fontStyle: "bold",
        stroke: "#000000",
        strokeThickness: 3,
      })
      .setDepth(100);

    // Spawn fish timer
    this.spawnTimer = this.time.addEvent({
      delay: 1000,
      callback: this.spawnFish,
      callbackScope: this,
      loop: true,
    });

    // Initial spawn
    this.spawnFish();
  }

  drawBackground(width: number, height: number) {
    // Sky gradient
    const sky = this.add.graphics();
    sky.fillGradientStyle(0x87ceeb, 0x87ceeb, 0xe0f7fa, 0xe0f7fa, 1);
    sky.fillRect(0, 0, width, height * 0.5);
    sky.setDepth(0);

    // Sun
    const sun = this.add.graphics();
    sun.fillStyle(0xffeb3b, 1);
    sun.fillCircle(width - 80, 80, 50);
    sun.fillStyle(0xfff59d, 0.5);
    sun.fillCircle(width - 80, 80, 70);
    sun.setDepth(1);

    // Clouds
    for (let i = 0; i < 5; i++) {
      const cloud = this.createCloud(
        Math.random() * width,
        50 + Math.random() * 80,
        0.5 + Math.random() * 0.5
      );
      this.clouds.push(cloud);
    }

    // Distant islands
    const islands = this.add.graphics();
    islands.fillStyle(0x66bb6a, 1);
    islands.fillEllipse(width * 0.2, height * 0.48, 150, 40);
    islands.fillStyle(0x81c784, 1);
    islands.fillEllipse(width * 0.2, height * 0.46, 100, 30);
    islands.fillStyle(0x4caf50, 1);
    islands.fillEllipse(width * 0.7, height * 0.47, 120, 35);
    islands.setDepth(2);

    // Water
    const water = this.add.graphics();
    water.fillGradientStyle(0x29b6f6, 0x29b6f6, 0x0288d1, 0x0288d1, 1);
    water.fillRect(0, height * 0.5, width, height * 0.5);
    water.setDepth(3);

    // Waves
    for (let i = 0; i < 3; i++) {
      const wave = this.add.graphics();
      this.drawWave(
        wave,
        width,
        height * 0.5 + i * 30,
        0x4dd0e1,
        0.3 - i * 0.08
      );
      wave.setDepth(4 + i);
      this.waves.push(wave);
    }
  }

  createCloud(
    x: number,
    y: number,
    scale: number
  ): Phaser.GameObjects.Graphics {
    const cloud = this.add.graphics();
    cloud.fillStyle(0xffffff, 0.9);
    cloud.fillCircle(x, y, 30 * scale);
    cloud.fillCircle(x + 25 * scale, y - 10 * scale, 25 * scale);
    cloud.fillCircle(x + 50 * scale, y, 35 * scale);
    cloud.fillCircle(x + 25 * scale, y + 10 * scale, 20 * scale);
    cloud.setDepth(1);
    return cloud;
  }

  drawWave(
    graphics: Phaser.GameObjects.Graphics,
    width: number,
    y: number,
    color: number,
    alpha: number
  ) {
    graphics.fillStyle(color, alpha);
    graphics.beginPath();
    graphics.moveTo(0, y);
    for (let x = 0; x <= width; x += 20) {
      graphics.lineTo(x, y + Math.sin(x * 0.02) * 10);
    }
    graphics.lineTo(width, y + 100);
    graphics.lineTo(0, y + 100);
    graphics.closePath();
    graphics.fill();
  }

  createFisherman(width: number, height: number) {
    const x = 120;
    const y = height * 0.6;

    this.fisherman = this.add.container(x, y);
    this.fisherman.setDepth(50);

    // Boat
    const boat = this.add.graphics();
    boat.fillStyle(0x8d6e63, 1);
    boat.beginPath();
    boat.moveTo(-50, 20);
    boat.lineTo(50, 20);
    boat.lineTo(40, 50);
    boat.lineTo(-40, 50);
    boat.closePath();
    boat.fill();
    boat.lineStyle(3, 0x5d4037);
    boat.strokePath();

    // Boat details
    boat.fillStyle(0x6d4c41, 1);
    boat.fillRect(-35, 25, 70, 5);

    // Body
    const body = this.add.graphics();
    body.fillStyle(0xff7043, 1); // Orange shirt
    body.fillRoundedRect(-20, -40, 40, 50, 8);

    // Overalls
    body.fillStyle(0x42a5f5, 1);
    body.fillRect(-15, 0, 30, 25);
    body.fillRect(-8, -10, 6, 15);
    body.fillRect(2, -10, 6, 15);

    // Head
    const head = this.add.graphics();
    head.fillStyle(0xffcc80, 1);
    head.fillCircle(0, -60, 25);

    // Hat
    head.fillStyle(0xffeb3b, 1);
    head.fillEllipse(0, -80, 50, 15);
    head.fillRoundedRect(-15, -95, 30, 20, 5);

    // Eyes
    head.fillStyle(0x000000, 1);
    head.fillCircle(-8, -65, 4);
    head.fillCircle(8, -65, 4);
    head.fillStyle(0xffffff, 1);
    head.fillCircle(-6, -66, 2);
    head.fillCircle(10, -66, 2);

    // Smile
    head.lineStyle(3, 0xe57373);
    head.beginPath();
    head.arc(0, -55, 10, 0.2, Math.PI - 0.2);
    head.strokePath();

    // Cheeks
    head.fillStyle(0xffab91, 0.6);
    head.fillCircle(-18, -55, 6);
    head.fillCircle(18, -55, 6);

    // Fishing rod
    const rod = this.add.graphics();
    rod.lineStyle(4, 0x8d6e63);
    rod.beginPath();
    rod.moveTo(25, -30);
    rod.lineTo(80, -80);
    rod.strokePath();

    // Fishing line
    rod.lineStyle(2, 0xbdbdbd);
    rod.beginPath();
    rod.moveTo(80, -80);
    rod.lineTo(80, 80);
    rod.strokePath();

    // Arms
    const arms = this.add.graphics();
    arms.fillStyle(0xffcc80, 1);
    arms.fillRoundedRect(20, -35, 30, 12, 5);
    arms.fillRoundedRect(-35, -20, 15, 10, 4);

    this.fisherman.add([boat, body, head, rod, arms]);

    // Bobbing animation
    this.tweens.add({
      targets: this.fisherman,
      y: y - 5,
      duration: 1500,
      yoyo: true,
      repeat: -1,
      ease: "Sine.easeInOut",
    });

    // Physics for position reference
    this.physics.add.existing(this.fisherman);
  }

  spawnFish() {
    if (this.answeredTexts.size >= this.quizData.answers.length) {
      return; // All answers shown
    }

    const { width } = this.scale;
    const availableAnswers = this.quizData.answers.filter(
      (a) => !this.answeredTexts.has(a.text)
    );

    if (availableAnswers.length === 0) return;

    const answer = Phaser.Math.RND.pick(availableAnswers);
    const fishY = this.fisherman.y + BOAT_TO_WATER_OFFSET;

    // Create fish container
    const fish = this.add.container(width + 100, fishY);
    fish.setDepth(40);

    // Fish body colors
    const colors = [
      0xff6b6b, 0x4ecdc4, 0xffe66d, 0x95e1d3, 0xf38181, 0xaa96da,
    ];
    const color = Phaser.Math.RND.pick(colors);

    // Fish graphics
    const fishGfx = this.add.graphics();

    // Body
    fishGfx.fillStyle(color, 1);
    fishGfx.fillEllipse(0, 0, 80, 40);

    // Tail
    fishGfx.beginPath();
    fishGfx.moveTo(-35, 0);
    fishGfx.lineTo(-60, -20);
    fishGfx.lineTo(-60, 20);
    fishGfx.closePath();
    fishGfx.fill();

    // Fins
    fishGfx.beginPath();
    fishGfx.moveTo(0, -15);
    fishGfx.lineTo(-10, -35);
    fishGfx.lineTo(15, -15);
    fishGfx.closePath();
    fishGfx.fill();

    // Eye
    fishGfx.fillStyle(0xffffff, 1);
    fishGfx.fillCircle(20, -5, 10);
    fishGfx.fillStyle(0x000000, 1);
    fishGfx.fillCircle(22, -5, 5);

    // Scales pattern
    fishGfx.lineStyle(1, 0xffffff, 0.3);
    for (let i = -20; i < 20; i += 10) {
      fishGfx.beginPath();
      fishGfx.arc(i, 0, 8, -0.5, 0.5);
      fishGfx.strokePath();
    }

    // Answer text
    const text = this.add
      .text(0, 0, answer.text, {
        fontSize: "18px",
        color: "#FFFFFF",
        fontFamily: "Arial, sans-serif",
        fontStyle: "bold",
        stroke: "#000000",
        strokeThickness: 3,
      })
      .setOrigin(0.5);

    fish.add([fishGfx, text]);

    // Physics
    this.physics.add.existing(fish);
    const body = fish.body as Phaser.Physics.Arcade.Body;
    body.setVelocityX(-150);
    body.setSize(80, 40);

    // Store answer data
    (fish as any).answerData = answer;

    // Make interactive
    fish.setSize(100, 50);
    fish.setInteractive({ useHandCursor: true });

    fish.on("pointerdown", () => {
      this.handleFishCatch(fish, answer);
    });

    // Swimming animation
    this.tweens.add({
      targets: fish,
      y: fishY + 10,
      duration: 500,
      yoyo: true,
      repeat: -1,
      ease: "Sine.easeInOut",
    });

    this.fishGroup.add(fish);
  }

  handleFishCatch(
    fish: Phaser.GameObjects.Container,
    answer: { text: string; isCorrect: boolean }
  ) {
    if (this.answeredTexts.has(answer.text)) return;

    this.answeredTexts.add(answer.text);
    this.totalAnswered++;
    fish.disableInteractive();

    const { width, height } = this.scale;

    if (answer.isCorrect) {
      this.score++;
      this.playCorrectSound();
      this.showFeedback("✓ Correct!", 0x4caf50, width / 2, height / 2);

      // Celebration effect
      this.tweens.add({
        targets: fish,
        scale: 1.5,
        alpha: 0,
        y: fish.y - 50,
        duration: 500,
        onComplete: () => fish.destroy(),
      });

      // Sparkles
      for (let i = 0; i < 10; i++) {
        const sparkle = this.add.graphics();
        sparkle.fillStyle(0xffeb3b, 1);
        sparkle.fillCircle(fish.x, fish.y, 8);
        sparkle.setDepth(60);

        this.tweens.add({
          targets: sparkle,
          x: fish.x + (Math.random() - 0.5) * 100,
          y: fish.y + (Math.random() - 0.5) * 100,
          alpha: 0,
          duration: 500,
          onComplete: () => sparkle.destroy(),
        });
      }
    } else {
      this.playWrongSound();
      this.showFeedback("✗ Wrong!", 0xf44336, width / 2, height / 2);

      // Swim away
      this.tweens.add({
        targets: fish,
        x: -100,
        duration: 300,
        onComplete: () => fish.destroy(),
      });
    }

    this.scoreText.setText(`Score: ${this.score}/${this.totalAnswered}`);

    // Check if game over
    if (this.answeredTexts.size >= this.quizData.answers.length) {
      this.time.delayedCall(1500, () => {
        this.scene.start("ResultScene", {
          score: this.score,
          total: this.quizData.answers.length,
          question: this.quizData.question,
          answers: this.quizData.answers,
        });
      });
    }
  }

  showFeedback(text: string, color: number, x: number, y: number) {
    const bg = this.add.graphics();
    bg.fillStyle(color, 0.9);
    bg.fillRoundedRect(x - 100, y - 40, 200, 80, 15);
    bg.setDepth(100);

    const feedback = this.add
      .text(x, y, text, {
        fontSize: "32px",
        color: "#FFFFFF",
        fontFamily: "Arial, sans-serif",
        fontStyle: "bold",
      })
      .setOrigin(0.5)
      .setDepth(101);

    this.tweens.add({
      targets: [bg, feedback],
      alpha: 0,
      y: y - 30,
      duration: 1000,
      delay: 500,
      onComplete: () => {
        bg.destroy();
        feedback.destroy();
      },
    });
  }

  playCorrectSound() {
    if (!this.audioContext) return;

    const oscillator = this.audioContext.createOscillator();
    const gainNode = this.audioContext.createGain();

    oscillator.connect(gainNode);
    gainNode.connect(this.audioContext.destination);

    oscillator.frequency.setValueAtTime(523.25, this.audioContext.currentTime);
    oscillator.frequency.setValueAtTime(
      659.25,
      this.audioContext.currentTime + 0.1
    );
    oscillator.frequency.setValueAtTime(
      783.99,
      this.audioContext.currentTime + 0.2
    );

    gainNode.gain.setValueAtTime(0.3, this.audioContext.currentTime);
    gainNode.gain.exponentialRampToValueAtTime(
      0.01,
      this.audioContext.currentTime + 0.4
    );

    oscillator.start(this.audioContext.currentTime);
    oscillator.stop(this.audioContext.currentTime + 0.4);
  }

  playWrongSound() {
    if (!this.audioContext) return;

    const oscillator = this.audioContext.createOscillator();
    const gainNode = this.audioContext.createGain();

    oscillator.connect(gainNode);
    gainNode.connect(this.audioContext.destination);

    oscillator.type = "sawtooth";
    oscillator.frequency.setValueAtTime(200, this.audioContext.currentTime);
    oscillator.frequency.exponentialRampToValueAtTime(
      100,
      this.audioContext.currentTime + 0.3
    );

    gainNode.gain.setValueAtTime(0.2, this.audioContext.currentTime);
    gainNode.gain.exponentialRampToValueAtTime(
      0.01,
      this.audioContext.currentTime + 0.3
    );

    oscillator.start(this.audioContext.currentTime);
    oscillator.stop(this.audioContext.currentTime + 0.3);
  }

  update() {
    // Remove fish that are off-screen
    this.fishGroup.getChildren().forEach((child) => {
      const fish = child as Phaser.GameObjects.Container;

      if (fish.x < -100) {
        fish.destroy();
      }

      // Enforce Y position
      const targetY = this.fisherman.y + BOAT_TO_WATER_OFFSET;
      if (Math.abs(fish.y - targetY) > 20) {
        fish.y = targetY;
      }
    });

    // Animate clouds
    this.clouds.forEach((cloud) => {
      cloud.x -= 0.3;
      if (cloud.x < -100) {
        cloud.x = this.scale.width + 100;
      }
    });
  }
}

// ResultScene
class ResultScene extends Phaser.Scene {
  private resultData!: {
    score: number;
    total: number;
    question: string;
    answers: QuizData["answers"];
  };

  constructor() {
    super({ key: "ResultScene" });
  }

  init(data: {
    score: number;
    total: number;
    question: string;
    answers: QuizData["answers"];
  }) {
    this.resultData = data;
  }

  create() {
    const { width, height } = this.scale;

    // Background
    const bg = this.add.graphics();
    bg.fillGradientStyle(0x81d4fa, 0x81d4fa, 0x29b6f6, 0x29b6f6, 1);
    bg.fillRect(0, 0, width, height);

    // Stars/confetti effect
    for (let i = 0; i < 30; i++) {
      const star = this.add.graphics();
      const x = Math.random() * width;
      const y = Math.random() * height;
      const size = 5 + Math.random() * 15;
      const colors = [0xffeb3b, 0xff9800, 0xe91e63, 0x9c27b0, 0x4caf50];
      star.fillStyle(Phaser.Math.RND.pick(colors), 0.8);
      star.fillCircle(x, y, size / 2);

      this.tweens.add({
        targets: star,
        y: y + 20,
        alpha: 0.5,
        duration: 1000 + Math.random() * 1000,
        yoyo: true,
        repeat: -1,
      });
    }

    // Results card
    const card = this.add.graphics();
    card.fillStyle(0xffffff, 0.95);
    card.fillRoundedRect(width / 2 - 180, height / 2 - 150, 360, 300, 20);
    card.lineStyle(4, 0xffb74d);
    card.strokeRoundedRect(width / 2 - 180, height / 2 - 150, 360, 300, 20);

    // Trophy or star
    const emoji = this.resultData.score === this.resultData.total ? "🏆" : "⭐";
    this.add
      .text(width / 2, height / 2 - 100, emoji, {
        fontSize: "64px",
      })
      .setOrigin(0.5);

    // Score text
    this.add
      .text(width / 2, height / 2 - 20, "Great Job!", {
        fontSize: "36px",
        color: "#1565C0",
        fontFamily: "Arial, sans-serif",
        fontStyle: "bold",
      })
      .setOrigin(0.5);

    this.add
      .text(
        width / 2,
        height / 2 + 30,
        `You got ${this.resultData.score} out of ${this.resultData.total} correct!`,
        {
          fontSize: "22px",
          color: "#424242",
          fontFamily: "Arial, sans-serif",
        }
      )
      .setOrigin(0.5);

    // Percentage
    const percentage = Math.round((this.resultData.score / this.resultData.total) * 100);
    this.add
      .text(width / 2, height / 2 + 70, `${percentage}%`, {
        fontSize: "48px",
        color: percentage >= 70 ? "#4CAF50" : "#FF9800",
        fontFamily: "Arial, sans-serif",
        fontStyle: "bold",
      })
      .setOrigin(0.5);

    // Play Again button
    const playAgainBtn = this.add.graphics();
    playAgainBtn.fillStyle(0x4caf50, 1);
    playAgainBtn.fillRoundedRect(width / 2 - 150, height / 2 + 120, 140, 50, 10);

    this.add
      .text(width / 2 - 80, height / 2 + 145, "Play Again", {
        fontSize: "20px",
        color: "#FFFFFF",
        fontFamily: "Arial, sans-serif",
        fontStyle: "bold",
      })
      .setOrigin(0.5);

    // Make interactive
    const playAgainZone = this.add.zone(width / 2 - 80, height / 2 + 145, 140, 50);
    playAgainZone.setInteractive({ useHandCursor: true });
    playAgainZone.on("pointerdown", () => {
      this.scene.start("GameScene", {
        question: this.resultData.question,
        answers: this.resultData.answers,
      });
    });

    // New Question button
    const newQuestionBtn = this.add.graphics();
    newQuestionBtn.fillStyle(0xff7043, 1);
    newQuestionBtn.fillRoundedRect(width / 2 + 10, height / 2 + 120, 140, 50, 10);

    this.add
      .text(width / 2 + 80, height / 2 + 145, "New Quiz", {
        fontSize: "20px",
        color: "#FFFFFF",
        fontFamily: "Arial, sans-serif",
        fontStyle: "bold",
      })
      .setOrigin(0.5);

    const newQuestionZone = this.add.zone(width / 2 + 80, height / 2 + 145, 140, 50);
    newQuestionZone.setInteractive({ useHandCursor: true });
    newQuestionZone.on("pointerdown", () => {
      this.scene.start("EditorScene");
    });
  }
}

const FishingQuizGame = () => {
  const gameRef = useRef<Phaser.Game | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!containerRef.current || gameRef.current) return;

    // Game config
    const config: Phaser.Types.Core.GameConfig = {
      type: Phaser.AUTO,
      parent: containerRef.current,
      width: 800,
      height: 600,
      backgroundColor: "#87CEEB",
      physics: {
        default: "arcade",
        arcade: {
          gravity: { x: 0, y: 0 },
          debug: false,
        },
      },
      scale: {
        mode: Phaser.Scale.RESIZE,
        autoCenter: Phaser.Scale.CENTER_BOTH,
      },
      scene: [EditorScene, GameScene, ResultScene],
    };

    gameRef.current = new Phaser.Game(config);

    return () => {
      // Cleanup
      const editorContainer = document.getElementById("editor-container");
      if (editorContainer) {
        editorContainer.remove();
      }
      if (gameRef.current) {
        gameRef.current.destroy(true);
        gameRef.current = null;
      }
    };
  }, []);

  return (
    <div
      ref={containerRef}
      className="w-full h-screen"
      style={{ touchAction: "none" }}
    />
  );
};

export default FishingQuizGame;
