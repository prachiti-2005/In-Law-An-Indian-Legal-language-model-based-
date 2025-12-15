import { useState } from "react"
import { ChevronDown } from "lucide-react"
import { useAuth } from "./contexts/AuthContext"
import { conversationApi } from "./services/api"

export default function SettingsPage() {
  const [activeSection, setActiveSection] = useState("general")

  // General states
  const [theme, setTheme] = useState("System")
  const [accent, setAccent] = useState("Default")
  const [language] = useState("Auto-detect")
  const [spokenLanguage] = useState("Auto-detect")
  const [voice, setVoice] = useState("Vale")
  const [followUps, setFollowUps] = useState(true)

  // Notifications states
  const [responseNotif, setResponseNotif] = useState("Push")
  const [taskNotif, setTaskNotif] = useState("Push, Email")

  // Personalization
  const [savedMemories, setSavedMemories] = useState(true)
  const [chatHistory, setChatHistory] = useState(true)

  // Connected apps
  const [googleDrive, setGoogleDrive] = useState(false)
  const [oneDrivePersonal, setOneDrivePersonal] = useState(false)
  const [oneDriveWork, setOneDriveWork] = useState(false)

  // Data controls
  const [shareData, setShareData] = useState(false)
  const handleArchiveAll = async () => {
    try {
      const conversations = await conversationApi.getAll(false)
      await Promise.all(conversations.map((conv: any) => 
        conversationApi.update(conv._id, { is_archived: true })
      ))
      alert("All conversations archived successfully!")
    } catch (e) {
      console.error('Failed to archive all:', e)
      alert("Failed to archive conversations")
    }
  }

  const handleDeleteAll = async () => {
    if (!confirm("Are you sure you want to delete all conversations? This cannot be undone.")) {
      return
    }
    try {
      const conversations = await conversationApi.getAll(true) // include archived
      await Promise.all(conversations.map((conv: any) => 
        conversationApi.delete(conv._id)
      ))
      alert("All conversations deleted successfully!")
    } catch (e) {
      console.error('Failed to delete all:', e)
      alert("Failed to delete conversations")
    }
  }

  const handleExportData = async () => {
    try {
      const conversations = await conversationApi.getAll(true)
      const exportData = {
        conversations,
        exportDate: new Date().toISOString(),
        user: { email, username }
      }
      const blob = new Blob([JSON.stringify(exportData, null, 2)], { type: 'application/json' })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `inlaw-data-export-${new Date().toISOString().split('T')[0]}.json`
      a.click()
      URL.revokeObjectURL(url)
    } catch (e) {
      console.error('Failed to export:', e)
      alert("Failed to export data")
    }
  }

  // We'll use auth context to perform logout
  const authCtx = useAuth()
  const handleLogout = async () => {
    try {
      // Call backend logout endpoint (no-op for now) and clear client state
      await fetch(`${import.meta.env.VITE_API_URL || 'http://localhost:8000'}/auth/logout`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${localStorage.getItem('token')}`,
        }
      })
    } catch (e) {
      // ignore
    }
    authCtx.logout()
    window.location.href = '/login'
  }
const handleLogoutAll = async () => {
    if (!confirm('Log out of all devices? This will clear your session locally.')) return
    try {
      // Best-effort backend call; if endpoint doesn't exist this will fail silently
      await fetch(`${import.meta.env.VITE_API_URL || 'http://localhost:8000'}/auth/logout-all`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${localStorage.getItem('token')}`,
        }
      })
    } catch (e) {
      // ignore backend errors for now
      console.warn('logout-all failed', e)
    }
    // Clear client state and redirect
    authCtx.logout()
    window.location.href = '/login'
  }

  // Security
  const [twoFactor, setTwoFactor] = useState(false)

  // Account
  const [email, setEmail] = useState("user@example.com")
  const [username, setUsername] = useState("shraddha")

  const handleSaveAccount = () => {
    try {
      const stored = localStorage.getItem('user')
      const u = stored ? JSON.parse(stored) : {}
      u.email = email
      u.username = username
      localStorage.setItem('user', JSON.stringify(u))
      alert('Account updated (stored locally)')
    } catch (e) {
      console.error('Failed to save account', e)
      alert('Failed to save account')
    }
  }

  const sections = [
    { id: "general", label: "General" },
    { id: "notifications", label: "Notifications" },
    { id: "personalization", label: "Personalization" },
    { id: "connected", label: "Connected apps" },
    { id: "data", label: "Data controls" },
    { id: "security", label: "Security" },
    { id: "account", label: "Account" },
  ]

  return (
    <div className="flex min-h-screen bg-black text-white">
      {/* Sidebar */}
      <aside className="w-64 border-r border-zinc-800 p-6 bg-zinc-900">
        <h2 className="text-xl font-bold mb-6">Settings</h2>
        <nav className="space-y-2">
          {sections.map((section) => (
            <button
              key={section.id}
              onClick={() => setActiveSection(section.id)}
              className={`block w-full text-left px-3 py-2 rounded ${
                activeSection === section.id
                  ? "bg-indigo-600 text-white"
                  : "hover:bg-zinc-800 text-gray-300"
              }`}
            >
              {section.label}
            </button>
          ))}
        </nav>
        {/* Quick logout actions */}
        <div className="mt-6 border-t border-zinc-800 pt-4 space-y-2">
          <button
            onClick={handleLogout}
            className="w-full text-left px-3 py-2 rounded bg-zinc-800 hover:bg-zinc-700"
          >
            Log out
          </button>
          <button
            onClick={handleLogoutAll}
            className="w-full text-left px-3 py-2 rounded border border-zinc-700 text-red-400 hover:bg-zinc-800"
          >
            Log out all devices
          </button>
        </div>
      </aside>

      {/* Right Content */}
      <main className="flex-1 p-8">
        {/* GENERAL */}
        {activeSection === "general" && (
          <div>
            <h3 className="text-2xl font-semibold mb-6">General</h3>
            {/* Theme */}
            <div className="flex justify-between items-center py-4 border-b border-zinc-800">
              <span>Theme</span>
              <button
                className="flex items-center gap-2 bg-zinc-800 px-3 py-1 rounded"
                onClick={() =>
                  setTheme(theme === "System" ? "Light" : theme === "Light" ? "Dark" : "System")
                }
              >
                {theme} <ChevronDown size={16} />
              </button>
            </div>
            {/* Accent */}
            <div className="flex justify-between items-center py-4 border-b border-zinc-800">
              <span>Accent color</span>
              <button
                className="flex items-center gap-2 bg-zinc-800 px-3 py-1 rounded"
                onClick={() =>
                  setAccent(accent === "Default" ? "Blue" : accent === "Blue" ? "Green" : "Default")
                }
              >
                {accent} <ChevronDown size={16} />
              </button>
            </div>
            {/* Language */}
            <div className="flex justify-between items-center py-4 border-b border-zinc-800">
              <span>Language</span>
              <span>{language}</span>
            </div>
            {/* Spoken language */}
            <div className="flex justify-between items-center py-4 border-b border-zinc-800">
              <span>Spoken language</span>
              <span>{spokenLanguage}</span>
            </div>
            {/* Voice */}
            <div className="flex justify-between items-center py-4 border-b border-zinc-800">
              <span>Voice</span>
              <div className="flex gap-2">
                <button className="px-3 py-1 bg-indigo-600 rounded">Play</button>
                <button className="flex items-center gap-2 bg-zinc-800 px-3 py-1 rounded">
                  {voice} <ChevronDown size={16} />
                </button>
              </div>
            </div>
            {/* Toggle */}
            <div className="flex justify-between items-center py-4">
              <span>Show follow up suggestions</span>
              <input
                type="checkbox"
                checked={followUps}
                onChange={() => setFollowUps(!followUps)}
              />
            </div>
          </div>
        )}

        {/* NOTIFICATIONS */}
        {activeSection === "notifications" && (
          <div>
            <h3 className="text-2xl font-semibold mb-6">Notifications</h3>
            <div className="space-y-6">
              <div className="flex justify-between items-center border-b border-zinc-800 py-4">
                <span>Responses</span>
                <select
                  value={responseNotif}
                  onChange={(e) => setResponseNotif(e.target.value)}
                  className="bg-zinc-800 p-1 rounded"
                >
                  <option>Push</option>
                  <option>Email</option>
                  <option>None</option>
                </select>
              </div>
              <div className="flex justify-between items-center border-b border-zinc-800 py-4">
                <span>Tasks</span>
                <select
                  value={taskNotif}
                  onChange={(e) => setTaskNotif(e.target.value)}
                  className="bg-zinc-800 p-1 rounded"
                >
                  <option>Push</option>
                  <option>Email</option>
                  <option>Push, Email</option>
                  <option>None</option>
                </select>
              </div>
            </div>
          </div>
        )}

        {/* PERSONALIZATION */}
        {activeSection === "personalization" && (
          <div>
            <h3 className="text-2xl font-semibold mb-6">Personalization</h3>
            <div className="flex justify-between items-center py-4 border-b border-zinc-800">
              <span>Reference saved memories</span>
              <input
                type="checkbox"
                checked={savedMemories}
                onChange={() => setSavedMemories(!savedMemories)}
              />
            </div>
            <div className="flex justify-between items-center py-4 border-b border-zinc-800">
              <span>Reference chat history</span>
              <input
                type="checkbox"
                checked={chatHistory}
                onChange={() => setChatHistory(!chatHistory)}
              />
            </div>
            <div className="flex justify-between items-center py-4">
              <span>Manage memories</span>
              <button className="px-3 py-1 rounded bg-zinc-800">Manage</button>
            </div>
            
           
          </div>
        )}

        {/* CONNECTED APPS */}
        {activeSection === "connected" && (
          <div>
            <h3 className="text-2xl font-semibold mb-6">Connected Apps</h3>
            <div className="space-y-4">
              <div className="flex justify-between items-center border-b border-zinc-800 py-4">
                <span>Google Drive</span>
                <button
                  onClick={() => setGoogleDrive(!googleDrive)}
                  className="px-3 py-1 rounded bg-zinc-800"
                >
                  {googleDrive ? "Disconnect" : "Connect"}
                </button>
              </div>
              <div className="flex justify-between items-center border-b border-zinc-800 py-4">
                <span>Microsoft OneDrive (personal)</span>
                <button
                  onClick={() => setOneDrivePersonal(!oneDrivePersonal)}
                  className="px-3 py-1 rounded bg-zinc-800"
                >
                  {oneDrivePersonal ? "Disconnect" : "Connect"}
                </button>
              </div>
              <div className="flex justify-between items-center py-4">
                <span>Microsoft OneDrive (work/school)</span>
                <button
                  onClick={() => setOneDriveWork(!oneDriveWork)}
                  className="px-3 py-1 rounded bg-zinc-800"
                >
                  {oneDriveWork ? "Disconnect" : "Connect"}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* DATA CONTROLS */}
{activeSection === "data" && (
  <div>
    <h3 className="text-2xl font-semibold mb-6">Data Controls</h3>
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <span>Improve the model for everyone</span>
        <input
          type="checkbox"
          checked={shareData}
          onChange={() => setShareData(!shareData)}
          className="w-5 h-5"
        />
      </div>
      <div className="flex justify-between">
        <span>Shared links</span>
        <button className="px-2 py-1 border rounded">Manage</button>
      </div>
      <div className="flex justify-between">
        <span>Archived chats</span>
        <button className="px-2 py-1 border rounded">Manage</button>
      </div>
      <div className="flex justify-between">
        <span>Archive all chats</span>
        <button
          className="px-2 py-1 border rounded"
          onClick={handleArchiveAll}
        >
          Archive all
        </button>
      </div>
      <div className="flex justify-between">
        <span>Delete all chats</span>
        <button
          className="px-2 py-1 border rounded text-red-500"
          onClick={handleDeleteAll}
        >
          Delete all
        </button>
      </div>
      <div className="flex justify-between">
        <span>Export data</span>
        <button
          className="px-2 py-1 border rounded"
          onClick={handleExportData}
        >
          Export
        </button>
      </div>
    </div>
  </div>
)}

{/* SECURITY */}
{activeSection === "security" && (
  <div>
    <h3 className="text-2xl font-semibold mb-6">Security</h3>
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <span>Multi-factor authentication</span>
        <input
          type="checkbox"
          checked={twoFactor}
          onChange={() => setTwoFactor(!twoFactor)}
          className="w-5 h-5"
        />
      </div>
      <div className="flex justify-between">
        <span>Log out of this device</span>
        <button
          className="px-2 py-1 border rounded"
          onClick={handleLogout}
        >
          Log out
        </button>
      </div>
      <div className="flex justify-between">
        <span>Log out of all devices</span>
        <button
          className="px-2 py-1 border rounded text-red-500"
          onClick={handleLogoutAll}
        >
          Log out all
        </button>
      </div>
    </div>
  </div>
)}


        {/* ACCOUNT */}
        {activeSection === "account" && (
  <div>
    <h3 className="text-2xl font-semibold mb-6">Account</h3>
    <div className="space-y-6 max-w-xl">
      <div>
        <h4 className="font-semibold mb-2">Profile</h4>
        <div className="space-y-3">
          <div className="flex flex-col">
            <label className="text-sm text-gray-400 mb-1">Email</label>
            <input
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full px-3 py-2 rounded bg-zinc-800 border border-zinc-700"
            />
          </div>
          <div className="flex flex-col">
            <label className="text-sm text-gray-400 mb-1">Username</label>
            <input
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              className="w-full px-3 py-2 rounded bg-zinc-800 border border-zinc-700"
            />
          </div>
          <div className="flex gap-2">
            <button onClick={handleSaveAccount} className="px-4 py-2 bg-indigo-600 rounded">Save</button>
            <button onClick={() => { setEmail(''); setUsername('') }} className="px-4 py-2 border rounded">Clear</button>
          </div>
        </div>
      </div>
    </div>
  </div>
)}

      </main>
    </div>
  )
}
