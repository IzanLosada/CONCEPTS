const botonSonido = document.getElementById('sonido');
const imagenSonido = document.getElementById('imagen-sonido');
let silenciado = false;

botonSonido.addEventListener('click', () => {
    silenciado = !silenciado;
    imagenSonido.src = silenciado ? 'img/sound_off.svg' : 'img/sound_on.svg';
    if (silenciado && 'speechSynthesis' in window) window.speechSynthesis.cancel();
});

function decir(texto) {
    if (silenciado || !('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();
    const voz = new SpeechSynthesisUtterance(texto);
    voz.lang = 'en-GB';
    voz.rate = 0.85;
    window.speechSynthesis.speak(voz);
}

const tutorial = document.getElementById('tutorial');

document.getElementById('ayuda').addEventListener('click', () => tutorial.showModal());
document.getElementById('cerrar-tutorial').addEventListener('click', () => tutorial.close());

const ORDEN = ['RED', 'ORANGE', 'YELLOW', 'GREEN', 'BLUE', 'PURPLE'];

const DIBUJO = { ancho: 800, alto: 420, centroX: 400, centroY: 400, bordeExterior: 377, anchoFranja: 34 };

const arco = document.getElementById('arco');
const franjasGrises = arco.querySelectorAll('.franja');
const filaColores = document.getElementById('colores');
const colores = Array.from(document.querySelectorAll('.color'));
const mensaje = document.getElementById('mensaje');

const pintadas = [];
let temporizadorMensaje = null;

for (let i = colores.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [colores[i], colores[j]] = [colores[j], colores[i]];
}
colores.forEach((boton) => filaColores.appendChild(boton));

function franjaEn(evento) {
    const zona = arco.getBoundingClientRect();
    const x = (evento.clientX - zona.left) / zona.width * DIBUJO.ancho;
    const y = (evento.clientY - zona.top) / zona.height * DIBUJO.alto;
    if (y > DIBUJO.centroY + 12) return -1;

    const distancia = Math.hypot(x - DIBUJO.centroX, y - DIBUJO.centroY);
    const posicion = (DIBUJO.bordeExterior - distancia) / DIBUJO.anchoFranja;

    if (!Number.isFinite(posicion)) return -1;

    if (posicion > -0.4 && posicion < 0) return 0;
    if (posicion >= ORDEN.length && posicion < ORDEN.length + 0.4) return ORDEN.length - 1;
    if (posicion < 0 || posicion >= ORDEN.length) return -1;
    return Math.floor(posicion);
}

function mostrarMensaje(texto, esAcierto, seQueda) {
    clearTimeout(temporizadorMensaje);
    mensaje.textContent = texto;
    mensaje.classList.toggle('acierto', esAcierto);
    mensaje.hidden = false;
    if (!seQueda) temporizadorMensaje = setTimeout(() => { mensaje.hidden = true; }, 1200);
}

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

function fallar() {
    mostrarMensaje('TRY AGAIN', false);
    arco.classList.remove('temblar');
    void arco.offsetWidth;
    arco.classList.add('temblar');
    decir('Try again');
}

let arrastre = null;

function resaltar(franja) {
    franjasGrises.forEach((gris, indice) => gris.classList.toggle('objetivo', indice === franja && !pintadas[indice]));
}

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

        try { boton.setPointerCapture(evento.pointerId); } catch (error) { }
    });

    boton.addEventListener('pointermove', (evento) => {
        if (arrastre && arrastre.boton === boton) moverCopia(evento);
    });

    boton.addEventListener('pointerup', (evento) => {
        if (!arrastre || arrastre.boton !== boton) return;
        const franja = franjaEn(evento);
        terminarArrastre();

        if (franja === -1 || pintadas[franja]) return;
        if (ORDEN[franja] === boton.dataset.color) pintar(franja, boton);
        else fallar();
    });

    boton.addEventListener('pointercancel', () => {
        if (arrastre && arrastre.boton === boton) terminarArrastre();
    });
});
