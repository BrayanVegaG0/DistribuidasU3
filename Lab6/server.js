const express = require('express');
const http = require('http');
const path = require('path');
const socketIo = require('socket.io');

const app = express();
const server = http.createServer(app);
const io = socketIo(server);

//Servir archivos estaticos desde la carpeta 'public'
app.use(express.static(path.join(__dirname, 'public')));

//Estado global de los asientos
let seats = {};

//Crear asientos: A1-A10, B1-B10, C1-C10
['A', 'B', 'C'].forEach(row => {
    for(let i=1; i<=10; i++){
        seats[`${row}${i}`] = { status: 'available', user: '', expiresAt: 0 };
    }
});

//Manejo de la conexion de los clientes
io.on('connection', (socket) => {
    //Enviar estado actual al nuevo cliente
    socket.emit('init', seats);

    //Registrar el nombre de usuario
    socket.on('setUsername', (username) => {
        socket.username = username;
    });

    //Manejar reserva del asiento
    socket.on('reserve', (seatId) => {
        const seat = seats[seatId];
        if(seat.status === 'available'){
            seat.status = 'reserved';
            seat.user = socket.username;
            seat.expiresAt = Date.now() + 60000;
        }

        //Enviar evento de reserva a todos los clientes
        io.emit('reserve', { seatId, user: seat.user, expiresAt: seat.expiresAt });

        //Liberar el asiento automaticamente luego de 60s si no se realiza la compra
        setTimeout(() => {
            if(seats[seatId].status === 'reserved' && Date.now() >= seats[seatId].expiresAt){
                seats[seatId] = { status: 'available', user: '', expiresAt: 0 };
                io.emit('release', seatId);
            }
        }, 60000);
    });

    //Manejar la liberacion del asiento de forma manual
    socket.on('release', (seatId) => {
        const seat = seats[seatId];
        if(seat.status === 'reserved' && seat.user === socket.username){
            seats[seatId] = { status: 'available', user: '', expiresAt: 0 };
            io.emit('release', seatId);
        }
    });

    //Confirmar la compra de uno o mas asientos
    socket.on('buy', (seatIds) => {
        seatIds.forEach(seatId => {
            seats[seatId] = { status: 'sold', user: socket.username, expiresAt: 0 };
            io.emit('buy', { seatId, user: socket.username });
        });
    });
});

// Ruta para liberar todos los asientos reservados
app.get('/admin/release-all', (req, res) => {
    Object.keys(seats).forEach(seatId => {
        if (seats[seatId].status === 'reserved') {
            seats[seatId] = { status: 'available', user: '', expiresAt: 0 };
        }
    });
    io.emit('init', seats); // Actualizar a todos los clientes
    res.send('Todos los asientos reservados han sido liberados.');
});

// Ruta para resetear todos los asientos
app.get('/admin/reset', (req, res) => {
    Object.keys(seats).forEach(seatId => {
        seats[seatId] = { status: 'available', user: '', expiresAt: 0 };
    });
    io.emit('init', seats); // Actualizar a todos los clientes
    res.send('Todos los asientos han sido reseteados.');
});

//Inicar el servidor
const PORT = 3000;
server.listen(PORT, () => {
    console.log(`Servidor activo en http://localhost:${PORT}`);
});