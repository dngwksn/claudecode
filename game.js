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

// 게임 전역 상태
const gameState = {
    playerPokemon: null,
    defeatedTrainers: []
};

// 오버월드 Scene
class OverworldScene extends Phaser.Scene {
    constructor() {
        super({ key: 'OverworldScene' });
    }

    create() {
        // 플레이어 포켓몬 초기화 (첫 시작시에만)
        if (!gameState.playerPokemon) {
            const playerType = Phaser.Math.RND.pick(Object.keys(pokemonData));
            gameState.playerPokemon = JSON.parse(JSON.stringify(pokemonData[playerType]));
        }

        // 배경 (잔디밭)
        this.add.rectangle(400, 300, 800, 600, 0x6BA447);

        // 길 만들기
        this.add.rectangle(400, 300, 150, 600, 0xD4A574);
        this.add.rectangle(400, 300, 800, 150, 0xD4A574);

        // 나무들
        const treePositions = [
            [100, 100], [700, 100], [100, 500], [700, 500],
            [200, 150], [600, 150], [200, 450], [600, 450]
        ];
        treePositions.forEach(([x, y]) => {
            this.add.circle(x, y, 30, 0x228B22);
            this.add.rectangle(x, y + 20, 15, 30, 0x8B4513);
        });

        // 플레이어 캐릭터
        this.player = this.add.circle(400, 500, 20, 0xFF0000);
        this.playerNameText = this.add.text(400, 530, '플레이어', {
            fontSize: '14px',
            color: '#FFF',
            fontFamily: 'Arial',
            backgroundColor: '#000',
            padding: { x: 5, y: 2 }
        }).setOrigin(0.5);

        // 트레이너들 생성
        this.trainers = [];
        const trainerData = [
            { x: 300, y: 200, name: '트레이너 1', id: 'trainer1', color: 0x0000FF },
            { x: 500, y: 200, name: '트레이너 2', id: 'trainer2', color: 0xFF00FF },
            { x: 400, y: 100, name: '트레이너 3', id: 'trainer3', color: 0x00FFFF }
        ];

        trainerData.forEach(data => {
            if (!gameState.defeatedTrainers.includes(data.id)) {
                const trainer = this.add.circle(data.x, data.y, 20, data.color);
                const trainerText = this.add.text(data.x, data.y - 30, data.name, {
                    fontSize: '14px',
                    color: '#000',
                    fontFamily: 'Arial',
                    backgroundColor: '#FFF',
                    padding: { x: 5, y: 2 }
                }).setOrigin(0.5);

                trainer.setData('trainerId', data.id);
                trainer.setData('trainerName', data.name);
                trainer.setData('text', trainerText);
                this.trainers.push(trainer);
            }
        });

        // 키보드 입력
        this.cursors = this.input.keyboard.createCursorKeys();

        // 정보 텍스트
        this.infoText = this.add.text(10, 10,
            `포켓몬: ${gameState.playerPokemon.name} (HP: ${gameState.playerPokemon.hp}/${gameState.playerPokemon.maxHp})\n방향키로 이동하세요!`,
            {
                fontSize: '16px',
                color: '#FFF',
                fontFamily: 'Arial',
                backgroundColor: '#000',
                padding: { x: 10, y: 5 }
            }
        );

        // 배틀 결과 메시지 표시
        if (this.scene.settings.data && this.scene.settings.data.battleResult) {
            const result = this.scene.settings.data.battleResult;
            const message = result === 'win' ? '배틀 승리!' : '배틀 패배...';
            const messageText = this.add.text(400, 300, message, {
                fontSize: '32px',
                color: '#FFF',
                fontFamily: 'Arial',
                backgroundColor: result === 'win' ? '#00AA00' : '#AA0000',
                padding: { x: 20, y: 10 }
            }).setOrigin(0.5);

            this.time.delayedCall(2000, () => {
                messageText.destroy();
            });
        }
    }

