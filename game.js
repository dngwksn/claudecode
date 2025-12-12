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
let battleText;
let battleLog = [];
let playerHpText;
let enemyHpText;
let playerHpBar;
let enemyHpBar;
let moveButtons = [];
let isPlayerTurn = true;
let battleInProgress = false;
let playerSprite;
let enemySprite;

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
    this.add.rectangle(200, 120, 204, 24, 0x000000).setOrigin(0, 0.5);
    enemyHpBar = this.add.rectangle(202, 120, 200, 20, 0x00FF00).setOrigin(0, 0.5);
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
    this.add.rectangle(500, 380, 204, 24, 0x000000).setOrigin(0, 0.5);
    playerHpBar = this.add.rectangle(502, 380, 200, 20, 0x00FF00).setOrigin(0, 0.5);
    playerHpText = this.add.text(500, 410, `HP: ${playerPokemon.hp}/${playerPokemon.maxHp}`, {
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

function createAttackEffect(scene, fromX, fromY, toX, toY, moveType) {
    let effectColor;
    let effectShape;

    // 기술 타입에 따른 색상과 모양 설정
    switch(moveType) {
        case 'electric':
            effectColor = 0xFFFF00; // 노란색 (전기)
            effectShape = 'lightning';
            break;
        case 'fire':
            effectColor = 0xFF4500; // 주황색 (불)
            effectShape = 'fireball';
            break;
        case 'water':
            effectColor = 0x1E90FF; // 파란색 (물)
            effectShape = 'water';
            break;
        case 'normal':
            effectColor = 0xFFFFFF; // 흰색 (일반)
            effectShape = 'normal';
            break;
        default:
            effectColor = 0xFFFFFF;
            effectShape = 'normal';
    }

    if (effectShape === 'lightning') {
        // 전기 이펙트: 지그재그 번개
        const lightning = scene.add.graphics();
        lightning.lineStyle(4, effectColor, 1);

        const startX = fromX;
        const startY = fromY;

        lightning.beginPath();
        lightning.moveTo(startX, startY);

        scene.tweens.add({
            targets: lightning,
            alpha: { from: 1, to: 0 },
            duration: 500,
            onUpdate: function(tween) {
                lightning.clear();
                lightning.lineStyle(4, effectColor, 1 - tween.progress);
                lightning.beginPath();
                lightning.moveTo(startX, startY);

                const progress = tween.progress;
                const currentX = startX + (toX - startX) * progress;
                const currentY = startY + (toY - startY) * progress;

                // 지그재그 효과
                const segments = 5;
                for (let i = 1; i <= segments; i++) {
                    const segmentProgress = i / segments;
                    if (segmentProgress <= progress) {
                        const x = startX + (toX - startX) * segmentProgress;
                        const y = startY + (toY - startY) * segmentProgress;
                        const offsetX = (Math.random() - 0.5) * 30;
                        lightning.lineTo(x + offsetX, y);
                    }
                }
                lightning.lineTo(currentX, currentY);
                lightning.strokePath();
            },
            onComplete: function() {
                lightning.destroy();
            }
        });
    } else if (effectShape === 'fireball') {
        // 불 이펙트: 날아가는 불덩이
        const fireball = scene.add.circle(fromX, fromY, 15, effectColor);
        const trail = scene.add.particles(fromX, fromY, {
            speed: { min: -50, max: 50 },
            scale: { start: 0.5, end: 0 },
            blendMode: 'ADD',
            lifespan: 300,
            tint: [0xFF4500, 0xFF6347, 0xFF0000]
        });

        scene.tweens.add({
            targets: fireball,
            x: toX,
            y: toY,
            duration: 400,
            onUpdate: function() {
                trail.emitters.list[0].setPosition(fireball.x, fireball.y);
            },
            onComplete: function() {
                // 폭발 효과
                const explosion = scene.add.circle(toX, toY, 5, 0xFF0000);
                scene.tweens.add({
                    targets: explosion,
                    scale: 3,
                    alpha: 0,
                    duration: 300,
                    onComplete: function() {
                        explosion.destroy();
                    }
                });
                fireball.destroy();
                trail.destroy();
            }
        });
    } else if (effectShape === 'water') {
        // 물 이펙트: 물방울들
        for (let i = 0; i < 5; i++) {
            scene.time.delayedCall(i * 50, () => {
                const droplet = scene.add.circle(fromX, fromY, 8, effectColor);
                scene.tweens.add({
                    targets: droplet,
                    x: toX + (Math.random() - 0.5) * 40,
                    y: toY + (Math.random() - 0.5) * 40,
                    alpha: 0,
                    duration: 400,
                    ease: 'Cubic.out',
                    onComplete: function() {
                        droplet.destroy();
                    }
                });
            });
        }
    } else {
        // 일반 이펙트: 충격파
        const shockwave = scene.add.circle(fromX, fromY, 20, effectColor, 0.8);
        scene.tweens.add({
            targets: shockwave,
            x: toX,
            y: toY,
            scale: 1.5,
            alpha: 0,
            duration: 400,
            onComplete: function() {
                // 충돌 효과
                const impact = scene.add.circle(toX, toY, 10, 0xFFFFFF);
                scene.tweens.add({
                    targets: impact,
                    scale: 2,
                    alpha: 0,
                    duration: 200,
                    onComplete: function() {
                        impact.destroy();
                    }
                });
                shockwave.destroy();
            }
        });
    }
}

function playerAttack(move, scene) {
    battleInProgress = true;

    // 공격 이펙트 표시
    createAttackEffect(scene, playerSprite.x, playerSprite.y, enemySprite.x, enemySprite.y, move.type);

    scene.time.delayedCall(500, () => {
        const damage = calculateDamage(playerPokemon, enemyPokemon, move);
        enemyPokemon.hp = Math.max(0, enemyPokemon.hp - damage);

        updateBattleText(`${playerPokemon.name}의 ${move.name}! ${damage} 데미지!`, scene);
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
    });
}

function enemyAttack(scene) {
    const move = Phaser.Math.RND.pick(enemyPokemon.moves);

    // 공격 이펙트 표시
    createAttackEffect(scene, enemySprite.x, enemySprite.y, playerSprite.x, playerSprite.y, move.type);

    scene.time.delayedCall(500, () => {
        const damage = calculateDamage(enemyPokemon, playerPokemon, move);
        playerPokemon.hp = Math.max(0, playerPokemon.hp - damage);

        updateBattleText(`${enemyPokemon.name}의 ${move.name}! ${damage} 데미지!`, scene);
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
    });
}

function calculateDamage(attacker, defender, move) {
    const randomFactor = 0.85 + Math.random() * 0.15;
    const damage = Math.floor(
        ((attacker.attack * move.power) / defender.defense) * randomFactor
    );
    return Math.max(1, damage);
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
