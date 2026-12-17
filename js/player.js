
class Player {
    constructor(x, y) {
        this.x = x;
        this.y = y;

        this.width = 36;
        this.height = 48;

        this.speed = 300;
        this.jumpPower = 650;
        this.gravity = 1600;

        this.velocityX = 0;
        this.velocityY = 0;

        this.grounded = false;
        this.color = "#ffad43";
    }

    update(deltaTime) {
        // Reset horizontal movement before checking controls
this.velocityX = 0;

        if (Input.left) {
            this.velocityX = -this.speed;
        }

        if (Input.right) {
            this.velocityX = this.speed;
        }

        this.x += this.velocityX * deltaTime;

        this.x = Math.max(
            0,
            Math.min(1000 - this.width, this.x)
        );

        if (Input.jump && this.grounded) {
            this.velocityY = -this.jumpPower;
            this.grounded = false;
        }

        Input.resetJump();

        this.velocityY += this.gravity * deltaTime;
        this.y += this.velocityY * deltaTime;
    }

    draw(ctx) {
        // Player shadow
        ctx.fillStyle = "rgba(0,0,0,0.35)";
        ctx.fillRect(
            this.x + 5,
            this.y + this.height - 4,
            this.width - 10,
            7
        );

        // Player body
        // Draw glowing player body
ctx.shadowColor = "#ff7a21";
ctx.shadowBlur = 12;
ctx.fillStyle = this.color;
        ctx.fillRect(
            this.x,
            this.y,
            this.width,
            this.height
        );
        // Reset shadow
ctx.shadowBlur = 0;

        // Player head
        ctx.fillStyle = "#ffd39a";
        ctx.fillRect(
            this.x + 5,
            this.y - 13,
            26,
            17
        );

        // Eyes
        ctx.fillStyle = "#24110a";
        ctx.fillRect(this.x + 10, this.y - 7, 4, 4);
        ctx.fillRect(this.x + 22, this.y - 7, 4, 4);

        // Glowing outline
        ctx.strokeStyle = "#ffd08a";
        ctx.lineWidth = 2;
        ctx.strokeRect(
            this.x,
            this.y,
            this.width,
            this.height
        );
    }

    reset(x, y) {
        this.x = x;
        this.y = y;

        this.velocityX = 0;
        this.velocityY = 0;

        this.grounded = false;
    }
}
