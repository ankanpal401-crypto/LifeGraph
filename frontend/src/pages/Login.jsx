
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
    ArrowRight,
    BrainCircuit,
    Eye,
    EyeOff,
    Lock,
    Mail,
    ShieldCheck,
    Sparkles
} from "lucide-react";

import { useAuth } from "../context/AuthContext";
import "./Login.css";

function Login() {
    const navigate = useNavigate();
    const { login } = useAuth();

    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [showPassword, setShowPassword] = useState(false);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");

    const handleSubmit = async (e) => {
        e.preventDefault();

        setError("");
        setLoading(true);

        try {
            await login(email, password);
            navigate("/");
        } catch (err) {
            setError(
                err.response?.data?.detail ||
                err.response?.data?.message ||
                "Login failed. Please check your email and password."
            );
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="auth-page">

            <div className="auth-glow auth-glow-one"></div>
            <div className="auth-glow auth-glow-two"></div>

            <div className="auth-container">

                <div className="auth-brand">
                    <div className="auth-logo">
                        <img
                            src="/lifegraph-logo.png"
                            alt="LifeGraph Logo"
                        />
                    </div>

                    <span>LIFEGRAPH</span>
                </div>

                <div className="auth-card">

                    <div className="auth-card-top">
                        <div className="auth-icon">
                            <BrainCircuit size={27} />
                        </div>

                        <div className="auth-badge">
                            <span></span>
                            PRIVATE MEMORY SPACE
                        </div>
                    </div>

                    <div className="auth-heading">
                        <h1>
                            Welcome <span>back.</span>
                        </h1>

                        <p>
                            Your memories, connections and knowledge
                            are waiting for you.
                        </p>
                    </div>

                    <form onSubmit={handleSubmit}>

                        <div className="auth-field">
                            <label htmlFor="email">
                                Email address
                            </label>

                            <div className="auth-input-wrapper">
                                <Mail size={18} />

                                <input
                                    id="email"
                                    type="email"
                                    placeholder="you@example.com"
                                    value={email}
                                    onChange={(e) => setEmail(e.target.value)}
                                    required
                                />
                            </div>
                        </div>

                        <div className="auth-field">
                            <label htmlFor="password">
                                Password
                            </label>

                            <div className="auth-input-wrapper">
                                <Lock size={18} />

                                <input
                                    id="password"
                                    type={showPassword ? "text" : "password"}
                                    placeholder="Enter your password"
                                    value={password}
                                    onChange={(e) => setPassword(e.target.value)}
                                    required
                                />

                                <button
                                    type="button"
                                    className="password-toggle"
                                    onClick={() => setShowPassword(!showPassword)}
                                    aria-label="Toggle password visibility"
                                >
                                    {showPassword
                                        ? <EyeOff size={18} />
                                        : <Eye size={18} />
                                    }
                                </button>
                            </div>
                        </div>

                        {error && (
                            <div className="auth-error">
                                {error}
                            </div>
                        )}

                        <button
                            type="submit"
                            className="auth-submit"
                            disabled={loading}
                        >
                            {loading ? "Signing in..." : "Sign in"}

                            {!loading && <ArrowRight size={19} />}
                        </button>

                    </form>

                    <div className="auth-divider">
                        <span></span>
                        <p>SECURE ACCESS</p>
                        <span></span>
                    </div>

                    <div className="auth-security">
                        <ShieldCheck size={17} />

                        <span>
                            Your personal memory space is private.
                        </span>
                    </div>

                    <div className="auth-register">
                        Don't have an account?

                        <Link to="/register">
                            Create account <ArrowRight size={15} />
                        </Link>
                    </div>

                </div>

                <div className="auth-footer">
                    <Sparkles size={14} />
                    <span>Reconstruct your digital memory.</span>
                </div>

            </div>
        </div>
    );
}

export default Login;
