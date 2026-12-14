
const Physics = {
    gravity: 1600,

    updatePlayer(player, platforms, deltaTime) {
        const previousY = player.y;

        // Apply gravity
        player.velocityY += this.gravity * deltaTime;

        // Move player vertically
        player.y += player.velocityY * deltaTime;

        player.grounded = false;

        // Check collision with platforms
        platforms.forEach(platform => {
            const horizontalOverlap =
                player.x + player.width > platform.x &&
                player.x < platform.x + platform.width;

            const crossedPlatform =
                previousY + player.height <= platform.y &&
                player.y + player.height >= platform.y;

            if (
                horizontalOverlap &&
                crossedPlatform &&
                player.velocityY >= 0
            ) {
                player.y = platform.y - player.height;
                player.velocityY = 0;
                player.grounded = true;
            }
        });

        // Prevent falling below the game screen
        if (player.y + player.height >= 550) {
            player.y = 550 - player.height;
            player.velocityY = 0;
            player.grounded = true;
        }
    }
};
