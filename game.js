// 포켓몬 데이터
const pokemonData = {
    pikachu: {
        name: '피카츄',
        hp: 100,
        maxHp: 100,
        attack: 15,
        defense: 10,
        color: 0xFFCC00,
        moves: [
            { name: '전기충격', power: 20, type: 'electric' },
            { name: '백만볼트', power: 35, type: 'electric' },
            { name: '몸통박치기', power: 15, type: 'normal' },
            { name: '전광석화', power: 18, type: 'normal' }
        ]
    },
    charmander: {
        name: '파이리',
        hp: 95,
        maxHp: 95,
        attack: 18,
        defense: 8,
        color: 0xFF6600,
        moves: [
            { name: '불꽃', power: 20, type: 'fire' },
            { name: '화염방사', power: 35, type: 'fire' },
            { name: '할퀴기', power: 15, type: 'normal' },
            { name: '물기', power: 18, type: 'normal' }
        ]
    },
    squirtle: {
        name: '꼬부기',
        hp: 105,
        maxHp: 105,
        attack: 12,
        defense: 14,
        color: 0x3399FF,
        moves: [
            { name: '물대포', power: 20, type: 'water' },
            { name: '하이드로펌프', power: 35, type: 'water' },
            { name: '몸통박치기', power: 15, type: 'normal' },
            { name: '물기', power: 18, type: 'normal' }
        ]
    }
};

// 게임 설정
const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    parent: 'game',
    backgroundColor: '#87CEEB',
    scene: {
        preload: preload,
        create: create,
        update: update
    }
};

const game = new Phaser.Game(config);

let playerPokemon;
let enemyPokemon;
let playerSprite;
let enemySprite;
let battleText;
let battleLog = [];
let playerHpText;
let enemyHpText;
let playerHpBar;
let enemyHpBar;
let moveButtons = [];
let isPlayerTurn = true;
let battleInProgress = false;

function preload() {
    // 이미지 대신 도형으로 포켓몬 표현
}

function create() {
    const scene = this;

    // 배경
    this.add.rectangle(400, 450, 800, 300, 0x90EE90);
    this.add.rectangle(400, 150, 800, 300, 0xFFFFFF).setAlpha(0.3);

    // 플레이어와 적 포켓몬 선택
    const pokemonTypes = Object.keys(pokemonData);
    const playerType = Phaser.Math.RND.pick(pokemonTypes);
    let enemyType = Phaser.Math.RND.pick(pokemonTypes);
    while (enemyType === playerType) {
        enemyType = Phaser.Math.RND.pick(pokemonTypes);
    }

    playerPokemon = JSON.parse(JSON.stringify(pokemonData[playerType]));
    enemyPokemon = JSON.parse(JSON.stringify(pokemonData[enemyType]));

    // 적 포켓몬 (위쪽)
    enemySprite = this.add.circle(600, 200, 50, enemyPokemon.color);
    this.add.text(600, 280, enemyPokemon.name, {
        fontSize: '24px',
        color: '#000',
        fontFamily: 'Arial'
    }).setOrigin(0.5);

    // 적 HP 바
    this.add.rectangle(200, 120, 204, 24, 0x000000);
    enemyHpBar = this.add.rectangle(200, 120, 200, 20, 0x00FF00).setOrigin(0, 0.5);
    enemyHpText = this.add.text(200, 150, `HP: ${enemyPokemon.hp}/${enemyPokemon.maxHp}`, {
        fontSize: '18px',
        color: '#000',
        fontFamily: 'Arial'
    });

    // 플레이어 포켓몬 (아래쪽)
    playerSprite = this.add.circle(200, 400, 50, playerPokemon.color);
    this.add.text(200, 480, playerPokemon.name, {
        fontSize: '24px',
        color: '#000',
        fontFamily: 'Arial'
    }).setOrigin(0.5);

    // 플레이어 HP 바
    this.add.rectangle(600, 480, 204, 24, 0x000000);
    playerHpBar = this.add.rectangle(600, 480, 200, 20, 0x00FF00).setOrigin(0, 0.5);
    playerHpText = this.add.text(600, 510, `HP: ${playerPokemon.hp}/${playerPokemon.maxHp}`, {
        fontSize: '18px',
        color: '#000',
        fontFamily: 'Arial'
    });

    // 배틀 텍스트 박스
    const textBox = this.add.rectangle(400, 550, 780, 80, 0xFFFFFF);
    textBox.setStrokeStyle(4, 0x000000);

    battleText = this.add.text(50, 520, '배틀 시작!', {
        fontSize: '20px',
        color: '#000',
        fontFamily: 'Arial',
        wordWrap: { width: 750 }
    });

    // 기술 버튼들
    const buttonY = 550;
    const buttonSpacing = 190;

    playerPokemon.moves.forEach((move, index) => {
        const x = 30 + (index % 2) * buttonSpacing;
        const y = buttonY - 120 + Math.floor(index / 2) * 50;

        const button = scene.add.rectangle(x, y, 180, 40, 0x4169E1)
            .setOrigin(0, 0.5)
            .setInteractive({ useHandCursor: true })
            .on('pointerdown', () => {
                if (isPlayerTurn && !battleInProgress) {
                    playerAttack(move, scene);
                }
            })
            .on('pointerover', function() {
                this.setFillStyle(0x1E90FF);
            })
            .on('pointerout', function() {
                this.setFillStyle(0x4169E1);
            });

        const buttonText = scene.add.text(x + 90, y, move.name, {
            fontSize: '16px',
            color: '#FFF',
            fontFamily: 'Arial'
        }).setOrigin(0.5);

        moveButtons.push({ rect: button, text: buttonText });
    });

    updateBattleText(`${playerPokemon.name} VS ${enemyPokemon.name}!`, scene);
}

