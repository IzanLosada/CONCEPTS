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

const colores = document.querySelectorAll('.color');
const caja = document.getElementById('caja');
const colorElegido = document.getElementById('elegido');
const respuesta = document.getElementById('respuesta');
const palabraRespuesta = document.getElementById('palabra-respuesta');

function elegir(boton) {
    colores.forEach((color) => color.classList.toggle('seleccionado', color === boton));

    colorElegido.src = boton.querySelector('img').src;
    colorElegido.hidden = false;

    palabraRespuesta.textContent = boton.dataset.color;
    palabraRespuesta.style.color = boton.dataset.hex;
    respuesta.hidden = false;

    decir(boton.dataset.color);
}

let arrastre = null;

function estaSobreLaCaja(evento) {
    const zona = caja.getBoundingClientRect();
    return evento.clientX >= zona.left && evento.clientX <= zona.right &&
           evento.clientY >= zona.top && evento.clientY <= zona.bottom;
}

function moverCopia(evento) {
    arrastre.copia.style.left = evento.clientX + 'px';
    arrastre.copia.style.top = evento.clientY + 'px';
    caja.classList.toggle('encima', estaSobreLaCaja(evento));
}

function terminarArrastre() {
    arrastre.copia.remove();
    arrastre.boton.classList.remove('arrastrando');
    caja.classList.remove('encima');
    arrastre = null;
}

colores.forEach((boton) => {
    boton.addEventListener('pointerdown', (evento) => {
        evento.preventDefault();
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
        const soltadoEnLaCaja = estaSobreLaCaja(evento);
        terminarArrastre();
        if (soltadoEnLaCaja) elegir(boton);
    });

    boton.addEventListener('pointercancel', () => {
        if (arrastre && arrastre.boton === boton) terminarArrastre();
    });
});
