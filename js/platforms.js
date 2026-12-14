
class Platform {
    constructor(x, y, width, height, type = "static") {
        this.x = x;
        this.y = y;
        this.width = width;
        this.height = height;
        this.type = type;
        this.startX = x;
        this.direction = 1;
        this.moveDistance = 100;
        this.moveSpeed = 80;
    }

    update(deltaTime) {
        if (this.type === "moving") {
            this.x += this.direction * this.moveSpeed * deltaTime;

            if (this.x > this.startX + this.moveDistance) {
                this.direction = -1;
            }

            if (this.x < this.startX - this.moveDistance) {
                this.direction = 1;
            }
        }
    }

    draw(ctx) {
        ctx.fillStyle = this.type === "moving" ? "#ffb347" : "#665044";
        ctx.fillRect(this.x, this.y, this.width, this.height);

        ctx.fillStyle = "#ff8c32";
        ctx.fillRect(this.x, this.y, this.width, 5);

        ctx.fillStyle = "rgba(0,0,0,0.25)";
        ctx.fillRect(this.x, this.y + this.height - 5, this.width, 5);
    }
}

class PlatformManager {
    constructor() {
        this.platforms = [];
    }

    createForLevel(level) {
        this.platforms = [];

        const layouts = {
            1: [[0, 500, 1000, 50]],
            2: [[0, 500, 260, 50], [350, 420, 180, 20, "moving"], [650, 350, 200, 20]],
            3: [[0, 500, 220, 50], [300, 430, 160, 20], [550, 360, 160, 20, "moving"], [800, 290, 200, 20]],
            4: [[0, 500, 180, 50], [260, 430, 150, 20], [490, 360, 150, 20], [720, 430, 280, 20]],
            5: [[0, 500, 200, 50], [280, 420, 150, 20], [510, 340, 150, 20, "moving"], [750, 260, 250, 20]],
            6: [[0, 500, 160, 50], [230, 430, 130, 20], [430, 350, 130, 20], [630, 430, 130, 20], [830, 350, 170, 20]],
            7: [[0, 500, 150, 50], [220, 420, 130, 20], [420, 340, 130, 20, "moving"], [620, 420, 130, 20], [820, 320, 180, 20]],
            8: [[0, 500, 140, 50], [200, 420, 120, 20], [380, 340, 120, 20, "moving"], [560, 420, 120, 20], [740, 320, 120, 20, "moving"], [900, 240, 100, 20]]
        };

        const layout = layouts[level.id] || layouts[1];

        layout.forEach(data => {
            this.platforms.push(
                new Platform(data[0], data[1], data[2], data[3], data[4] || "static")
            );
        });
    }

    update(deltaTime) {
        this.platforms.forEach(platform => platform.update(deltaTime));
    }

    draw(ctx) {
        this.platforms.forEach(platform => platform.draw(ctx));
    }
}