    update() {
        const speed = 3;
        let moved = false;

        // 플레이어 이동
        if (this.cursors.left.isDown) {
            this.player.x -= speed;
            moved = true;
        } else if (this.cursors.right.isDown) {
            this.player.x += speed;
            moved = true;
        }

        if (this.cursors.up.isDown) {
            this.player.y -= speed;
            moved = true;
        } else if (this.cursors.down.isDown) {
            this.player.y += speed;
            moved = true;
        }

        // 플레이어 이름 텍스트 위치 업데이트
        if (moved) {
            this.playerNameText.setPosition(this.player.x, this.player.y + 30);
        }

        // 경계 체크
        this.player.x = Phaser.Math.Clamp(this.player.x, 20, 780);
        this.player.y = Phaser.Math.Clamp(this.player.y, 20, 580);

        // 트레이너와 충돌 체크
        this.trainers.forEach(trainer => {
            const distance = Phaser.Math.Distance.Between(
                this.player.x, this.player.y,
                trainer.x, trainer.y
            );

            if (distance < 40) {
                this.startBattle(trainer);
            }
        });
    }

    startBattle(trainer) {
        const trainerId = trainer.getData('trainerId');
        const trainerName = trainer.getData('trainerName');

        // 배틀 Scene으로 전환
        this.scene.start('BattleScene', {
            trainerId: trainerId,
            trainerName: trainerName,
            trainer: trainer
        });
    }
}

// 배틀 Scene
class BattleScene extends Phaser.Scene {
    constructor() {
        super({ key: 'BattleScene' });
    }

    init(data) {
        this.trainerId = data.trainerId;
        this.trainerName = data.trainerName;
        this.trainerObject = data.trainer;
    }

    create() {
        // 배경
        this.add.rectangle(400, 450, 800, 300, 0x90EE90);
        this.add.rectangle(400, 150, 800, 300, 0xFFFFFF).setAlpha(0.3);

        // 플레이어 포켓몬은 게임 상태에서 가져오기
        this.playerPokemon = gameState.playerPokemon;

        // 적 포켓몬 선택
        const pokemonTypes = Object.keys(pokemonData);
        let enemyType = Phaser.Math.RND.pick(pokemonTypes);
        this.enemyPokemon = JSON.parse(JSON.stringify(pokemonData[enemyType]));

        // 적 포켓몬 (위쪽)
        const enemySprite = this.add.circle(600, 200, 50, this.enemyPokemon.color);
        this.add.text(600, 280, this.enemyPokemon.name, {
            fontSize: '24px',
            color: '#000',
            fontFamily: 'Arial'
        }).setOrigin(0.5);

        // 적 HP 바
        this.add.rectangle(200, 120, 204, 24, 0x000000);
        this.enemyHpBar = this.add.rectangle(200, 120, 200, 20, 0x00FF00).setOrigin(0, 0.5);
        this.enemyHpText = this.add.text(200, 150, `HP: ${this.enemyPokemon.hp}/${this.enemyPokemon.maxHp}`, {
            fontSize: '18px',
            color: '#000',
            fontFamily: 'Arial'
        });

        // 플레이어 포켓몬 (아래쪽)
        const playerSprite = this.add.circle(200, 400, 50, this.playerPokemon.color);
        this.add.text(200, 480, this.playerPokemon.name, {
            fontSize: '24px',
            color: '#000',
            fontFamily: 'Arial'
        }).setOrigin(0.5);

        // 플레이어 HP 바
        this.add.rectangle(600, 480, 204, 24, 0x000000);
        this.playerHpBar = this.add.rectangle(600, 480, 200, 20, 0x00FF00).setOrigin(0, 0.5);
        this.playerHpText = this.add.text(600, 510, `HP: ${this.playerPokemon.hp}/${this.playerPokemon.maxHp}`, {
            fontSize: '18px',
            color: '#000',
            fontFamily: 'Arial'
        });

        // 배틀 텍스트 박스
        const textBox = this.add.rectangle(400, 550, 780, 80, 0xFFFFFF);
        textBox.setStrokeStyle(4, 0x000000);

        this.battleText = this.add.text(50, 520, '배틀 시작!', {
            fontSize: '20px',
            color: '#000',
            fontFamily: 'Arial',
            wordWrap: { width: 750 }
        });

        // 기술 버튼들
        this.moveButtons = [];
        const buttonY = 550;
        const buttonSpacing = 190;

        this.playerPokemon.moves.forEach((move, index) => {
            const x = 30 + (index % 2) * buttonSpacing;
            const y = buttonY - 120 + Math.floor(index / 2) * 50;

            const button = this.add.rectangle(x, y, 180, 40, 0x4169E1)
                .setOrigin(0, 0.5)
                .setInteractive({ useHandCursor: true })
                .on('pointerdown', () => {
                    if (this.isPlayerTurn && !this.battleInProgress) {
                        this.playerAttack(move);
                    }
                })
                .on('pointerover', function() {
                    this.setFillStyle(0x1E90FF);
                })
                .on('pointerout', function() {
                    this.setFillStyle(0x4169E1);
                });

            const buttonText = this.add.text(x + 90, y, move.name, {
                fontSize: '16px',
                color: '#FFF',
                fontFamily: 'Arial'
            }).setOrigin(0.5);

            this.moveButtons.push({ rect: button, text: buttonText });
        });

        this.isPlayerTurn = true;
        this.battleInProgress = false;

        this.updateBattleText(`${this.trainerName}와(과)의 배틀!\n${this.playerPokemon.name} VS ${this.enemyPokemon.name}!`);
    }

