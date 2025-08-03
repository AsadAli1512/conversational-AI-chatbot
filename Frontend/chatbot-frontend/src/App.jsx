import React, { useState, useRef, useEffect } from 'react';
import './App.css';
import 'bootstrap/dist/css/bootstrap.min.css';

function App() {
  const [input, setInput] = useState('');
  const [chat, setChat] = useState([]);
  const messagesEndRef = useRef(null);
  const recognitionRef = useRef(null);

  useEffect(() => {
    const saved = localStorage.getItem('asad_chat_history');
    if (saved) {
      setChat(JSON.parse(saved));
    }
  }, []);

  useEffect(() => {
    localStorage.setItem('asad_chat_history', JSON.stringify(chat));
  }, [chat]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });

    if (!recognitionRef.current && 'webkitSpeechRecognition' in window) {
      const recognition = new window.webkitSpeechRecognition();
      recognition.lang = 'en-US';
      recognition.continuous = false;
      recognition.interimResults = false;
      recognition.onresult = (e) => {
        setInput(e.results[0][0].transcript);
      };
      recognitionRef.current = recognition;
    }
  }, []);

  const startListening = () => {
    if (recognitionRef.current) {
      recognitionRef.current.start();
    }
  };

  const sendMessage = async () => {
    if (!input.trim()) return;

    const userMsg = input;
    setChat(prev => [...prev, { type: 'user', text: userMsg }, { type: 'bot', text: 'Typing...' }]);
    setInput('');

    try {
      const res = await fetch('http://localhost:5000/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: userMsg }),
      });

      const data = await res.json();
      setChat(prev => [...prev.slice(0, -1), { type: 'bot', text: data.reply, liked: null }]);
    } catch {
      setChat(prev => [...prev.slice(0, -1), { type: 'bot', text: '❌ Server error.' }]);
    }
  };

  const handleFile = (e) => {
    const file = e.target.files[0];
    if (file) {
      setChat(prev => [...prev, { type: 'user', text: `📎 You uploaded: ${file.name}` }]);
    }
  };

  const handleCopy = (text) => {
    navigator.clipboard.writeText(text.replace(/<br>/g, '\n').replace(/<[^>]*>/g, ''));
    alert("Copied to clipboard ✅");
  };

  const toggleFeedback = (index, type) => {
    setChat(prevChat =>
      prevChat.map((msg, idx) => {
        if (idx === index && msg.type === 'bot') {
          return { ...msg, liked: msg.liked === type ? null : type };
        }
        return msg;
      })
    );
  };

  const downloadChat = () => {
    const text = chat.map((msg) => {
      const sender = msg.type === 'user' ? 'User' : 'Bot';
      const cleanText = msg.text
        .replace(/<br>/g, '\n')
        .replace(/<[^>]+>/g, '');

      return `${sender}: ${cleanText}\n`;
    }).join('\n');

    const blob = new Blob([text], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);

    const a = document.createElement('a');
    a.href = url;
    a.download = `asad_chat_${new Date().toISOString().slice(0,19).replace(/:/g, '-')}.txt`;
    a.click();

    URL.revokeObjectURL(url);
  };

  return (
    <div className="app-container">
      <div className="chatbox">
        <h2 className="chat-title">ASAD's Chatbot 🤖</h2>
        <div className="chat-messages">
          {chat.map((msg, idx) => (
            <div
              key={idx}
              className={`d-flex ${msg.type === 'user' ? 'justify-content-end' : 'justify-content-start'}`}
            >
              <div className={`chat-bubble ${msg.type}`}>
                <div dangerouslySetInnerHTML={{ __html: msg.text }}></div>

                {msg.type === 'bot' && (
                  <div className="feedback-icons">
                    <button onClick={() => handleCopy(msg.text)} title="Copy">📋</button>
                    <button
                      onClick={() => toggleFeedback(idx, 'like')}
                      className={msg.liked === 'like' ? 'active' : ''}
                      title="Like"
                    >
                      👍
                    </button>
                    <button
                      onClick={() => toggleFeedback(idx, 'dislike')}
                      className={msg.liked === 'dislike' ? 'active' : ''}
                      title="Dislike"
                    >
                      👎
                    </button>
                  </div>
                )}
              </div>
            </div>
          ))}
          <div ref={messagesEndRef} />
        </div>

        <div className="chat-input-group">
          <button className="mic-button" onClick={startListening}>🎙️</button>

          <input
            type="text"
            className="chat-input"
            placeholder="Type or use mic..."
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && sendMessage()}
          />

          <div className="file-input-wrapper">
            <label htmlFor="fileUpload">Choose File</label>
            <input id="fileUpload" type="file" onChange={handleFile} />
          </div>

          <button className="chat-send" onClick={sendMessage}>Send</button>
          <button className="download-chat-btn" onClick={downloadChat}>⬇️ Export Chat</button>
        </div>
      </div>
    </div>
  );
}

export default App;
