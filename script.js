// Obtener el canvas y su contexto 2D para dibujar
var c = document.getElementById("myArkanoid");
var ctx = c.getContext("2d");

// Variables de la pelota
var radius = 10;           // Radio de la pelota
var puntoX = c.width / 2; // Posición X inicial (centro)
var puntoY = c.height - 10; // Posición Y inicial (cerca del fondo)

// Velocidad de la pelota
var dx = 2;  // Velocidad horizontal
var dy = -2; // Velocidad vertical (negativa para que suba)

// Variables de la paleta
var paddleX = c.width / 2; // Posición X inicial (centro)
var paddleY = c.height - 10; // Posición Y (fondo)
var paddleW = 60; // Ancho de la paleta
var paddleH = 12; // Alto de la paleta

// Variables de control de movimiento
var rightMove = false; // Bandera para mover a la derecha
var leftMove = false;  // Bandera para mover a la izquierda

// Configuración de los ladrillos
var brickRows = 3;    // Número de filas de ladrillos
var brickColumns = 5; // Número de columnas de ladrillos

// Dimensiones de los ladrillos
var brickWidth = 60;  // Ancho de cada ladrillo
var brickHeight = 20; // Alto de cada ladrillo

// Espaciado y posición de los ladrillos
var brickPadding = 12;      // Espacio entre ladrillos
var brickOfSetTop = 30;     // Distancia desde arriba
var brickOfSetLeft = 100;   // Distancia desde la izquierda

// Array bidimensional para almacenar los ladrillos
var bricks = [];

// Inicializar la matriz de ladrillos con diferentes tipos
for (let i = 0; i < brickColumns; i++) {
    bricks[i] = [];
    for (let j = 0; j < brickRows; j++) {
        // Determinar tipo de ladrillo aleatoriamente:
        // 20% fuerte (requiere 2 golpes), 20% bonus (más puntos), 60% normal
        const type = Math.random() < 0.2 ? 'strong' : (Math.random() < 0.4 ? 'bonus' : 'normal');
        const health = type === 'strong' ? 2 : 1; // Vida del ladrillo
        const points = type === 'bonus' ? 20 : (type === 'strong' ? 10 : 5); // Puntos por destruir
        bricks[i][j] = { 
            x: 0, 
            y: 0, 
            drawBrick: true,    // Si se debe dibujar el ladrillo
            type: type,         // Tipo de ladrillo
            health: health,     // Vida actual
            maxHealth: health,  // Vida máxima
            points: points      // Puntos que da
        };
    }
}

// Variables del estado del juego
var score = 0;              // Puntuación actual
var lives = 3;              // Vidas restantes
var isPaused = false;       // Estado de pausa
var powerUps = [];          // Power-ups activos en pantalla
var activePowerUps = [];    // Power-ups activos con duración
var multiBalls = [];        // Pelotas adicionales

// Valores originales para restaurar después de power-ups
var originalPaddleW = 60;    // Ancho original de la paleta
var originalDx = 2;          // Velocidad horizontal original
var originalDy = -2;         // Velocidad vertical original

// Puntuación más alta persistente
var highScore = localStorage.getItem('arkanoidHighScore') || 0;

// Contexto de audio para generar efectos de sonido
const audioContext = new (window.AudioContext || window.webkitAudioContext)();

// Función para generar sonidos programáticamente
function playSound(frequency, duration, type = 'sine') {
    const oscillator = audioContext.createOscillator(); // Generador de onda
    const gainNode = audioContext.createGain();         // Control de volumen
    
    // Conectar nodos: oscilador -> volumen -> salida
    oscillator.connect(gainNode);
    gainNode.connect(audioContext.destination);
    
    // Configurar frecuencia y tipo de onda
    oscillator.frequency.value = frequency;
    oscillator.type = type;
    
    // Configurar envelope del sonido (ataque y liberación)
    gainNode.gain.setValueAtTime(0.3, audioContext.currentTime);
    gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + duration);
    
    // Reproducir y detener después de la duración
    oscillator.start(audioContext.currentTime);
    oscillator.stop(audioContext.currentTime + duration);
}

// Funciones de sonido para diferentes eventos del juego
function playHitSound() {
    playSound(300, 0.1);  // Sonido de rebote (frecuencia baja, duración corta)
}

