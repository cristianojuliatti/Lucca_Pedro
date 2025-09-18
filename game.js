// A Jornada de Lucca e Pedro - Phaser 3 complete prototype

const GAME_WIDTH = 960;
const GAME_HEIGHT = 640;
let globalState = { currentCharacter: 0, lives: 3, score: 0 };

function BootScene() {
  Phaser.Scene.call(this, { key: 'BootScene' });
}
BootScene.prototype = Object.create(Phaser.Scene.prototype);
BootScene.prototype.constructor = BootScene;
BootScene.prototype.preload = function() {
  this.load.spritesheet('chars', 'assets/characters.png', { frameWidth: 768, frameHeight: 1024 });
  this.load.image('tiles', 'assets/tiles.png');
  this.load.image('icon_play', 'assets/icon_play.png');
  this.load.image('icon_pause', 'assets/icon_pause.png');
  // sounds
  this.load.audio('bgm', 'assets/bgm_chiptune.wav');
  this.load.audio('sfx_jump', 'assets/sfx_jump.wav');
  this.load.audio('sfx_coin', 'assets/sfx_coin.wav');
  this.load.audio('sfx_hurt', 'assets/sfx_hurt.wav');
  this.load.audio('sfx_win', 'assets/sfx_win.wav');
};
BootScene.prototype.create = function() {
  this.scene.start('MenuScene');
};

function MenuScene() {
  Phaser.Scene.call(this, { key: 'MenuScene' });
}
MenuScene.prototype = Object.create(Phaser.Scene.prototype);
MenuScene.prototype.constructor = MenuScene;
MenuScene.prototype.create = function() {
  const centerX = this.cameras.main.centerX;
  const centerY = this.cameras.main.centerY;
  this.add.text(centerX, centerY - 120, 'A Jornada de Lucca e Pedro', { font: '32px monospace', fill: '#fff' }).setOrigin(0.5);
  const startBtn = this.add.text(centerX, centerY - 20, 'Start Game', { font: '24px monospace', fill: '#0f0' }).setOrigin(0.5).setInteractive();
  const instrBtn = this.add.text(centerX, centerY + 20, 'Instruções', { font: '20px monospace', fill: '#fff' }).setOrigin(0.5).setInteractive();
  const quitBtn = this.add.text(centerX, centerY + 60, 'Sair', { font: '20px monospace', fill: '#f55' }).setOrigin(0.5).setInteractive();

  startBtn.on('pointerdown', () => { this.scene.start('Phase1Scene'); });
  instrBtn.on('pointerdown', () => {
    this.showInstructions();
  });
  quitBtn.on('pointerdown', () => {
    location.reload();
  });

  if (!this.sound.get('bgm')) {
    this.sound.add('bgm', { volume: 0.4, loop: true }).play();
  }
};

MenuScene.prototype.showInstructions = function() {
  const text = [
    'Controles: ← → mover, ↓ agachar, Espaço pular, Shift correr, C trocar personagem',
    'P: pausar, Esc: pausar',
    'Objetivo: atravessar as fases até chegar em Utah!'
  ];
  const centerX = this.cameras.main.centerX;
  let y = this.cameras.main.centerY + 120;
  this.add.text(centerX, y, text.join('\n'), { font: '16px monospace', fill: '#fff', align: 'center' }).setOrigin(0.5);
};

