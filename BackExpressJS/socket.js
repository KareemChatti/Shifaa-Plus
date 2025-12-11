let io = null;

const initializeSocket = (server) => {
    const { Server } = require("socket.io");
    io = new Server(server, {
        cors: {
            origin: "http://localhost:4200",
            methods: ["GET", "POST"],
            credentials: true,
        },
    });

    io.on("connection", (socket) => {
        console.log(" doctor connected via Socket.IO");

        socket.on("registerDoctor", (doctorId) => {
            console.log(`doctor with id ${doctorId} registered.`);
            socket.join(doctorId.toString());
        });

        socket.on("disconnect", () => {
            console.log("doctor disconnected");
        });
    });
};

const emitNotificationToDoctor = (notification) => {
    if (!io) {
        console.warn("Socket.IO not initialized yet");
        return;
    }
    io.to(notification.doctorId.toString()).emit("newNotification", notification);
};

module.exports = {
    initializeSocket,
    emitNotificationToDoctor,
};
