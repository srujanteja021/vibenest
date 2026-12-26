const express=require("express"); 
const cors=require("cors");
const dotenv=require("dotenv");
const mongoose=require("mongoose");
const authRoutes=require("./routes/auth");
const eventRoutes=require("./routes/events");
const bookingRoutes=require("./routes/booking");



dotenv.config();
const app=express();
app.use(cors());
app.use(express.json());

// routes
app.use("/api/auth",authRoutes);
app.use("/api/events",eventRoutes);
app.use("/api/bookings",bookingRoutes);

app.get("/", (req, res) => {
    res.send("VibeNest Backend is Running!");
});


//connect mongoDbnp

const PORT = Number(process.env.PORT) || 5000;

mongoose
  .connect(process.env.MONGODB_URI)
  .then(() => {
    console.log("MongoDB Connected");

    app.listen(PORT, () => {
      console.log(`Server listening on port ${PORT}`);
    });
  })
  .catch((error) => {
    console.error("MongoDB connection failed:", error);
    process.exit(1);
  });