function playBrickBreakSound() {
    playSound(500, 0.15); // Sonido de ladrillo roto (frecuencia media)
}

function playPowerUpSound() {
    playSound(800, 0.2, 'square'); // Sonido de power-up (frecuencia alta, onda cuadrada)
}

function playGameOverSound() {
    playSound(200, 0.5); // Sonido de game over (frecuencia muy baja, duración larga)
}

// Configurar listeners para eventos de entrada
document.addEventListener("keydown", keyDownHandler, false);   // Tecla presionada
document.addEventListener("keyup", keyUpHandler, false);       // Tecla liberada
document.addEventListener("mousemove", mouseMoveHandler, false); // Movimiento del ratón

// Listener para pausar el juego con ESPACIO o ESC
document.addEventListener('keydown', function(e) {
    if (e.key === ' ' || e.key === 'Escape') {
        e.preventDefault(); // Prevenir comportamiento por defecto del navegador
        togglePause();
    }
});

// Manejador de teclas presionadas
function keyDownHandler(e) {
    if (e.keyCode == 37) {        // Flecha izquierda
        leftMove = true;
    } else {
        if (e.keyCode == 39) {   // Flecha derecha
            rightMove = true;
        }
    }
}

// Manejador de teclas liberadas
function keyUpHandler(e) {
    if (e.keyCode == 37) {        // Flecha izquierda
        leftMove = false;
    }
    else {
        if (e.keyCode == 39) {   // Flecha derecha
            rightMove = false;
        }
    }
}

// Manejador de movimiento del ratón
function mouseMoveHandler(e) {
    // Calcular posición X relativa del ratón respecto al canvas
    var mouseRelativeX = e.clientX - c.offsetLeft;
    if (mouseRelativeX > 0 && mouseRelativeX < c.width) {
        // Centrar la paleta en la posición del ratón
        paddleX = mouseRelativeX - paddleW / 2;
    }
}

// Debug: mostrar valores iniciales en consola
console.log("Mi variable en puntoX es: " + puntoX);
console.log("Mi variable en puntoY es: " + puntoY);
console.log("Mi variable de radius es : " + radius);

// Función para dibujar la pelota
function drawBall() {
    ctx.beginPath();                    // Iniciar nuevo camino
    ctx.arc(puntoX, puntoY, radius, 0, Math.PI * 2); // Dibujar círculo
    ctx.fillStyle = "#0066cc";         // Color azul
    ctx.fill();                        // Rellenar el círculo
    ctx.closePath();                  // Cerrar el camino
}

// Función para dibujar la paleta
function drawPaddle() {
    ctx.beginPath();                    // Iniciar nuevo camino
    ctx.rect(paddleX, paddleY, paddleW, paddleH); // Dibujar rectángulo
    ctx.fillStyle = "#ff3300";         // Color rojo
    ctx.fill();                        // Rellenar el rectángulo
    ctx.closePath();                  // Cerrar el camino
}

// Función para dibujar los ladrillos
function drawkBricks() {
    for (let i = 0; i < brickColumns; i++) {        // Recorrer columnas
        for (let j = 0; j < brickRows; j++) {     // Recorrer filas
            if (bricks[i][j].drawBrick) {          // Solo si el ladrillo está activo
                // Calcular posición del ladrillo
                var bx = (i * (brickWidth + brickPadding)) + brickOfSetLeft;
                var by = (j * (brickHeight + brickPadding)) + brickOfSetTop;
                bricks[i][j].x = bx;  // Guardar posición X
                bricks[i][j].y = by;  // Guardar posición Y
                
                ctx.rect(bx, by, brickWidth, brickHeight); // Dibujar rectángulo
                
                const brick = bricks[i][j];
                // Asignar color según tipo y estado
                if (brick.type === 'strong') {
                    // Ladrillos fuertes: rojo oscuro si tienen toda la vida, rojo claro si dañado
                    ctx.fillStyle = brick.health === 2 ? '#8B0000' : '#CD5C5C';
                } else if (brick.type === 'bonus') {
                    ctx.fillStyle = '#FFD700'; // Ladrillos bonus: dorado
                } else {
                    ctx.fillStyle = '#ff3300'; // Ladrillos normales: rojo
                }
                
                ctx.fill();                    // Rellenar el ladrillo
                ctx.closePath();              // Cerrar el camino
                
                // Dibujar borde blanco en ladrillos fuertes con vida completa
                if (brick.type === 'strong' && brick.health > 1) {
                    ctx.strokeStyle = '#fff';
                    ctx.lineWidth = 2;
                    ctx.strokeRect(bx, by, brickWidth, brickHeight);
                    ctx.lineWidth = 1; // Restaurar grosor de línea por defecto
                }
            }
        }
    }
}

