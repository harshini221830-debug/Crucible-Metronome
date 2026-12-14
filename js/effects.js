
const Effects = {
    particles: [],

    init() {
        this.particles = [];

        // Create glowing sparks
        for (let i = 0; i < 45; i++) {
            this.particles.push({
                x: Math.random() * 1000,
                y: Math.random() * 550,
                size: Math.random() * 4 + 1,
                speed: Math.random() * 35 + 15,
                alpha: Math.random() * 0.7 + 0.3
            });
        }
    },

    update(deltaTime) {
        this.particles.forEach(particle => {
            particle.y -= particle.speed * deltaTime;
            particle.x += Math.sin(particle.y * 0.03) * 0.5;

            if (particle.y < 0) {
                particle.y = 550;
                particle.x = Math.random() * 1000;
            }
        });
    },

    draw(ctx) {
        this.particles.forEach(particle => {
            ctx.save();

            ctx.globalAlpha = particle.alpha;
            ctx.fillStyle = "#ff8c32";
            ctx.shadowColor = "#ff4500";
            ctx.shadowBlur = 12;

            ctx.beginPath();
            ctx.arc(
                particle.x,
                particle.y,
                particle.size,
                0,
                Math.PI * 2
            );

            ctx.fill();
            ctx.restore();
        });
    }
};
