import { useState, useEffect, useRef } from 'react';
import { io, Socket } from 'socket.io-client';
import { ClientToServerEvents, ServerToClientEvents, FollowUpPayload } from '@min-project/shared';
import './App.css';

type SocketType = Socket<ServerToClientEvents, ClientToServerEvents>;

function App() {
  const [socket, setSocket] = useState<SocketType | null>(null);
  const [items, setItems] = useState<string>('');
  const [status, setStatus] = useState<'idle' | 'sending' | 'acknowledged'>('idle');
  const [isListening, setIsListening] = useState(false);
  const recognitionRef = useRef<SpeechRecognition | null>(null);

  useEffect(() => {
    const newSocket: SocketType = io('http://localhost:3000');
    
    setSocket(newSocket);

    return () => {
      newSocket.close();
    };
  }, []);

  useEffect(() => {
    if (!('webkitSpeechRecognition' in window) && !('SpeechRecognition' in window)) {
      console.warn('Speech Recognition API not supported');
      return;
    }

    const SpeechRecognition = (window as any).webkitSpeechRecognition || (window as any).SpeechRecognition;
    const recognition = new SpeechRecognition();
    
    recognition.continuous = false;
    recognition.interimResults = false;
    recognition.lang = 'en-US';

    recognition.onstart = () => {
      setIsListening(true);
    };

    recognition.onend = () => {
      setIsListening(false);
    };

    recognition.onresult = (event: SpeechRecognitionEvent) => {
      const transcript = event.results[0][0].transcript;
      setItems(transcript);
      setIsListening(false);
    };

    recognition.onerror = (event: any) => {
      console.error('Speech recognition error:', event.error);
      setIsListening(false);
    };

    recognitionRef.current = recognition;
  }, []);

  const normalizeItems = (text: string): string[] => {
    return text
      .split(',')
      .map(item => item.trim())
      .filter(item => item.length > 0);
  };

  const handleSend = () => {
    if (!socket || items.trim() === '') return;

    const normalized = normalizeItems(items);
    
    if (normalized.length === 0) {
      alert('Please provide at least one item');
      return;
    }

    if (normalized.length > 8) {
      alert('Maximum 8 items allowed');
      return;
    }

    const totalChars = normalized.join('').length;
    if (totalChars > 300) {
      alert('Total character length exceeds 300');
      return;
    }

    const payload: FollowUpPayload = {
      items: normalized,
      createdAt: Date.now(),
    };

    setStatus('sending');
    socket.emit('followup:create', payload);

    // Simulate acknowledgement after a short delay
    setTimeout(() => {
      setStatus('acknowledged');
      setItems('');
      setTimeout(() => setStatus('idle'), 2000);
    }, 300);
  };

  const toggleListening = () => {
    if (!recognitionRef.current) {
      alert('Speech Recognition not supported. Please use text input.');
      return;
    }

    if (isListening) {
      recognitionRef.current.stop();
    } else {
      recognitionRef.current.start();
    }
  };

  return (
    <div className="app">
      <div className="container">
        <h1>🎤 Reviewer</h1>
        <p className="subtitle">Speak or type items separated by commas</p>

        <div className="input-section">
          <textarea
            value={items}
            onChange={(e) => setItems(e.target.value)}
            placeholder="e.g., latency, retry logic, error states"
            className="input"
            rows={3}
          />

          <div className="button-group">
            <button
              onClick={toggleListening}
              className={`mic-button ${isListening ? 'listening' : ''}`}
              disabled={!recognitionRef.current}
            >
              {isListening ? '🎤 Listening...' : '🎤 Use Mic'}
            </button>

            <button
              onClick={handleSend}
              className="send-button"
              disabled={status === 'sending' || items.trim() === ''}
            >
              {status === 'sending' ? 'Sending...' : 'Send'}
            </button>
          </div>
        </div>

        {status === 'acknowledged' && (
          <div className="status acknowledged">
            ✓ Message sent successfully
          </div>
        )}

        <div className="info">
          <p>💡 Tips:</p>
          <ul>
            <li>Say or type items separated by commas</li>
            <li>Max 8 items, 300 total characters</li>
            <li>Items will be normalized and sent to server</li>
          </ul>
        </div>
      </div>
    </div>
  );
}

export default App;
