
const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");

const app = express();
app.use(express.json());
app.use(cors());

const JWT_SECRET = "supersecretkey"; 

mongoose
  .connect("mongodb://localhost:27017/EventBookingDB")
  .then(() => console.log("✅ MongoDB connected"))
  .catch((err) => console.log(err));

const userSchema = new mongoose.Schema({
  username: String,
  password: String,
  role: { type: String, enum: ["admin", "user"], default: "user" },
});

const User = mongoose.model("User", userSchema);

const eventSchema = new mongoose.Schema({
  name: String,
  date: String,
  venue: String,
  seats: [
    {
      seatNo: String,
      booked: { type: Boolean, default: false },
      bookedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
    },
  ],
});

const Event = mongoose.model("Event", eventSchema);

function generateSeats(totalSeats = 100) {
  const seats = [];
  const rows = Math.ceil(totalSeats / 10);
  let seatCount = 0;

  for (let row = 0; row < rows; row++) {
    const rowLetter = String.fromCharCode(65 + row);
    for (let col = 1; col <= 10 && seatCount < totalSeats; col++) {
      seats.push({ seatNo: `${rowLetter}${col}`, booked: false });
      seatCount++;
    }
  }
  return seats;
}
function auth(req, res, next) {
  const token = req.headers.authorization?.split(" ")[1];
  if (!token) return res.status(401).json({ message: "Unauthorized" });

  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    req.user = decoded;
    next();
  } catch (err) {
    return res.status(401).json({ message: "Invalid Token" });
  }
}

function adminOnly(req, res, next) {
  if (req.user.role !== "admin")
    return res.status(403).json({ message: "Admin access required" });
  next();
}

app.post("/auth/register", async (req, res) => {
  const { username, password, role } = req.body;
  const hashed = await bcrypt.hash(password, 10);
  const newUser = new User({ username, password: hashed, role });
  await newUser.save();
  res.json({ message: "User registered" });
});

app.post("/auth/login", async (req, res) => {
  const { username, password } = req.body;
  const user = await User.findOne({ username });
  if (!user) return res.status(400).json({ message: "User not found" });

  const valid = await bcrypt.compare(password, user.password);
  if (!valid) return res.status(400).json({ message: "Invalid credentials" });

  const token = jwt.sign({ id: user._id, role: user.role }, JWT_SECRET, {
    expiresIn: "1h",
  });

  res.json({ message: "Login success", token, role: user.role });
});

app.get("/events", auth, async (req, res) => {
  const events = await Event.find().populate("seats.bookedBy", "username");
  res.json(events);
});

app.post("/events", auth, adminOnly, async (req, res) => {
  const { name, date, venue, totalSeats } = req.body;
  const seats = generateSeats(totalSeats || 50);
  const newEvent = new Event({ name, date, venue, seats });
  await newEvent.save();
  res.json({ message: "Event created!", event: newEvent });
});

app.put("/events/:id", auth, adminOnly, async (req, res) => {
  const { name, date, venue, totalSeats, seats } = req.body;

  const event = await Event.findById(req.params.id);
  if (!event) return res.status(404).json({ message: "Event not found" });

  if (name) event.name = name;
  if (date) event.date = date;
  if (venue) event.venue = venue;

  if (seats) {
    event.seats = seats; 
  } else if (totalSeats) {
    const currentSeats = event.seats.length;
    if (totalSeats < currentSeats) {
      event.seats = event.seats.slice(0, totalSeats);
    } else if (totalSeats > currentSeats) {
      const extraSeats = generateSeats(totalSeats - currentSeats);
      event.seats = event.seats.concat(extraSeats);
    }
  }

  await event.save();
  res.json({ message: "Event updated", event });
});

app.delete("/events/:id", auth, adminOnly, async (req, res) => {
  try {
    const event = await Event.findByIdAndDelete(req.params.id);
    if (!event) return res.status(404).json({ message: "Event not found" });

    res.json({ message: "Event deleted successfully!" });
  } catch (err) {
    res.status(500).json({ message: "Server error", error: err.message });
  }
});

app.post("/events/:id/book", auth, async (req, res) => {
  const { seatNo } = req.body;

  const event = await Event.findOne({
    _id: req.params.id,
    "seats.seatNo": seatNo,
    "seats.booked": false,
  });

  if (!event) return res.status(400).json({ message: "Seat not available" });

  await Event.updateOne(
    { _id: req.params.id, "seats.seatNo": seatNo },
    { $set: { "seats.$.booked": true, "seats.$.bookedBy": req.user.id } }
  );

  res.json({ message: `Seat ${seatNo} booked successfully!` });
});

app.post("/events/:id/cancel", auth, async (req, res) => {
  const { seatNo } = req.body;

  const event = await Event.findOne({
    _id: req.params.id,
    "seats.seatNo": seatNo,
    "seats.bookedBy": req.user.id,
  });

  if (!event) return res.status(400).json({ message: "Seat not booked by you" });

  await Event.updateOne(
    { _id: req.params.id, "seats.seatNo": seatNo },
    { $set: { "seats.$.booked": false, "seats.$.bookedBy": null } }
  );

  res.json({ message: "Seat cancelled successfully!" });
});

app.get("/events/:id/bookings", auth, adminOnly, async (req, res) => {
  const event = await Event.findById(req.params.id).populate(
    "seats.bookedBy",
    "username"
  );
  if (!event) return res.status(404).json({ message: "Event not found" });

  const booked = event.seats.filter((s) => s.booked);
  const available = event.seats.filter((s) => !s.booked);

  res.json({ booked, available });
});

app.listen(5000, () => {
  console.log("🚀 Backend running on http://localhost:5000");
});
