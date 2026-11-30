import { createLookAtMat4, createPerspectiveMat4 } from '../lib/utils.js';

const PITCH_MIN = 0.05;
const PITCH_MAX = Math.PI / 2 - 0.05;
const ZOOM_SPEED = 0.001;
const ROTATE_SPEED = 0.005;

export class Camera {
    constructor(canvas, options = {}) {
        const {
            target = [0, 1.8, 0],
            distance = 7,
            minDistance = 3,
            maxDistance = 18,
            yaw = 0.6,
            pitch = 0.35,
            fovy = Math.PI / 4,
            near = 0.1,
            far = 100,
        } = options;

        this.canvas = canvas;
        this.target = target;
        this.distance = distance;
        this.minDistance = minDistance;
        this.maxDistance = maxDistance;
        this.yaw = yaw;
        this.pitch = pitch;
        this.fovy = fovy;
        this.near = near;
        this.far = far;

        canvas.addEventListener('wheel', (event) => {
            event.preventDefault(); //para nao rolar a pagina junto

            const delta = event.deltaMode === 1 ? event.deltaY * 33 : event.deltaY;

            this.distance = this.#clamp(
                this.distance * Math.exp(delta * ZOOM_SPEED),
                this.minDistance,
                this.maxDistance,
            );
        }, { passive: false });

        let dragging = false;

        canvas.style.touchAction = 'none';

        canvas.addEventListener('pointerdown', (event) => {
            dragging = true;
            canvas.setPointerCapture(event.pointerId);
        });
        canvas.addEventListener('pointerup', () => { dragging = false; });
        canvas.addEventListener('pointercancel', () => { dragging = false; });
        canvas.addEventListener('pointermove', (event) => {
            if (!dragging) {
                return;
            }
            this.yaw -= event.movementX * ROTATE_SPEED;
            this.pitch = this.#clamp(
                this.pitch + event.movementY * ROTATE_SPEED,
                PITCH_MIN,
                PITCH_MAX,
            );
        });
    }

    #clamp(value, min, max) {
        return Math.min(max, Math.max(min, value));
    }

    getViewMatrix() {
        const cosPitch = Math.cos(this.pitch);

        const eye = [
            this.target[0] + this.distance * cosPitch * Math.sin(this.yaw),
            this.target[1] + this.distance * Math.sin(this.pitch),
            this.target[2] + this.distance * cosPitch * Math.cos(this.yaw),
        ];

        return createLookAtMat4(eye, this.target, [0, 1, 0], true);
    }

    getProjectionMatrix(aspect) {
        return createPerspectiveMat4(this.fovy, aspect, this.near, this.far);
    }
}