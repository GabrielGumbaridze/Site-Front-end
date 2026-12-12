import { useState } from "react";
import { API_URL } from "../Admin/api";
import "./MainPage.css";

export default function AccountPage() {
	const [mode, setMode] = useState("login");
	const [savedUser, setSavedUser] = useState(() => {
		try { return JSON.parse(localStorage.getItem("rotorlab-user") || "null"); } catch { return null; }
	});
	const [name, setName] = useState("");
	const [email, setEmail] = useState("");
	const [password, setPassword] = useState("");
	const [message, setMessage] = useState("");

	async function submit(event) {
		event.preventDefault();
		setMessage("");
		try {
			const response = await fetch(`${API_URL}/api/auth/${mode}`, {
				method: "POST",
				headers: { "Content-Type": "application/json" },
				body: JSON.stringify(mode === "login" ? { email, password } : { name, email, password }),
			});
			const responseText = await response.text();
			let data = {};
			if (responseText) {
				try {
					data = JSON.parse(responseText);
				} catch {
					throw new Error(`The server returned an invalid response (HTTP ${response.status}).`);
				}
			}
			if (!response.ok) throw new Error(data.message || `Request failed (HTTP ${response.status}).`);
			if (mode === "login" && (!data.token || !data.user)) {
				throw new Error("The server did not return a valid login session.");
			}
			if (mode === "register") {
				setMessage("Account created. You can log in now.");
				setMode("login");
				setPassword("");
				return;
			}
			localStorage.setItem("rotorlab-user-token", data.token);
			localStorage.setItem("rotorlab-user", JSON.stringify(data.user));
			setSavedUser(data.user);
			setMessage("");
		} catch (error) {
			setMessage(error.message);
		}
	}

	return (
		<>
			<header className="main-header">
				<a className="logo-container" href="#/" aria-label="RotorLab home"><span className="logo">RL</span><span>RotorLab</span></a>
				<div className="header-spacer" />
			</header>
			<main className="account-page">
				{savedUser ? (
					<div className="account-form">
						<p className="eyebrow">Customer account</p>
						<h1>Hello, {savedUser.name}</h1>
						<p>{savedUser.email}</p>
						<a className="button button-dark" href="#/cart">View cart</a>
						<button className="account-switch" type="button" onClick={() => {
							localStorage.removeItem("rotorlab-user-token");
							localStorage.removeItem("rotorlab-user");
							setSavedUser(null);
							setMode("login");
						}}>Log out</button>
					</div>
				) : (
				<form className="account-form" onSubmit={submit}>
					<h1>{mode === "login" ? "Log in" : "Create account"}</h1>
					{mode === "register" && <label>Name<input value={name} onChange={(event) => setName(event.target.value)} required /></label>}
					<label>Email<input type="email" value={email} onChange={(event) => setEmail(event.target.value)} required /></label>
					<label>Password<input type="password" value={password} onChange={(event) => setPassword(event.target.value)} minLength={8} required /></label>
					<button className="button button-dark" type="submit">{mode === "login" ? "Log in" : "Create account"}</button>
					<button className="account-switch" type="button" onClick={() => { setMode(mode === "login" ? "register" : "login"); setMessage(""); }}>
						{mode === "login" ? "New here? Create an account" : "Already have an account? Log in"}
					</button>
					{message && <p className="account-message" role="status">{message}</p>}
				</form>
				)}
			</main>
		</>
	);
}
