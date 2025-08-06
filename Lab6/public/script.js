//Cliente JavaScript para reserva de tickets con websocket
const socket = io();
const usernameInput = document.getElementById('usernameInput');
const seating = document.getElementById('seating');
const buyBtn = document.getElementById('buyBtn');
const timerDisplay = document.getElementById('timerDisplay');

const selectSeat = new Set();
let timerInterval = null;
let resevationEndTime = 0;

// Precios por fila
const seatPrices = { A: 6, B: 5, C: 4 }; 
const totalDisplay = document.createElement('div');
totalDisplay.id = 'totalDisplay';
document.body.appendChild(totalDisplay);

//Crear los asientos dinamicamente en la pagina
function createSeats(){
    ['A', 'B', 'C'].forEach(row => {
        for(let i=1; i<=10; i++){
            const seatId = row + i;
            const div = document.createElement('div');
            div.className = 'seat';
            div.id = seatId;
            div.innerText = seatId;

            div.addEventListener('click', () => {
                const username = usernameInput.value.trim();
                if(!username){
                    alert("Por favor ingresa tu nombre.")
                    return;
                }

                socket.emit('setUsername', username);

                if(div.classList.contains('sold')) return;

                //Deseleccionar si ya esta seleccionado
                if(selectSeat.has(seatId)){
                    selectSeat.delete(seatId);
                    div.classList.remove('reserved');
                    socket.emit('release', seatId);
                } else {
                    //seleccionar el asiento y reservar
                    selectSeat.add(seatId);
                    div.classList.add('reserved');
                    socket.emit('reserve', seatId);
                }
                updateTotal(); // Actualizar el total después de seleccionar/deseleccionar
            });

            

            seating.appendChild(div); //agregar cada asiento al contenedor seating
        }
    });
}

createSeats();

//Enviar la confirmacion de compra al servidor
buyBtn.addEventListener('click', () => {
    if (selectSeat.size > 0) {
        let factura = 'Factura:\n';
        let total = 0;
        selectSeat.forEach(seatId => {
            const row = seatId[0];
            const price = seatPrices[row];
            factura += `Asiento ${seatId}: $${price}\n`;
            total += price;
        });
        factura += `Total: $${total}`;
        if (confirm(factura + '\n¿Confirmar compra?')) {
            socket.emit('buy', Array.from(selectSeat));
            selectSeat.clear();
            updateTotal(); // Reiniciar el total
            stopTimer();
        }
    }
});

//Recibir el estado inicial de los asientos desde el servidor
socket.on('init', (serverSeat) => {
    Object.entries(serverSeat).forEach(([id, info]) => {
        const seat = document.getElementById(id);
        if(info.status === 'reserved') seat.classList.add('reserved');
        if(info.status === 'sold') seat.classList.add('sold');
    });
});

// Cuando un asiento es reservado
socket.on('reserve', ({ seatId, user, expiresAt }) => {
    const seat = document.getElementById(seatId);
    seat.classList.add('reserved');
    seat.title = `Reservado por: ${user}`; // Mostrar el nombre del usuario
    if (user === usernameInput.value.trim()) {
        resevationEndTime = expiresAt;
        startTimer();
    }
});

// Cuando un asiento es liberado
socket.on('release', (seatId) => {
    const seat = document.getElementById(seatId);
    seat.classList.remove('reserved');
    seat.title = ''; // Limpiar el tooltip
    stopTimer();
});

// Cuando el asiento ha sido comprado
socket.on('buy', ({ seatId, user }) => {
    const seat = document.getElementById(seatId);
    seat.classList.remove('reserved');
    seat.classList.add('sold');
    seat.title = `Vendido a: ${user}`; // Mostrar el nombre del comprador
    stopTimer();
});

//Mostrar temporizador regresivo para la reserva
function startTimer() {
    stopTimer();
    timerInterval = setInterval(() => {
        const diff = Math.max(0, Math.floor((resevationEndTime - Date.now())/1000));
        timerDisplay.innerText = "Tiempo restante: "+ diff + "s";
        if(diff <= 0) stopTimer();
    }, 1000);
}

function stopTimer(){
    if(timerInterval) {
        clearInterval(timerInterval);
        timerInterval = null;
        timerDisplay.innerText = "";
    }
}

// Actualizar el total
function updateTotal() {
    let total = 0;
    selectSeat.forEach(seatId => {
        const row = seatId[0]; // Primera letra indica la fila
        total += seatPrices[row];
    });
    totalDisplay.innerText = `Total: $${total}`;
}