class BasePhase extends Phaser.Scene {
  constructor(key) { super({ key }); }
  preload() {}
  createLevel(bgColor) {
    this.cameras.main.setBackgroundColor(bgColor);
    this.platforms = this.physics.add.staticGroup();
    this.platforms.create(480, 624, 'tiles').setScale(8,1).refreshBody();
    this.platforms.create(160, 460, 'tiles').setScale(3,1).refreshBody();
    this.platforms.create(560, 380, 'tiles').setScale(2,1).refreshBody();
    this.platforms.create(800, 260, 'tiles').setScale(2,1).refreshBody();

    this.createPlayer();
    this.cursors = this.input.keyboard.createCursorKeys();
    this.runKey = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.SHIFT);
    this.switchKey = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.C);
    this.pauseKey = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.P);
    this.escKey = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.ESC);

    this.pauseKey.on('down', ()=> this.togglePause());
    this.escKey.on('down', ()=> this.togglePause());
  }

  createPlayer() {
    this.player = this.physics.add.sprite(100, 520, 'chars', globalState.currentCharacter);
    this.player.setBounce(0.1);
    this.player.setCollideWorldBounds(true);
    this.player.body.setSize(64, 90, false);
    this.player.setScale(globalState.currentCharacter===0?0.9:0.75);

    this.physics.add.collider(this.player, this.platforms);

    this.anims.create({ key: 'idle0', frames: [{ key: 'chars', frame: 0 }] });
    this.anims.create({ key: 'idle1', frames: [{ key: 'chars', frame: 1 }] });

    this.player.speed = globalState.currentCharacter===0?220:180;
    this.player.jumpForce = globalState.currentCharacter===0?420:520;
    this.sound.add('sfx_jump');
  }

  togglePause() {
    if (this.scene.isPaused()) { return; }
    this.scene.pause();
    this.scene.launch('PauseScene', { parentScene: this.scene.key });
  }

  update() {
    this.updatePlayerMovement();
    // This is where you would add specific enemy logic for each phase.
  }

  updatePlayerMovement() {
    const onGround = this.player.body.blocked.down;
    const down = this.cursors.down.isDown;
    const run = this.runKey.isDown;
    let speed = this.player.speed * (run?1.5:1);
    if (this.cursors.left.isDown) {
      this.player.setVelocityX(-speed);
      this.player.flipX = true;
    } else if (this.cursors.right.isDown) {
      this.player.setVelocityX(speed);
      this.player.flipX = false;
    } else {
      this.player.setVelocityX(0);
    }
    if (Phaser.Input.Keyboard.JustDown(this.cursors.space) && onGround && !down) {
      this.player.setVelocityY(-this.player.jumpForce);
      this.sound.play('sfx_jump',{volume:0.5});
    }
    if (down && onGround) {
      this.player.body.setSize(64,50,false);
    } else {
      this.player.body.setSize(64,90,false);
    }
    if (Phaser.Input.Keyboard.JustDown(this.switchKey)) {
      globalState.currentCharacter = (globalState.currentCharacter+1)%2;
      this.player.setFrame(globalState.currentCharacter);
      this.player.setScale(globalState.currentCharacter===0?0.9:0.75);
      this.player.speed = globalState.currentCharacter===0?220:180;
      this.player.jumpForce = globalState.currentCharacter===0?420:520;
    }
  }
}

class PauseScene extends Phaser.Scene {
  constructor() { super({ key: 'PauseScene' }); }
  init(data) { this.parent = data.parentScene; }
  create() {
    const w = this.cameras.main.width;
    const h = this.cameras.main.height;
    this.add.rectangle(w/2,h/2,400,220,0x000000,0.6);
    this.add.text(w/2, h/2-40, 'Jogo Pausado', { font: '24px monospace', fill: '#fff' }).setOrigin(0.5);
    const resume = this.add.text(w/2, h/2, 'Continuar', { font: '20px monospace', fill: '#0f0' }).setOrigin(0.5).setInteractive();
    const menu = this.add.text(w/2, h/2+40, 'Sair para o Menu', { font: '18px monospace', fill: '#f55' }).setOrigin(0.5).setInteractive();
    resume.on('pointerdown', ()=> { this.scene.stop(); this.scene.resume(this.parent); });
    menu.on('pointerdown', ()=> { this.scene.stop(); this.scene.stop(this.parent); this.scene.start('MenuScene'); });
  }
}

class Phase1Scene extends BasePhase {
  constructor() { super('Phase1Scene'); }
  create() {
    super.createLevel('#87CEEB');
    this.add.text(20,20,'Fase 1 - Ilha de Guam (Tumon)',{font:'18px monospace',fill:'#000'});
    this.shark = this.physics.add.sprite(720,540,'chars',1);
    this.shark.setScale(0.45);
    this.shark.body.allowGravity = false;
    this.shark.setVelocityX(-80);
    this.physics.add.collider(this.shark, this.platforms);
    this.physics.add.overlap(this.player,this.shark, ()=> this.onPlayerHurt(), null, this);
    this.crab = this.physics.add.sprite(420, 420, 'chars', 1);
    this.crab.setScale(0.4);
    this.crab.setImmovable(true);
    this.crab.body.allowGravity = false;
    this.crab.setVelocityX(60);
    this.physics.add.collider(this.crab, this.platforms);
    this.physics.add.overlap(this.player,this.crab, ()=> this.onPlayerHurt(), null, this);
    this.boat = this.add.rectangle(920,520,60,40,0x663300).setOrigin(0.5);
    this.physics.add.existing(this.boat, true);
    this.physics.add.overlap(this.player, this.boat, ()=> this.finishLevel(), null, this);
  }
  update() {
    super.update(); // Call the parent update method for player movement
    if (this.shark.x < 560) this.shark.setVelocityX(80);
    if (this.shark.x > 760) this.shark.setVelocityX(-80);
    if (this.crab.x < 300) this.crab.setVelocityX(60);
    if (this.crab.x > 540) this.crab.setVelocityX(-60);
  }
  onPlayerHurt() {
    this.sound.play('sfx_hurt',{volume:0.6});
    this.player.setTint(0xff0000);
    this.cameras.main.shake(200,0.01);
    this.time.delayedCall(300, ()=> this.player.clearTint());
    globalState.lives -= 1;
    if (globalState.lives<=0) {
      this.scene.start('MenuScene');
    } else {
      this.player.setPosition(100,520);
    }
  }
  finishLevel() {
    this.sound.play('sfx_coin',{volume:0.5});
    this.scene.start('TransitionScene', { next: 'Phase2Scene', transport: 'airplane' });
  }
}

