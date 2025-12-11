require("dotenv").config();  // Load .env first
require("dotenv").config({ path: '.env.local', override: true }); 
const express = require("express");
const http = require("http");  // Import http module
const socketIo = require("socket.io");  // Import socket.io
const connectDB = require("./config/db");
const cors = require("cors")
const scheduleRoutes = require("./routes/scheduleRoutes");
const appointmentRoute = require("./routes/appointmentRoutes");
const medicalHistoryRoutes = require("./routes/medicalHistoryRoutes");
const notificationRoutes = require("./routes/notificationRoute");
const client = require('prom-client');
const app = express();
const server = http.createServer(app);  
const { initializeSocket } = require("./socket");
initializeSocket(server);


const collectDefaultMetrics = client.collectDefaultMetrics;
collectDefaultMetrics();

app.get('/metrics', async (req, res) => {
  res.set('Content-Type', client.register.contentType);
  res.end(await client.register.metrics());
});
const PORT = process.env.PORT || 5000;
const MONGO_URI = process.env.MONGO_URI || "mongodb://localhost:27017/shifa";

app.use(express.json());


connectDB(MONGO_URI);

app.use("/api", scheduleRoutes);
app.use("/api", appointmentRoute);
app.use("/api/appointments", appointmentRoute);
app.use("/api/medical-history", medicalHistoryRoutes);
app.use("/api/notification", notificationRoutes);

server.listen(PORT, () => {
    console.log(`🚀 ${process.env.SERVICE_NAME} is running on port ${PORT}`);
  
});

