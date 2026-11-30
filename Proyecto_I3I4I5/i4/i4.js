// ===== BOTÓN DE SONIDO =====
const botonSonido = document.getElementById('sonido');
const imagenSonido = document.getElementById('imagen-sonido');
let silenciado = false;

botonSonido.addEventListener('click', () => {
    silenciado = !silenciado;
    imagenSonido.src = silenciado ? 'img/sound_off.svg' : 'img/sound_on.svg';
    if (silenciado && 'speechSynthesis' in window) window.speechSynthesis.cancel();
});

// Dice un texto en inglés con la voz del navegador (solo si el sonido está activado)
function decir(texto) {
    if (silenciado || !('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();
    const voz = new SpeechSynthesisUtterance(texto);
    voz.lang = 'en-GB';
    voz.rate = 0.85;
    window.speechSynthesis.speak(voz);
}

// ===== TUTORIAL =====
const tutorial = document.getElementById('tutorial');

document.getElementById('ayuda').addEventListener('click', () => tutorial.showModal());
document.getElementById('cerrar-tutorial').addEventListener('click', () => tutorial.close());

// ===== JUEGO =====
// Colores de las franjas, de la de fuera del arco a la de dentro
const ORDEN = ['RED', 'ORANGE', 'YELLOW', 'GREEN', 'BLUE', 'PURPLE'];

// Medidas del dibujo del arco (las mismas con las que están hechas las imágenes de img/rainbow)
const DIBUJO = { ancho: 800, alto: 420, centroX: 400, centroY: 400, bordeExterior: 377, anchoFranja: 34 };

const arco = document.getElementById('arco');
const franjasGrises = arco.querySelectorAll('.franja');
const filaColores = document.getElementById('colores');
const colores = Array.from(document.querySelectorAll('.color'));
const mensaje = document.getElementById('mensaje');

const pintadas = [];   // pintadas[i] es true cuando la franja i ya tiene su color
let temporizadorMensaje = null;

// Los colores salen en un orden distinto cada vez
for (let i = colores.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [colores[i], colores[j]] = [colores[j], colores[i]];
}
colores.forEach((boton) => filaColores.appendChild(boton));

// Devuelve la franja que hay bajo el puntero (0 = la de fuera ... 5 = la de dentro), o -1 si no hay ninguna
function franjaEn(evento) {
    const zona = arco.getBoundingClientRect();
    const x = (evento.clientX - zona.left) / zona.width * DIBUJO.ancho;
    const y = (evento.clientY - zona.top) / zona.height * DIBUJO.alto;
    if (y > DIBUJO.centroY + 12) return -1;

    const distancia = Math.hypot(x - DIBUJO.centroX, y - DIBUJO.centroY);
    const posicion = (DIBUJO.bordeExterior - distancia) / DIBUJO.anchoFranja;

    if (!Number.isFinite(posicion)) return -1;   // el arco aún no tiene tamaño en pantalla

    // Un pequeño margen por fuera y por dentro del arco también cuenta
    if (posicion > -0.4 && posicion < 0) return 0;
    if (posicion >= ORDEN.length && posicion < ORDEN.length + 0.4) return ORDEN.length - 1;
    if (posicion < 0 || posicion >= ORDEN.length) return -1;
    return Math.floor(posicion);
}

// Muestra un mensaje corto en el centro del arco
function mostrarMensaje(texto, esAcierto, seQueda) {
    clearTimeout(temporizadorMensaje);
    mensaje.textContent = texto;
    mensaje.classList.toggle('acierto', esAcierto);
    mensaje.hidden = false;
    if (!seQueda) temporizadorMensaje = setTimeout(() => { mensaje.hidden = true; }, 1200);
}

// Color correcto: la franja se rellena y el color desaparece de la fila
function pintar(franja, boton) {
    pintadas[franja] = true;
    arco.querySelector('.pintura[data-color="' + boton.dataset.color + '"]').classList.add('pintada');
    boton.classList.add('usado');

    if (pintadas.filter(Boolean).length === ORDEN.length) {
        mostrarMensaje('WELL DONE!', true, true);
        decir('Well done!');
    } else {
        mostrarMensaje('GREAT!', true);
        decir(boton.dataset.color);
    }
}

// Color equivocado: no se rellena nada y el arco tiembla
function fallar() {
    mostrarMensaje('TRY AGAIN', false);
    arco.classList.remove('temblar');
    void arco.offsetWidth;   // reinicia la animación
    arco.classList.add('temblar');
    decir('Try again');
}

// ===== ARRASTRAR Y SOLTAR =====
// Se usan eventos de puntero para que funcione con el ratón y con el dedo en la pizarra.
let arrastre = null; // { boton, copia } mientras se arrastra un color

// Marca la franja que está bajo el puntero
function resaltar(franja) {
    franjasGrises.forEach((gris, indice) => gris.classList.toggle('objetivo', indice === franja && !pintadas[indice]));
}

// Mueve la copia del color que sigue al puntero
function moverCopia(evento) {
    arrastre.copia.style.left = evento.clientX + 'px';
    arrastre.copia.style.top = evento.clientY + 'px';
    resaltar(franjaEn(evento));
}

function terminarArrastre() {
    arrastre.copia.remove();
    arrastre.boton.classList.remove('arrastrando');
    resaltar(-1);
    arrastre = null;
}

colores.forEach((boton) => {
    boton.addEventListener('pointerdown', (evento) => {
        evento.preventDefault();
        if (boton.classList.contains('usado')) return;
        if (arrastre) terminarArrastre();

        const imagen = boton.querySelector('img');
        const copia = imagen.cloneNode();
        copia.className = 'copia';
        copia.style.width = imagen.getBoundingClientRect().width + 'px';
        document.body.appendChild(copia);

        arrastre = { boton, copia };
        boton.classList.add('arrastrando');
        moverCopia(evento);

        // Para seguir recibiendo el puntero aunque salga del botón
        try { boton.setPointerCapture(evento.pointerId); } catch (error) { /* no hace falta */ }
    });

    boton.addEventListener('pointermove', (evento) => {
        if (arrastre && arrastre.boton === boton) moverCopia(evento);
    });

    boton.addEventListener('pointerup', (evento) => {
        if (!arrastre || arrastre.boton !== boton) return;
        const franja = franjaEn(evento);
        terminarArrastre();

        if (franja === -1 || pintadas[franja]) return;   // soltado fuera, o en una franja ya pintada
        if (ORDEN[franja] === boton.dataset.color) pintar(franja, boton);
        else fallar();
    });

    boton.addEventListener('pointercancel', () => {
        if (arrastre && arrastre.boton === boton) terminarArrastre();
    });
});