function playerAttack(move, scene) {
    battleInProgress = true;

    const result = calculateDamage(playerPokemon, enemyPokemon, move);
    const damage = result.damage;
    const isCritical = result.isCritical;

    enemyPokemon.hp = Math.max(0, enemyPokemon.hp - damage);

    // 적 포켓몬 흔들림 효과
    shakeSprite(enemySprite, scene, isCritical);

    // 크리티컬 메시지
    const criticalText = isCritical ? ' 급소에 맞았다!' : '';
    updateBattleText(`${playerPokemon.name}의 ${move.name}! ${damage} 데미지!${criticalText}`, scene);
    updateHpBars(scene);

    scene.time.delayedCall(1500, () => {
        if (enemyPokemon.hp <= 0) {
            updateBattleText(`${enemyPokemon.name}이(가) 쓰러졌다! 승리!`, scene);
            battleInProgress = false;
            disableMoveButtons();
            return;
        }

        isPlayerTurn = false;
        enemyAttack(scene);
    });
}

function enemyAttack(scene) {
    const move = Phaser.Math.RND.pick(enemyPokemon.moves);
    const result = calculateDamage(enemyPokemon, playerPokemon, move);
    const damage = result.damage;
    const isCritical = result.isCritical;

    playerPokemon.hp = Math.max(0, playerPokemon.hp - damage);

    // 플레이어 포켓몬 흔들림 효과
    shakeSprite(playerSprite, scene, isCritical);

    // 크리티컬 메시지
    const criticalText = isCritical ? ' 급소에 맞았다!' : '';
    updateBattleText(`${enemyPokemon.name}의 ${move.name}! ${damage} 데미지!${criticalText}`, scene);
    updateHpBars(scene);

    scene.time.delayedCall(1500, () => {
        if (playerPokemon.hp <= 0) {
            updateBattleText(`${playerPokemon.name}이(가) 쓰러졌다! 패배...`, scene);
            battleInProgress = false;
            disableMoveButtons();
            return;
        }

        isPlayerTurn = true;
        battleInProgress = false;
        updateBattleText('기술을 선택하세요!', scene);
    });
}

function calculateDamage(attacker, defender, move) {
    const randomFactor = 0.85 + Math.random() * 0.15;
    const isCritical = Math.random() < 0.2; // 20% 크리티컬 확률

    let damage = Math.floor(
        ((attacker.attack * move.power) / defender.defense) * randomFactor
    );

    if (isCritical) {
        damage = Math.floor(damage * 1.75); // 크리티컬시 1.75배 데미지
    }

    return {
        damage: Math.max(1, damage),
        isCritical: isCritical
    };
}

function shakeSprite(sprite, scene, isCritical) {
    const originalX = sprite.x;
    const originalY = sprite.y;
    const shakeIntensity = isCritical ? 15 : 8; // 크리티컬시 더 강하게 흔들림
    const shakeDuration = isCritical ? 400 : 250; // 크리티컬시 더 오래 흔들림
    const shakeCount = isCritical ? 8 : 5;
    const shakeInterval = shakeDuration / shakeCount;

    let currentShake = 0;

    const shakeTimer = scene.time.addEvent({
        delay: shakeInterval,
        callback: () => {
            if (currentShake < shakeCount) {
                const offsetX = (Math.random() - 0.5) * shakeIntensity;
                const offsetY = (Math.random() - 0.5) * shakeIntensity;
                sprite.setPosition(originalX + offsetX, originalY + offsetY);
                currentShake++;
            } else {
                sprite.setPosition(originalX, originalY);
                shakeTimer.remove();
            }
        },
        loop: true
    });
}

function updateHpBars(scene) {
    const playerHpPercent = playerPokemon.hp / playerPokemon.maxHp;
    const enemyHpPercent = enemyPokemon.hp / enemyPokemon.maxHp;

    playerHpBar.width = 200 * playerHpPercent;
    enemyHpBar.width = 200 * enemyHpPercent;

    playerHpBar.setFillStyle(getHpColor(playerHpPercent));
    enemyHpBar.setFillStyle(getHpColor(enemyHpPercent));

    playerHpText.setText(`HP: ${playerPokemon.hp}/${playerPokemon.maxHp}`);
    enemyHpText.setText(`HP: ${enemyPokemon.hp}/${enemyPokemon.maxHp}`);
}

function getHpColor(percent) {
    if (percent > 0.5) return 0x00FF00;
    if (percent > 0.25) return 0xFFFF00;
    return 0xFF0000;
}

function updateBattleText(text, scene) {
    battleText.setText(text);
}

function disableMoveButtons() {
    moveButtons.forEach(button => {
        button.rect.removeInteractive();
        button.rect.setFillStyle(0x808080);
    });
}

function update() {
    // 게임 루프
}
