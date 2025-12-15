import { useNavigate } from "react-router-dom"
import { BookOpen, Search, FileText, Shield } from "lucide-react"
import { useEffect, useState } from "react"

export default function StartPage() {
  const navigate = useNavigate()
  const [typedText, setTypedText] = useState("")
  const tagline = "Your AI Legal Research Assistant"

  useEffect(() => {
    let index = 0
    const interval = setInterval(() => {
      setTypedText(tagline.slice(0, index + 1))
      index++
      if (index === tagline.length) clearInterval(interval)
    }, 100)
    return () => clearInterval(interval)
  }, [])

  return (
    <div className="relative flex items-center justify-center h-screen w-screen bg-gradient-to-b from-gray-900 via-gray-800 to-black text-white overflow-hidden">
      
      {/* Background Blobs */}
      <div className="absolute top-0 left-1/2 w-[700px] h-[700px] bg-indigo-600 rounded-full opacity-40 animate-pulse -translate-x-1/2 -translate-y-1/2 blur-3xl"></div>
      <div className="absolute bottom-10 left-10 w-40 h-40 bg-cyan-500 rounded-full opacity-20 animate-ping"></div>
      <div className="absolute top-20 right-20 w-32 h-32 bg-purple-500 rounded-full opacity-10 animate-ping delay-2000"></div>
      
      {/* Floating particles */}
      {[...Array(40)].map((_, i) => (
        <div
          key={i}
          className={`absolute w-1 h-1 bg-white rounded-full opacity-20 animate-[float_6s_ease-in-out_infinite]`}
          style={{
            top: `${Math.random() * 100}%`,
            left: `${Math.random() * 100}%`,
            animationDelay: `${Math.random() * 5}s`,
          }}
        ></div>
      ))}

      {/* Main content */}
      <div className="flex flex-col items-center text-center px-8 md:px-16 z-10">
        <BookOpen size={60} className="mb-4 text-indigo-400 animate-bounce" />
        <h1 className="text-5xl md:text-6xl font-extrabold mb-8 bg-clip-text text-transparent bg-gradient-to-r from-indigo-400 via-cyan-400 to-purple-400 animate-text">
          Welcome to InLaw
        </h1>

        {/* Increased space by changing mb-2 to mb-6 */}
        <p className="text-indigo-300 mb-6 text-lg md:text-xl max-w-lg h-6">
          {typedText}
          <span className="animate-pulse">|</span>
        </p>

        {/* Short description */}
        <p className="text-gray-400 mb-8 text-center max-w-md">
          Explore legal documents, case laws, and research insights quickly with AI-powered suggestions and summaries.
        </p>

        {/* Features */}
        <div className="flex flex-wrap justify-center gap-6 mb-10">
          <div className="flex flex-col items-center text-center px-4">
            <Search size={28} className="text-indigo-400 mb-2" />
            <p className="text-sm text-gray-300">Smart Search</p>
          </div>
          <div className="flex flex-col items-center text-center px-4">
            <FileText size={28} className="text-cyan-400 mb-2" />
            <p className="text-sm text-gray-300">Document Summaries</p>
          </div>
          <div className="flex flex-col items-center text-center px-4">
            <Shield size={28} className="text-purple-400 mb-2" />
            <p className="text-sm text-gray-300">Secure & Reliable</p>
          </div>
        </div>

        {/* Call to action */}
        <p className="mb-4 text-gray-400">Get started by logging in or signing up</p>

        {/* Buttons */}
        <div className="flex flex-col sm:flex-row gap-6">
          <button
            onClick={() => navigate("/login")}
            className="px-10 py-3 rounded-full bg-indigo-600 hover:bg-indigo-700 shadow-lg shadow-indigo-500/50 transform hover:-translate-y-1 hover:scale-105 transition-all duration-300"
          >
            Login
          </button>
          <button
            onClick={() => navigate("/signup")}
            className="px-10 py-3 rounded-full bg-gray-700 hover:bg-gray-600 shadow-lg shadow-purple-500/50 transform hover:-translate-y-1 hover:scale-105 transition-all duration-300"
          >
            Sign Up
          </button>
        </div>
      </div>

      {/* Custom animations */}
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
