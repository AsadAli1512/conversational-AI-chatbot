// import React from 'react';

// const ChatBox = ({ chat }) => {
//   return (
//     <div className="chat-box">
//       {chat.map((msg, i) => (
//         <div key={i} className={msg.type}>
//           <p>{msg.text}</p>
//         </div>
//       ))}
//     </div>
//   );
// };

// export default ChatBox;


import React, { useState } from 'react';

function ChatBox() {
  const [message, setMessage] = useState('');
  const [reply, setReply] = useState('');

  const handleSend = async () => {
    setReply(''); // Clear previous reply
    const eventSource = new EventSourcePolyfill('/chat', {
      method: 'POST',
      body: JSON.stringify({ message }),
      headers: { 'Content-Type': 'application/json' },
    });

    let finalReply = '';
    eventSource.onmessage = (e) => {
      if (e.data === '[DONE]') {
        eventSource.close();
      } else {
        finalReply += e.data;
        setReply(finalReply);
      }
    };

    eventSource.onerror = (err) => {
      console.error('Error:', err);
      eventSource.close();
    };
  };

  return (
    <div className="chat-container">
      <h1>ASAD's Chatbot</h1>
      <textarea
        value={message}
        onChange={(e) => setMessage(e.target.value)}
        placeholder="Type your question..."
      />
      <button onClick={handleSend}>Send</button>
      <div dangerouslySetInnerHTML={{ __html: reply }} />
    </div>
  );
}

export default ChatBox;