// Función para detectar colisiones entre la pelota y los ladrillos
function detectHits() {
    for (let i = 0; i < brickColumns; i++) {        // Recorrer todas las columnas
        for (let j = 0; j < brickRows; j++) {     // Recorrer todas las filas
            var brick = bricks[i][j];
            if (bricks[i][j].drawBrick) {          // Solo verificar ladrillos activos
                // Verificar si la pelota está dentro del área del ladrillo
                if (puntoX > brick.x && puntoX < brick.x + brickWidth
                    && puntoY > brick.y && puntoY < brick.y + brickHeight) {
                    dy = -dy;                       // Invertir dirección vertical (rebote)
                    brick.health--;                 // Reducir vida del ladrillo
                    
                    if (brick.health <= 0) {       // Si el ladrillo se destruye
                        brick.drawBrick = false;    // Ocultar ladrillo
                        score += brick.points;      // Sumar puntos
                        playBrickBreakSound();      // Reproducir sonido de destrucción
                        
                        // 30% de probabilidad de generar un power-up
                        if (Math.random() < 0.3) {
                            const types = ['expand', 'slow', 'multi']; // Tipos disponibles
                            const randomType = types[Math.floor(Math.random() * types.length)];
                            createPowerUp(brick.x + brickWidth/2, brick.y + brickHeight/2, randomType);
                        }
                    } else {
                        playHitSound();              // Sonido de golpe si no se destruye
                    }
                    
                    // Verificar si se han destruido todos los ladrillos (victoria)
                    let totalBricks = 0;
                    for (let col = 0; col < brickColumns; col++) {
                        for (let row = 0; row < brickRows; row++) {
                            if (bricks[col][row].drawBrick) totalBricks++;
                        }
                    }
                    
                    if (totalBricks === 0) {       // Si no quedan ladrillos
                        if (score > highScore) {    // Verificar si es nuevo récord
                            highScore = score;
                            localStorage.setItem('arkanoidHighScore', highScore);
                            alert("¡Nuevo récord! Has ganado con " + score + " puntos");
                        } else {
                            alert("¡Eres el mejor! Has ganado con " + score + " puntos (Récord: " + highScore + ")");
                        }
                        resetGame();                // Reiniciar el juego
                    }
                }
            }
        }
    }
}

// Función para dibujar la puntuación en pantalla
function drawScore() {
    ctx.font = "18px Arial";              // Fuente para puntuación actual
    ctx.fillStyle = "#0033cc";            // Color azul
    ctx.fillText("Score: " + score, 10, 20); // Mostrar puntuación actual
    
    ctx.font = "16px Arial";              // Fuente más pequeña para récord
    ctx.fillStyle = "#ff6600";            // Color naranja
    ctx.fillText("High Score: " + highScore, 10, 40); // Mostrar récord
}

// Función para dibujar las vidas restantes
function drawLives() {
    ctx.font = "18px Arial";              // Fuente
    ctx.fillStyle = "#0033cc";            // Color azul
    ctx.fillText("Lives: " + lives, c.width - 100, 20); // Mostrar vidas en esquina superior derecha
}

// Función para alternar el estado de pausa
function togglePause() {
    isPaused = !isPaused;                 // Invertir estado de pausa
    if (!isPaused) {                      // Si se reanuda el juego
        draw();                          // Continuar el bucle de dibujado
    }
}

// Función para crear un nuevo power-up
function createPowerUp(x, y, type) {
    powerUps.push({
        x: x,                           // Posición X (centro del ladrillo destruido)
        y: y,                           // Posición Y (centro del ladrillo destruido)
        width: 30,                      // Ancho del power-up
        height: 15,                     // Alto del power-up
        type: type,                     // Tipo de power-up ('expand', 'slow', 'multi')
        dy: 2,                          // Velocidad de caída
        color: type === 'expand' ? '#00ff00' : type === 'slow' ? '#ffff00' : '#ff00ff' // Color según tipo
    });
}

