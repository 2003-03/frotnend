import React, { useState, useRef, useEffect } from 'react';
import { Send, Paperclip, X, FileText, Image, File, Menu, Plus, MessageSquare, Clock, Settings, ChevronDown, Search, Sparkles } from 'lucide-react';

export default function ClaudeInterface() {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [files, setFiles] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [conversations, setConversations] = useState([
    { id: 1, title: 'New Conversation', timestamp: 'Just now' }
  ]);
  const [activeConversation, setActiveConversation] = useState(1);
  const [selectedMode, setSelectedMode] = useState('chat');
  
  const messagesEndRef = useRef(null);
  const fileInputRef = useRef(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const handleFileSelect = (e) => {
    const selectedFiles = Array.from(e.target.files);
    setFiles(prev => [...prev, ...selectedFiles]);
  };

  const removeFile = (index) => {
    setFiles(prev => prev.filter((_, i) => i !== index));
  };

  const getFileIcon = (file) => {
    if (file.type.startsWith('image/')) return <Image className="w-4 h-4" />;
    if (file.type.includes('pdf')) return <FileText className="w-4 h-4" />;
    return <File className="w-4 h-4" />;
  };

  const handleSend = async () => {
    if (!input.trim() && files.length === 0) return;

    const userMessage = {
      role: 'user',
      content: input,
      files: files.map(f => ({ name: f.name, size: f.size, type: f.type })),
      timestamp: new Date().toLocaleTimeString()
    };

    setMessages(prev => [...prev, userMessage]);
    const currentInput = input;
    const currentFiles = [...files];
    setInput('');
    setFiles([]);
    setIsLoading(true);

    try {
      let response;
      let data;

      // If files are uploaded, use the upload endpoint first
      if (currentFiles.length > 0) {
        const formData = new FormData();
        currentFiles.forEach(file => {
          formData.append('file', file);
        });

        const uploadResponse = await fetch('http://localhost:8000/upload/', {
          method: 'POST',
          body: formData,
        });

        const uploadData = await uploadResponse.json();
        
        // Now ask a question with context about the uploaded file
        if (selectedMode === 'summarize') {
          response = await fetch('http://localhost:8000/ai/summarize', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ text: currentInput || 'Summarize the uploaded file content.' })
          });
        } else {
          response = await fetch('http://localhost:8000/ai/ask-with-context', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              question: currentInput || 'What is in this file?',
              context: `File uploaded: ${uploadData.filename}`
            })
          });
        }
      } else {
        // No files, just ask a question
        if (selectedMode === 'summarize') {
          response = await fetch('http://localhost:8000/ai/summarize', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ text: currentInput })
          });
        } else {
          response = await fetch('http://localhost:8000/ai/ask', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ question: currentInput })
          });
        }
      }

      data = await response.json();
      
      setMessages(prev => [...prev, {
        role: 'assistant',
        content: data.answer || data.summary || data.message || 'Sorry, I encountered an error.',
        timestamp: new Date().toLocaleTimeString()
      }]);

      // Update conversation title with first message
      if (messages.length === 0) {
        const title = currentInput.slice(0, 50) + (currentInput.length > 50 ? '...' : '');
        setConversations(prev => prev.map(conv => 
          conv.id === activeConversation ? { ...conv, title } : conv
        ));
      }

    } catch (error) {
      setMessages(prev => [...prev, {
        role: 'assistant',
        content: 'Sorry, I couldn\'t connect to the server. Please make sure the backend is running at http://localhost:8000',
        timestamp: new Date().toLocaleTimeString()
      }]);
    }

    setIsLoading(false);
  };

  const handleKeyPress = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const startNewConversation = () => {
    const newId = conversations.length + 1;
    setConversations(prev => [{ id: newId, title: 'New Conversation', timestamp: 'Just now' }, ...prev]);
    setActiveConversation(newId);
    setMessages([]);
    setInput('');
    setFiles([]);
  };

  return (
    <div className="flex h-screen bg-white">
      {/* Sidebar */}
      <div className={`${sidebarOpen ? 'w-64' : 'w-0'} transition-all duration-300 bg-gray-50 border-r border-gray-200 flex flex-col overflow-hidden`}>
        {/* Sidebar Header */}
        <div className="p-4 border-b border-gray-200">
          <button
            onClick={startNewConversation}
            className="w-full flex items-center justify-center gap-2 bg-blue-600 text-white px-4 py-2.5 rounded-lg hover:bg-blue-700 transition-colors"
          >
            <Plus className="w-4 h-4" />
            <span className="font-medium">New Chat</span>
          </button>
        </div>

        {/* Mode Selector */}
        <div className="p-4 border-b border-gray-200">
          <div className="text-xs font-semibold text-gray-500 mb-2">MODE</div>
          <div className="space-y-1">
            <button
              onClick={() => setSelectedMode('chat')}
              className={`w-full flex items-center gap-2 px-3 py-2 rounded-lg text-sm transition-colors ${
                selectedMode === 'chat' 
                  ? 'bg-blue-50 text-blue-700' 
                  : 'text-gray-700 hover:bg-gray-100'
              }`}
            >
              <MessageSquare className="w-4 h-4" />
              Chat
            </button>
            <button
              onClick={() => setSelectedMode('summarize')}
              className={`w-full flex items-center gap-2 px-3 py-2 rounded-lg text-sm transition-colors ${
                selectedMode === 'summarize' 
                  ? 'bg-blue-50 text-blue-700' 
                  : 'text-gray-700 hover:bg-gray-100'
              }`}
            >
              <Sparkles className="w-4 h-4" />
              Summarize
            </button>
          </div>
        </div>

        {/* Conversations */}
        <div className="flex-1 overflow-y-auto p-4">
          <div className="text-xs font-semibold text-gray-500 mb-2">RECENT</div>
          <div className="space-y-1">
            {conversations.map(conv => (
              <button
                key={conv.id}
                onClick={() => {
                  setActiveConversation(conv.id);
                  if (conv.id !== activeConversation) {
                    setMessages([]);
                  }
                }}
                className={`w-full text-left px-3 py-2 rounded-lg text-sm transition-colors ${
                  activeConversation === conv.id
                    ? 'bg-gray-200 text-gray-900'
                    : 'text-gray-700 hover:bg-gray-100'
                }`}
              >
                <div className="flex items-center gap-2">
                  <MessageSquare className="w-4 h-4 flex-shrink-0" />
                  <div className="flex-1 min-w-0">
                    <div className="truncate font-medium">{conv.title}</div>
                    <div className="text-xs text-gray-500">{conv.timestamp}</div>
                  </div>
                </div>
              </button>
            ))}
          </div>
        </div>

        {/* Sidebar Footer */}
        <div className="p-4 border-t border-gray-200">
          <button className="w-full flex items-center gap-2 px-3 py-2 text-sm text-gray-700 hover:bg-gray-100 rounded-lg transition-colors">
            <Settings className="w-4 h-4" />
            Settings
          </button>
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 flex flex-col">
        {/* Header */}
        <div className="border-b border-gray-200 px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setSidebarOpen(!sidebarOpen)}
              className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div>
              <h1 className="text-xl font-semibold text-gray-900">Claude AI Assistant</h1>
              <p className="text-sm text-gray-500">Powered by Gemini 2.5 Flash</p>
            </div>
          </div>
          <div className="flex items-center gap-2 px-3 py-1.5 bg-blue-50 text-blue-700 rounded-full text-sm font-medium">
            <Sparkles className="w-4 h-4" />
            {selectedMode === 'chat' ? 'Chat Mode' : 'Summarize Mode'}
          </div>
        </div>

        {/* Messages Container */}
        <div className="flex-1 overflow-y-auto px-4 py-6 bg-gray-50">
          <div className="max-w-3xl mx-auto space-y-6">
            {messages.length === 0 && (
              <div className="text-center py-16">
                <div className="inline-flex items-center justify-center w-20 h-20 rounded-full bg-gradient-to-br from-orange-400 to-amber-600 mb-6 shadow-lg">
                  <span className="text-3xl font-bold text-white">C</span>
                </div>
                <h2 className="text-3xl font-semibold text-gray-900 mb-3">How can I help you today?</h2>
                <p className="text-gray-600 mb-8">Upload files or ask me anything</p>
                
                {/* Suggestion Cards */}
                <div className="grid grid-cols-2 gap-3 max-w-2xl mx-auto">
                  <button
                    onClick={() => setInput('Explain quantum computing in simple terms')}
                    className="p-4 bg-white border border-gray-200 rounded-xl hover:border-blue-300 hover:shadow-md transition-all text-left"
                  >
                    <div className="text-sm font-medium text-gray-900 mb-1">Explain concepts</div>
                    <div className="text-xs text-gray-500">Make complex topics simple</div>
                  </button>
                  <button
                    onClick={() => setInput('Help me write a professional email')}
                    className="p-4 bg-white border border-gray-200 rounded-xl hover:border-blue-300 hover:shadow-md transition-all text-left"
                  >
                    <div className="text-sm font-medium text-gray-900 mb-1">Write content</div>
                    <div className="text-xs text-gray-500">Draft emails, articles, and more</div>
                  </button>
                  <button
                    onClick={() => {
                      setSelectedMode('summarize');
                      setInput('Summarize this document for me');
                    }}
                    className="p-4 bg-white border border-gray-200 rounded-xl hover:border-blue-300 hover:shadow-md transition-all text-left"
                  >
                    <div className="text-sm font-medium text-gray-900 mb-1">Summarize text</div>
                    <div className="text-xs text-gray-500">Get key points quickly</div>
                  </button>
                  <button
                    onClick={() => setInput('Help me analyze this data')}
                    className="p-4 bg-white border border-gray-200 rounded-xl hover:border-blue-300 hover:shadow-md transition-all text-left"
                  >
                    <div className="text-sm font-medium text-gray-900 mb-1">Analyze data</div>
                    <div className="text-xs text-gray-500">Get insights from information</div>
                  </button>
                </div>
              </div>
            )}

            {messages.map((message, index) => (
              <div key={index} className={`flex ${message.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                <div className={`flex gap-3 max-w-2xl ${message.role === 'user' ? 'flex-row-reverse' : 'flex-row'}`}>
                  {/* Avatar */}
                  <div className={`flex-shrink-0 w-10 h-10 rounded-full flex items-center justify-center shadow-sm ${
                    message.role === 'user' 
                      ? 'bg-blue-600 text-white' 
                      : 'bg-gradient-to-br from-orange-400 to-amber-600 text-white'
                  }`}>
                    <span className="text-lg font-semibold">{message.role === 'user' ? 'Y' : 'C'}</span>
                  </div>

                  {/* Message Content */}
                  <div className={`flex-1 ${message.role === 'user' ? 'text-right' : 'text-left'}`}>
                    <div className={`inline-block px-4 py-3 rounded-2xl shadow-sm ${
                      message.role === 'user'
                        ? 'bg-blue-600 text-white'
                        : 'bg-white text-gray-900 border border-gray-200'
                    }`}>
                      {message.files && message.files.length > 0 && (
                        <div className="mb-2 space-y-1">
                          {message.files.map((file, idx) => (
                            <div key={idx} className={`flex items-center gap-2 text-sm ${
                              message.role === 'user' ? 'text-blue-100' : 'text-gray-600'
                            }`}>
                              {getFileIcon(file)}
                              <span className="truncate max-w-xs font-medium">{file.name}</span>
                            </div>
                          ))}
                        </div>
                      )}
                      <p className="whitespace-pre-wrap break-words leading-relaxed">{message.content}</p>
                    </div>
                    <div className={`text-xs text-gray-500 mt-1 ${message.role === 'user' ? 'text-right' : 'text-left'}`}>
                      {message.timestamp}
                    </div>
                  </div>
                </div>
              </div>
            ))}

            {isLoading && (
              <div className="flex justify-start">
                <div className="flex gap-3 max-w-2xl">
                  <div className="flex-shrink-0 w-10 h-10 rounded-full bg-gradient-to-br from-orange-400 to-amber-600 text-white flex items-center justify-center shadow-sm">
                    <span className="text-lg font-semibold">C</span>
                  </div>
                  <div className="bg-white text-gray-900 px-4 py-3 rounded-2xl border border-gray-200 shadow-sm">
                    <div className="flex gap-1">
                      <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0ms' }}></div>
                      <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '150ms' }}></div>
                      <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '300ms' }}></div>
                    </div>
                  </div>
                </div>
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>
        </div>

        {/* Input Area */}
        <div className="border-t border-gray-200 bg-white shadow-lg">
          <div className="max-w-3xl mx-auto px-4 py-4">
            {/* File Preview */}
            {files.length > 0 && (
              <div className="mb-3 flex flex-wrap gap-2">
                {files.map((file, index) => (
                  <div key={index} className="flex items-center gap-2 bg-blue-50 border border-blue-200 rounded-lg px-3 py-2 text-sm">
                    {getFileIcon(file)}
                    <span className="text-gray-700 font-medium max-w-xs truncate">{file.name}</span>
                    <span className="text-gray-500 text-xs">({(file.size / 1024).toFixed(1)} KB)</span>
                    <button
                      onClick={() => removeFile(index)}
                      className="text-blue-600 hover:text-blue-800 transition-colors"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}

            {/* Input Box */}
            <div className="flex items-end gap-2 bg-gray-100 rounded-3xl px-4 py-3 border border-gray-200 focus-within:border-blue-300 focus-within:ring-2 focus-within:ring-blue-100 transition-all">
              <button
                onClick={() => fileInputRef.current?.click()}
                className="flex-shrink-0 p-2 text-gray-600 hover:text-gray-900 hover:bg-gray-200 rounded-full transition-colors"
                title="Attach files"
              >
                <Paperclip className="w-5 h-5" />
              </button>
              <input
                ref={fileInputRef}
                type="file"
                multiple
                onChange={handleFileSelect}
                className="hidden"
                accept="image/*,.pdf,.doc,.docx,.txt,.csv,.xlsx,.xls"
              />

              <textarea
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyPress={handleKeyPress}
                placeholder="Message Claude..."
                rows="1"
                className="flex-1 bg-transparent border-none outline-none resize-none py-2 text-gray-900 placeholder-gray-500 max-h-32"
                style={{ minHeight: '28px' }}
              />

              <button
                onClick={handleSend}
                disabled={(!input.trim() && files.length === 0) || isLoading}
                className={`flex-shrink-0 p-2.5 rounded-full transition-all shadow-sm ${
                  (!input.trim() && files.length === 0) || isLoading
                    ? 'bg-gray-300 text-gray-500 cursor-not-allowed'
                    : 'bg-blue-600 text-white hover:bg-blue-700 hover:shadow-md'
                }`}
                title="Send message"
              >
                <Send className="w-5 h-5" />
              </button>
            </div>

            <p className="text-xs text-gray-500 text-center mt-3">
              Claude can make mistakes. Please verify important information.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}