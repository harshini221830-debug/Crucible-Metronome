
const Input = {

    left: false,
    right: false,
    jump: false,

    init() {

        // LAPTOP KEYBOARD
        document.addEventListener("keydown", (event) => {

            if (event.code === "ArrowLeft" ||
                event.code === "KeyA") {
                event.preventDefault();
                this.left = true;
            }

            if (event.code === "ArrowRight" ||
                event.code === "KeyD") {
                event.preventDefault();
                this.right = true;
            }

            if (
                (event.code === "Space" ||
                 event.code === "ArrowUp" ||
                 event.code === "KeyW") &&
                !event.repeat
            ) {
                event.preventDefault();
                this.jump = true;
            }
        });

        document.addEventListener("keyup", (event) => {

            if (event.code === "ArrowLeft" ||
                event.code === "KeyA") {
                this.left = false;
            }

            if (event.code === "ArrowRight" ||
                event.code === "KeyD") {
                this.right = false;
            }

        });

        // MOBILE TOUCH CONTROLS
        this.setupButton("leftBtn", "left");
        this.setupButton("rightBtn", "right");
        this.setupButton("jumpBtn", "jump");

        // Stop stuck movement if the browser loses focus
        window.addEventListener("blur", () => {
            this.left = false;
            this.right = false;
            this.jump = false;
        });
    },

    setupButton(id, control) {

        const button = document.getElementById(id);

        if (!button) return;

        button.addEventListener("pointerdown", (event) => {

            event.preventDefault();

            this[control] = true;

            if (button.setPointerCapture) {
                button.setPointerCapture(event.pointerId);
            }
        });

        const release = () => {
            this[control] = false;
        };

        button.addEventListener("pointerup", release);
        button.addEventListener("pointercancel", release);
        button.addEventListener("lostpointercapture", release);
    },

    resetJump() {
        this.jump = false;
    }

};
