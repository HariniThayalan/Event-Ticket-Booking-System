
import React, { useState, useEffect } from "react";
import axios from "axios";

function App() {
  const [view, setView] = useState("login"); 
  const [form, setForm] = useState({ username: "", password: "", role: "user" });
  const [token, setToken] = useState("");
  const [role, setRole] = useState("");
  const [events, setEvents] = useState([]);
  const [newEvent, setNewEvent] = useState({ name: "", date: "", venue: "", totalSeats: 50 });

  const API = "http://localhost:5000";

  const handleLogin = async () => {
    try {
      const res = await axios.post(`${API}/auth/login`, {
        username: form.username,
        password: form.password,
      });
      setToken(res.data.token);
      setRole(res.data.role);
      setView("dashboard");
    } catch (err) {
      alert("❌ Login failed: " + err.response.data.message);
    }
  };

  const handleRegister = async () => {
    try {
      await axios.post(`${API}/auth/register`, form);
      alert("✅ Registered successfully, now login!");
      setView("login");
    } catch (err) {
      alert("❌ Register failed: " + err.response.data.message);
    }
  };

  useEffect(() => {
    if (token) {
      axios
        .get(`${API}/events`, { headers: { Authorization: `Bearer ${token}` } })
        .then((res) => setEvents(res.data))
        .catch(() => setEvents([]));
    }
  }, [token]);

  const handleBook = async (eventId, seatNo) => {
    try {
      await axios.post(
        `${API}/events/${eventId}/book`,
        { seatNo },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      alert(`🎉 Seat ${seatNo} booked!`);

      setEvents(events.map(ev => {
        if (ev._id === eventId) {
          return {
            ...ev,
            seats: ev.seats.map(seat =>
              seat.seatNo === seatNo ? { ...seat, booked: true, bookedBy: { username: form.username } } : seat
            )
          };
        }
        return ev;
      }));
    } catch (err) {
      alert("❌ " + err.response.data.message);
    }
  };

  const handleCancel = async (eventId, seatNo) => {
    try {
      await axios.post(
        `${API}/events/${eventId}/cancel`,
        { seatNo },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      alert(`↩️ Seat ${seatNo} cancelled!`);

      setEvents(events.map(ev => {
        if (ev._id === eventId) {
          return {
            ...ev,
            seats: ev.seats.map(seat =>
              seat.seatNo === seatNo ? { ...seat, booked: false, bookedBy: null } : seat
            )
          };
        }
        return ev;
      }));
    } catch (err) {
      alert("❌ " + err.response.data.message);
    }
  };

  const handleCreateEvent = async () => {
    try {
      const seats = Array.from({ length: Number(newEvent.totalSeats) }, (_, i) => ({
        seatNo: i + 1,
        booked: false,
        bookedBy: null,
      }));

      await axios.post(`${API}/events`, { ...newEvent, seats }, { headers: { Authorization: `Bearer ${token}` } });
      alert("🚀 Event created!");
      setNewEvent({ name: "", date: "", venue: "", totalSeats: 50 });

      const res = await axios.get(`${API}/events`, { headers: { Authorization: `Bearer ${token}` } });
      setEvents(res.data);
    } catch (err) {
      alert("❌ " + err.response.data.message);
    }
  };

  if (view === "login") {
    return (
      <div style={styles.container}>
        <h2 style={{ color: "#2c3e50" }}>🔑 Login</h2>
        <input
          style={styles.input}
          placeholder="👤 Username"
          value={form.username}
          onChange={(e) => setForm({ ...form, username: e.target.value })}
        />
        <input
          style={styles.input}
          placeholder="🔒 Password"
          type="password"
          value={form.password}
          onChange={(e) => setForm({ ...form, password: e.target.value })}
        />
        <button style={styles.button} onClick={handleLogin}>➡️ Login</button>
        <p>
          Don’t have an account?{" "}
          <span style={styles.link} onClick={() => setView("register")}>
            Register here
          </span>
        </p>
      </div>
    );
  }

  if (view === "register") {
    return (
      <div style={styles.container}>
        <h2 style={{ color: "#27ae60" }}>📝 Register</h2>
        <input
          style={styles.input}
          placeholder="👤 Username"
          value={form.username}
          onChange={(e) => setForm({ ...form, username: e.target.value })}
        />
        <input
          style={styles.input}
          placeholder="🔒 Password"
          type="password"
          value={form.password}
          onChange={(e) => setForm({ ...form, password: e.target.value })}
        />
        <select
          style={styles.input}
          value={form.role}
          onChange={(e) => setForm({ ...form, role: e.target.value })}
        >
          <option value="user">🙋 User</option>
          <option value="admin">🛠️ Admin</option>
        </select>
        <button style={styles.button} onClick={handleRegister}>✅ Register</button>
        <p>
          Already have an account?{" "}
          <span style={styles.link} onClick={() => setView("login")}>
            Login here
          </span>
        </p>
      </div>
    );
  }

  return (
    <div style={styles.dashboard}> 
      <div style={styles.header}> 
        <h2>🎭 Welcome, <span style={{ color: "#2980b9" }}>{role}</span></h2> 
        <button style={styles.exitButton} onClick={() => setView("login")}>🚪 Exit</button> 
      </div>

      {role === "admin" && (
        <div style={styles.createEvent}>
          <h3>➕ Create / Update Event</h3>
          <input
            style={styles.input}
            placeholder="🎬 Event Name"
            value={newEvent.name}
            onChange={(e) => setNewEvent({ ...newEvent, name: e.target.value })}
          />
          <input
            style={styles.input}
            type="date"
            value={newEvent.date}
            onChange={(e) => setNewEvent({ ...newEvent, date: e.target.value })}
          />
          <input
            style={styles.input}
            placeholder="📍 Venue"
            value={newEvent.venue}
            onChange={(e) => setNewEvent({ ...newEvent, venue: e.target.value })}
          />
          <input
            style={styles.input}
            placeholder="🎫 Total Seats"
            type="number"
            value={newEvent.totalSeats}
            onChange={(e) => setNewEvent({ ...newEvent, totalSeats: Number(e.target.value) })}
          />
          <button style={styles.button} onClick={handleCreateEvent}>🚀 Create Event</button>
        </div>
      )}

      <div style={styles.eventsContainer}>
        {events.map((event) => (
          <div key={event._id} style={styles.card}>
            <h3>🎬 {event.name}</h3>
            <p>📅 {event.date}</p>
            <p>📍 {event.venue}</p>
            <p>🎫 Seats: {event.seats.length}</p>

            {role === "admin" && (
              <div style={{ marginTop: 10 }}>
                <button
                  style={{ ...styles.button, backgroundColor: "#e74c3c" }}
                  onClick={async () => {
                    if (window.confirm("Delete this event?")) {
                      await axios.delete(`${API}/events/${event._id}`, { headers: { Authorization: `Bearer ${token}` } });
                      setEvents(events.filter(ev => ev._id !== event._id));
                    }
                  }}
                >
                  🗑️ Delete Event
                </button>

                <button
                  style={{ ...styles.button, backgroundColor: "#f39c12", marginLeft: 10 }}
                  onClick={async () => {
                    const updatedName = prompt("Enter new name", event.name);
                    const updatedDate = prompt("Enter new date", event.date);
                    const updatedVenue = prompt("Enter new venue", event.venue);
                    const updatedSeatsCount = Number(prompt("Enter new total seats", event.seats.length));

                    // Reconstruct seats array
                    let newSeats = [...event.seats];
                    if (updatedSeatsCount > event.seats.length) {
                      for (let i = event.seats.length + 1; i <= updatedSeatsCount; i++) {
                        newSeats.push({ seatNo: i, booked: false, bookedBy: null });
                      }
                    } else if (updatedSeatsCount < event.seats.length) {
                      newSeats = newSeats.slice(0, updatedSeatsCount);
                    }

                    try {
                      await axios.put(
                        `${API}/events/${event._id}`,
                        {
                          name: updatedName,
                          date: updatedDate,
                          venue: updatedVenue,
                          seats: newSeats,
                        },
                        { headers: { Authorization: `Bearer ${token}` } }
                      );

                      // ✅ Refetch events to keep data consistent
                      const res = await axios.get(`${API}/events`, {
                        headers: { Authorization: `Bearer ${token}` },
                      });
                      setEvents(res.data);

                      // ✅ Show popup
                      alert("✅ Event updated successfully!");
                    } catch (err) {
                      alert("❌ " + err.response?.data?.message || "Update failed");
                    }
                  }}
                >
                  ✏️ Update Event
                </button>
              </div>
            )}
            <div style={{ marginBottom: 8 }}>
              <span style={{ ...styles.legend, backgroundColor: "#2ecc71" }}>✅ Available</span>
              <span style={{ ...styles.legend, backgroundColor: "#f1948a", marginLeft: 8 }}>❌ Booked</span>
              <span style={{ ...styles.legend, backgroundColor: "#e74c3c", marginLeft: 8 }}>🛑 You Booked</span>
            </div>
            <div style={styles.seats}>
              {event.seats.map((seat) => (
                <button
                  key={seat.seatNo}
                  style={{
                    ...styles.seat,
                    backgroundColor: seat.booked
                      ? seat.bookedBy?.username === form.username
                        ? "#e74c3c" // red = you booked
                        : "#f1948a" // light red = someone else booked
                      : "#2ecc71", // green = available
                    cursor: seat.booked && seat.bookedBy?.username !== form.username ? "not-allowed" : "pointer",
                    opacity: seat.booked && seat.bookedBy?.username !== form.username ? 0.6 : 1,
                  }}
                  onClick={() =>
                    seat.booked
                      ? seat.bookedBy?.username === form.username
                        ? handleCancel(event._id, seat.seatNo)
                        : null
                      : handleBook(event._id, seat.seatNo)
                  }
                  disabled={seat.booked && seat.bookedBy?.username !== form.username}
                >
                  {seat.seatNo} {seat.booked ? "❌" : "✅"}
                </button>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

const styles = {
  container: {
    width: "400px",
    margin: "40px auto",
    padding: "20px",
    border: "2px solid #ddd",
    borderRadius: "12px",
    textAlign: "center",
    backgroundColor: "#f9f9f9",
    boxShadow: "2px 2px 10px rgba(0,0,0,0.1)",
  },
  dashboard: {
    width: "90%",
    margin: "20px auto",
    textAlign: "center",
  },
  header: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
  },
  exitButton: {
    padding: "8px 12px",
    border: "none",
    borderRadius: "8px",
    backgroundColor: "#e67e22",
    color: "#fff",
    cursor: "pointer",
  },
  createEvent: {
    border: "1px solid #ddd",
    padding: "15px",
    borderRadius: "10px",
    margin: "20px 0",
    backgroundColor: "#fff",
    boxShadow: "1px 1px 8px rgba(0,0,0,0.1)",
  },
  input: {
    display: "block",
    width: "100%",
    padding: "10px",
    margin: "10px 0",
    borderRadius: "8px",
    border: "1px solid #ccc",
  },
  button: {
    padding: "10px 20px",
    margin: "10px 0",
    border: "none",
    borderRadius: "8px",
    backgroundColor: "#3498db",
    color: "#fff",
    cursor: "pointer",
  },
  eventsContainer: {
    display: "flex",
    gap: "15px",
    overflowX: "auto",
    padding: "10px 0",
  },
  card: {
    background: "#fff",
    borderRadius: "10px",
    padding: "15px",
    minWidth: "250px",
    boxShadow: "1px 1px 8px rgba(0,0,0,0.1)",
  },
  seats: { display: "flex", flexWrap: "wrap", justifyContent: "center" },
  seat: {
    width: "50px",
    margin: "4px",
    padding: "6px",
    border: "none",
    borderRadius: "6px",
    color: "#fff",
    cursor: "pointer",
  },
  legend: {
  display: "inline-block",
  padding: "4px 8px",
  borderRadius: "6px",
  color: "#fff",
  fontSize: "12px",
  },
  link: { color: "#2980b9", cursor: "pointer", textDecoration: "underline" },
};

export default App;
