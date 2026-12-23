import { useEffect, useState } from "react";

function App() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const [mode, setMode] = useState("register")
  const [user, setUser] = useState(null);

  const endpoint =
    mode === "register"
      ? "/api/auth/register"
      : "/api/auth/login";

  const body =
    mode === "register"
      ? { name, email, password }
      : { email, password };

  async function handleSubmit(e) {
    e.preventDefault();

    try {

      setLoading(true)

      const response = await fetch(endpoint, {
        method: "POST",
        headers: {
          "content-type": "application/json",
        },
        body: JSON.stringify(body),
      });
      const data = await response.json();

      if (response.ok) {
        setName("");
        setEmail("");
        setPassword("");

        if (mode === "login") {
          await getUser();
        }
      }


      setMessage(data.message);

      console.log(data);
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false)
    }
    
  }

  async function handleLogout() {
    const response = await fetch("/api/auth/logout", {
      method: "POST",
    });

    if (response.ok) {
      setUser(null);
      setMessage("");
    }
  }
  
  async function getUser() {
    const response = await fetch("/api/auth/me");

    if(response.ok) {
      const data = await response.json();
      console.log(data);
      setUser(data.user)
    } else {
      setUser(null)
    }
  }

  return (
    <>
    {user ? (
      <div>
        <h2>Welcome, {user.name}!</h2>
        <p>{user.email}</p>
        <button onClick={handleLogout}>Logout</button>
      </div>
    ) : (
      <div>
      <h1>Marketplace</h1>
      <button onClick={() => setMode("login")}>
        Login
      </button>

      <button onClick={() => setMode("register")}>
        Register
      </button>
      <form onSubmit={handleSubmit}>
        {mode === "register" && (
          <input
            type="text"
            placeholder="Name"
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
        )}
        <input
          type="email"
          placeholder="Email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
        <input
          type="password"
          placeholder="Password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />
        <button
          type="submit"
          disabled={loading}
        >
          {mode === "register" ? "Register" : "Login"}
        </button>
      </form>
      <p>{message}</p>
    </div>
    )}
    </>
  )
}

export default App;