// Función para dibujar y actualizar los power-ups en pantalla
function drawPowerUps() {
    for (let i = powerUps.length - 1; i >= 0; i--) { // Recorrer en orden inverso para eliminar fácilmente
        const powerUp = powerUps[i];
        ctx.fillStyle = powerUp.color;              // Color del power-up
        ctx.fillRect(powerUp.x, powerUp.y, powerUp.width, powerUp.height); // Dibujar rectángulo
        
        // Dibujar letra identificadora
        ctx.fillStyle = '#000';                     // Texto negro
        ctx.font = '10px Arial';                    // Fuente pequeña
        const text = powerUp.type === 'expand' ? 'W' : powerUp.type === 'slow' ? 'S' : 'M';
        ctx.fillText(text, powerUp.x + 10, powerUp.y + 11); // Centrar texto en el rectángulo
        
        powerUp.y += powerUp.dy;                    // Mover power-up hacia abajo
        
        // Eliminar power-up si sale de la pantalla por abajo
        if (powerUp.y > c.height) {
            powerUps.splice(i, 1);
        } 
        // Verificar colisión con la paleta
        else if (powerUp.x < paddleX + paddleW && 
                   powerUp.x + powerUp.width > paddleX && 
                   powerUp.y < paddleY + paddleH && 
                   powerUp.y + powerUp.height > paddleY) {
            activatePowerUp(powerUp.type);          // Activar efecto del power-up
            playPowerUpSound();                      // Reproducir sonido
            powerUps.splice(i, 1);                  // Eliminar power-up de la lista
        }
    }
}

// Función para activar los efectos de los power-ups
function activatePowerUp(type) {
    switch(type) {
        case 'expand':                    // Power-up de expansión de paleta
            paddleW = Math.min(paddleW + 20, 120); // Aumentar ancho, máximo 120px
            activePowerUps.push({type: 'expand', duration: 10000}); // Duración: 10 segundos
            break;
        case 'slow':                      // Power-up de ralentización
            dx = dx * 0.5;               // Reducir velocidad horizontal a la mitad
            dy = dy * 0.5;               // Reducir velocidad vertical a la mitad
            activePowerUps.push({type: 'slow', duration: 8000}); // Duración: 8 segundos
            break;
        case 'multi':                     // Power-up de múltiples pelotas
            for (let i = 0; i < 2; i++) { // Crear 2 pelotas adicionales
                multiBalls.push({
                    x: puntoX,                           // Posición X actual de la pelota principal
                    y: puntoY,                           // Posición Y actual de la pelota principal
                    dx: dx + (Math.random() - 0.5) * 2, // Velocidad X con variación aleatoria
                    dy: dy + (Math.random() - 0.5) * 2, // Velocidad Y con variación aleatoria
                    radius: radius                       // Radio igual a la pelota principal
                });
            }
            break;
    }
}

// Función para actualizar y expirar power-ups activos
function updatePowerUps() {
    for (let i = activePowerUps.length - 1; i >= 0; i--) { // Recorrer en orden inverso
        const powerUp = activePowerUps[i];
        powerUp.duration -= 16;              // Reducir duración (aproximadamente 60 FPS)
        
        if (powerUp.duration <= 0) {        // Si el power-up ha expirado
            switch(powerUp.type) {
                case 'expand':                // Restaurar ancho original de la paleta
                    paddleW = originalPaddleW;
                    break;
                case 'slow':                  // Restaurar velocidad original
                    const currentSpeed = Math.sqrt(dx * dx + dy * dy); // Velocidad actual
                    const targetSpeed = Math.sqrt(originalDx * originalDx + originalDy * originalDy); // Velocidad objetivo
                    const ratio = targetSpeed / currentSpeed; // Ratio de restauración
                    dx *= ratio;              // Ajustar velocidad X
                    dy *= ratio;              // Ajustar velocidad Y
                    break;
            }
            activePowerUps.splice(i, 1);     // Eliminar power-up expirado
        }
    }
}

