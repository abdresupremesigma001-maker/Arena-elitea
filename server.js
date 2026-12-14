
const express = require("express");
const http = require("http");
const { Server } = require("socket.io");

const app = express();
const server = http.createServer(app);

const io = new Server(server, {
  cors: { origin: "*" }
});

app.get("/", (req, res) => {
  res.send("Arena Elite Server Online!");
});

const rooms = new Map();

io.on("connection", socket => {
  socket.on("entrar-sala", ({ roomId, playerName }) => {
    if (!roomId) return;

    let room = rooms.get(roomId);

    if (!room) {
      room = { players: new Map() };
      rooms.set(roomId, room);
    }

    if (room.players.size >= 20) {
      socket.emit("sala-cheia");
      return;
    }

    room.players.set(socket.id, {
      id: socket.id,
      name: playerName || "Jogador",
      x: 0,
      y: 0
    });

    socket.join(roomId);
    socket.data.roomId = roomId;

    io.to(roomId).emit("jogadores", [
      ...room.players.values()
    ]);
  });

  socket.on("movimento", data => {
    const roomId = socket.data.roomId;
    const room = rooms.get(roomId);
    if (!room || !room.players.has(socket.id)) return;

    room.players.set(socket.id, {
      ...room.players.get(socket.id),
      x: Number(data.x) || 0,
      y: Number(data.y) || 0
    });

    socket.to(roomId).emit("movimento-jogador", {
      id: socket.id,
      x: Number(data.x) || 0,
      y: Number(data.y) || 0
    });
  });

  socket.on("disconnect", () => {
    const roomId = socket.data.roomId;
    const room = rooms.get(roomId);
    if (!room) return;

    room.players.delete(socket.id);
    io.to(roomId).emit("jogadores", [
      ...room.players.values()
    ]);

    if (room.players.size === 0) rooms.delete(roomId);
  });
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, "0.0.0.0", () => {
  console.log("Arena Elite online na porta " + PORT);
});
