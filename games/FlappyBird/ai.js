
function aiDecision() {

    if (!started || gameOver) return;

    // Find next pipe
    let nextPipe = null;

    for (let pipe of pipes) {

        if (pipe.x + 60 > bird.x) {
            nextPipe = pipe;
            break;
        }
    }

    if (!nextPipe) return;

    // Target position
    const targetY = nextPipe.gapY;

    // Decide whether to flap
    if (bird.y > targetY + 10 &&
        bird.velocity > -1) {

        flap();
    }
}