class TransitionScene extends Phaser.Scene {
  constructor() { super({ key: 'TransitionScene' }); }
  init(data) { this.next = data.next; this.transport = data.transport || 'airplane'; }
  create() {
    const w = this.cameras.main.width;
    const h = this.cameras.main.height;
    this.add.rectangle(0,0,w*2,h*2,0x000000,1).setOrigin(0);
    this.add.text(w/2,h/2-40, 'Transição', { font: '28px monospace', fill: '#fff' }).setOrigin(0.5);
    this.add.text(w/2,h/2, 'Pegando o ' + this.transport, { font: '18px monospace', fill: '#fff' }).setOrigin(0.5);
    const btn = this.add.text(w/2,h/2+80,'Continuar',{font:'18px monospace',fill:'#0f0'}).setOrigin(0.5).setInteractive();
    btn.on('pointerdown', ()=> { this.scene.start(this.next); });
    const sprite = this.add.rectangle(100, h/2, 80,40,0xffff00).setOrigin(0.5);
    this.tweens.add({ targets: sprite, x: w+100, duration: 2400, ease: 'Sine.easeInOut' });
  }
}

class Phase2Scene extends BasePhase {
  constructor() { super('Phase2Scene'); }
  create() {
    super.createLevel('#7ec8ff');
    this.add.text(20,20,'Fase 2 - Viagem pelo Pacífico (via Hawaii)',{font:'18px monospace',fill:'#000'});
    this.birds = this.physics.add.group();
    for (let i=0;i<4;i++) {
      let b = this.physics.add.sprite(600 + i*120, 200 + (i%2)*60, 'chars', 1);
      b.body.allowGravity = false;
      b.setVelocityX(-100 - i*20);
      this.birds.add(b);
    }
    this.physics.add.overlap(this.player, this.birds, ()=> this.onPlayerHurt(), null, this);
    this.clouds = this.physics.add.group({ allowGravity: false });
    let c1 = this.physics.add.sprite(300, 300, null).setSize(120,40).setVisible(false);
    c1.body.allowGravity = false; this.clouds.add(c1);
    this.physics.add.overlap(this.player, this.clouds, (p,c)=> { p.setVelocityY(-300); }, null, this);
    this.balloon = this.add.rectangle(920,200,60,80,0xff0066).setOrigin(0.5);
    this.physics.add.existing(this.balloon, true);
    this.physics.add.overlap(this.player, this.balloon, ()=> this.finishLevel(), null, this);
  }
  update() {
    super.update(); // Call the parent update method for player movement
    this.birds.children.iterate((b)=>{
      if (b.x < -50) b.x = 1000;
    });
  }
  finishLevel() {
    this.sound.play('sfx_coin',{volume:0.5});
    this.scene.start('TransitionScene', { next: 'Phase3Scene', transport: 'bus' });
  }
  onPlayerHurt() {
    this.sound.play('sfx_hurt',{volume:0.6});
    this.player.setTint(0xff0000);
    this.time.delayedCall(300, ()=> this.player.clearTint());
    globalState.lives -= 1;
    if (globalState.lives<=0) {
      this.scene.start('MenuScene');
    } else {
      this.player.setPosition(100,520);
    }
  }
}

