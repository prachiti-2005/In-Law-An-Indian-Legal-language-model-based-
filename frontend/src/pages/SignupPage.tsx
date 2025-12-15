import { useNavigate } from "react-router-dom"
import { useState } from "react"
import { BookOpen } from "lucide-react"
import { useAuth } from "../contexts/AuthContext"

export default function SignUpPage() {
  const navigate = useNavigate()
  const { register, loading, error } = useAuth()
  const [name, setName] = useState("")
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [signupError, setSignupError] = useState("")

  const handleSignUp = async (e: React.FormEvent) => {
    e.preventDefault()
    setSignupError("")
    
    try {
      await register(name, email, password)
      // Registration successful, user is automatically logged in
      navigate("/home")
    } catch (err: any) {
      setSignupError(err.message || "Registration failed")
    }
  }

  return (
    <div className="relative flex flex-col items-center justify-center h-screen w-screen bg-gradient-to-b from-gray-900 via-gray-800 to-black text-white overflow-hidden px-4">
      {/* Back button */}
  <div className="absolute top-6 left-6 z-20">
    <button
      onClick={() => navigate("/")}
      className="flex items-center gap-2 text-indigo-400 hover:text-indigo-300 font-medium"
    >
      ← Back to Start
    </button>
  </div>
  {/* Floating particles */}
{[...Array(40)].map((_, i) => (
  <div
    key={i}
    className="absolute w-1 h-1 bg-white rounded-full opacity-20 animate-[float_6s_ease-in-out_infinite]"
    style={{
      top: `${Math.random() * 100}%`,
      left: `${Math.random() * 100}%`,
      animationDelay: `${Math.random() * 5}s`,
    }}
  ></div>
))}

      {/* Background Blobs */}
      <div className="absolute top-0 left-1/2 w-[700px] h-[700px] bg-indigo-600 rounded-full opacity-40 animate-pulse -translate-x-1/2 -translate-y-1/2 blur-3xl"></div>
      <div className="absolute bottom-10 left-10 w-40 h-40 bg-cyan-500 rounded-full opacity-20 animate-ping"></div>
      <div className="absolute top-20 right-20 w-32 h-32 bg-purple-500 rounded-full opacity-10 animate-ping delay-2000"></div>

      {/* Main form */}
      <form onSubmit={handleSignUp} className="relative z-10 flex flex-col items-center text-center bg-black/60 backdrop-blur-md p-10 rounded-3xl shadow-lg w-full max-w-md">
        <BookOpen size={50} className="mb-6 text-indigo-400 animate-bounce" />
        <h1 className="text-4xl font-bold mb-6 bg-clip-text text-transparent bg-gradient-to-r from-indigo-400 via-cyan-400 to-purple-400 animate-text">
          Sign Up
        </h1>

        {signupError && (
          <div className="mb-4 p-3 bg-red-600/20 border border-red-500 rounded-lg text-red-400 text-sm">
            {signupError}
          </div>
        )}

        <input
          type="text"
          placeholder="Full Name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          required
          className="mb-4 w-full px-5 py-3 rounded-full bg-gray-800 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-indigo-500"
        />
        <input
          type="email"
          placeholder="Email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
          className="mb-4 w-full px-5 py-3 rounded-full bg-gray-800 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-indigo-500"
        />
        <input
          type="password"
          placeholder="Password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
          minLength={6}
          className="mb-6 w-full px-5 py-3 rounded-full bg-gray-800 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-indigo-500"
        />

        <button
        type="submit"
        disabled={loading}
        className="w-full py-3 rounded-full bg-indigo-600 hover:bg-indigo-700 shadow-md shadow-indigo-500/30 transform hover:-translate-y-1 hover:scale-105 transition-all duration-300 mb-4 disabled:opacity-50 disabled:cursor-not-allowed"
        >
        {loading ? "Creating Account..." : "Sign Up"}
        </button>


        <p className="text-gray-400">
          Already have an account?{" "}
          <span
            className="text-indigo-400 hover:underline cursor-pointer"
            onClick={() => navigate("/login")}
          >
            Login
          </span>
        </p>
      </form>

      <style>{`
        @keyframes float {
          0%, 100% { transform: translateY(0); }
          50% { transform: translateY(-10px); }
        }
        .animate-text {
          background-size: 200% 200%;
          animation: gradient 4s ease infinite;
        }
        @keyframes gradient {
          0% { background-position: 0% 50%; }
          50% { background-position: 100% 50%; }
          100% { background-position: 0% 50%; }
        }
      `}</style>
    </div>
  )
}