// Función para dibujar y actualizar las pelotas adicionales (multi-ball)
function drawMultiBalls() {
    for (let i = multiBalls.length - 1; i >= 0; i--) { // Recorrer en orden inverso
        const ball = multiBalls[i];
        // Dibujar la pelota adicional
        ctx.beginPath();
        ctx.arc(ball.x, ball.y, ball.radius, 0, Math.PI * 2);
        ctx.fillStyle = "#ff6600";           // Color naranja para diferenciar
        ctx.fill();
        ctx.closePath();
        
        // Colisiones con paredes laterales
        if (ball.x + ball.dx > c.width - ball.radius || ball.x + ball.dx < ball.radius) {
            ball.dx = -ball.dx;              // Invertir dirección horizontal
            playHitSound();                   // Sonido de rebote
        }
        // Colisión con pared superior
        if (ball.y + ball.dy < ball.radius) {
            ball.dy = -ball.dy;              // Invertir dirección vertical
            playHitSound();                   // Sonido de rebote
        }
        // Colisión con fondo de la pantalla
        if (ball.y + ball.dy > c.height - ball.radius) {
            if (ball.x > paddleX && ball.x < paddleX + paddleW) {
                ball.dy = -ball.dy;          // Rebotar en la paleta
                playHitSound();               // Sonido de rebote
            } else {
                multiBalls.splice(i, 1);      // Eliminar pelota si no toca la paleta
            }
        }
        
        // Colisiones con ladrillos (misma lógica que la pelota principal)
        for (let col = 0; col < brickColumns; col++) {
            for (let row = 0; row < brickRows; row++) {
                const brick = bricks[col][row];
                if (brick.drawBrick) {
                    if (ball.x > brick.x && ball.x < brick.x + brickWidth &&
                        ball.y > brick.y && ball.y < brick.y + brickHeight) {
                        ball.dy = -ball.dy;      // Invertir dirección
                        brick.health--;           // Reducir vida del ladrillo
                        
                        if (brick.health <= 0) {   // Si se destruye el ladrillo
                            brick.drawBrick = false;
                            score += brick.points;
                            playBrickBreakSound();
                            
                            // 30% de probabilidad de generar power-up
                            if (Math.random() < 0.3) {
                                const types = ['expand', 'slow', 'multi'];
                                const randomType = types[Math.floor(Math.random() * types.length)];
                                createPowerUp(brick.x + brickWidth/2, brick.y + brickHeight/2, randomType);
                            }
                        } else {
                            playHitSound();           // Sonido de golpe
                        }
                    }
                }
            }
        }
        
        // Actualizar posición de la pelota
        ball.x += ball.dx;
        ball.y += ball.dy;
    }
}

