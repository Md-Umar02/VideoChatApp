const express = require('express');
const app = express();
const http = require('http').createServer(app);
const io = require('socket.io')(http);
const port = 3000;

app.use(express.static('public'));

let waitingUser = null;

io.on('connection', (socket) => {
    console.log('User connected:', socket.id);

    if (waitingUser) {
        socket.partner = waitingUser;
        waitingUser.partner = socket;

        waitingUser.emit('matched', socket.id);
        socket.emit('matched', waitingUser.id);

        waitingUser = null;
    } else {
        waitingUser = socket;
    }

    socket.on('signal', (data) => {
        const partner = socket.partner;
        if (partner) {
            partner.emit('signal', { from: socket.id, data: data });
        }
    });

    socket.on('disconnect', () => {
        const partner = socket.partner;
        if (partner) {
            partner.emit('disconnect');
            partner.partner = null;
        }
        if (waitingUser === socket) {
            waitingUser = null;
        }
    });
});

http.listen(port, () => {
    console.log(`Server running at http://localhost:${port}`);
});