    playerAttack(move) {
        this.battleInProgress = true;

        const damage = this.calculateDamage(this.playerPokemon, this.enemyPokemon, move);
        this.enemyPokemon.hp = Math.max(0, this.enemyPokemon.hp - damage);

        this.updateBattleText(`${this.playerPokemon.name}의 ${move.name}! ${damage} 데미지!`);
        this.updateHpBars();

        this.time.delayedCall(1500, () => {
            if (this.enemyPokemon.hp <= 0) {
                this.updateBattleText(`${this.enemyPokemon.name}이(가) 쓰러졌다! 승리!`);
                this.battleInProgress = false;
                this.disableMoveButtons();

                // 트레이너 처치 기록
                gameState.defeatedTrainers.push(this.trainerId);

                // 오버월드로 복귀
                this.time.delayedCall(2000, () => {
                    this.scene.start('OverworldScene', { battleResult: 'win' });
                });
                return;
            }

            this.isPlayerTurn = false;
            this.enemyAttack();
        });
    }

    enemyAttack() {
        const move = Phaser.Math.RND.pick(this.enemyPokemon.moves);
        const damage = this.calculateDamage(this.enemyPokemon, this.playerPokemon, move);
        this.playerPokemon.hp = Math.max(0, this.playerPokemon.hp - damage);

        this.updateBattleText(`${this.enemyPokemon.name}의 ${move.name}! ${damage} 데미지!`);
        this.updateHpBars();

        this.time.delayedCall(1500, () => {
            if (this.playerPokemon.hp <= 0) {
                this.updateBattleText(`${this.playerPokemon.name}이(가) 쓰러졌다! 패배...`);
                this.battleInProgress = false;
                this.disableMoveButtons();

                // 포켓몬 HP 회복 후 오버월드로 복귀
                this.time.delayedCall(2000, () => {
                    this.playerPokemon.hp = this.playerPokemon.maxHp;
                    this.scene.start('OverworldScene', { battleResult: 'lose' });
                });
                return;
            }

            this.isPlayerTurn = true;
            this.battleInProgress = false;
            this.updateBattleText('기술을 선택하세요!');
        });
    }

    calculateDamage(attacker, defender, move) {
        const randomFactor = 0.85 + Math.random() * 0.15;
        const damage = Math.floor(
            ((attacker.attack * move.power) / defender.defense) * randomFactor
        );
        return Math.max(1, damage);
    }

    updateHpBars() {
        const playerHpPercent = this.playerPokemon.hp / this.playerPokemon.maxHp;
        const enemyHpPercent = this.enemyPokemon.hp / this.enemyPokemon.maxHp;

        this.playerHpBar.width = 200 * playerHpPercent;
        this.enemyHpBar.width = 200 * enemyHpPercent;

        this.playerHpBar.setFillStyle(this.getHpColor(playerHpPercent));
        this.enemyHpBar.setFillStyle(this.getHpColor(enemyHpPercent));

        this.playerHpText.setText(`HP: ${this.playerPokemon.hp}/${this.playerPokemon.maxHp}`);
        this.enemyHpText.setText(`HP: ${this.enemyPokemon.hp}/${this.enemyPokemon.maxHp}`);
    }

    getHpColor(percent) {
        if (percent > 0.5) return 0x00FF00;
        if (percent > 0.25) return 0xFFFF00;
        return 0xFF0000;
    }

    updateBattleText(text) {
        this.battleText.setText(text);
    }

    disableMoveButtons() {
        this.moveButtons.forEach(button => {
            button.rect.removeInteractive();
            button.rect.setFillStyle(0x808080);
        });
    }
}

// 게임 설정
const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    parent: 'game',
    backgroundColor: '#87CEEB',
    scene: [OverworldScene, BattleScene]
};

const game = new Phaser.Game(config);