class Phase3Scene extends BasePhase {
  constructor() { super('Phase3Scene'); }
  create() {
    super.createLevel('#b0c4de');
    this.add.text(20,20,'Fase 3 - Seattle (chegada ao continente)',{font:'18px monospace',fill:'#000'});
    this.cars = this.physics.add.group();
    for (let i=0;i<3;i++) {
      let car = this.physics.add.sprite(900 + i*160, 560 - i*40, 'chars', 1);
      car.body.allowGravity = false;
      car.setVelocityX(-200 - i*40);
      this.cars.add(car);
    }
    this.physics.add.overlap(this.player, this.cars, ()=> this.onPlayerHurt(), null, this);
    this.bus = this.add.rectangle(920,520,80,50,0x2244ff).setOrigin(0.5);
    this.physics.add.existing(this.bus, true);
    this.physics.add.overlap(this.player, this.bus, ()=> this.finishLevel(), null, this);
  }
  update() {
    super.update(); // Call the parent update method for player movement
    this.cars.children.iterate((c)=> { if (c.x < -50) c.x = 1000; });
  }
  finishLevel() {
    this.sound.play('sfx_coin',{volume:0.5});
    this.scene.start('TransitionScene', { next: 'Phase4Scene', transport: '4-wheeler' });
  }
  onPlayerHurt() {
    this.sound.play('sfx_hurt',{volume:0.6});
    this.player.setTint(0xff0000);
    this.time.delayedCall(300, ()=> this.player.clearTint());
    globalState.lives -= 1;
    if (globalState.lives<=0) {
      this.scene.start('MenuScene');
    } else {
      this.player.setPosition(100,520);
    }
  }
}

class Phase4Scene extends BasePhase {
  constructor() { super('Phase4Scene'); }
  create() {
    super.createLevel('#e6f0ff');
    this.add.text(20,20,'Fase 4 - Montanhas de Utah (final)',{font:'18px monospace',fill:'#000'});
    this.gusts = this.physics.add.group();
    for (let i=0;i<3;i++) {
      let g = this.physics.add.sprite(600 + i*140, 200 + i*40, null);
      g.body.allowGravity = false;
      g.setImmovable(true);
      this.gusts.add(g);
    }
    this.physics.add.overlap(this.player, this.gusts, ()=> { this.player.setVelocityX(this.player.body.velocity.x - 80); }, null, this);
    this.cougar = this.physics.add.sprite(700,520,'chars',1);
    this.cougar.setScale(0.6);
    this.cougar.body.allowGravity = false;
    this.cougar.setVelocityX(-100);
    this.physics.add.collider(this.cougar, this.platforms);
    this.physics.add.overlap(this.player, this.cougar, ()=> this.onPlayerHurt(), null, this);
    this.house = this.add.rectangle(920,520,120,120,0xffffff).setOrigin(0.5);
    this.physics.add.existing(this.house, true);
    this.physics.add.overlap(this.player, this.house, ()=> this.finishLevel(), null, this);
    this.add.triangle(760,80, 800,20,880,80,760,80,0xcccccc).setScale(1.2);
  }
  update() {
    super.update(); // Call the parent update method for player movement
    if (this.cougar.x < 400) this.cougar.setVelocityX(100);
    if (this.cougar.x > 840) this.cougar.setVelocityX(-100);
  }
  finishLevel() {
    this.sound.play('sfx_win',{volume:0.7});
    this.scene.start('WinScene');
  }
  onPlayerHurt() {
    this.sound.play('sfx_hurt',{volume:0.6});
    this.player.setTint(0xff0000);
    this.time.delayedCall(300, ()=> this.player.clearTint());
    globalState.lives -= 1;
    if (globalState.lives<=0) {
      this.scene.start('MenuScene');
    } else {
      this.player.setPosition(100,520);
    }
  }
}

class WinScene extends Phaser.Scene {
  constructor() { super({ key: 'WinScene' }); }
  create() {
    const w = this.cameras.main.width;
    const h = this.cameras.main.height;
    this.add.rectangle(0,0,w*2,h*2,0x87CEEB,1).setOrigin(0);
    this.add.text(w/2, h/2-40, 'Parabéns!', { font: '32px monospace', fill: '#000' }).setOrigin(0.5);
    this.add.text(w/2, h/2, 'Lucca e Pedro chegaram à nova casa em Utah!', { font: '18px monospace', fill: '#000' }).setOrigin(0.5);
    const btn = this.add.text(w/2, h/2+90, 'Voltar ao Menu', { font: '18px monospace', fill: '#0f0' }).setOrigin(0.5).setInteractive();
    btn.on('pointerdown', ()=> this.scene.start('MenuScene'));
  }
}