// BUCLE PRINCIPAL DEL JUEGO - Función draw() que se ejecuta continuamente
function draw() {
    // Manejar estado de pausa
    if (isPaused) {
        ctx.fillStyle = 'rgba(0, 0, 0, 0.5)'; // Fondo semitransparente
        ctx.fillRect(0, 0, c.width, c.height);
        ctx.fillStyle = '#fff';                   // Texto blanco
        ctx.font = '30px Arial';                 // Título grande
        ctx.textAlign = 'center';                // Centrar texto
        ctx.fillText('PAUSA', c.width/2, c.height/2);
        ctx.font = '16px Arial';                 // Instrucciones más pequeñas
        ctx.fillText('Presiona ESPACIO o ESC para continuar', c.width/2, c.height/2 + 30);
        ctx.textAlign = 'left';                  // Restaurar alineación
        return;                                  // Salir de la función si está en pausa
    }
    
    // Limpiar el canvas completamente
    ctx.clearRect(0, 0, c.width, c.height);
    
    // Dibujar todos los elementos del juego en orden
    drawPaddle();                    // Dibujar paleta (debajo)
    drawBall();                      // Dibujar pelota principal
    drawkBricks();                   // Dibujar ladrillos
    detectHits();                    // Verificar colisiones con ladrillos
    drawScore();                     // Mostrar puntuación
    drawLives();                     // Mostrar vidas
    drawPowerUps();                  // Dibujar y actualizar power-ups
    drawMultiBalls();                // Dibujar pelotas adicionales
    updatePowerUps();                // Actualizar duración de power-ups activos

    // COLISIONES DE LA PELOTA PRINCIPAL CON PAREDES
    // Paredes laterales (izquierda y derecha)
    if (puntoX + dx > c.width - radius || puntoX + dx < radius) {
        dx = -dx;                       // Invertir dirección horizontal
        playHitSound();                  // Sonido de rebote
    }
    // Pared superior
    if (puntoY + dy < radius) {
        dy = -dy;                       // Invertir dirección vertical
        playHitSound();                  // Sonido de rebote
    }
    // Parte inferior (fondo de la pantalla)
    else {
        if (puntoY + dy > c.height - radius) {
            // Si la pelota toca la paleta
            if (puntoX > paddleX && puntoX < paddleX + paddleW) {
                dy = -dy;                   // Rebotar hacia arriba
                playHitSound();              // Sonido de rebote
            }
            // Si la pelota no toca la paleta (pierde una vida)
            else {
                lives--;                     // Reducir vidas
                if (lives < 1) {            // Si no quedan vidas
                    playGameOverSound();      // Sonido de game over
                    gameOver();              // Mostrar pantalla de game over
                    return;                  // Salir del bucle
                }
                // Si aún quedan vidas, reiniciar posición de la pelota
                else {
                    puntoX = c.width / 2;    // Centrar pelota
                    puntoY = c.height - 10;  // Posición cerca del fondo
                    dx = 2;                 // Velocidad horizontal original
                    dy = -2;                // Velocidad vertical original (hacia arriba)
                    paddleX = c.width / 2;   // Centrar paleta
                }
            }
        }
    }

    // MOVIMIENTO DE LA PALETA SEGÚN TECLAS PRESIONADAS
    if (leftMove && paddleX > 0) {                    // Mover izquierda si no llega al borde
        paddleX -= 8;                                   // Velocidad de movimiento
    }
    if (rightMove && paddleX < (c.width - paddleW)) { // Mover derecha si no llega al borde
        paddleX += 8;                                   // Velocidad de movimiento
    }
    
    // ACTUALIZAR POSICIÓN DE LA PELOTA PRINCIPAL
    puntoX += dx;                                      // Mover horizontalmente
    puntoY += dy;                                      // Mover verticalmente
    
    // Solicitar siguiente frame (crear bucle infinito del juego)
    requestAnimationFrame(draw);
}

// Función para manejar el fin del juego
function gameOver() {
    // Verificar si se estableció un nuevo récord
    if (score > highScore) {
        highScore = score;                                    // Actualizar récord
        localStorage.setItem('arkanoidHighScore', highScore);  // Guardar en almacenamiento local
        alert("¡Nuevo récord! Has conseguido " + score + " puntos");
    } else {
        alert("Game Over. Tu puntuación: " + score + " | Récord: " + highScore);
    }
    // Mostrar pantalla de game over (elemento HTML)
    document.getElementById("myArkanoidGameOver").style.display = "block";
}

// Función para reiniciar completamente el juego
function resetGame() {
    // Restablecer posición y velocidad de la pelota
    puntoX = c.width / 2;           // Centrar pelota
    puntoY = c.height - 10;         // Posición inicial cerca del fondo
    dx = originalDx;                // Velocidad horizontal original
    dy = originalDy;                // Velocidad vertical original
    
    // Restablecer posición y tamaño de la paleta
    paddleX = c.width / 2;          // Centrar paleta
    paddleW = originalPaddleW;      // Ancho original
    
    // Restablecer estado del juego
    score = 0;                      // Puntuación a cero
    lives = 3;                      // Vidas completas
    powerUps = [];                  // Limpiar power-ups en pantalla
    activePowerUps = [];            // Limpiar power-ups activos
    multiBalls = [];                // Limpiar pelotas adicionales
    
    // Regenerar la matriz de ladrillos con nueva configuración aleatoria
    for (let i = 0; i < brickColumns; i++) {
        for (let j = 0; j < brickRows; j++) {
            // Mismo sistema de generación aleatoria que al inicio
            const type = Math.random() < 0.2 ? 'strong' : (Math.random() < 0.4 ? 'bonus' : 'normal');
            const health = type === 'strong' ? 2 : 1;
            const points = type === 'bonus' ? 20 : (type === 'strong' ? 10 : 5);
            bricks[i][j] = {
                x: 0,
                y: 0,
                drawBrick: true,        // Reactivar todos los ladrillos
                type: type,
                health: health,
                maxHealth: health,
                points: points
            };
        }
    }
}

// INICIAR EL JUEGO - Llamada inicial a la función draw() para comenzar el bucle
draw();