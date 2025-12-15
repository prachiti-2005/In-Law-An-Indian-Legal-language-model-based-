import { useState, useEffect, useRef } from "react"
import { BookOpen, ChartBar, HistoryIcon, Search, Settings } from "lucide-react"
import { useAuth } from "../contexts/AuthContext"
import { conversationApi } from "../services/api"
import SettingsPage from "../SettingsPage"

export default function App() {
  const [query, setQuery] = useState("")
  const [chat, setChat] = useState<{ sender: string; text: string }[]>([])
  const [history, setHistory] = useState<{ file: string; preview: string }[]>([])
  const [summary, setSummary] = useState("")
  const [activeTab, setActiveTab] = useState("inlaw")
  const [selectedConvs, setSelectedConvs] = useState<string[]>([])
  const [searchTerm, setSearchTerm] = useState("")
  const [conversationHistory, setConversationHistory] = useState<
    { sender: string; text: string }[][]
  >([])
  const [expanded, setExpanded] = useState<number | null>(null)
  const [currentConversationId, setCurrentConversationId] = useState<string | null>(null)
  const [conversationsList, setConversationsList] = useState<any[]>([])
  const [conversationMessages, setConversationMessages] = useState<{ sender: string; text: string }[]>([])
  // show references panel by default to match the provided layout
  const [showReferences, setShowReferences] = useState(true)
  const [showFullScreen, setShowFullScreen] = useState(false)
  const [uploadedContext, setUploadedContext] = useState<string | null>(null)
  const [dialogOpen, setDialogOpen] = useState(false)
  const [dialogTitle, setDialogTitle] = useState<string | null>(null)
  const [dialogMessage, setDialogMessage] = useState<string | null>(null)
  const [dialogBusy, setDialogBusy] = useState(false)

  const openDialog = (title: string, message?: string, busy = false) => {
    setDialogTitle(title)
    setDialogMessage(message || null)
    setDialogBusy(busy)
    setDialogOpen(true)
  }

  const closeDialog = () => {
    setDialogOpen(false)
    setDialogTitle(null)
    setDialogMessage(null)
    setDialogBusy(false)
  }

  // Confirmation modal (used in History actions)
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [confirmTitle, setConfirmTitle] = useState<string | null>(null)
  const [confirmMessage, setConfirmMessage] = useState<string | null>(null)
  const [confirmPrimary, setConfirmPrimary] = useState('Confirm')
  const [confirmBusy, setConfirmBusy] = useState(false)
  const confirmActionRef = useRef<(() => Promise<void>) | null>(null)

  const openConfirm = (title: string, message: string, primaryLabel: string, action: () => Promise<void>) => {
    setConfirmTitle(title)
    setConfirmMessage(message)
    setConfirmPrimary(primaryLabel)
    confirmActionRef.current = action
    setConfirmOpen(true)
  }

  const handleConfirm = async () => {
    if (!confirmActionRef.current) {
      setConfirmOpen(false)
      return
    }
    try {
      setConfirmBusy(true)
      await confirmActionRef.current()
    } catch (e) {
      console.error('Confirm action failed', e)
    } finally {
      setConfirmBusy(false)
      setConfirmOpen(false)
      confirmActionRef.current = null
    }
  }

  const chatEndRef = useRef<HTMLDivElement>(null)


  // Auto-scroll when chat updates
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" })
  }, [chat])

  const auth = useAuth()

  // Remove asterisks (markdown bullets/bold markers) from AI/chat output so raw '*' or '**' don't appear
  const formatText = (text: string) => {
    if (!text) return text
    // remove all asterisk characters used for markdown bullets or emphasis
    const noAsterisk = text.replace(/\*/g, '')
    // trim trailing spaces on each line
    return noAsterisk.replace(/\s+$/gm, '')
  }

  // Exit fullscreen on Escape
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && showFullScreen) setShowFullScreen(false)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [showFullScreen])

  useEffect(() => {
    const loadConversations = async () => {
      try {
        if (!auth.user) return
        const convs = await conversationApi.getAll(false)
        if (searchTerm) {
          const filtered = convs.filter(conv => 
            conv.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
            (conv.last_message_preview || '').toLowerCase().includes(searchTerm.toLowerCase())
          )
          setConversationsList(filtered)
        } else {
          setConversationsList(convs)
        }
      } catch (e) {
        console.error('Failed to load conversations', e)
      }
    }
    loadConversations()
  }, [auth.user, searchTerm])

  const handleSend = async () => {
    if (!query.trim()) return
    setChat((prev) => [...prev, { sender: "You", text: query }])
    setQuery("")

    try {
      // If user uploaded a document context, use askWithContext to get answer from LLM using that context
      if (uploadedContext) {
        const res = await conversationApi.askWithContext(query, uploadedContext)
        const answer = res.answer || res
        setChat((prev) => [...prev, { sender: "AI", text: answer }])
        return
      }
      // Ensure there is a conversation on the server
      let convId = currentConversationId
      if (!convId) {
        const conv = await conversationApi.create()
        convId = conv._id
        setCurrentConversationId(convId)
      }

      // Send message to backend; backend will call LLM and return updated conversation
      const updated = await conversationApi.sendMessage(convId as string, query)

      // Map messages into UI
      const msgs = (updated.messages || []).map((m: any) => ({
        sender: m.role === 'user' ? 'You' : 'AI',
        text: m.content
      }))
      setChat(msgs)

      // refresh conversation list
      const convs = await conversationApi.getAll(false)
      setConversationsList(convs)
    } catch (err) {
      console.error('Error sending message', err)
    }
  }

  // Allow Enter to send (Shift+Enter for newline)
  const handleKeyDown = (e: any) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      handleSend()
    }
  }

  const handleSaveConversation = () => {
    if (chat.length > 0) {
      setConversationHistory((prev) => [...prev, chat])
      setChat([])
    }
  }

  const handleExport = () => {
    const lastAI = [...chat].reverse().find((msg) => msg.sender === "AI")
    if (lastAI) {
      const fileName = `legal_answer_${history.length + 1}.txt`
      const blob = new Blob([lastAI.text], { type: "text/plain" })
      const link = document.createElement("a")
      link.href = URL.createObjectURL(blob)
      link.download = fileName
      link.click()

      const preview = lastAI.text.split(" ").slice(0, 12).join(" ") + "..."
      setHistory((prev) => [...prev, { file: fileName, preview }])
    }
  }

  const handleSummarize = async () => {
    try {
      if (currentConversationId) {
        const res = await conversationApi.summarize(currentConversationId)
        setSummary(res.summary)
        return
      }

      if (chat.length === 0) return
      const fullText = chat.map((c) => `${c.sender}: ${c.text}`).join("\n")
      const short =
        fullText.split(". ").slice(0, 2).join(". ") +
        (fullText.includes(".") ? "." : "")
      setSummary(short)
    } catch (e) {
      console.error('Summarize failed', e)
    }
  }

  return (
    <div className="flex flex-col md:flex-row min-h-screen bg-black text-white">
      {/* Sidebar */}
      {!showFullScreen && (
        <aside className="w-full md:w-60 bg-zinc-900 border-b md:border-b-0 md:border-r border-zinc-800 p-4 flex flex-col md:flex-none">
        <h1 className="text-xl font-bold mb-6 md:mb-8 text-center md:text-left">InLaw</h1>
        <nav className="flex md:flex-col justify-around md:justify-start md:space-y-4">
          <button
            onClick={() => setActiveTab("inlaw")}
            className={`flex items-center gap-2 w-full p-2 rounded hover:bg-zinc-800 ${
              activeTab === "inlaw" ? "bg-zinc-800" : ""
            }`}
          >
            <BookOpen size={18} /> InLaw
          </button>
          <button
            onClick={async () => {
              if (currentConversationId) {
                setCurrentConversationId(null)
                setChat([])
              }
              const conv = await conversationApi.create()
              setCurrentConversationId(conv._id)
              setChat([])
              setActiveTab("inlaw")
            }}
            className={`flex items-center gap-2 w-full p-2 rounded hover:bg-zinc-800 ${
              activeTab === "newchat" ? "bg-zinc-800" : ""
            }`}
          >
            <ChartBar size={18} /> New Chat
          </button>
          <button
            onClick={() => {
              handleSaveConversation()
              setActiveTab("searchchat")
            }}
            className={`flex items-center gap-2 w-full p-2 rounded hover:bg-zinc-800 ${
              activeTab === "searchchat" ? "bg-zinc-800" : ""
            }`}
          >
            <Search size={18} /> Search Chat
          </button>
          <button
            onClick={() => {
              handleSaveConversation()
              setActiveTab("history")
            }}
            className={`flex items-center gap-2 w-full p-2 rounded hover:bg-zinc-800 ${
              activeTab === "history" ? "bg-zinc-800" : ""
            }`}
          >
            <HistoryIcon size={18} /> History
          </button>
          <button
            onClick={() => setActiveTab("settings")}
            className={`flex items-center gap-2 w-full p-2 rounded hover:bg-zinc-800 ${
              activeTab === "settings" ? "bg-zinc-800" : ""
            }`}
          >
            <Settings size={18} /> Settings
          </button>
        </nav>
        </aside>
      )}

  {/* Main */}
  <main className={`flex-1 p-4 md:p-8 h-screen overflow-hidden ${showFullScreen ? 'pl-4 pr-4 md:pl-8 md:pr-8' : ''}`}>
        {/* InLaw Section */}
        {activeTab === "inlaw" && (
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <h1 className="text-2xl font-bold text-center md:text-left">InLaw</h1>
              <div>
                <button
                  className="px-3 py-1 rounded bg-zinc-800 hover:bg-zinc-700 text-sm"
                  onClick={() => setShowReferences((s) => !s)}
                >
                  {showReferences ? 'Hide References' : 'Show References'}
                </button>
                <button
                  className="ml-2 px-3 py-1 rounded bg-indigo-600 hover:bg-indigo-700 text-sm"
                  onClick={() => {
                    // Enter/exit compact full-screen chat; hide references when entering full screen
                    setShowFullScreen((v) => {
                      const next = !v
                      if (next) setShowReferences(false)
                      return next
                    })
                  }}
                >
                  {showFullScreen ? 'Exit Fullscreen' : 'Fullscreen Chat'}
                </button>
              </div>
            </div>
            <p className="text-gray-400 text-center md:text-left">
              AI Legal Research Assistant
            </p>

            <div className="w-[1200px] mx-auto">
              <div className={`grid grid-cols-1 ${showReferences && !showFullScreen ? 'md:grid-cols-4' : 'md:grid-cols-1'} gap-6`}>
              {/* Chat Section */}
              <div className={`${showReferences && !showFullScreen ? 'md:col-span-3' : 'md:col-span-1'} space-y-4 h-[82vh] flex flex-col`}>
                {/* Chat */}
                <div className="p-4 rounded bg-zinc-900 border border-zinc-700 flex-1 overflow-auto space-y-3 scrollbar-thin scrollbar-thumb-zinc-700 scrollbar-track-zinc-900">
                  {chat.length === 0 ? (
                    <p className="text-gray-400 text-sm">Start a conversation...</p>
                  ) : (
                    chat.map((msg, i) => (
                      <div
                        key={i}
                        className={`p-3 rounded-xl whitespace-pre-line break-words shadow-sm ${
                          msg.sender === "You"
                            ? "bg-indigo-600 ml-auto text-right text-white max-w-[70%] md:max-w-[40rem]"
                            : "bg-zinc-800 mr-auto text-left text-gray-200 max-w-[70%] md:max-w-[40rem]"
                        }`}
                      >
                        <p className="text-xs text-gray-300">{msg.sender}</p>
                        <p className="mt-1">{formatText(msg.text)}</p>
                      </div>
                    ))
                  )}
                  <div ref={chatEndRef} />
                </div>

                {/* Input */}
                <div className="flex mt-2 items-center gap-2">
                  <input
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    onKeyDown={handleKeyDown}
                    className="flex-1 h-12 px-3 rounded-l-lg bg-zinc-800 border border-zinc-600 focus:outline-none"
                    placeholder="Ask about Indian law, constitutional provisions, legal procedures..."
                  />

                  {/* Upload button placed before Send */}
                  <label className="flex items-center px-3 py-2 bg-green-700 rounded hover:bg-green-600 cursor-pointer text-sm">
                    <input
                      type="file"
                      multiple
                      accept=".pdf,.txt,.docx,.json"
                      className="hidden"
                      onChange={async (e) => {
                        const files = e.target.files
                        if (!files || files.length === 0) return
                        try {
                          openDialog('Uploading…', 'Uploading documents and extracting content. You can ask questions immediately using the uploaded content.', true)
                          const fileArray = Array.from(files)
                          const res = await conversationApi.uploadDocumentsInline(fileArray)
                          const combined = res.extracted.map((x: any) => `File: ${x.file}\n${x.text}`).join('\n\n')
                          setUploadedContext(combined)
                          setChat((prev) => [...prev, { sender: 'AI', text: `Uploaded ${res.saved.join(', ')} - content loaded.` }])
                          setDialogBusy(false)
                          setDialogTitle('Upload complete')
                          setDialogMessage('You can now ask questions based on the uploaded documents.')
                        } catch (err) {
                          console.error('Upload failed', err)
                          setDialogBusy(false)
                          setDialogTitle('Upload failed')
                          setDialogMessage('Document upload failed. Check logs.')
                        }
                      }}
                    />
                    Upload
                  </label>

                  {/* Clear uploaded docs (visible only when present) */}
                  {uploadedContext && (
                    <button
                      onClick={() => { setUploadedContext(null); openDialog('Cleared', 'Uploaded document context cleared.') }}
                      className="px-3 py-2 bg-red-700 rounded hover:bg-red-600 text-sm"
                    >
                      Clear
                    </button>
                  )}

                  <button
                    onClick={handleSend}
                    className="flex items-center justify-center px-6 h-12 bg-indigo-600 rounded-r-lg hover:bg-indigo-700 font-semibold"
                  >
                    Send
                  </button>
                </div>
              </div>

              {/* Right Section */}
              {showReferences && (
                <div className="md:col-span-1 p-4 rounded-xl bg-zinc-900 border border-zinc-700 space-y-4 h-[82vh] flex flex-col">
                <h3 className="text-lg font-semibold">Legal References</h3>
                <div className="flex gap-2">
                  <button
                    onClick={handleExport}
                    className="px-3 py-1 bg-gray-700 rounded hover:bg-gray-600"
                  >
                    Export
                  </button>
                  <button
                    onClick={handleSummarize}
                    className="px-3 py-1 bg-indigo-600 rounded hover:bg-indigo-700"
                  >
                    Summarize
                  </button>
                </div>

                {/* References Panel Content */}
                <div className="flex-1 overflow-y-auto space-y-4">
                  {/* Summary Section - Showing at the top */}
                  {summary && (
                    <div className="p-3 rounded bg-zinc-800 border border-zinc-700 text-sm text-gray-300">
                      <h4 className="font-semibold mb-2">Conversation Summary</h4>
                      <p className="leading-relaxed">{formatText(summary)}</p>
                    </div>
                  )}
                  {/* Confirmation modal removed from References so it can be rendered inside History where it's relevant */}

                  {/* Export History */}
                  <div className="p-3 rounded bg-zinc-800 border border-zinc-700">
                    <h4 className="font-semibold text-sm mb-2">Export History</h4>
                    {history.length === 0 ? (
                      <p className="text-gray-400 text-xs">No history yet.</p>
                    ) : (
                      <div className="space-y-2">
                        {history.map((item, i) => (
                          <div
                            key={i}
                            className="p-2 rounded bg-zinc-900 border border-zinc-700 text-xs text-gray-300"
                          >
                            <p className="font-semibold">{item.file}</p>
                            <p className="text-gray-400">{item.preview}</p>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </div>
              )}
              </div>
            </div>
          </div>
        )}

        {/* History Section */}
        {activeTab === "history" && (
          <div>
            {/* Confirmation modal for actions like Archive/Delete in History */}
            {confirmOpen && (
              <div className="fixed inset-0 z-50 flex items-center justify-center">
                <div className="absolute inset-0 bg-black opacity-50" onClick={() => setConfirmOpen(false)} />
                <div className="relative bg-zinc-900 text-white rounded-lg p-6 max-w-lg w-full mx-4">
                  <h3 className="text-lg font-semibold mb-2">{confirmTitle}</h3>
                  {confirmMessage && <p className="text-sm text-gray-300 mb-4 whitespace-pre-wrap">{confirmMessage}</p>}
                  {confirmBusy && (
                    <div className="flex items-center gap-3 mb-4">
                      <div className="h-4 w-4 rounded-full bg-indigo-500 animate-pulse" />
                      <span className="text-sm text-gray-300">Processing…</span>
                    </div>
                  )}
                  <div className="flex justify-end gap-2">
                    <button onClick={() => setConfirmOpen(false)} className="px-4 py-2 border rounded">Cancel</button>
                    <button onClick={handleConfirm} disabled={confirmBusy} className="px-4 py-2 bg-red-600 rounded">{confirmPrimary}</button>
                  </div>
                </div>
              </div>
            )}
            <h1 className="text-2xl font-bold mb-6">Conversation History</h1>
            
            {/* Search and Batch Actions */}
            <div className="mb-6 space-y-4">
              <input
                type="text"
                placeholder="Search conversations..."
                className="w-full px-4 py-2 rounded-lg bg-zinc-800 border border-zinc-700 focus:outline-none focus:border-indigo-500"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
              
              <div className="flex gap-2">
                <button
                  onClick={() => openConfirm(
                    'Archive selected conversations?',
                    'Archive selected conversations? This will move them to archived state.',
                    'Archive',
                    async () => {
                      try {
                        await Promise.all(
                          conversationsList
                            .filter(conv => selectedConvs.includes(conv._id))
                            .map(conv => conversationApi.update(conv._id, { is_archived: true }))
                        )
                        const remaining = await conversationApi.getAll(false)
                        setConversationsList(remaining)
                        setSelectedConvs([])
                      } catch (e) {
                        console.error('Failed to archive:', e)
                      }
                    }
                  )}
                  className="px-4 py-2 bg-zinc-700 rounded hover:bg-zinc-600 disabled:opacity-50"
                  disabled={selectedConvs.length === 0}
                >
                  Archive Selected
                </button>
                <button
                  onClick={() => openConfirm(
                    'Delete selected conversations',
                    'Delete selected conversations? This action cannot be undone.',
                    'Delete',
                    async () => {
                      try {
                        await Promise.all(
                          selectedConvs.map(id => conversationApi.delete(id))
                        )
                        const remaining = await conversationApi.getAll(false)
                        setConversationsList(remaining)
                        setSelectedConvs([])
                      } catch (e) {
                        console.error('Failed to delete:', e)
                      }
                    }
                  )}
                  className="px-4 py-2 bg-red-800 rounded hover:bg-red-700 disabled:opacity-50"
                  disabled={selectedConvs.length === 0}
                >
                  Delete Selected
                </button>
              </div>
            </div>

            {conversationsList.length === 0 && conversationHistory.length === 0 ? (
              <p className="text-gray-400">No past conversations yet.</p>
            ) : (
              <div className="space-y-4 h-[75vh] overflow-auto pr-2">
                {(conversationsList.length > 0 ? conversationsList : conversationHistory).map((item: any, idx: number) => {
                  const isOpen = expanded === idx
                  const title = item.title || `Conversation ${idx + 1}`
                  const preview = item._id ? title : (item.map ? item.map((m: any) => `${m.sender}: ${m.text}`).join(' ').slice(0,100) : title)

                  return (
                    <div
                      key={item._id || idx}
                      className="p-4 border border-zinc-700 rounded-lg bg-zinc-900"
                    >
                      <div className="flex justify-between items-center">
                        {item._id ? (
                          <div className="flex items-center gap-3">
                            <input
                              type="checkbox"
                              checked={selectedConvs.includes(item._id)}
                              onChange={(e) => {
                                if (e.target.checked) {
                                  setSelectedConvs([...selectedConvs, item._id])
                                } else {
                                  setSelectedConvs(selectedConvs.filter(id => id !== item._id))
                                }
                              }}
                              className="w-4 h-4 rounded border-gray-500"
                            />
                            <div className="flex flex-col">
                              <h2 className="font-semibold">
                                <span className="cursor-pointer" onClick={() => {
                                  const newTitle = prompt('Enter new title:', title)
                                  if (newTitle && newTitle !== title) {
                                    conversationApi.update(item._id, { title: newTitle })
                                      .then(() => {
                                        conversationApi.getAll(false).then(setConversationsList)
                                      })
                                      .catch(console.error)
                                  }
                                }}>{title}</span>
                              </h2>
                              <span className="text-xs text-gray-400">{new Date(item.created_at).toLocaleDateString()}</span>
                            </div>
                          </div>
                        ) : (
                          <h2 className="font-semibold">{title}</h2>
                        )}
                        <div className="flex gap-2">
                          {item._id && (
                            <button
                              className="px-2 py-1 border rounded"
                              onClick={async () => {
                                try {
                                  const conv = await conversationApi.get(item._id)
                                  const msgs = (conv.messages || []).map((m: any) => ({ sender: m.role === 'user' ? 'You' : 'AI', text: m.content }))
                                  setConversationMessages(msgs)
                                  setExpanded(idx)
                                } catch (e) {
                                  console.error('Failed to load conversation', e)
                                }
                              }}
                            >
                              View
                            </button>
                          )}
                        </div>
                      </div>

                      {!isOpen && (
                        <p className="text-gray-400 text-sm mt-2">{preview}...</p>
                      )}

                      {isOpen && (
                        <div className="mt-3 space-y-2">
                          {(item._id ? conversationMessages : (item)).map((msg: any, i: number) => (
                            <div
                              key={i}
                              className={`p-2 rounded-lg ${
                                msg.sender === "You"
                                  ? "bg-indigo-600 text-white ml-auto text-right max-w-xs"
                                  : "bg-gray-200 text-black mr-auto text-left max-w-2xl"
                              }`}
                            >
                              <p className="text-xs">{msg.sender}</p>
                              <p>{msg.text}</p>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  )
                })}
              </div>
            )}
          </div>
        )}

        {/* Settings Section */}
        {activeTab === "settings" && (
          <div className="p-4 md:p-8">
            <SettingsPage />
          </div>
        )}
      </main>

        {/* Dialog modal (used for upload status and messages) */}
        {dialogOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center">
            <div className="absolute inset-0 bg-black opacity-50" onClick={closeDialog} />
            <div className="relative bg-zinc-900 text-white rounded-lg p-6 max-w-lg w-full mx-4">
              <h3 className="text-lg font-semibold mb-2">{dialogTitle}</h3>
              {dialogMessage && <p className="text-sm text-gray-300 mb-4 whitespace-pre-wrap">{dialogMessage}</p>}
              {dialogBusy && (
                <div className="flex items-center gap-3 mb-4">
                  <div className="h-4 w-4 rounded-full bg-indigo-500 animate-pulse" />
                  <span className="text-sm text-gray-300">Processing… this may take a few seconds.</span>
                </div>
              )}
              {/* confirmation modal is rendered separately to avoid nesting inside other modals */}
              <div className="flex justify-end">
                <button onClick={closeDialog} className="px-4 py-2 bg-indigo-600 rounded">Close</button>
              </div>
            </div>
          </div>
        )}
    </div>
  )
}
